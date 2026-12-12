# Residents of Beneventum

The five portrait meshes derive from Renderpeople photogrammetry under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original titles
and Sketchfab links are in [the scan credits](../npc/CREDITS.md).

- **eric.json**: "Eric Rigged 001 - Rigged 3D Business Man" by Renderpeople,
  https://sketchfab.com/3d-models/a46bc9f67aaa415bb4f3241eef900e7f — CC BY 4.0
- **nathan.json**: "Nathan Animated 003 - Walking 3D Man" by Renderpeople,
  https://sketchfab.com/3d-models/143a2b1ea5eb4385ae90a73657aca3bc — CC BY 4.0 (its baked clip is not used)
- **manuel.json**: "Manuel Animated 001 - 3D Dancing Man" by Renderpeople,
  https://sketchfab.com/3d-models/e65e0fef4e0743868c8d5bff36d61116 — CC BY 4.0 (its baked clip is not used)
- **claudia.json**: "Claudia Rigged 002 - 3D Rigged Business Women" by Renderpeople,
  https://sketchfab.com/3d-models/c659bd0accab47c6bbe390cf822a2b92 — CC BY 4.0
- **sophia.json**: "Sophia Animated 003 - Animated 3D Woman" by Renderpeople,
  https://sketchfab.com/3d-models/dc448c3be0e74f96a55fb475a13433cf — CC BY 4.0 (its baked clip is not used)

Each head has been cut from the packed scan, repositioned and scaled.
The game adds jaw motion, eyelids, hair tint and beard coverage and reuses
the UVs, albedo and normals in the adjacent npc folder.

The hands are adapted from the MakeHuman system assets by Data Collection
AB and the MakeHuman team, CC0 1.0. See [body credits and source links](../npc2/CREDITS.md).
The left hand has been separated from the body, reoriented, posed and
mirrored for the right hand. The close version adds subdivision and
smooth normals for both the rest and grip shapes.

The [Poly Haven credits](../props/CREDITS.md) also cover the carried scans.

## Painted portraits and mantles

The twelve original paintings in `portraits.webp` were generated for this game with OpenAI image generation. Their colours are applied to the portraits in the shader. The underlying scans, including the hair and ears, retain their original credits above.

The shoulder mantle is a Blender cloth simulation of a new flat pattern on the game's tunic and sleeves. The original beard clusters, raised hoods and headscarves have been retired from the resident renderer.

## Neck and shoulders

[MakeHuman hm08 base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) by Data Collection AB, Joel Palmius and Jonas Hauquier. The five head scans above retain their CC BY 4.0 licences. Each now has an adapted MakeHuman neck, blended surface normals and three-joint skinning.

`tools/people/hm08-neck.json` contains eight consecutive loops from the body group of the OBJ. For reproducibility the original file SHA-256 was `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`. Start each loop on the centre line at zero-based vertex 791, 797, 803, 809, 815, 1522, 1524 and 1526 respectively. Follow the quad edge toward positive X and continue across each four-way junction for 42 points. Coordinates are in millimetres relative to crown height, rounded to 0.01 mm. The runtime has no dependency on the original OBJ.
