# Audio credits

The walkthrough uses **no audio files**. Every sound is generated in the page with the Web Audio API (see the
`SOUND` section of `index.html`):

| Sound | How it is made |
| --- | --- |
| Room tone | Looping brown noise through a low-pass filter, set for each space |
| Reverb | Convolution with impulse responses generated from decaying noise: long (rotunda, vestibule), medium (halls), short (Hall 3, library, courtyard), open (outside) |
| Footsteps | A band-passed noise click and a low noise thump per step, tuned for stone, wood, carpet and wet paving (with a high splash) |
| Murmurs | Two band-passed pink-noise voices with slow amplitude wobble |
| Distant door, guard's footsteps | Low noise burst through the reverb; soft panned stone steps |
| Crickets | Short 4.3–4.9 kHz sine pulses written into a looping buffer |
| Traffic, tuk-tuk | Low-passed brown noise with slow swells; a low sawtooth with a fast wobble, louder as the tuk-tuk passes |
| Rain | Pink noise, high-passed outside and muffled indoors |
| Bronze doors | Band-passed noise sweep |

If recorded sounds are added later, put them in this folder and list each file here with its source and licence.
Use only CC0 (public domain) recordings.
