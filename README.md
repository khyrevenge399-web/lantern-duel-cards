# lantern-duel-cards

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/khyrevenge399-web/lantern-duel-cards/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/khyrevenge399-web/lantern-duel-cards/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Lantern Duel

An original card game built for make.fun's **Make the best card game** bounty. On a festival night, three lantern keepers guard the river's light — Pip the Pond Keeper, Mara of Embers, and the Lantern Warden. Each round you play one card from your hand of five and the keeper answers. Four suits chase each other in a ring — **Ember burns Leaf, Leaf shades Star, Star pulls Tide, Tide douses Ember** — and the favoured card gains +3 power. The loser of the clash takes damage; snuff out the keeper's lanterns (their life total) before they snuff out yours.

Play it: open `game/index.html` in a desktop browser, or serve `game/` with any static file server (`node serve.ts`, then http://localhost:8080). It plays fully offline — no network requests, no external libraries, no image or sound files. Every card, keeper and lantern is drawn procedurally on canvas and every sound is synthesised with WebAudio.

## How to play

| Control | Action |
|---|---|
| Click / tap a card | Play it against the keeper |
| ← / → | Select a card in your hand |
| Enter / Space | Play the selected card |
| 1–5 | Play that card immediately |
| H | Help overlay |
| M | Mute |
| R | Restart the duel |
| Esc | Back to the title screen |

## Rules

- Both sides hold five cards from a 36-card deck (four suits, ranks 1–9, each card a named guardian beast with a lantern-light cost) and draw back up after every clash.
- Power is rank, plus 3 when your suit is favoured against the keeper's. Higher power wins; the loser takes 2 + the power difference in damage. A tie gutters both sides for 2.
- Suit abilities bend the duel: **Ember — Burn** (+1 damage on a win), **Tide — Mend** (heal 2 on a win), **Leaf — Guard** (+3 shield when you lose or tie), **Star — Foresight** (peek at one of the keeper's cards on a win). Shields soak damage before life does.
- You have 30 life; the keepers have 26, 30 and 34, and each plays smarter than the last. Win streaks earn bonus score, and your best score is saved locally.
- Beat all three keepers to become Champion of Lanterns. Lose, and you can relight and retry the same keeper.

## Features

- A complete campaign: title screen, three keeper duels of rising difficulty, win and loss screens with score, clash record, best streak and rounds
- A readable table: your fanned hand with big ranks, suit emblems, beast names, costs and ability text; the keeper's hand across the felt (one card revealed when Foresight triggers); life bars, shield, score, round, streak and deck counts always visible
- Clash theatre: cards slide in, power badges show the +3 suit bonus and why ("+3 Ember burns Leaf"), particle bursts, floating damage/heal/score text, screen shake when you are hit
- A festival-night scene drawn in code: strings of glowing lanterns, a moon, rooftops, fireflies and a wooden table with a stitched felt mat
- Synthesised WebAudio throughout: card flips, clash thuds, win/lose stings and a slow plucked music loop
- Screenshot staging for the dossier (`?shot=title|table|win|loss`)

## Files

- `game/index.html` + `game/src/` — the whole game (plain canvas 2D, ES modules)
  - `config.js` — suits, card names, keepers, deck and power rules
  - `art.js` — the festival table, lanterns, card faces/backs, suit emblems, guardian beasts and keeper portraits
  - `audio.js` — synthesised sound and music
  - `main.js` — game state, keeper AI, clash resolution, screens, input and screenshot staging
- `main.ts` — hands the game in with the kit's vendored `vendor/makefun-game.ts`
- `serve.ts` — tiny static server for local play
- `screenshots/` — real renders of the game running in headless Chromium

## License

MIT — see [LICENSE](LICENSE).
