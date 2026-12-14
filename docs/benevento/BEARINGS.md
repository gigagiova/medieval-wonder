# Checking structural support

From the project root, run the focused checks after changing landmarks, damaged roofs or wall placement.

```sh
node tools/holes/bearings.mjs --test
node --import tsx tools/check-landmark-bearings.ts
node --import tsx tools/check-ruin-bearings.ts
node --import tsx tools/check-ruin-bearings.ts --mid
```

The landmark check intersects the Forum beam with both surviving columns and verifies that the Santi Quaranta brick courses share one horizontal datum. The roof check samples each ruined residential roof at up to 75 mm intervals, finds wall contacts within 50 mm on its own plot and measures the projection along its ridge. It fails at 1.5 m. Use `--report` to measure an earlier build without enforcing that limit.

## Whole scene

The scanner reuses the surface exporter and C++17 diagnostics. Install the project dependencies and use a Python environment with NumPy, Embreex 4 and Pillow. Allow about 2 GB of free disk per export. Run each build in a fresh directory. Add `--mid` for the middle distance town geometry.

```sh
bash tools/holes/audit-bearings.sh tools/.cache/before
# After edits, make the second export and compare.
bash tools/holes/audit-bearings.sh tools/.cache/after
python3 tools/holes/bearing-report.py tools/.cache/before tools/.cache/after
```

Open `before/bearings.html` in the output tree. Filter by material and priority. Each shot aims at the free end. Check that the camera is reachable and above the real floor. A diagnostic camera can see the underside of a buried wall. Add optional notes in `bearing-notes.json` as a JSON object keyed by original face number, then rerun the report. A comparison matches the same material within 0.5 m of the old tip. A missing match can mean the tip moved. Inspect the new build too.

To scan an existing export without the cameras, run `node tools/holes/bearings.mjs DIRECTORY`. It writes `bearings.json`. Regenerate the views if the face order changes. The companion `islands.csv` lists disconnected triangles by component.

## Interpretation

* Sample the displaced geometry every 125 mm. Group shallow masonry and timber undersides by height and material family. Keep separate storeys, exclude ground contact and skip patches below 0.29 m².
* Measure how far each patch extends beyond its perimeter supports in 48 directions. Check nearby steep faces for narrow supports. The reported projection is the full span if no contact was found. Two supported ends can carry an opening. A long one-sided extension is more suspicious. A clearance of 30 m includes missing ground samples.
* Report projections of 1.35 m or more. High priority requires a broad, relatively level end with clearance, an unsupported projected centroid or no contact, and at least 1.8 m of masonry or 2.5 m of timber. Medium priority starts at 1.65 m with an end broader than 18 cm. Review repeated generators together.
* This estimates visible support. It cannot calculate stresses, hidden anchors, mortar strength or the mass of the structure above. It can miss narrow objects and may flag legitimate spans, embedded surfaces and complete roofs. The scan covers exported architecture and terrain. Dynamic actors, vegetation and separately loaded props are outside its scope.
