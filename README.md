# Paperwake

[**Play Paperwake**](https://play-paperwake.vercel.app/)

Bank a paper glider between sea stacks, trade altitude for speed, and dodge paper hawks over five island channels. Each route has a code. Give a friend the same conditions by opening **Route** and copying the challenge link.

## First flight

Start with **Afterglow** in **Voyage**. Clear 10 of the 16 gates and keep at least one heart. Aim the white dot into the circle on the guide. The distance bar fills as you approach. Watch for a green rim and **On target** when lined up, or **Adjust** when outside the opening. The score registers as your tail clears the ring.

| Action | Keyboard | Touch or mouse | Standard gamepad |
| --- | --- | --- | --- |
| Bank | A / D or left / right | Drag sideways | Left stick |
| Climb or dive | W / S or up / down | Drag up or down | Left stick |
| Boost | Hold Space | Hold Boost | A |
| Roll | Shift or E | Tap Roll | B |
| Pause or resume | Esc or P | Pause or Resume | Start |
| Restart | R | Pause, then Restart | |

Turn early. The glider carries momentum after you release the controls. Banking costs lift. If the stall warning appears, lower the nose or use boost to regain speed. With no input, the glider sinks at about 1.3 m/s after any upward momentum fades. Tap climb to hold altitude.

- Fly through the center for 160 points. A regular pass earns 100. Chains add 20 per ring up to 100. Boost doubles the score.
- A smaller violet ring offers an alternate line worth double, or quadruple with boost. Either ring counts toward the route.
- Cyan shards restore energy and give 75 points. Four repair a heart. Teal chevrons mark updrafts.
- A diving hawk locks onto your predicted position. Dodge after lock or roll just before impact. Twin hawks move together, leaving a gap between them.
- A roll protects you from red hazards for 0.68 seconds, with 2.25 seconds between rolls. Deflecting a hunter earns 450 points. Keep clear of water and course boundaries even while rolling.

## Modes

| Mode | Challenge |
| --- | --- |
| Voyage | Collect three stars per island by clearing the route, catching all 16 rings and completing the island challenge on a successful run. |
| Gale | Fight crosswinds and catch 13 of 20 moving rings. |
| Daily | A shared 18-ring route changes at midnight UTC. Clear 12. |
| Endless | Reach new sectors with three hearts. A missed ring costs a heart. A flawless sector repairs one. |
| Training | Fly the Voyage layout at lower speed with unlimited lives. Practice does not change records. |

Use the shuffle button for a new route. Select the route code to see a map, enter your own code, or copy a link. A daily link opens the current day's route. After a crash in Voyage, you can practice near the impact once you have passed two gates.

**Hangar** holds 14 wing designs. **Logbook** tracks stars, pilot XP, personal bests, and controls for reduced motion, inverted pitch, steering sensitivity and the aiming guide. The teal ghost on the guide compares your position at the same distance along the route. Ghosts are stored for up to 40 scored routes, excluding Endless.

Progress is local to the browser. The game carries forward compatible unlocks and counters from earlier versions. Old scores are kept separate because the courses and scoring rules changed.

## Development

No build step, account or API keys are required. Serve this directory with `python -m http.server 8000` and open [localhost](http://localhost:8000). Run `node --test flight.test.cjs interface.test.cjs` with Node.js 20 or newer.

- `flight.js` generates seeded routes and runs fixed 120 Hz physics, scoring, enemy behavior and collisions.
- `scenery.js` builds low-poly geometry, renders a mirrored water pass with WebGL and supplies a Canvas fallback.
- `app.js` handles controls, HUD, course previews, records and progression.
- `flight.test.cjs` exercises all five modes, timing, objectives, collision windows and recovery with ordinary control inputs.

All models are generated locally. The interface uses your device’s system font. The game is silent.
