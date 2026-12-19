# Fountain recording

[The spillway loop](../public/assets/audio/falls.mp3) combines three field recordings. The mix approximates a cascade landing in a shallow basin. None of the recordings was made at McKeldin Mall.

## Sources and rights

Each artist's Freesound page identifies the recording as [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The project uses the public high-quality MP3 files linked from those pages. All three inputs are stereo at 48 kHz. The app serves only the finished local mix.

| Artist and original recording | Contribution | Audio used |
| --- | --- | --- |
| Brikaro, [Waterfall_Small](https://freesound.org/people/Brikaro/sounds/855677/) | A small fall landing on rock, recorded with a Zoom H1 Essential. This gives the spillway its steady splash. | [Freesound 855677](https://cdn.freesound.org/previews/855/855677_16235608-hq.mp3), 29.00–49.70 s |
| Tom_Kaszuba, [Waterfall medium size.](https://freesound.org/people/Tom_Kaszuba/sounds/660254/) | A waterfall flowing into a river, recorded with a Sony PCM-D100. The low frequencies add weight below the splash. | [Freesound 660254](https://cdn.freesound.org/previews/660/660254_11673893-hq.mp3), 9.00–29.45 s |
| Nox_Sound, [Ambiance_Fountain_Small_Loop_Stereo.wav](https://freesound.org/people/Nox_Sound/sounds/676173/) | Close fountain droplets recorded with a Zoom H5. The two channels provide separate variations. | [Freesound 676173](https://cdn.freesound.org/previews/676/676173_9250976-hq.mp3), left 0.05–9.60 s and right 0.39–9.44 s |

## Processing

The two waterfall recordings were each folded to mono and joined with equal-power crossfades of 1.50 and 1.25 seconds respectively. The fountain channels play in sequence at 92.7% and 87.9% of their original speeds with 0.70-second overlaps. The mix rolls off sub-bass, favors the lower part of the river recording and softens high-frequency hiss. After matching RMS levels, the relative gains are 0.68 for rock, 0.46 for river and 0.58 for droplets. Mild soft limiting controls peaks. The loop point falls near a low-slope zero crossing.

The resulting mono file lets Web Audio position each spillway independently. It is 19.2 seconds long at 48 kHz and 192 kb/s, encoded with LAME through FFmpeg. It occupies 462,154 bytes. The decoded RMS level is −19.2 dBFS and the peak is −3.8 dBFS. I reviewed the chosen sections and the complete mix by ear and heard no intelligible voices or music.

## Loop check

In headless Chromium and WebKit, the check decoded the MP3 with `OfflineAudioContext` at 48 and 44.1 kHz and rendered across the loop point. Chromium returned 19.2 seconds within one sample. WebKit returned 19.224 seconds, including 12 ms of encoder padding on each side. Comparing the waveforms confirmed a 576-sample delay at 48 kHz. Skip half of any excess duration at each end and choose each source's initial offset within the playable interval.

At 48 kHz, the 192 samples centered on the corrected loop point had RMS 0.117 in both engines, close to the whole clip's 0.109. The absolute change across the join measured 0.004 against a typical adjacent-sample RMS difference of 0.035. At 44.1 kHz, RMS around the join was 0.114 in both engines.
