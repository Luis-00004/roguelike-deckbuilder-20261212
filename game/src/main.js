// SPORE COURT — entry point and run state machine.
// Screens: title → map ⇄ (combat → mutation? → reward) / rest / market →
// victory | defeat. combat.js owns the infection chain; render.js is a pure
// state→HTML function; this file owns transitions and input. Screenshot
// mode (?shot=combat|reward|map|boss&seed=7) stages a rich mid-game state
// deterministically so the cover shows the real game, not a mock-up.

import { makeRng } from './rng.js';
import { makeCard, starterDeck, REWARD_POOL, MUTATIONS, cardDef } from './cards.js';
import { spawnEnemy } from './enemies.js';
import { generateMap, nodeById, reachableNodes } from './map.js';
import { startCombat, playCard, endPlayerTurn, aliveEnemies, mutationDue, log } from './combat.js';
import { renderApp } from './render.js';
import { sfx, setMuted } from './audio.js';

const params = new URLSearchParams(location.search);
let state;

function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed: String(seed), rng, screen: 'title',
    hp: 72, maxHp: 72, gold: 60, deck: starterDeck(),
    map: generateMap(rng), currentNodeId: null, floor: 0,
    mutations: [], bloomMeter: 0, totalBlooms: 0,
    enemies: [], hand: [], drawPile: [], discard: [], exhaustPile: [],
    energy: 3, playerBlock: 0, playerSpore: 0, playerWeak: 0, playerVuln: 0,
    powers: { bloomBonus: 0, turnBlock: 0 }, turn: 1, selectedUid: null,
    log: [], floaters: [], rewardChoices: [], mutationChoices: null,
    shopOffers: [], picker: null, pickerReturn: null, lastGold: 0,
    defeated: false, muted: false,
    stats: { cardsPlayed: 0, floorsCleared: 0 },
  };
}

// ------------------------------------------------------------ transitions
function enterNode(node) {
  state.currentNodeId = node.id;
  state.floor = node.floor;
  node.done = true;
  if (node.kind === 'rest') { state.screen = 'rest'; return; }
  if (node.kind === 'event') {
    state.shopOffers = state.rng.sample(REWARD_POOL, 3).map((def) => ({
      card: makeCard(def.id, state.rng.chance(0.2)),
      price: state.rng.int(38, 68), sold: false,
    }));
    state.screen = 'event';
    return;
  }
  startCombat(state, node);
  state.screen = 'combat';
}

function completeNode() {
  state.screen = 'map';
  state.rewardChoices = [];
  state.mutationChoices = null;
}

function offerMutations() {
  const fresh = MUTATIONS.filter((m) => !state.mutations.includes(m.id));
  state.mutationChoices = state.rng.sample(fresh, Math.min(3, fresh.length)).map((m) => m.id);
}

function afterCombatWin() {
  const node = nodeById(state.map, state.currentNodeId);
  state.stats.floorsCleared += 1;
  if (node?.kind === 'boss') {
    state.screen = 'victory';
    sfx.victory();
    return;
  }
  state.lastGold = 18 + state.floor * 4 + (node?.kind === 'elite' ? 25 : 0) + state.rng.int(0, 8);
  state.gold += state.lastGold;
  state.rewardChoices = state.rng.sample(REWARD_POOL, 3)
    .map((def) => makeCard(def.id, state.floor >= 3 && state.rng.chance(0.18)));
  if (mutationDue(state)) offerMutations();
  state.screen = 'reward';
  sfx.reward();
}

// After any action that can kill, bloom or mutate, settle the screen.
function checkFlow() {
  if (state.defeated && state.screen !== 'defeat') {
    state.screen = 'defeat';
    sfx.defeat();
    return;
  }
  if (state.screen !== 'combat') return;
  if (!aliveEnemies(state).length) { afterCombatWin(); return; }
  if (mutationDue(state)) {
    offerMutations();
    state.screen = 'mutation';
    sfx.mutate();
  }
}

function applyMutation(id) {
  state.mutations.push(id);
  state.bloomMeter = Math.max(0, state.bloomMeter - 10);
  if (id === 'deepdeck') { state.maxHp += 12; state.hp = Math.min(state.maxHp, state.hp + 12); }
  if (id === 'heart') state.energy += 1;
  log(state, `✿ Mutation grown: ${id}.`, 'bloom');
  sfx.mutate();
  if (mutationDue(state) && MUTATIONS.some((m) => !state.mutations.includes(m.id))) offerMutations();
  else state.mutationChoices = null;
  if (state.screen === 'mutation' && !state.mutationChoices) state.screen = 'combat';
}

// ------------------------------------------------------------------ input
function clickCard(uid) {
  if (state.screen !== 'combat') return;
  const card = state.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (state.selectedUid === uid) { state.selectedUid = null; return; }
  const def = cardDef(card);
  if (def.target === 'enemy' && aliveEnemies(state).length > 1 && def.cost <= state.energy) {
    state.selectedUid = uid; // wait for a target click
    return;
  }
  if (playCard(state, card)) checkFlow();
}

function dispatch(action, data = {}) {
  switch (action) {
    case 'start': state.screen = 'map'; break;
    case 'restart': {
      const seed = Math.floor(Math.random() * 90000 + 10000);
      state = newRun(seed);
      state.screen = 'map';
      break;
    }
    case 'mute': state.muted = !state.muted; setMuted(state.muted); break;
    case 'node': {
      if (state.screen !== 'map') break;
      const node = reachableNodes(state).find((n) => n.id === data.id);
      if (node) enterNode(node);
      break;
    }
    case 'card': clickCard(Number(data.uid)); break;
    case 'enemy': {
      if (state.screen !== 'combat' || state.selectedUid == null) break;
      const card = state.hand.find((c) => c.uid === state.selectedUid);
      if (card && playCard(state, card, Number(data.uid))) checkFlow();
      break;
    }
    case 'end-turn':
      if (state.screen === 'combat') { endPlayerTurn(state); checkFlow(); }
      break;
    case 'mutation': applyMutation(data.id); break;
    case 'reward': {
      const card = state.rewardChoices[Number(data.idx)];
      if (card && !state.mutationChoices) { state.deck.push(card); completeNode(); }
      break;
    }
    case 'skip-reward':
      if (!state.mutationChoices) { state.gold += 15; completeNode(); }
      break;
    case 'rest-heal':
      state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.3));
      state.stats.floorsCleared += 1;
      state.screen = 'map';
      break;
    case 'rest-upgrade': state.picker = 'upgrade'; state.pickerReturn = 'rest'; break;
    case 'event-remove':
      if (state.gold >= 50) { state.picker = 'remove'; state.pickerReturn = 'event'; }
      break;
    case 'event-heal':
      if (state.gold >= 25) { state.gold -= 25; state.hp = Math.min(state.maxHp, state.hp + 18); }
      break;
    case 'buy': {
      const offer = state.shopOffers[Number(data.idx)];
      if (offer && !offer.sold && state.gold >= offer.price) {
        state.gold -= offer.price;
        offer.sold = true;
        state.deck.push(offer.card);
        sfx.reward();
      }
      break;
    }
    case 'leave-event':
      state.stats.floorsCleared += 1;
      state.screen = 'map';
      break;
    case 'upgrade-card': {
      const card = state.deck.find((c) => c.uid === Number(data.uid));
      if (card && !card.upgraded) {
        card.upgraded = true;
        state.picker = null;
        state.stats.floorsCleared += 1;
        state.screen = 'map';
        sfx.reward();
      }
      break;
    }
    case 'remove-card': {
      const at = state.deck.findIndex((c) => c.uid === Number(data.uid));
      if (at >= 0 && state.gold >= 50) {
        state.gold -= 50;
        state.deck.splice(at, 1);
        state.picker = null;
        state.screen = 'event';
        sfx.plant();
      }
      break;
    }
    case 'picker-cancel':
      state.screen = state.pickerReturn ?? 'map';
      state.picker = null;
      break;
  }
  render();
}

// --------------------------------------------------------- screenshot mode
function markPathTo(floor) {
  for (let f = 0; f <= floor; f++) {
    const node = state.map.find((n) => n.floor === f);
    node.done = true;
    state.currentNodeId = node.id;
  }
  state.floor = floor;
  state.stats.floorsCleared = floor;
}

function stageCombat({ floor, hp, gold, mutations, deckExtra, enemies, handIds, energy, block, meter, blooms, turn, logLines }) {
  state.deck.push(...deckExtra.map((id) => makeCard(id)));
  state.mutations = mutations;
  state.hp = hp; state.gold = gold; state.bloomMeter = meter; state.totalBlooms = blooms;
  markPathTo(floor);
  const node = nodeById(state.map, state.currentNodeId);
  startCombat(state, { ...node, kind: floor === 7 ? 'boss' : 'combat' });
  state.enemies = enemies.map((spec) => {
    const e = spawnEnemy(spec.id, floor, state.rng);
    Object.assign(e, spec);
    delete e.id;
    return e;
  });
  state.hand = handIds.map(([id, up]) => makeCard(id, !!up));
  state.discard = [makeCard('guard'), makeCard('dart'), makeCard('cultivate'), makeCard('guard')];
  state.drawPile = state.rng.shuffle(state.deck).slice(0, Math.max(3, state.deck.length - 9));
  state.energy = energy;
  state.playerBlock = block;
  state.turn = turn;
  state.log = logLines.map((text) => ({ text, kind: text.includes('BLOOM') ? 'bloom' : text.includes('spreads') ? 'spread' : '' }));
  state.screen = 'combat';
}

function stageShot(kind) {
  if (kind === 'combat' || kind === 'reward') {
    stageCombat({
      floor: 2, hp: 54, gold: 87, mutations: ['twin', 'hide'],
      deckExtra: ['needle', 'veil', 'graft', 'quickcap'],
      enemies: [
        { id: 'widow', hp: 26, maxHp: 42, spore: 6, vuln: 1, intent: { kind: 'attack', dmg: 10 } },
        { id: 'scribe', hp: 18, maxHp: 32, spore: 4, intent: { kind: 'curse' } },
        { id: 'gloamcap', hp: 30, maxHp: 37, spore: 2, block: 8, intent: { kind: 'block', amount: 8 } },
      ],
      handIds: [['dart', 1], ['needle'], ['surge'], ['veil'], ['quickcap']],
      energy: 2, block: 9, meter: 4, blooms: 11, turn: 3,
      logLines: [
        '✿ BLOOM: Widowcap\'s 5 Spore burst for 5.',
        '⛓ Infection spreads → Thorn Scribe (+2 Spore, Twin Hyphae).',
        '▶ Needle Rain → ALL: detonate now, or let the chain walk?',
      ],
    });
    if (kind === 'reward') {
      for (const e of state.enemies) { e.dead = true; e.hp = 0; e.spore = 0; }
      state.bloomMeter = 10;
      state.totalBlooms = 12;
      state.lastGold = 34;
      state.gold += 34;
      state.mutationChoices = ['heart', 'widecap', 'thorn'];
      state.rewardChoices = [makeCard('elder'), makeCard('graft'), makeCard('courtform')];
      state.screen = 'reward';
    }
  } else if (kind === 'map') {
    state.deck.push(...['needle', 'veil', 'elder', 'quickcap', 'roots'].map((id) => makeCard(id)));
    state.mutations = ['twin', 'dense'];
    state.hp = 58; state.gold = 112; state.bloomMeter = 3; state.totalBlooms = 9;
    markPathTo(2);
    state.screen = 'map';
  } else if (kind === 'boss') {
    stageCombat({
      floor: 7, hp: 47, gold: 143, mutations: ['twin', 'heart', 'thorn'],
      deckExtra: ['needle', 'veil', 'elder', 'graft', 'courtform', 'roots', 'quickcap'],
      enemies: [
        { id: 'regent', hp: 104, maxHp: 152, spore: 9, vuln: 2, str: 2, intent: { kind: 'attack', dmg: 12, hits: 2 } },
        { id: 'mite', hp: 14, maxHp: 26, spore: 5, intent: { kind: 'buff', amount: 2 } },
      ],
      handIds: [['surge'], ['elder', 1], ['veil'], ['dart'], ['photosynth']],
      energy: 4, block: 6, meter: 5, blooms: 23, turn: 4,
      logLines: [
        '♛ THE PALE REGENT rises. The court is in session.',
        '✿ BLOOM: the Regent\'s 8 Spore burst for 10 (Thorn Court).',
        '⛓ Infection spreads → Amber Mite (+2). Bloom Surge would detonate 14 Spore.',
      ],
    });
    state.powers.bloomBonus = 2;
    state.map.find((n) => n.kind === 'boss').done = false;
  }
}

// -------------------------------------------------------------------- boot
let floaterTimer = null;
function render() {
  document.getElementById('root').innerHTML = renderApp(state);
  fitStage();
  if (state.floaters.length) {
    clearTimeout(floaterTimer);
    floaterTimer = setTimeout(() => { state.floaters = []; render(); }, 1600);
  }
}

function fitStage() {
  const app = document.getElementById('app');
  if (!app) return;
  const scale = Math.min(innerWidth / 1280, innerHeight / 720, 1.25);
  app.style.transform = `scale(${scale})`;
}

state = newRun(params.get('seed') ?? Math.floor(Math.random() * 90000 + 10000));
if (params.get('shot')) stageShot(params.get('shot'));
render();

document.getElementById('root').addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  dispatch(el.dataset.action, el.dataset);
});
addEventListener('keydown', (event) => {
  if (event.key >= '1' && event.key <= '9') {
    const card = state.hand[Number(event.key) - 1];
    if (card) { clickCard(card.uid); render(); }
  } else if (event.key.toLowerCase() === 'e' || event.key === ' ') {
    event.preventDefault();
    dispatch('end-turn');
  }
});
addEventListener('resize', fitStage);

// Test/debug handle: the same dispatch the clicks use, nothing extra.
window.__spore = { get state() { return state; }, dispatch };
