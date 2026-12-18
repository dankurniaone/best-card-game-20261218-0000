# Sigilfall

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/dankurniaone/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/dankurniaone/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A card duel against five rivals, built for the make.fun best card game bounty. Your rival always shows its next move first: the kind, the sigil and the number. You spend energy on cards to answer it. Each rival also has a trait that bends one rule in the open, from Pell leaving Burn on you to Vex copying the last sigil you played.

Four houses sit on the wheel. Tide douses Ember, Ember burns Thorn, Thorn snags Gale, Gale scatters Tide. A strike from the house that beats the rival's intent deals 3 extra. Playing one house twice in a turn adds 2 power to the second card, and three in a row draws a card.

Warden cards summon creatures into the lane between you and the rival. A warden stays on the table and strikes at the end of its owner's turn, hitting the front enemy warden first and the duelist behind it only when the lane is clear. Your strike cards aim at the rival or at its front warden, so every turn asks whether to race the rival down or clear the lane first. Rivals summon through their intent banner, with the beast and its numbers shown a turn ahead.

Status stacks tick over turns and show as chips on both portraits. Burn hurts each turn through guard, Regen mends, Weaken shaves the shown intent, and Thorns bites whoever strikes its owner. Pyre Choir and Riptide Verdict hit harder for every Burn or Weaken stack already on the rival, so the setup turn pays off on the cash-in turn.

Fell a rival and the table offers a draft: pick 1 of 3 rewards, a rare or legendary card for your deck or a relic that bends a rule for the rest of the run. Life carries from duel to duel, with a small mend after each win. Fell all five rivals and the table is yours.

## Play it

```
node serve.ts
```

Then open http://localhost:8080. Click a card to play it, or use keys 1 to 7. Arrow keys move the focus, Enter plays, Space ends the turn. Click the rival warden lane or press T to aim your strikes at its front warden. On the victory screen, click a reward or press 1 to 3 to draft it. M mutes, R restarts.

Add `?seed=126` to the address for the same shuffle every time. The screenshot states live at `?shot=table&seed=126`, `?shot=title&seed=126`, `?shot=win&seed=58` and `?shot=loss&seed=126`. Each one is reached by playing the real rules: the table shot is mid-duel against the third rival after two drafts, with wardens in both lanes, the win shot stops on the draft offer, and the loss is a full run that fell short.

## Layout

The game is plain files under `game/`, no build step and no network calls. Rules sit in `game/src/duel-state.js`, the warden lane in `game/src/wardens.js`, status stacks in `game/src/status-effects.js`, the draft and relics in `game/src/draft.js`, the rival's choices in `game/src/opponent-ai.js`, and the card pool in `game/src/cards.js`. Card scenes are drawn in `game/src/card-art.js`, table motion in `game/src/fx.js`, and drawing, input and sound each get their own file. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output folder and writes the dossier.
