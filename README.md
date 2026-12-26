# Wordless Standoff: Robot Vacuum vs. One Stubborn Sock

[![make.fun](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![rank](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/mohamad824/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a-v2/rank.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![reward](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/mohamad824/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a-v2/reward.svg)](https://make.fun/bounty/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)

A wordless visual comedy image: a round robot vacuum locked in a dramatic high-noon western standoff with one lone stubborn sock on a living-room rug. The vacuum's lidar turret sits like a cowboy hat, its side-brush bristles are raised like a gunslinger's hand over a holster, and angry eyes narrow from its top panel. The sock stands defiant on its heel with a curled toe, a nervous sweat drop, and loose yarn ends akimbo. Dust puffs and a tumbleweed of lint roll between them across the rug's centre line, with long noon shadows facing off under a sunbeam spotlight. No text, letters, captions, or HUD — the picture tells the joke alone.

Procedurally generated in plain TypeScript (Node 22, no external packages, no network) with a hand-written PNG encoder. Output is a deterministic, fully opaque 1024x1024 PNG.

## How to run

```bash
node main.ts
```

Creates `/output` if needed and writes `/output/entry.png` (1024x1024 square PNG, at most 1 MiB). Repeated runs produce byte-identical output.
