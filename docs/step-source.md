# Footstep recordings

[steps.wav](../public/assets/audio/steps.wav) contains twelve separate footfalls. Fission9 recorded both sets on June 6, 2020, and published them on Freesound under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Slots | Offset in seconds | Original recording |
| --- | --- | --- |
| 0–5 | 0.0–2.5 | [Hiking Boot Footsteps on Stone](https://freesound.org/people/Fission9/sounds/521590/) |
| 6–11 | 3.0–5.5 | [Hiking Boot Footsteps on Grass](https://freesound.org/people/Fission9/sounds/521587/) |

The grass recording layers boot impacts with the sound of moving grass. These are illustrative recordings for the simulator, recorded independently of the campus.

Each slot lasts 0.5 seconds, starting at the slot number divided by two. The source audio came from the [stone](https://cdn.freesound.org/previews/521/521590_9395330-hq.mp3) and [grass](https://cdn.freesound.org/previews/521/521587_9395330-hq.mp3) high-quality previews linked by Freesound. Processing removed low rumble, trimmed each sound with about 5 ms of lead time, softened the edges and partially matched levels without flattening individual impacts. The result is a 6-second mono PCM WAV at 32 kHz and 16 bits. Each slot begins and ends at silence.

## Indoor playback

The simulator filters stone impacts for hard floors, tile and carpet. It uses the modeled room finish and the entrance mat footprint under each walker. A student crossing tile can sound brighter than the listener walking on the other side of a carpeted doorway. Reflections and ventilation follow the listener's room. These acoustic settings are estimates.

The outdoor sound uses the same eye elevation as the view through the windows. Opening a door changes the outdoor mix on its own floor. Run `node --test tests/audio.mjs tests/audioZones.test.mjs` to compare isolated audio levels and check modeled room types and mats.
