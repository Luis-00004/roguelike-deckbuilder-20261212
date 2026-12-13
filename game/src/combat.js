// Combat engine for SPORE COURT — the infection chain lives here.
//
// The loop the whole game is built around:
//   1. Your cards PLANT Spore stacks on enemies (visible pips).
//   2. At the start of the enemy turn every stack BLOOMS: the host takes
//      damage equal to its stacks, then the bloom SPREADS 1 Spore to each
//      living neighbour — infection walks the bench on its own.
//   3. Bloomed stacks halve, so a chain decays unless you keep planting.
//   4. Every 10 blooms the court offers a controlled MUTATION (permanent).
//   5. Detonation cards cash the whole network in at once.
// Everything is synchronous and logged, so a screenshot's battle log tells
// the same story the numbers do.

import { cardDef, cardFx, cardName, makeCard, BLOOMS_PER_MUTATION } from './cards.js';
import { benchForFloor, rollIntent, spawnEnemy } from './enemies.js';
import { sfx } from './audio.js';

export const hasMutation = (state, id) => state.mutations.includes(id);
export const maxEnergy = (state) => 3 + (hasMutation(state, 'heart') ? 1 : 0);
export const drawPerTurn = (state) => 5 + (hasMutation(state, 'widecap') ? 1 : 0);
export const aliveEnemies = (state) => state.enemies.filter((e) => !e.dead);
export const totalSpore = (state) => aliveEnemies(state).reduce((n, e) => n + e.spore, 0);

export function log(state, text, kind = '') {
  state.log.push({ text, kind });
  if (state.log.length > 30) state.log.shift();
}
let floaterId = 1;
export function floater(state, target, text, kind = 'dmg') {
  state.floaters.push({ id: floaterId++, target, text, kind });
}

export function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.hand.length >= 10) return;
    if (state.drawPile.length === 0) {
      if (state.discard.length === 0) return;
      state.drawPile = state.rng.shuffle(state.discard);
      state.discard = [];
      log(state, 'Discard reshuffled into the draw pile.', 'sys');
    }
    state.hand.push(state.drawPile.pop());
  }
}

export function startCombat(state, node) {
  state.enemies = benchForFloor(node.floor, state.rng, node.kind === 'elite');
  state.drawPile = state.rng.shuffle(state.deck);
  state.hand = [];
  state.discard = [];
  state.exhaustPile = [];
  state.playerBlock = 0;
  state.playerSpore = 0;
  state.playerWeak = 0;
  state.playerVuln = 0;
  state.powers = { bloomBonus: 0, turnBlock: 0 };
  state.turn = 1;
  state.energy = maxEnergy(state);
  state.selectedUid = null;
  for (const e of state.enemies) rollIntent(e, state.rng);
  drawCards(state, drawPerTurn(state));
  const names = state.enemies.map((e) => e.name).join(' + ');
  log(state, node.kind === 'boss' ? `♛ ${names} rises. The court is in session.` : `⚔ Hearing opens: ${names}.`, 'sys');
  log(state, 'Plant Spore → it Blooms on their turn and spreads to neighbours.', 'hint');
}

// ------------------------------------------------------------------ damage
export function damageEnemy(state, enemy, raw, source = '') {
  if (enemy.dead || raw <= 0) return 0;
  let amount = Math.round(raw * (enemy.vuln > 0 ? 1.5 : 1));
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  amount -= blocked;
  enemy.hp -= amount;
  floater(state, enemy.uid, blocked && !amount ? `⛨${blocked}` : `-${amount}`, amount ? 'dmg' : 'block');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.hp = 0;
    enemy.spore = 0;
    log(state, `✦ ${enemy.name} collapses into the mycelium.`, 'kill');
    sfx.bloom(2);
  }
  return amount;
}

export function damagePlayer(state, raw, source = '') {
  let amount = Math.round(raw * (state.playerVuln > 0 ? 1.5 : 1));
  const blocked = Math.min(state.playerBlock, amount);
  state.playerBlock -= blocked;
  amount -= blocked;
  state.hp -= amount;
  floater(state, 'player', amount ? `-${amount}` : `⛨${blocked}`, amount ? 'hurt' : 'block');
  if (amount > 0) sfx.hurt();
  if (state.hp <= 0) { state.hp = 0; state.defeated = true; }
  return amount;
}

export function plantSpore(state, enemy, n, fromCard = false) {
  if (enemy.dead || n <= 0) return;
  const bonus = fromCard && hasMutation(state, 'dense') ? 1 : 0;
  enemy.spore += n + bonus;
  floater(state, enemy.uid, `✦+${n + bonus}`, 'spore');
}

function countBloom(state) {
  state.totalBlooms += 1;
  state.bloomMeter += 1;
  if (hasMutation(state, 'hide')) state.playerBlock += 3;
  if (hasMutation(state, 'amberblood')) state.hp = Math.min(state.maxHp, state.hp + 1);
}

// ------------------------------------------------------------------- cards
export function canPlay(state, card) {
  const def = cardDef(card);
  return def.type !== 'curse' && def.cost <= state.energy && !state.defeated;
}

export function playCard(state, card, targetUid = null) {
  const def = cardDef(card);
  if (!canPlay(state, card)) return false;
  const fx = cardFx(card);
  const target = state.enemies.find((e) => e.uid === targetUid && !e.dead)
    ?? (def.target === 'enemy' ? aliveEnemies(state)[0] : null);
  if (def.target === 'enemy' && !target) return false;

  state.energy -= def.cost;
  state.hand = state.hand.filter((c) => c.uid !== card.uid);
  state.selectedUid = null;
  log(state, `▶ ${cardName(card)}${target ? ` → ${target.name}` : ''}.`, 'play');
  sfx.card();

  const hits = fx.hits ?? 1;
  const dmg = fx.dmg ? Math.max(1, Math.round(fx.dmg * (state.playerWeak > 0 ? 0.75 : 1))) : 0;
  if (dmg && def.target === 'all') {
    for (const e of aliveEnemies(state)) for (let h = 0; h < hits; h++) damageEnemy(state, e, dmg);
    sfx.hit();
  } else if (dmg && target) {
    for (let h = 0; h < hits; h++) damageEnemy(state, target, dmg);
    sfx.hit();
  }
  if (fx.spore && target) { plantSpore(state, target, fx.spore, true); sfx.plant(); }
  if (fx.sporeAll) { for (const e of aliveEnemies(state)) plantSpore(state, e, fx.sporeAll, true); sfx.plant(); }
  if (fx.vuln && target) target.vuln += fx.vuln;
  if (fx.weak && target) target.weak += fx.weak;
  if (fx.weakAll) for (const e of aliveEnemies(state)) e.weak += fx.weakAll;
  if (fx.block) { state.playerBlock += fx.block; sfx.block(); }
  if (fx.blockPerSpore) { state.playerBlock += fx.blockPerSpore * totalSpore(state); sfx.block(); }
  if (fx.energy) state.energy += fx.energy;
  if (fx.heal) state.hp = Math.min(state.maxHp, state.hp + fx.heal);
  if (fx.selfHurt) { state.hp -= fx.selfHurt; floater(state, 'player', `-${fx.selfHurt}`, 'hurt'); if (state.hp <= 0) { state.hp = 0; state.defeated = true; } }
  if (fx.detonate) detonate(state, fx.detonate, fx.healPer ?? 0);
  if (fx.detonateOne && target) detonateOne(state, target, fx.detonateOne);
  if (fx.graft) graftCards(state, fx.graft);
  if (fx.power === 'bloomBonus') state.powers.bloomBonus += 2;
  if (fx.power === 'bloomBonus2') state.powers.bloomBonus += 3;
  if (fx.power === 'turnBlock') state.powers.turnBlock += 4;
  if (fx.power === 'turnBlock2') state.powers.turnBlock += 6;
  if (fx.draw) drawCards(state, fx.draw);

  if (fx.exhaust || def.type === 'power') state.exhaustPile.push(card);
  else state.discard.push(card);
  state.stats.cardsPlayed += 1;
  return true;
}

function graftCards(state, n) {
  for (let i = 0; i < n; i++) {
    const candidates = state.hand.filter((c) => cardDef(c).type !== 'curse');
    if (!candidates.length || state.hand.length >= 10) return;
    const source = state.rng.pick(candidates);
    state.hand.push(makeCard(source.defId, source.upgraded));
    log(state, `⧉ Grafted a copy of ${cardName(source)}.`, 'play');
  }
}

export function detonate(state, perSpore, healPer = 0) {
  const hosts = aliveEnemies(state).filter((e) => e.spore > 0);
  if (!hosts.length) { log(state, '✺ Detonation fizzles — no Spore in play.', 'hint'); return; }
  let burst = 0;
  for (const e of hosts) {
    burst += e.spore;
    log(state, `✺ ${e.name}'s ${e.spore} Spore detonate for ${e.spore * perSpore}.`, 'bloom');
    const stacks = e.spore;
    e.spore = 0;
    countBloom(state);
    damageEnemy(state, e, stacks * perSpore);
  }
  if (healPer) state.hp = Math.min(state.maxHp, state.hp + burst * healPer);
  sfx.detonate();
}

function detonateOne(state, target, perSpore) {
  if (!target.spore) { log(state, `✺ ${target.name} carries no Spore to burst.`, 'hint'); return; }
  const stacks = target.spore;
  target.spore = 0;
  countBloom(state);
  log(state, `✺ Chain Bloom bursts ${stacks} Spore on ${target.name} for ${stacks * perSpore}.`, 'bloom');
  damageEnemy(state, target, stacks * perSpore);
  sfx.detonate();
}

// ------------------------------------------------------------- enemy phase
// The signature moment: every planted stack blooms, hurts its host, and
// seeds the neighbours — the chain reaction is logged step by step.
export function resolveBlooms(state) {
  const bench = state.enemies;
  const bloomers = bench.filter((e) => !e.dead && e.spore > 0)
    .map((e) => ({ enemy: e, stacks: e.spore }));
  if (!bloomers.length) return 0;
  const spreadAmount = hasMutation(state, 'twin') ? 2 : 1;
  const received = new Map();
  bloomers.forEach(({ enemy, stacks }, step) => {
    const bonus = state.powers.bloomBonus + (hasMutation(state, 'thorn') ? 2 : 0);
    log(state, `✿ BLOOM: ${enemy.name}'s ${stacks} Spore burst for ${stacks + bonus}.`, 'bloom');
    floater(state, enemy.uid, `✿ BLOOM ${stacks + bonus}`, 'bloom');
    sfx.bloom(step);
    countBloom(state);
    damageEnemy(state, enemy, stacks + bonus);
    const at = bench.indexOf(enemy);
    for (const neighbour of [bench[at - 1], bench[at + 1]]) {
      if (neighbour && !neighbour.dead) {
        received.set(neighbour.uid, (received.get(neighbour.uid) ?? 0) + spreadAmount);
        log(state, `⛓ Infection spreads → ${neighbour.name} (+${spreadAmount} Spore).`, 'spread');
      }
    }
  });
  for (const { enemy, stacks } of bloomers) {
    if (!enemy.dead) enemy.spore = Math.floor(stacks / 2);
  }
  for (const [uid, n] of received) {
    const e = bench.find((x) => x.uid === uid);
    if (e && !e.dead) { e.spore += n; floater(state, uid, `✦+${n}`, 'spore'); }
  }
  return bloomers.length;
}

function enemyActs(state, enemy) {
  const intent = enemy.intent;
  if (!intent || enemy.dead) return;
  switch (intent.kind) {
    case 'attack': {
      const per = Math.max(1, Math.round((intent.dmg + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
      log(state, `⚔ ${enemy.name} strikes for ${per}${intent.hits ? ` ×${intent.hits}` : ''}.`, 'enemy');
      for (let h = 0; h < (intent.hits ?? 1); h++) damagePlayer(state, per);
      break;
    }
    case 'block':
      enemy.block += intent.amount;
      log(state, `⛨ ${enemy.name} raises ${intent.amount} Block.`, 'enemy');
      break;
    case 'buff':
      enemy.str += intent.amount;
      log(state, `▲ ${enemy.name} gains +${intent.amount} Strength.`, 'enemy');
      break;
    case 'curse':
      state.discard.push(makeCard('rot'));
      log(state, `☠ ${enemy.name} files a Rot into your discard pile.`, 'enemy');
      break;
    case 'debuff':
      if (intent.weak) state.playerWeak += intent.weak;
      if (intent.vuln) state.playerVuln += intent.vuln;
      log(state, `▼ ${enemy.name} weakens your case.`, 'enemy');
      break;
    case 'spores':
      state.playerSpore += intent.amount;
      floater(state, 'player', `✦+${intent.amount} ON YOU`, 'spore');
      log(state, `✦ ${enemy.name} plants ${intent.amount} counter-Spore on YOU.`, 'enemy');
      break;
    case 'summon':
      if (aliveEnemies(state).length < 3) {
        const mite = spawnEnemy('mite', 7, state.rng);
        rollIntent(mite, state.rng);
        state.enemies.push(mite);
        log(state, `♟ The Regent summons an Amber Mite to the bench.`, 'enemy');
      } else {
        enemy.block += 12;
        log(state, `⛨ The bench is full; the Regent shields instead.`, 'enemy');
      }
      break;
  }
}

// Full end-of-turn: discard hand → blooms → enemy intents → your next turn.
export function endPlayerTurn(state) {
  if (state.defeated) return;
  state.discard.push(...state.hand);
  state.hand = [];
  state.selectedUid = null;
  log(state, `— Enemy turn ${state.turn}: the spores decide first. —`, 'sys');

  resolveBlooms(state);
  if (aliveEnemies(state).length) {
    for (const e of aliveEnemies(state)) {
      enemyActs(state, e);
      if (state.defeated) return;
    }
  }
  for (const e of state.enemies) {
    e.vuln = Math.max(0, e.vuln - 1);
    e.weak = Math.max(0, e.weak - 1);
    if (!e.dead) rollIntent(e, state.rng);
  }
  state.playerWeak = Math.max(0, state.playerWeak - 1);
  state.playerVuln = Math.max(0, state.playerVuln - 1);
  if (!aliveEnemies(state).length) return; // main.js opens the reward

  state.turn += 1;
  state.playerBlock = state.powers.turnBlock;
  if (state.playerSpore > 0) {
    log(state, `✿ Counter-Spore blooms on you for ${state.playerSpore}.`, 'enemy');
    damagePlayer(state, state.playerSpore);
    state.playerSpore = Math.max(0, state.playerSpore - 1);
    if (state.defeated) return;
  }
  state.energy = maxEnergy(state);
  drawCards(state, drawPerTurn(state));
  log(state, `— Your turn ${state.turn}: ${state.energy} Energy, ${state.hand.length} cards. —`, 'sys');
}

export const mutationDue = (state) => state.bloomMeter >= BLOOMS_PER_MUTATION;
