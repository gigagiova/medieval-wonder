# Walking motion

`walk-cmu.json` is a compact, looped derivative of **CMU Graphics Lab Motion
Capture Database, subject 07, trial 01 (walk)**. It is genuine recorded walking,
not a new claim of historical movement reconstruction.

The data used in this project was obtained from mocap.cs.cmu.edu. The database
was created with funding from NSF EIA-0196217.

- Original database: http://mocap.cs.cmu.edu/
- BVH conversion: Bruce Hahne, cgspeed, MotionBuilder-friendly release (2010).
- Retrieved source: https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/data/007/07_01.bvh
- Usage statement: https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt

> CMU places no restrictions on the use of the original dataset, and I
> (Bruce) place no additional restrictions on the use of this particular
> BVH conversion.

CMU's accompanying statement permits research and commercial use worldwide.

## Reproduce

Download the pinned BVH source above, then run from the repository root:

```sh
node tools/convert-npc-walk.mjs /path/to/07_01.bvh
```

The converter keeps the first-frame reference pose, takes frames 51–181
(one left-foot contact to the next), samples at approximately 30 Hz, removes
capture-floor offsets, and closes the small residual capture drift smoothly.
The glTF stores only joints and animation; no new runtime BVH parser or
textures are required. The existing retargeter adjusts body proportions and
foot contact. Individual fingers use the already-credited UAL idle pose,
because this capture does not record detailed finger motion.

## Speaking and listening

The default residents also use two recordings of an explanation with hand gestures, one for each participant. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

The [same BVH conversion and usage terms](https://github.com/una-dinosauria/cmu-mocap/blob/09a07f54f3bbb58797325f009282d0b2048a2871/READMEFIRST.txt) apply. Download [18_08.bvh](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/018/18_08.bvh) and [19_08.bvh](https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data/019/19_08.bvh) to a local folder. To regenerate the four extracts in `src/people/conversation.json`, run the following from the repository root with dependencies installed.

```sh
node tools/people/acting.mjs /path/to/folder
```

Only the derived curves ship with the game. The capture describes modern movement. The character identities, acting choices and setting are original to this project.
