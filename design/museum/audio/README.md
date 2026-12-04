# Museum sound

The museum's sound is **synthesized in the browser** (Web Audio, `app/audio.js`); no sound files are used yet.
No CC0 recordings could be downloaded when this was built, so there is nothing here to credit.

| Sound | Where | Now | Placeholder for a recording |
| --- | --- | --- | --- |
| Birdsong | outdoors | short synthesized chirps, random pan and timing | `audio/birdsong.mp3` (loop) |
| Light breeze | outdoors | filtered noise, slowly swelling | `audio/breeze.mp3` (loop) |
| Room tone | indoors (rotunda, halls, library) | quiet low noise | `audio/room-tone.mp3` (loop) |
| Footsteps | everywhere | short noise taps: brighter on stone, softer on grass | `audio/step-stone-1.mp3`, `audio/step-grass-1.mp3` |

Outdoors and indoors crossfade at the entrance doors. Sound starts muted and turns on with the first click or tap
(browsers require a gesture); the Sound button turns it off and on.

To use recordings instead: add CC0 files with the names above, list each in `CREDITS.md` here (title, author, source
URL, licence), and switch `app/audio.js` to load them (`fetch` + `decodeAudioData`) in place of the synthesized loops.
The page does not look for these files today, so leaving them out causes no 404s.
