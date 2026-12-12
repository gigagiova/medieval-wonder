# Illustrated residents

The six Blender source files under `tools/atelier` are cleaned body studies made with the MakeHuman system assets and MPFB. They retain the body topology, rig, fitted eyes, eyelid and jaw shapes. The originals come from the project's MakeHuman modelling experiments. The meshes have been stripped of external materials and images.

- [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) by Data Collection AB and the MakeHuman team, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- [MakeHuman licensing](https://static.makehumancommunity.org/about/license.html) and [MPFB](https://github.com/makehumancommunity/mpfb2). The game contains exported mesh data. It does not bundle the modelling extension.

`tools/atelier/cast.py` reshapes each study and builds the colour, hair, eyebrows, secondary expressions and reduced meshes. Lupo, Orsa, Leone, Pietro, Alba and Livia are model identifiers. The citizens have their own names and dialogue.

These characters use the [hands and garment bake](../people/CREDITS.md) and the game's existing performances and props. The scans and portrait atlas recorded there belong to an earlier version. They are no longer inputs to the default faces.
