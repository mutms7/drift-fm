# Drift FM · Sound Islands

[**Explore the islands**](https://drift-fm-ten.vercel.app/)

Five little worlds on a radio dial. Follow the jetty to a lighthouse at sunset, glide between hot air balloons, or watch the northern lights from a mountain shrine. Press **Play** whenever you want the soundscape to start. You can explore in silence, too.

[![Afterglow, a striped lighthouse on a pine-covered island with the sunset reflected in the water](preview.png)](https://drift-fm-ten.vercel.app/)

## On the dial

| MHz | Station | Listen for | Try this |
| --- | --- | --- | --- |
| 88.4 | Daybreak | Birds and a meadow breeze | Catch the wind to speed up the mill and lift the balloons |
| 92.6 | Evergreen | Rain falling through pines | Clear the rain over the cedar lodge |
| 96.8 | Afterglow | Swells breaking on the coast | Light the rotating beacon |
| 101.0 | Blue Hour | Crickets and lapping water | Send the sailboats out across the inlet |
| 105.2 | Orbit | High winds and ice chimes | Wake the aurora above the sky gate |

## Fly around

Choose **Explore island** and then **Next view** to visit three viewpoints at each frequency. Drag to turn, scroll or pinch to move, and use the plus and minus buttons to fly on touchscreens. Select **Radio** to reset the camera.

| Key | Action |
| --- | --- |
| W A S D | Fly forward, left, back, or right |
| Q / E | Descend or climb |
| Arrow keys | Look around |
| 1–5 | Change stations |
| R | Return to the radio |
| Space | Toggle playback when the page has focus |

## Run locally

Open [index.html](index.html) in a modern browser. There is no build step. The scene and sound work offline. Bodoni Moda and Chivo Mono load from Google Fonts when available, with system fonts as a fallback.

## Inside the player

- **Scene** · A small WebGL renderer builds the islands, trees, buildings, birds, and boats from triangles. A mirrored camera pass supplies the water reflections. A second canvas draws rain, floating lights, and lantern glow.
- **Sound** · Each station synthesizes a 32-second stereo buffer from filtered noise and oscillator envelopes. A two-second overlap blends the noise across the seam. Bird calls, droplets, crickets, and chimes wrap across the boundary. Web Audio loops the buffer and fades between stations. There are no recorded tracks, samples, or streaming services.
- **Accessibility** · The page starts silent and respects reduced motion. A Canvas 2D fallback projects the same 3D models on devices without WebGL, with simpler water and sky effects.
- **Customization** · Edit `stations` for the palette and labels, `build` for placement, `visit` for guided views, and `score` for the sound synthesis.

