# Sigilfall

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/dankurniaone/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/dankurniaone/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A card duel against five rivals, built for the make.fun best card game bounty. Your rival always shows its next move first: the kind, the sigil and the number. You spend energy on cards to answer it.

Four houses sit on the wheel. Tide douses Ember, Ember burns Thorn, Thorn snags Gale, Gale scatters Tide. A strike from the house that beats the rival's intent deals 3 extra. Playing one house twice in a turn adds 2 power to the second card, and three in a row draws a card. Guards soak strikes, mends patch you up, tricks weaken the rival or dig for answers.

Life carries from duel to duel, with a small mend after each win. Fell all five rivals and the table is yours.

## Play it

```
node serve.ts
```

Then open http://localhost:8080. Click a card to play it, or use keys 1 to 7. Arrow keys move the focus, Enter plays, Space ends the turn. M mutes, R restarts.

Add `?seed=20` to the address for the same shuffle every time. The screenshot states live at `?shot=table&seed=20`, `?shot=title&seed=20`, `?shot=win&seed=20` and `?shot=loss&seed=20`. Each one is reached by playing the real rules, the loss included.

## Layout

The game is plain files under `game/`, no build step and no network calls. Rules sit in `game/src/duel-state.js`, the rival's choices in `game/src/opponent-ai.js`, the card pool in `game/src/cards.js`. Drawing, input and sound each get their own file. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output folder and writes the dossier.
