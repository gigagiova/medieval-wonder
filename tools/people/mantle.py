"""blender -b -t 4 --python-exit-code 1 -P tools/people/mantle.py"""

from pathlib import Path
import json
import subprocess
from math import sin, cos, tau, sqrt

import bmesh
import bpy

root = Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
scene.gravity = (0, 0, -9.81)


def surface(name, vertices, faces, edges=()):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, edges, faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


# A convex collision proxy spans the underarms so the fabric cannot snag
# inside the sleeve seams. Export coordinates use Blender's Z up.
samples = json.loads(subprocess.check_output(["node_modules/.bin/tsx", "tools/people/form.mjs"], cwd=root))
form = surface("Dressed torso", samples, [])
bm = bmesh.new()
bm.from_mesh(form.data)
bmesh.ops.convex_hull(bm, input=list(bm.verts))
bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
bm.to_mesh(form.data)
bm.free()
form.modifiers.new("Tunic", "COLLISION")
form.collision.thickness_outer = 0.012
form.collision.cloth_friction = 6

# Raise the dressed form through the neck of the suspended mantle.
form.location.z = -0.36
form.keyframe_insert(data_path="location", frame=1)
form.location.z = 0
form.keyframe_insert(data_path="location", frame=32)
# Cut an annular sector. Joining its two radii along the back forms a
# cone without stretching the fabric. The flat key supplies rest lengths.
n, rows = 80, 28
sweep = 3.62
inner = 0.074 * tau / sweep
verts, flat, faces, seam = [], [], [], []
for j in range(rows + 1):
    t = j / rows
    start = len(verts)
    for k in range(n + 1):
        u = k / n - 0.5
        a = tau * u
        length = 0.393 + 0.056 * sin(a) - 0.064 * cos(a) + 0.033 * sin(2 * a + 0.6)
        radius = inner + t * length
        flat.append((radius * sin(sweep * u), -radius * cos(sweep * u), 0))
        r = radius * sweep / tau
        # Pin the opening along the slope of the tunic. A horizontal pin
        # line leaves the front floating over the throat when the jaw drops.
        neckline = 1.479 - 0.012 * cos(a) - 0.009 * max(0, cos(a)) ** 4
        height = neckline - (radius - inner) * sqrt(1 - (sweep / tau) ** 2)
        verts.append((r * sin(a * 0.997), -r * cos(a * 0.997), height))
        if j and k:
            v = start + k - 1
            faces.append((v - n - 1, v, v + 1, v - n))
    if j:
        seam.append((start, start + n))
cloth = surface("Wool", verts, faces, seam)
cloth.data.update()
cloth.shape_key_add(name="Basis")
pattern = cloth.shape_key_add(name="Flat cut")
for v, co in zip(pattern.data, flat):
    v.co = co
pins = cloth.vertex_groups.new(name="Neck opening")
pins.add(list(range(n + 1)), 1.0, "REPLACE")
sim = cloth.modifiers.new("Settle", "CLOTH")
s = sim.settings
s.quality = 9
s.rest_shape_key = pattern
s.use_sewing_springs = True
s.sewing_force_max = 2.0
s.mass = 0.17
s.air_damping = 2.8
s.vertex_group_mass = pins.name
s.tension_stiffness = 48
s.compression_stiffness = 40
s.shear_stiffness = 16
s.bending_stiffness = 0.15
s.bending_damping = 0.64
col = sim.collision_settings
col.collision_quality = 4
col.distance_min = 0.006
col.use_self_collision = True
col.self_distance_min = 0.006
col.self_friction = 4
sim.point_cache.frame_start = 1
sim.point_cache.frame_end = 65
for f in range(1, 66):
    scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = cloth.evaluated_get(dg).data
    if f % 10 == 0:
        print(
            "Settling", f, min(v.co.z for v in mesh.vertices), max(v.co.x for v in mesh.vertices), flush=True
        )
# Sample in pattern order, in tenths of a mm with game axes restored.
packed = [
    [round(q * 10000) for q in (v.co.x, v.co.z, -v.co.y)]
    for i, v in enumerate(mesh.vertices)
    if i % (n + 1) != n
]
assert all(8400 < v[1] < 15400 for v in packed)


def finish(p, n, rows):
    # Separable cubic B-spline limit stencil on the periodic cloth grid.
    # Smooth along each boundary without crossing the hem.
    for axis in [1, n]:

        def offset(i, d):
            if axis == 1:
                return i // n * n + (i + d) % n
            return i + axis * d if 0 < i // n < rows else i

        p = [
            [(p[offset(i, -1)][k] + 4 * v[k] + p[offset(i, 1)][k]) / 6 for k in range(3)]
            for i, v in enumerate(p)
        ]
    return p


# Filter sub-grid wrinkles before transferring motion from the coarse live solver.
for _ in range(3):
    packed = finish(packed, n, rows)
packed = [[round(q) for q in v] for v in packed]
out = root / "src/people/mantle.json"
out.write_text(
    json.dumps(dict(columns=n, rows=rows, points=packed), separators=(",", ":")).replace("],[", "],\n[")
    + "\n"
)
