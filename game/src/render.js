// Rendering for SPORE COURT: one pure function from state to HTML.
// The layout is the locked composition — a diagonal mycelium map climbing
// left → right across the stage, and a vertical status panel on the right
// that never leaves the screen, so every screenshot (cover included) shows
// deck, hand, Energy, intents, map and mutations at once. DOM + CSS keeps
// card text razor sharp at any size; enemies are inline SVG mushrooms.

import { cardDef, cardFx, cardName, describeFx, MUTATION_BY_ID, BLOOMS_PER_MUTATION } from './cards.js';
import { ENEMY_DEFS, INTENT_ICON, intentLabel } from './enemies.js';
import { NODE_META, reachableNodes } from './map.js';
import { aliveEnemies, canPlay, hasMutation, maxEnergy, totalSpore } from './combat.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------- mushroom art
function mushroomSvg(enemy) {
  const def = ENEMY_DEFS[enemy.defId];
  const capPath = {
    round: 'M10 52 Q50 2 90 52 Q50 66 10 52 Z',
    pointy: 'M14 54 Q50 -6 86 54 Q50 64 14 54 Z',
    tall: 'M22 54 Q50 -2 78 54 Q50 62 22 54 Z',
    wide: 'M2 50 Q50 8 98 50 Q50 68 2 50 Z',
    crown: 'M8 54 Q50 0 92 54 Q50 68 8 54 Z',
  }[def.shape];
  const crown = def.shape === 'crown'
    ? '<path d="M32 16 L38 2 L47 13 L55 0 L62 13 L70 3 L72 18 Q50 10 32 16Z" fill="#fbbf24" stroke="#92400e"/>'
    : '';
  const spots = [[34, 34, 5], [58, 26, 4], [68, 42, 3], [44, 44, 3]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="0.55"/>`).join('');
  const eyes = enemy.dead
    ? '<path d="M38 78 l8 8 M46 78 l-8 8 M56 78 l8 8 M64 78 l-8 8" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>'
    : '<circle cx="42" cy="80" r="3.6" fill="#0f172a"/><circle cx="60" cy="80" r="3.6" fill="#0f172a"/><path d="M44 92 Q51 88 58 92" stroke="#0f172a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 100 118" class="shroom" aria-hidden="true">
    <path d="M30 116 L36 62 Q51 54 66 62 L72 116 Q51 122 30 116Z" fill="${def.robe}"/>
    <path d="M36 62 Q51 54 66 62 L64 78 Q51 72 38 78Z" fill="#f5e9d0"/>
    ${eyes}
    <path d="${capPath}" fill="${def.cap}" stroke="${def.capDark}" stroke-width="3"/>
    ${spots}${crown}
    <circle cx="20" cy="66" r="2.4" fill="#5eead4" opacity="0.8"/><circle cx="84" cy="60" r="2" fill="#f0abfc" opacity="0.8"/>
  </svg>`;
}

// ------------------------------------------------------------------- pieces
export function cardHtml(card, opts = {}) {
  const def = cardDef(card);
  const fx = cardFx(card);
  const lines = def.type === 'curse' ? ['Unplayable.', 'It rots in your hand.'] : describeFx(fx);
  const cls = ['card', `type-${def.type}`, opts.small ? 'small' : '', opts.playable ? 'playable' : '',
    opts.dim ? 'dim' : '', opts.selected ? 'selected' : '', card.upgraded ? 'upgraded' : ''].join(' ');
  const action = opts.action ? `data-action="${opts.action}" data-uid="${card.uid}" data-idx="${opts.idx ?? ''}"` : '';
  return `<button class="${cls}" style="--hue:${def.hue}" ${action} ${opts.disabled ? 'disabled' : ''}>
    <span class="cost">${def.type === 'curse' ? '☠' : def.cost}</span>
    ${opts.key ? `<span class="key">${opts.key}</span>` : ''}
    <span class="card-name">${esc(cardName(card))}</span>
    <span class="card-art">${def.icon}</span>
    <span class="card-type">${def.type.toUpperCase()}${def.target === 'enemy' ? ' · TARGET' : def.target === 'all' ? ' · ALL' : ''}</span>
    <span class="card-text">${lines.map(esc).join('<br>')}</span>
    <span class="card-flavor">${esc(def.flavor)}</span>
  </button>`;
}

function enemyHtml(state, enemy) {
  const intent = enemy.intent;
  const targetable = state.selectedUid != null && !enemy.dead;
  const pips = '✦'.repeat(Math.min(enemy.spore, 6));
  const statuses = [
    enemy.block ? `<span class="chip block">⛨ ${enemy.block}</span>` : '',
    enemy.vuln ? `<span class="chip vuln">VULN ${enemy.vuln}</span>` : '',
    enemy.weak ? `<span class="chip weak">WEAK ${enemy.weak}</span>` : '',
    enemy.str ? `<span class="chip str">STR +${enemy.str}</span>` : '',
  ].join('');
  const floats = state.floaters.filter((f) => f.target === enemy.uid)
    .map((f) => `<span class="floater ${f.kind}">${esc(f.text)}</span>`).join('');
  return `<div class="enemy ${enemy.dead ? 'dead' : ''} ${enemy.boss ? 'boss' : ''} ${targetable ? 'targetable' : ''}"
      data-action="enemy" data-uid="${enemy.uid}" role="button" title="${esc(enemy.name)}">
    ${floats}
    ${!enemy.dead && intent ? `<div class="intent kind-${intent.kind}"><span class="intent-icon">${INTENT_ICON[intent.kind]}</span> ${esc(intentLabel(intent, enemy))}</div>` : ''}
    ${mushroomSvg(enemy)}
    <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' ★' : ''}</div>
    <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%"></div>
      <span>${enemy.hp} / ${enemy.maxHp} HP</span></div>
    <div class="spore-row ${enemy.spore ? 'hot' : ''}">${enemy.spore ? `<span class="pips">${pips}</span> SPORE ×${enemy.spore} → BLOOM ${enemy.spore}` : 'no spore planted'}</div>
    <div class="chips">${statuses}</div>
  </div>`;
}

export function mapHtml(state, big = false) {
  const reachable = new Set(reachableNodes(state).map((n) => n.id));
  const byId = Object.fromEntries(state.map.map((n) => [n.id, n]));
  const edges = state.map.flatMap((n) => n.next.map((id) => {
    const t = byId[id];
    const live = reachable.has(id) && (state.currentNodeId === n.id || !state.currentNodeId);
    return `<line x1="${n.x}" y1="${n.y}" x2="${t.x}" y2="${t.y}" class="edge ${n.done && t.done ? 'walked' : ''} ${live ? 'live' : ''}"/>`;
  })).join('');
  const nodes = state.map.map((n) => {
    const meta = NODE_META[n.kind];
    const stateCls = n.done ? 'done' : reachable.has(n.id) ? 'reachable' : state.currentNodeId === n.id ? 'here' : 'locked';
    return `<button class="node ${stateCls} kind-${n.kind}" style="left:${n.x}%;top:${n.y}%;--nc:${meta.color}"
        data-action="node" data-id="${n.id}" title="Floor ${n.floor + 1}: ${meta.label}">
      <span class="node-icon">${n.done ? '✓' : meta.icon}</span>
      ${big ? `<span class="node-label">${meta.label}</span>` : ''}
    </button>`;
  }).join('');
  return `<div class="map ${big ? 'big' : 'strip'}">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="map-edges">${edges}</svg>
    ${nodes}
    ${big ? '' : '<div class="map-caption">MYCELIUM MAP · diagonal to the Regent ♛</div>'}
  </div>`;
}

function rightPanel(state) {
  const energyPips = Array.from({ length: maxEnergy(state) }, (_, i) =>
    `<span class="epip ${i < state.energy ? 'on' : ''}"></span>`).join('');
  const bloomPips = Array.from({ length: BLOOMS_PER_MUTATION }, (_, i) =>
    `<span class="bpip ${i < state.bloomMeter ? 'on' : ''}">✿</span>`).join('');
  const mutations = state.mutations.length
    ? state.mutations.map((id) => { const m = MUTATION_BY_ID[id]; return `<div class="mut" title="${esc(m.text)}">${m.icon} ${esc(m.name)}</div>`; }).join('')
    : '<div class="mut none">none yet — bloom 10× to mutate</div>';
  const powers = [
    state.powers.bloomBonus ? `<div class="mut">♜ Blooms +${state.powers.bloomBonus} dmg</div>` : '',
    state.powers.turnBlock ? `<div class="mut">⬣ +${state.powers.turnBlock} Block/turn</div>` : '',
  ].join('');
  const floats = state.floaters.filter((f) => f.target === 'player')
    .map((f) => `<span class="floater ${f.kind}">${esc(f.text)}</span>`).join('');
  const inCombat = ['combat', 'reward', 'mutation'].includes(state.screen);
  return `<aside id="panel">
    ${floats}
    <div class="panel-title">YOU · THE ACCUSED</div>
    <div class="hpbar big"><div class="hpfill you" style="width:${(state.hp / state.maxHp) * 100}%"></div>
      <span>♥ ${state.hp} / ${state.maxHp} HP</span></div>
    <div class="stat-row">
      <span class="chip block">⛨ Block ${state.playerBlock}</span>
      <span class="chip amber">◆ ${state.gold} amber</span>
      ${state.playerSpore ? `<span class="chip sporechip">✦ Counter-Spore ×${state.playerSpore}</span>` : ''}
      ${state.playerWeak ? `<span class="chip weak">WEAK ${state.playerWeak}</span>` : ''}
      ${state.playerVuln ? `<span class="chip vuln">VULN ${state.playerVuln}</span>` : ''}
    </div>
    <div class="energy-box">
      <div class="energy-orb">${state.energy}<small>/${maxEnergy(state)}</small></div>
      <div class="energy-side"><div class="energy-label">ENERGY</div><div class="epips">${energyPips}</div>
      <div class="turn-label">${inCombat ? `Turn ${state.turn} · Floor ${state.floor + 1}/8` : `Floor ${state.floor + 1}/8`}</div></div>
    </div>
    <div class="panel-sub">BLOOM → MUTATION <span>${state.bloomMeter}/${BLOOMS_PER_MUTATION}</span></div>
    <div class="bpips">${bloomPips}</div>
    <div class="panel-sub">MUTATIONS</div>
    <div class="muts">${mutations}${powers}</div>
    <div class="panel-sub">DECK ${state.deck.length} CARDS</div>
    <div class="pile-counts">
      <span>🂠 Draw <b>${inCombat ? state.drawPile.length : state.deck.length}</b></span>
      <span>Discard <b>${inCombat ? state.discard.length : 0}</b></span>
      <span>Exhaust <b>${inCombat ? state.exhaustPile.length : 0}</b></span>
      <span>Spore in play <b class="spore-total">✦ ${totalSpore(state)}</b></span>
    </div>
    ${state.screen === 'combat' ? '<button class="end-turn" data-action="end-turn">END TURN ⏭<small>spores bloom, then they act · E</small></button>' : ''}
    <div class="controls">Click card → click target · keys 1–9 play · E end turn</div>
    <div class="panel-btns">
      <button data-action="mute">${state.muted ? '🔇 Unmute' : '🔊 Sound'}</button>
      <button data-action="restart">↺ New run</button>
    </div>
  </aside>`;
}

function handHtml(state) {
  const cards = state.hand.map((card, i) => {
    const playable = state.screen === 'combat' && canPlay(state, card);
    return cardHtml(card, {
      action: 'card', key: i + 1, playable,
      dim: state.screen === 'combat' && !playable,
      selected: state.selectedUid === card.uid,
    });
  }).join('');
  const logLines = state.log.slice(-3).map((l) => `<div class="log-line ${l.kind}">${esc(l.text)}</div>`).join('');
  return `<div id="bottom">
    <div class="pile draw-pile"><div class="pile-stack">✦</div><b>${state.drawPile.length}</b><small>DRAW</small></div>
    <div id="hand-wrap">
      <div id="log">${logLines}</div>
      <div id="hand">${cards || '<div class="empty-hand">hand empty — end the turn</div>'}</div>
    </div>
    <div class="pile discard-pile"><div class="pile-stack dim">☾</div><b>${state.discard.length}</b><small>DISCARD</small></div>
  </div>`;
}

function deckStrip(state) {
  const counts = {};
  for (const c of state.deck) counts[cardName(c)] = (counts[cardName(c)] ?? 0) + 1;
  const items = Object.entries(counts).sort().map(([n, k]) => `<span class="deck-chip">${esc(n)} ×${k}</span>`).join('');
  return `<div id="bottom" class="map-bottom"><div class="deck-strip"><div class="panel-sub">YOUR DECK (${state.deck.length}) — walk a glowing thread to continue</div><div>${items}</div></div></div>`;
}

// ------------------------------------------------------------------- modals
function mutationChoicesHtml(state) {
  return `<div class="choice-row">${state.mutationChoices.map((id) => {
    const m = MUTATION_BY_ID[id];
    return `<button class="choice mutation-choice" data-action="mutation" data-id="${id}">
      <span class="choice-icon">${m.icon}</span><b>${esc(m.name)}</b><span>${esc(m.text)}</span></button>`;
  }).join('')}</div>`;
}

function modalHtml(state) {
  const s = state.screen;
  if (state.picker) {
    const title = state.picker === 'remove' ? '☠ Prune a card from your deck' : '⬆ Upgrade a card (stronger forever)';
    const cards = state.deck.map((c) => cardHtml(c, {
      small: true, action: state.picker === 'remove' ? 'remove-card' : 'upgrade-card',
      dim: state.picker === 'upgrade' && c.upgraded, disabled: state.picker === 'upgrade' && c.upgraded,
    })).join('');
    return `<div class="overlay"><div class="modal wide"><h2>${title}</h2>
      <div class="picker-grid">${cards}</div>
      <button class="ghost" data-action="picker-cancel">Cancel</button></div></div>`;
  }
  if (s === 'title') {
    return `<div class="overlay"><div class="modal title-modal">
      <div class="title-shrooms">🍄 ✦ 🍄</div>
      <h1>SPORE COURT</h1>
      <p class="tagline">A roguelike deckbuilder of infection and controlled mutation.<br>
      The Pale Regent has charged you with growing. Plead with spores.</p>
      <div class="how">
        <div><b>1 · PLANT</b><span>Cards seed ✦ Spore stacks on enemies.</span></div>
        <div><b>2 · BLOOM</b><span>On their turn spores burst for damage and spread to neighbours — chains walk the bench.</span></div>
        <div><b>3 · MUTATE</b><span>Every 10 blooms, choose a permanent mutation. Detonate the network when it peaks.</span></div>
      </div>
      <p class="tagline small">Climb 8 floors of the diagonal mycelium map · draft 1 of 3 cards after each hearing ·
      rest, trade, prune · depose the Regent ♛. Seed <b>${esc(state.seed)}</b> — same seed, same court.</p>
      <button class="big-btn" data-action="start">▶ &nbsp;ENTER THE COURT</button>
      <div class="controls">Click card → click target · 1–9 play card · E / Space end turn</div>
    </div></div>`;
  }
  if (s === 'mutation') {
    return `<div class="overlay"><div class="modal"><h2>✿ THE COURT MUTATES YOU</h2>
      <p class="tagline">Ten blooms have rewritten your mycelium. Choose one permanent mutation:</p>
      ${mutationChoicesHtml(state)}</div></div>`;
  }
  if (s === 'reward') {
    const mutating = state.mutationChoices?.length;
    return `<div class="overlay"><div class="modal wide"><h2>⚖ HEARING WON <span class="gold-note">+${state.lastGold} ◆ amber</span></h2>
      ${mutating ? `<p class="tagline">✿ Ten blooms! First, choose a permanent mutation:</p>${mutationChoicesHtml(state)}` : ''}
      <p class="tagline">${mutating ? 'Then draft' : 'Draft'} 1 card into your deck (${state.deck.length} cards):</p>
      <div class="choice-row cards-row">${state.rewardChoices.map((c, i) =>
        cardHtml(c, { action: 'reward', idx: i, playable: !mutating, dim: !!mutating, disabled: !!mutating })).join('')}</div>
      <button class="ghost" data-action="skip-reward" ${mutating ? 'disabled' : ''}>Skip draft · take +15 ◆ amber instead</button>
    </div></div>`;
  }
  if (s === 'rest') {
    return `<div class="overlay"><div class="modal"><h2>☾ REST HOLLOW</h2>
      <p class="tagline">Bioluminescent quiet. Choose one:</p>
      <div class="choice-row">
        <button class="choice" data-action="rest-heal"><span class="choice-icon">♥</span><b>Sleep in the moss</b><span>Heal ${Math.round(state.maxHp * 0.3)} HP (now ${state.hp}/${state.maxHp})</span></button>
        <button class="choice" data-action="rest-upgrade"><span class="choice-icon">⬆</span><b>Graft &amp; sharpen</b><span>Upgrade a card in your deck, permanently</span></button>
      </div></div></div>`;
  }
  if (s === 'event') {
    const offers = state.shopOffers.map((offer, i) => `
      <div class="shop-slot">${cardHtml(offer.card, { small: true, dim: state.gold < offer.price || offer.sold })}
      <button class="buy" data-action="buy" data-idx="${i}" ${state.gold < offer.price || offer.sold ? 'disabled' : ''}>
      ${offer.sold ? 'SOLD' : `Buy · ${offer.price} ◆`}</button></div>`).join('');
    return `<div class="overlay"><div class="modal wide"><h2>✦ AMBER MARKET</h2>
      <p class="tagline">A usher trades in preserved sunlight. You carry <b>${state.gold} ◆ amber</b>.</p>
      <div class="choice-row cards-row">${offers}</div>
      <div class="market-btns">
        <button data-action="event-remove" ${state.gold < 50 ? 'disabled' : ''}>☠ Prune a card · 50 ◆</button>
        <button data-action="event-heal" ${state.gold < 25 || state.hp >= state.maxHp ? 'disabled' : ''}>♥ Amber tonic, heal 18 · 25 ◆</button>
        <button class="big-btn small" data-action="leave-event">Leave market →</button>
      </div></div></div>`;
  }
  if (s === 'victory' || s === 'defeat') {
    const won = s === 'victory';
    return `<div class="overlay"><div class="modal title-modal">
      <div class="title-shrooms">${won ? '♛ ✿ 🍄' : '☠ 🍄 ☠'}</div>
      <h1>${won ? 'THE REGENT FALLS' : 'THE COURT PREVAILS'}</h1>
      <p class="tagline">${won
        ? 'Your spores bloom through the bench, the gavel, the throne. The court is yours now — grow responsibly.'
        : 'Your mycelium is entered into evidence and composted. The next accused is already sprouting.'}</p>
      <div class="how stats">
        <div><b>${state.stats.floorsCleared}/8</b><span>floors cleared</span></div>
        <div><b>${state.totalBlooms} ✿</b><span>blooms chained</span></div>
        <div><b>${state.stats.cardsPlayed}</b><span>cards played</span></div>
        <div><b>${state.mutations.length}</b><span>mutations grown</span></div>
        <div><b>${state.deck.length}</b><span>cards in deck</span></div>
        <div><b>${esc(state.seed)}</b><span>run seed</span></div>
      </div>
      <button class="big-btn" data-action="restart">↺ &nbsp;NEW RUN</button>
    </div></div>`;
  }
  return '';
}

// --------------------------------------------------------------------- app
export function renderApp(state) {
  const onMap = ['map', 'event', 'rest', 'title'].includes(state.screen);
  const nodeLabel = state.screen === 'combat' || state.screen === 'reward'
    ? (state.enemies.some((e) => e.boss) ? '♛ THE PALE REGENT' : `⚔ Hearing · Floor ${state.floor + 1}`)
    : '✦ The diagonal mycelium';
  const stage = onMap
    ? `<div id="stage-map">${mapHtml(state, true)}
        <div class="legend">${Object.values(NODE_META).slice(0, 5).map((m) =>
          `<span style="--nc:${m.color}">${m.icon} ${m.label}</span>`).join('')}</div></div>`
    : `<div id="stage-combat">${mapHtml(state, false)}
        <div id="enemies">${state.enemies.map((e) => enemyHtml(state, e)).join('')}</div>
        <div class="stage-hint">${state.selectedUid != null
          ? '🎯 Choose a target for the selected card (click card again to cancel)'
          : `Plant ✦ Spore — it blooms on their turn and spreads ⛓ · ${aliveEnemies(state).length} on the bench`}</div>
      </div>`;
  return `<div id="app">
    <header>
      <div class="logo">🍄 SPORE COURT</div>
      <div class="head-mid">${nodeLabel}</div>
      <div class="head-right">seed <b>${esc(state.seed)}</b> · deck <b>${state.deck.length}</b> · ◆ <b>${state.gold}</b> · blooms <b>${state.totalBlooms} ✿</b></div>
    </header>
    <div id="layout">
      <main>${stage}${onMap ? deckStrip(state) : handHtml(state)}</main>
      ${rightPanel(state)}
    </div>
    ${modalHtml(state)}
  </div>`;
}

export { hasMutation };
