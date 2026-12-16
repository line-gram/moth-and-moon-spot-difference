# moth-and-moon-spot-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/line-gram/moth-and-moon-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/line-gram/moth-and-moon-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Moth & Moon is a spot-the-difference game set in a travelling curiosity shop: six original, code-drawn scenes — a botanist's glasshouse window, a cartographer's desk, a snowy bakery, a puppet theatre, a lighthouse keeper's room and a night-train compartment — each hiding eight differences. Click a difference in either picture before the timer runs out: streaks raise your score, wrong clicks cost five seconds and a heart, hints glimmer around a hidden spot, the blink lens flips the right picture between versions so changes jump out, and a magnifier follows your mouse for the smallest details.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step and no network requests: the game is plain static files under `game/`, every scene is drawn with canvas code, and every sound is synthesized with WebAudio.

## How to play

- Click a difference in the left or right picture; found differences get a green ring and a check on both panels.
- The big Remaining counter and the progress dots show how many are left.
- Three modes (Relaxed 5:00, Classic 3:00, Expert 1:45) change the clock, hearts and hints; finishing early earns a time bonus and up to three stars.
- Hold `B` (or the Blink lens button) to flip the altered picture back and forth — changed spots appear to blink.
- Keys: `1`–`6` choose a scene, `H` hint, `M` magnifier, `P` pause, `R` restart, arrow keys + `Enter` mark without a mouse.

## Layout

- `game/src/scenes.js` — the six scene painters and their difference lists
- `game/src/game.js` — engine: timer, streaks, hints, blink lens, magnifier, keyboard cursor, win/lose flow
- `game/src/audio.js` — WebAudio sound effects, synthesized in code
- `main.ts` — hands the game and screenshots in with a dossier

---

<sub>Entered on [make.fun](https://make.fun/?ref=0dq6epwb&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
