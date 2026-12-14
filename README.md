# Paperwake

[**Play Paperwake**](https://drift-fm-ten.vercel.app/)

Fly a paper glider through twelve rings in one lap. Hit eight to bring the island to life. Power all five islands to unlock the aurora wings.

## Choose a flight

Select **Voyage** next to Start flight to change modes.

- **Voyage** saves medals and scores across the five islands. Your original Signal Run records carry over on the same browser and domain.
- **Daily** generates a shared route each UTC day. Finish a flight on consecutive days to build a streak. You can retry freely.
- **Gale** mirrors the course and adds smaller moving rings.
- **Endless** gives you three lives. Miss a ring to lose a life. Clear a full lap without missing to recover one. Each lap brings a new layout and tighter turns.

The Hangar contains eleven wing designs. The Logbook tracks records, milestones and a 15-stop sightseeing passport. Select a passport entry to visit its next viewpoint, then use the camera to download a PNG postcard.

The teal ghost on your aiming guide shows where you were at the same moment in your best scoring run. Ghosts are available after a scored flight in every mode except Endless. The Logbook also lets you adjust drag sensitivity, hide the guide or ghost, and reduce motion. Results can be copied as a flight card. All progress is local to this browser.

## How to play

Choose a course and select **Start flight**. The glider moves forward automatically. Steer the white dot into the gold ring on the aiming guide. You can drag anywhere on the open sky, including on a phone.

| Control | In a race |
| --- | --- |
| WASD, arrow keys, or drag | Move left, right, up, and down |
| Hold Space or Boost | Accelerate and charge a double score |
| R | Restart the current flight |
| Esc or P | Pause or resume |

Each ring is worth 100 points. Fly through the inner 40% of its radius for 160. Consecutive hits add 20 points per ring up to a 100-point bonus. A miss resets your streak. Boost for at least 55% of the distance to a ring to double its entire score. A perfect boosted lap earns 5,640 points.

Eight hits win bronze, ten win silver, and twelve win gold. Your highest score and best medal on each course are saved separately in this browser.

## The five courses

| Course | Landmark reward | Optional ambience |
| --- | --- | --- |
| 01 · Afterglow | Light the lighthouse beacon | Coastal surf |
| 02 · Daybreak | Spin the windmill and lift the balloons | Dawn chorus |
| 03 · Evergreen | Clear the rain at the lodge | Rain on pines |
| 04 · Blue Hour | Send the sailboats out to sea | Crickets and water |
| 05 · Orbit | Wake the northern lights | Mountain wind and chimes |

## Free flight

For a slower trip, select **Free flight**. Visit three viewpoints per island or explore with WASD, Q/E to change altitude, and the arrow keys to look around. Drag, scroll, or pinch on the scene to navigate. R returns to the menu. The radio dial and 1–5 keys tune the original five frequencies. The player starts silent. Use the play button to turn on the nature loops before a flight.

[![The original Afterglow island in Paperwake](preview.png)](https://drift-fm-ten.vercel.app/)

## Run locally

Open [index.html](index.html) in a modern browser. No build or server is required. The models and sounds work offline. Bodoni Moda and Chivo Mono load from Google Fonts when available.

- The game runs in vanilla JavaScript, using substeps for flight and scoring. Each course has its own ring layout, speed, and target size.
- WebGL draws procedural low-poly scenery and a mirrored water pass. A Canvas 2D fallback projects the models if WebGL is unavailable.
- Web Audio synthesizes five looping stereo soundscapes. No recorded tracks or streaming services are required.

