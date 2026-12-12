# Looking through Porta Aurea

The same starting camera in Chromium, widened from 440 × 390 to 740 × 390 during world loading. At 75% adaptive resolution both frames use 555 × 292 pixels. In 7509ace the horizontal field of view was still that of a 440 px window. Now the camera aspect follows the displayed canvas and the render passes match the integer buffer size. The wider field of view reveals the market on the left. The arch geometry is unchanged.

![Before, horizontal stretching after resizing](before.webp)
![After, correct proportions with a wider view of the street](after.webp)

For the regression run `python tools/check-resize.py` against the Vite preview. It covers resizing during load, while viewing the map and during play, a CSS-only resize, pointer lock, repeated turns, release, denial and capture retry. The HUD in the images reflects software rendering in a test container.
