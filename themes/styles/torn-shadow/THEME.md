# Torn Shadow

## In one line
Black paper silhouettes with big white eyes on one flat orange, with torn edges that change a few times a second. Stories without words, drawn in code.

## The rule that makes it work
The eyes do all the acting. There is no mouth, no colour and no line inside a body, so the viewer reads two things: the outline and the eyes. Every pose must be clear as a solid black shape, and every feeling must be clear from the lids.

The second rule is the joints. Arms and legs are two bones with a real elbow and knee, and the feet stay where they land. Limbs that bend like rubber or feet that slide make the figure look broken at once, because nothing else is there to look at.

## Look
| Thing | Value |
|---|---|
| Ground | one flat orange `#FF9934`. No gradients, no shading, no glow |
| Bodies | pure black `#000000`. Parts that touch become one shape |
| Eyes | white `#FFFFFF`, large and close together. Half-closed lids for tired, tilted in for angry, tilted out for worried, two arcs for happy |
| City | a darker orange `#E2701F` skyline, far behind and low in the frame |
| Moon | pale `#FFCC6D`, one circle behind the characters. Use it for the shots that matter |
| White | eyes, rain, splashes, one exclamation mark, a feather, a heart. Nothing else |
| Edges | torn by a few pixels. The tear changes every 3 frames, like photographed paper |
| Speed | 24 pictures a second |

To use another colour, change `sky` and make `city` the same colour, but darker. Keep the bodies black and the eyes white.

## Shape of a story
The sample film is 90 seconds with 20 shots and no words. Each shot carries one change.

| Second | What happens | Job |
|---|---|---|
| 0 to 3.5 | a man walks at us in the rain and hears a cry | hook: who is he, what was that |
| 3.5 to 14.5 | he finds a wet kitten and gives it his hat | the kind act |
| 14.5 to 24 | the hat follows him home, then jumps on his head | the friendship |
| 24 to 30 | a crow steals the hat | the problem, out of nowhere |
| 30 to 56.5 | street, fence, crates, rooftops. They lose her | the chase, a new obstacle every few seconds |
| 56.5 to 70 | the hat is a roof for her chicks | the turn |
| 70 to 80.5 | the kitten gives it up | the choice |
| 80.5 to 90 | wet again, then an umbrella from above. A circle closes | the reward |

For another story keep the shape: a want, a loss, a chase, a reason, a choice. Show the reason late.

## Acting
- Look first, then move. The eyes go to the thing about 0.15 s before the head or body follows.
- Hold still after a big move. Half a second with only a blink gives the viewer time to read it.
- Land with weight: knees bend, the coat follows late, a small splash.
- Blink on a turn or a change of mind, not at random.
- Close-ups for feeling, wide shots for action. Do not do both in one shot.

## Sound
- No voice and no music in the sample. Rain is the bed. It drops almost to nothing when something important happens.
- Every step, wingbeat and landing has its own sound, placed on the frame where it touches.
- The effects are made by [sound.py](../../../starters/under-one-hat/python/sound.py), with no recordings. For your own film, edit the cue times in that file, or use the sounds in `sfx/synth/`.
- It also works under a voiceover. Keep the top third free for captions and lower the rain.

## Ready pieces
All are 9:16, with a `CONFIG` at the top.

| Shot | Animation |
|---|---|
| Eyes open in the dark, then the light comes | `ts-eyes-in-the-dark` |
| He walks home, the kitten follows | `ts-walk-in-the-rain` |
| A crow takes the hat | `ts-hat-snatched` |
| Both run after her and jump a crate | `ts-street-chase` |
| One face, five feelings | `ts-face-reactions` |
| Three friends, one umbrella, a closing circle | `ts-one-umbrella-ending` |

## Make your own
1. For the whole film, copy `starters/under-one-hat` and change `CONFIG`, or edit a scene in `story.js`.
2. For a new story, load `torn-shadow.js` and write one function that draws the picture at time `t`:

```html
<style>body { margin: 0; }</style>
<div id="stage" data-composition-id="my-shot" data-start="0" data-duration="4" data-width="1080" data-height="1920"></div>
<script src="assets/vendor/gsap.min.js"></script>
<script src="themes/styles/torn-shadow/torn-shadow.js"></script>
<script>
  const kit = TornShadow.mount(document.getElementById("stage"), { rain: 0.6 });
  const { clear, rain, street, man, walking, H } = kit;
  const tl = gsap.timeline({ paused: true });
  TornShadow.play(kit, tl, 4, (t) => {
    clear();
    rain(t, 40);
    street(t, H - 150);
    man(250, H - 150, 1.2, 1, { ...walking(t / 1.05), face: { look: [16, 0], hat_at: [0, -37, 1, 0] } });
  });
  window.__timelines = { "my-shot": tl };
</script>
```

3. The list of characters, poses and face words is at the top of `torn-shadow.js`. Mix two poses with `blend(a, b, 0..1)` to move between them.
4. For a new character, draw it with `limb`, `shape` and `oval`, then add `eyes`. Check it at small size. If you cannot tell what it is doing, change the pose, not the detail.
5. Match ground speed to the walk. A full `walking` cycle at size 1 covers about 114 units, so move the street by that much per cycle.

## Do not
- Add mouths, grey shading, outlines or texture inside the bodies.
- Let two black bodies overlap when the viewer needs to tell them apart.
- Put black text on the black street, or cover the eyes with a caption.
- Use a second accent colour.

## About the preview
The preview plays the sample film, Under One Hat. The characters and the story are made up. Everything on screen and every sound comes from code. A Python version that renders the same film is in `starters/under-one-hat/python`.
