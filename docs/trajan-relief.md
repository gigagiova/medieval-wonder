# The reliefs at Porta Aurea

The [Ministry of Culture](https://cultura.gov.it/luogo/arco-di-traiano)
describes two distinct programmes facing the town and the countryside.
The [source study](benevento/TRAJAN-RELIEF-ASSETS.md) identifies the fourteen
fields from surviving sculpture and façade photographs. Their placement and
the [architectural estimates](benevento/TRAJAN-ARCH.md) are unchanged.
The stonework as it looked in AD 700 is uncertain. Modern erosion is visible
in the references. No new event or figure identification follows from this bake.

The two licensed, rectified atlases in `tools/trajan` are the previous game's
photographic maps. [Credits and licences](../public/models/trajan/CREDITS.md)
apply to these inputs and their derivatives. The game now uses the same matte
marble, weathering, lamp light and paper wash as the mouldings. Both maps now
store surface direction in red and green and a measure of recess depth in blue.
[Normal mapping](https://learnopengl.com/Advanced-Lighting/Normal-Mapping)
uses a fixed frame on each slab. The same directions survive mesh reduction.

## Shape and cost

[Depth Anything V2 Small](https://depth-anything-v2.github.io/) estimates
relative depth offline. To suppress camera tilt and the model's tendency to put
the bottom of an image nearer, the bake fits and removes a plane, removes the
remaining broad swell, and averages four quarter-turn estimates. The panel
projection of up to 31 cm and the upper band's 17.5 cm are modelling choices.
Fine grooves use local image contrast bounded to 18 mm in the normal bake.
Some photographic shadows may still read as grooves. Single-view estimates
cannot recover hidden backs or true undercuts. Level changes can soften the
silhouettes of heads and hands.

A lower pier uses 40 × 40 cells, each passage wall 52 × 32 and each higher
panel 20 × 20. From either approach the panel draw submits at most 16,256
triangles up close, 4,064 beyond 16 m and 16 beyond 40 m. Inside the vault
the two passage walls submit at most 6,656 together, up from 4,096. The renderer
uses each panel’s local bounds to trim off-screen panels from the two ends
of the draw. No index buffer changes or extra draws are needed. The upper order
retains its own draw and distance levels. The mouldings now turn back under
the panel edges, costing 864 triangles across the entire arch.

The two linear UASTC maps (1024 × 1024 and 1024 × 512) total 1,892,847 bytes
of download, up from 434,507. At ASTC 4 × 4 they occupy about 2 MiB combined
with mipmaps, down from about 4 MiB for the old ASTC atlas and uncompressed upper order.
WebP fallback is 866,110 bytes to download and 8 MiB with RGBA8 mipmaps,
the same GPU size as before. The encoder takes the lossless intermediate
from `tools/.cache` so WebP compression cannot affect the KTX2 result. Close views now
sample the existing marble set. Draw and triangle counts alone cannot establish
frame time on an iPhone.

## Profile and gate

The offline bake rounds the coarse depth samples and limits the change from
one sample to the next along each row and column of a framed relief. The
full-resolution geometry check allows 88 mm including quantization. The
lighting maps retain the smaller cuts. This costs no extra panel vertices.

The gate's oak leaves, arched heads, fittings and hinge positions are an
interpretation for play. The leaves stand open on the town side, clear of
the interior sculpture. The two guard posts also stand clear of the swing.
Approach from town or from inside the passage and use the same interaction
as at Sacramenti. The six other gates already have fixed pairs of leaves.
The door check covers both detail levels of those gates and tests both ways
through each working gate, including collisions and pedestrian traffic.

## Rebuild and check

The game needs only the assets under `public/models/trajan`. For an offline
rebuild use Python with NumPy, SciPy, Pillow and ONNX Runtime. Supply the
[ONNX model](https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx)
with SHA-256 `afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c`.
The encoder is a development-only dependency.

```sh
python tools/bake-trajan-panels.py /path/to/model.onnx
npm install --prefix /tmp/trajan ktx2-encoder@0.6.0
TRAJAN_ENCODER_MODULE=/tmp/trajan/node_modules/ktx2-encoder/dist/node/index.js node tools/encode-trajan-reliefs.mjs
node --import tsx tools/check-trajan.ts
node --import tsx tools/check-aurea-curtain.ts
node --import tsx tools/check-gate-doors.ts
```

The geometry check samples the actual frame with rays at each register's
centre and edges, verifies projection, orientation and passage clearance, and
counts each level. Compare the following cameras with and without `&noktx2`.

| View | Query |
| --- | --- |
| City pier | `?shot=385.63,-,-220.42,-1.668,0.505` |
| Passage | `?shot=387.46,-,-224.23,-1.723,0.53` |
| City | `?shot=373.26,-,-213.58,-0.9273,0.315` |
| Countryside | `?shot=405.26,-,-237.58,2.2143,0.315` |
