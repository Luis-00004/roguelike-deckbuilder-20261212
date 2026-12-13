[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Luis-00004/roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Luis-00004/roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# 🍄 SPORE COURT

A roguelike deckbuilder of **infection chains and controlled mutation**, built for
[make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).
The Pale Regent has charged you with growing. Plead your case in spores: plant them on
the court's staff, watch the blooms walk the bench from neighbour to neighbour, mutate
your own mycelium, and depose the Regent at the top of the diagonal map.

## How to play

1. **PLANT** — your cards seed ✦ **Spore** stacks on enemies (the glowing pips).
2. **BLOOM** — at the start of the enemy turn, every stack **blooms**: the host takes
   damage equal to its stacks, then the infection **spreads** 1 Spore to each living
   neighbour. Bloomed stacks halve, so chains decay unless you keep planting.
3. **MUTATE** — every **10 blooms** the court offers a choice of 3 permanent mutations
   (Twin Hyphae spreads 2, Sunless Heart grants +1 Energy, Bloomhide blocks on bloom…).
4. **DETONATE** — cards like *Bloom Surge* cash the whole network in at once.

Climb **8 floors** of the diagonal mycelium map (left → right): hearings, elite
benches, rest hollows (heal or upgrade a card), and the Amber Market (buy cards,
prune your deck, tonic). After each hearing, draft **1 of 3 cards** from a 22-card
reward pool — graft copies, powers, energy engines, exhaust tricks — and face seven
kinds of court staff plus **THE PALE REGENT ♛**, who summons mites and files Rot
curses into your discard pile. Runs are **seeded**: the seed on screen replays the
exact same court (`?seed=7`).

## Controls

- **Click a card**, then **click a target** (non-target cards play immediately)
- **Keys 1–9** play the card in that hand slot · **E / Space** ends the turn
- 3 Energy per turn, draw 5, discard reshuffles — intents above each head are honest

## Run it

Static, offline, no build step and no dependencies:

```sh
node serve.ts          # → http://localhost:8080
```

Screenshot staging (deterministic mid-game states): `?shot=combat|reward|map|boss&seed=7`.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to the output and writes `dossier.json` via the vendored make.fun library.

## Layout of the code

`game/src/` splits by job: `rng.js` (seeded runs), `cards.js` (26 card definitions +
mutations), `enemies.js` (court staff + intents), `map.js` (the diagonal mycelium),
`combat.js` (the plant → bloom → spread → mutate engine), `render.js` (state → DOM),
`audio.js` (WebAudio synth, mutable), `main.js` (screens, input, screenshot staging).
