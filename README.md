# OSS

![The title over a board of tatami and cedar, with two pixel samurai facing each other](media/card.png)

Samurai chess in pixel art, an ode to
[Battle Chess](https://en.wikipedia.org/wiki/Battle_Chess) (Interplay, 1988).
Full chess in the browser, and every capture is a duel. Both sides bow first.

*Oss* is the short word said with a bow in many Japanese martial arts schools.

![A samurai cuts a foot soldier, a monk finds out a princess is a fox, a castle lands on somebody](media/play.gif)

## The game

- **Thirty duels**, one for each pairing of attacker and victim, each with its own
  story. A click, or Enter, skips the one that is playing.
- **All the rules**: castling, en passant, promotion, stalemate, repetition, the
  fifty moves and too few pieces.
- **Five opponents**: Farmer, Ashigaru, Ronin, Samurai and Shogun.
- **You** can be Red, Blue, both, or nobody, and watch the computer play itself.
- Take back, duels on or off, sound on or off. The game is saved between visits.

| Piece | Who it is |
| --- | --- |
| Pawn | an ashigaru, a foot soldier with a spear |
| Knight | a samurai with a red mask and a horse on his banner |
| Bishop | a warrior monk with a naginata |
| Rook | a castle, which grows arms and legs when it has to walk |
| Queen | a princess with a fan |
| King | the shogun |

## Install it

OSS is an app: install it from the browser menu ("Install", or "Add to Home Screen" on a phone) and it opens in its own window, also without internet. `sw.js` lists the files it keeps; it is generated, and needs a rebuild when a file is added, renamed or removed.

## Run it locally

No build and no dependencies, only a static server:

```bash
python3 -m http.server 9443
```

Then open http://localhost:9443.

## How it is made

There are no image or sound files in the game. The heads are placed by hand, dot
by dot, as text; the bodies are posed and drawn again sixteen times a second in a
few flat tones, with a black outline and dots between the tones. The sound is made
in the browser.

A duel is two lists of postures with times, one for each side, and a list of cues.

| File | What it holds |
| --- | --- |
| `src/rules.js` | chess |
| `src/brain.js`, `src/worker.js` | the opponent, thinking off to the side |
| `src/duels.js` | the thirty stories |
| `src/cast.js`, `src/heads.js` | the bodies, and the heads as text |
| `src/paint.js` | the pixel painter |
| `src/board.js` | the board, the mountain and the sun |
| `src/stage.js` | walking, bowing, fighting |
| `src/audio.js` | the sounds |
| `src/main.js` | the menu, the controls and time |

## Tests

```bash
npm test
```

About a minute. It counts moves in known positions against the published numbers,
checks the special rules, plays each opponent against the one below, and runs all
thirty duels to the end. `test/duels.html` lays a duel out frame by frame.

## Names and marks

A tribute, not a recreation: the code, pictures, stories and sounds are original,
and it is not affiliated with Interplay or the owners of Battle Chess. The font,
PRECINCT, comes from COLD CASE under the SIL Open Font License (`fonts/OFL.txt`),
and so does MARQUEE, used for the title on the picture above.
