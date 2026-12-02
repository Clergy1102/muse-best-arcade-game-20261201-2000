# muse-best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Clergy1102/muse-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Clergy1102/muse-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

EMBERFALL — ride the night wind as a little ember bird: catch golden sparks, chain combos, dodge the grey shards, and survive the rising waves. A complete arcade game in plain static files, no network, no libraries.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play with the mouse or the arrow keys / WASD. Space starts and restarts, P pauses, M mutes.

## How it is built

- `game/index.html` + `game/src/*.js` — the game itself: a fixed-step world (`world.js`), a canvas renderer (`render.js`), synthesised WebAudio effects (`audio.js`), keyboard and mouse input (`input.js`), and a screenshot autopilot (`shots.js`) that plays the real rules forward so every screenshot is a true frame of the game.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code: mid-game (cover), title screen, a new wave, and game over.

---

<sub>Entered on [make.fun](https://make.fun/?ref=golden-pika-73&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
