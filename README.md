# best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/somempark/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/somempark/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash — a two-player fighting game in a sunset arena. KIRA, the Ember Duelist, against BRAM, the Storm Brawler: best of 3 rounds, 60 seconds each, health and meter bars, three moves with distinct reach, blocking, jumping with a dive kick, hitstop, hit sparks, projectile clash, and a VS CPU mode. Vanilla JS and canvas, no libraries, no network requests, synthesized WebAudio sound.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or open `game/index.html` directly from disk (ES modules need http(s), so the server is the reliable way).

## Controls

| | Move | Jump | Block | Jab | Kick | Special |
|---|---|---|---|---|---|---|
| Player 1 (KIRA) | A / D | W | S | F | G | H |
| Player 2 (BRAM) | ← / → | ↑ | ↓ | J | K | L |

Enter starts, 1 picks 2 Players, 2 picks VS CPU, Esc pauses. Click the on-screen buttons for the same choices. The special (Emberbolt) needs a full meter bar: land hits to charge it, then fire a full-screen fireball. Blocking still takes 1 chip damage from a melee hit and 2 from a fireball — and two fireballs meeting mid-air cancel each other out.

## How it is built

`game/src/` holds one job per file: `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + mouse), `audio.js` (synthesized SFX), `fighters.js` (fighter state machine + CPU brain), `world.js` (rounds, timer, hit resolution, projectiles), `render.js` (canvas drawing), `shots.js` (deterministic screenshot scenes), `main.js` (boot + fixed-step loop). `main.ts` hands the game in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with make.fun's vendored library. `shots.json` lists the four screenshot scenes (`?shot=title|fight|special|win`).
