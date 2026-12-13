# Drift FM

[**Listen to Drift FM**](https://drift-fm-ten.vercel.app/)

A radio that composes ambient music as you listen. Tune to one of five stations to change the harmony, tempo, and landscape. Come back to the same frequency and the mountains will look familiar, but the melody will be different.

[![Afterglow at 96.8 MHz, with a fire lookout above a forest at sunset](preview.png)](https://drift-fm-ten.vercel.app/)

## On the dial

| Frequency | Station | Sound |
| --- | --- | --- |
| 88.4 MHz | Daybreak | Glass bells and morning mist |
| 92.6 MHz | Evergreen | Soft strings and forest rain |
| 96.8 MHz | Afterglow | Warm keys and distant waves |
| 101.0 MHz | Blue Hour | Electric piano and slow tides |
| 105.2 MHz | Orbit | Drifting synths and stardust |

## Listen offline

Download [index.html](index.html), open it in a modern browser, and press **Play**. The entire player runs in that one file, with no packages, server, or audio downloads.

- Click a frequency or use the left and right arrow keys to change stations.
- Press Space to play or pause when the page has focus.
- Use the speaker button to mute and the slider to adjust volume.

## How it works

The Web Audio API layers a bass note, sustained chords, and randomized notes from the current chord. Each station has its own root note and tempo. A delay adds echoes, and filtered noise creates the background texture.

Canvas 2D draws the sky, ridgelines, trees, and lookout from a station-specific seed. A second canvas animates birds, rain, or stars. The animation respects your system’s reduced motion setting.

To experiment, edit the `channels` array in [index.html](index.html). Each entry holds the frequency, name, description, color palette, MIDI root note, and tempo in beats per minute. Refresh the page to hear your changes.
