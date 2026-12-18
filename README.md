# Sigilfall

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/dankurniaone/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/dankurniaone/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A card duel run along the Oath Route: five rivals at five stops, from Pell at the Spark Steps to the Fourfold Warden at the Fourfold Gate. The route strip sits on the title screen, in the corner of the table and on every end screen, so you always see who fell, where you stand and who is left.

Your rival shows its next move first: the kind, the sigil and the number. You spend energy on cards to answer it. Four houses sit on the wheel. Tide douses Ember, Ember burns Thorn, Thorn snags Gale, Gale scatters Tide. A strike from the house that beats the rival's intent deals 3 extra. Playing one house twice in a turn adds 2 power to the second card, and three in a row draws a card. Each rival also has a trait that bends one rule in the open, from Pell leaving Burn on you to Vex copying the last sigil you played.

Warden cards summon creatures into the lane between you and the rival. A warden stays on the table and strikes at the end of its owner's turn, hitting the front enemy warden first and the duelist behind it only when the lane is clear. Your strike cards aim at the rival or at its front warden, so every turn asks whether to race the rival down or clear the lane first. Status stacks tick over turns and show as chips on both portraits. Burn hurts each turn through guard, Regen mends, Weaken shaves the shown intent, and Thorns bites whoever strikes its owner.

Fell a rival and two choices follow. First the draft: pick 1 of 3 rewards, a rare or legendary card for your deck or a relic that bends a rule for the rest of the run. Then the road: pick 1 of 3 roads to the next rival. Every road pays a boon and charges a bane, and both land on the next table. The Ember Road starts the rival burning but gives it 8 more life. The Still Road mends you 8 while the rival opens behind Guard 10. The Thorn Road gives you Thorns 3 and puts a Briar Stag in their lane. The Gale Road deals you extra cards and energy while their intents hit 2 harder all duel. Life carries from duel to duel, with a small mend after each win. Your deck shows under every end screen as a house mix bar with your relics and the roads you walked, so the build you made is part of the score screen.

The Fourfold Warden fights in three phases. It opens as Ember. At two thirds life it turns to Tide, gains Guard 6 and summons a warden of the new house. At one third it turns to Gale and does it again, with intents hitting harder each phase. The counter house you need changes under you twice, and the banner names the phase and the life total where it turns next.

## Play it

```
node serve.ts
```

Then open http://localhost:8080. Click a card to play it, or use keys 1 to 7. Arrow keys move the focus, Enter plays, Space ends the turn. Click the rival warden lane or press T to aim your strikes at its front warden. On the victory screens, click a reward or a road, or press 1 to 3. M mutes, R restarts.

Add `?seed=216` to the address for the same shuffle every time. The screenshot states live at `?shot=table&seed=216`, `?shot=title&seed=216`, `?shot=win&seed=7` and `?shot=loss&seed=126`. Each one is reached by playing the real rules: the table shot is mid-duel against the third rival after two drafts and two roads, the win shot stops on the road choice after the first draft, and the loss is a full run that fell at the Fourfold Gate.

## Layout

The game is plain files under `game/`, no build step and no network calls. Rules sit in `game/src/duel-state.js`, the roads in `game/src/route.js`, the warden lane in `game/src/wardens.js`, status stacks in `game/src/status-effects.js`, the draft and relics in `game/src/draft.js`, the rival's choices in `game/src/opponent-ai.js`, and the card pool in `game/src/cards.js`. Card scenes are drawn in `game/src/card-art.js`, table motion in `game/src/fx.js`, and drawing, input and sound each get their own file. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output folder and writes the dossier.
