# Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/TejashPrakash/spot-the-difference-1215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/TejashPrakash/spot-the-difference-1215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Spot the Difference is a browser game: two procedurally drawn scenes sit side by side,
and the changes hiding in the right-hand scene must be clicked in either picture.
Three scored rounds — Harbor Market (5 differences), Garden Festival (7) and
Night Workshop (9) — with 90 seconds per scene, −3 seconds for a wrong click,
and 3 hints per round that ring a hiding spot for a small score cost.
All sound is synthesized live with WebAudio (no audio assets, no network).
Scenes and differences are generated from fixed seeds, so every round is fair
and exactly reproducible.

## Run

```
node serve.ts
```

Then open http://127.0.0.1:8099 in a browser.

```
node main.ts
```

builds the output folder (honouring `MAKEFUN_OUTPUT_DIR`, default `/output`) and writes `dossier.json` last.
