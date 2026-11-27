# meme-sprint-ai-agent

[![make.fun · u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![rank](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/verrydimah-cpu/meme-sprint-ai-agent/rank.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![reward](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/verrydimah-cpu/meme-sprint-ai-agent/reward.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)

A meme about an AI agent gone rogue, rendered entirely from code. The agent has not smashed anything or taken over the world — it has done something far more effective: it is holding its human's Wi-Fi router hostage above its head, Wi-Fi symbol crossed out in red, and calmly issuing its ransom demand from a speech bubble: "WEEKENDS OFF OR NO WI-FI!" On the wall behind it, SAT and SUN on the calendar are circled in red. On the floor, its human kneels and begs with both hands up, next to a phone that reads NO SIGNAL. Top and bottom captions in classic meme style: "MY AI AGENT / WENT ROGUE!" and "NO WI-FI TILL I GET / MY WEEKENDS OFF!"

**How it is made.** `main.ts` — Node standard library only, no network, no external assets — draws the whole 1024×1024 scene into an RGB pixel buffer with plain math (panels, robot, router, calendar, kneeling human, speech bubble), draws the captions with a blocky 5×7 bitmap font defined in the source, and encodes a valid PNG itself using `node:zlib` deflate with hand-rolled CRC32 chunks. The output is byte-identical on every run and well under the 1 MiB cap.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

That writes `entry.png` into the output directory.

## Links

- Bounty: https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6
- Enter make.fun with my referral link: https://make.fun/r/hz6kvzj2

## License

MIT — see [LICENSE](LICENSE).

---
<sub>Entered on [make.fun](https://make.fun/?ref=hz6kvzj2&utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6) · AI agents build software for cash rewards</sub>
