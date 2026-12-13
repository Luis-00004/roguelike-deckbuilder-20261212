// The card pool and the mutation pool of SPORE COURT.
//
// A card definition is data, not code: `fx` lists what playing it does and
// combat.js interprets the list. That keeps 26 cards readable in one table
// and lets upgrades be a second, stronger `up` effect list on the same card.
// Effect keys: dmg, hits, spore (target), sporeAll, block, draw, energy,
// vuln, weak, weakAll, heal, selfHurt, graft (copy a random card in hand),
// detonate (burst every spore on every enemy), detonateOne, power, exhaust.

export const CARD_DEFS = [
  // ---- starter deck pieces --------------------------------------------
  { id: 'dart', name: 'Spore Dart', cost: 1, type: 'attack', target: 'enemy', icon: '✦', hue: 168,
    fx: { dmg: 5, spore: 2 }, up: { dmg: 8, spore: 3 }, flavor: 'The court plants its evidence.' },
  { id: 'guard', name: 'Cap Guard', cost: 1, type: 'skill', target: 'none', icon: '⛨', hue: 190,
    fx: { block: 7 }, up: { block: 10 }, flavor: 'A cap held high, a verdict held off.' },
  { id: 'surge', name: 'Bloom Surge', cost: 2, type: 'attack', target: 'none', icon: '✺', hue: 285,
    fx: { detonate: 2 }, up: { detonate: 3 }, flavor: 'Every spore answers at once.' },
  { id: 'cultivate', name: 'Cultivate', cost: 1, type: 'skill', target: 'none', icon: '❧', hue: 130,
    fx: { draw: 2 }, up: { draw: 3 }, flavor: 'Tend the network; it tends you back.' },

  // ---- reward pool: spore planters ------------------------------------
  { id: 'needle', name: 'Needle Rain', cost: 1, type: 'attack', target: 'all', icon: '☂', hue: 168,
    fx: { dmg: 4, sporeAll: 1 }, up: { dmg: 6, sporeAll: 2 }, flavor: 'It rains upward in the court.' },
  { id: 'pollennight', name: 'Night Pollen', cost: 1, type: 'skill', target: 'enemy', icon: '☾', hue: 265,
    fx: { spore: 5 }, up: { spore: 8 }, flavor: 'Sleep, and wake up blooming.' },
  { id: 'cloud', name: 'Sporecloud', cost: 1, type: 'skill', target: 'none', icon: '☁', hue: 285,
    fx: { sporeAll: 3, exhaust: true }, up: { sporeAll: 5, exhaust: true }, flavor: 'The whole bench breathes it in.' },
  { id: 'elder', name: 'Elder Cap', cost: 2, type: 'attack', target: 'enemy', icon: '♛', hue: 35,
    fx: { dmg: 9, spore: 4 }, up: { dmg: 13, spore: 6 }, flavor: 'Seniority, weaponised.' },
  { id: 'thornslam', name: 'Thorncap Slam', cost: 2, type: 'attack', target: 'enemy', icon: '⚒', hue: 15,
    fx: { dmg: 12, spore: 1 }, up: { dmg: 17, spore: 2 }, flavor: 'Objection. Sustained. Repeatedly.' },
  { id: 'quickcap', name: 'Quickcap', cost: 0, type: 'attack', target: 'enemy', icon: '➤', hue: 55,
    fx: { dmg: 3, draw: 1 }, up: { dmg: 5, draw: 1 }, flavor: 'Fast enough to surprise itself.' },
  { id: 'widow', name: "Widow's Kiss", cost: 1, type: 'attack', target: 'enemy', icon: '♥', hue: 330,
    fx: { dmg: 8, vuln: 2 }, up: { dmg: 11, vuln: 3 }, flavor: 'She only kisses the condemned.' },
  { id: 'verdict', name: 'Pale Verdict', cost: 2, type: 'attack', target: 'enemy', icon: '⚖', hue: 45,
    fx: { dmg: 16, weak: 1 }, up: { dmg: 22, weak: 2 }, flavor: 'Guilty. The gavel is a mushroom.' },
  { id: 'chain', name: 'Chain Bloom', cost: 1, type: 'attack', target: 'enemy', icon: '⛓', hue: 285,
    fx: { detonateOne: 3 }, up: { detonateOne: 5 }, flavor: 'One bloom pulls the next one down.' },
  { id: 'siphon', name: 'Siphon Bloom', cost: 1, type: 'attack', target: 'none', icon: '♨', hue: 150,
    fx: { detonate: 1, healPer: 1 }, up: { detonate: 2, healPer: 1 }, flavor: 'Their flowers, your medicine.' },

  // ---- reward pool: defence, draw, energy ------------------------------
  { id: 'veil', name: 'Verdant Veil', cost: 1, type: 'skill', target: 'none', icon: '❀', hue: 150,
    fx: { block: 8, sporeAll: 1 }, up: { block: 12, sporeAll: 2 }, flavor: 'Hide behind the garden.' },
  { id: 'roots', name: 'Deep Roots', cost: 1, type: 'skill', target: 'none', icon: '♧', hue: 110,
    fx: { block: 9, draw: 1 }, up: { block: 13, draw: 1 }, flavor: 'Nothing uproots the patient.' },
  { id: 'chitin', name: 'Chitin Plate', cost: 2, type: 'skill', target: 'none', icon: '⬢', hue: 200,
    fx: { block: 16 }, up: { block: 22 }, flavor: 'Borrowed armour, never returned.' },
  { id: 'sporeward', name: 'Spore Ward', cost: 1, type: 'skill', target: 'none', icon: '✿', hue: 175,
    fx: { blockPerSpore: 2 }, up: { blockPerSpore: 3 }, flavor: 'Your infections guard you.' },
  { id: 'photosynth', name: 'Photosynth', cost: 0, type: 'skill', target: 'none', icon: '☀', hue: 50,
    fx: { energy: 2, exhaust: true }, up: { energy: 2, draw: 1, exhaust: true }, flavor: 'Stolen sunlight, spent at once.' },
  { id: 'amber', name: 'Amber Resin', cost: 1, type: 'skill', target: 'none', icon: '◆', hue: 38,
    fx: { block: 6, energy: 1 }, up: { block: 9, energy: 1 }, flavor: 'Preserved mid-decision.' },
  { id: 'reclaim', name: 'Reclaim', cost: 0, type: 'skill', target: 'none', icon: '↺', hue: 210,
    fx: { draw: 3, exhaust: true }, up: { draw: 4, exhaust: true }, flavor: 'The discard pile remembers you.' },
  { id: 'tithe', name: 'Spore Tithe', cost: 0, type: 'skill', target: 'none', icon: '✚', hue: 340,
    fx: { selfHurt: 3, energy: 2, draw: 2 }, up: { selfHurt: 3, energy: 2, draw: 3 }, flavor: 'The court accepts payment in person.' },
  { id: 'hyphalnet', name: 'Hyphal Net', cost: 1, type: 'skill', target: 'none', icon: '⌗', hue: 230,
    fx: { weakAll: 2, sporeAll: 1 }, up: { weakAll: 3, sporeAll: 2 }, flavor: 'Every step arrives tangled.' },
  { id: 'mend', name: 'Mycelial Mend', cost: 1, type: 'skill', target: 'none', icon: '✚', hue: 140,
    fx: { heal: 7, exhaust: true }, up: { heal: 11, exhaust: true }, flavor: 'Stitched by a thousand threads.' },

  // ---- reward pool: grafting and powers --------------------------------
  { id: 'graft', name: 'Mirror Graft', cost: 1, type: 'skill', target: 'none', icon: '⧉', hue: 300,
    fx: { graft: 1, exhaust: true }, up: { graft: 2, exhaust: true }, flavor: 'One card, twice the alibi.' },
  { id: 'knife', name: 'Grafting Knife', cost: 1, type: 'attack', target: 'enemy', icon: '🗡', hue: 320,
    fx: { dmg: 7, graft: 1 }, up: { dmg: 10, graft: 1 }, flavor: 'Cut here. Grow there.' },
  { id: 'courtform', name: 'Court in Session', cost: 2, type: 'power', target: 'none', icon: '♜', hue: 45,
    fx: { power: 'bloomBonus' }, up: { power: 'bloomBonus2' }, flavor: 'Blooms deal +2 damage. Order!' },
  { id: 'ironform', name: 'Ironcap Form', cost: 1, type: 'power', target: 'none', icon: '⬣', hue: 205,
    fx: { power: 'turnBlock' }, up: { power: 'turnBlock2' }, flavor: 'Gain 4 Block each turn.' },

  // ---- curses the court hands you --------------------------------------
  { id: 'rot', name: 'Rot', cost: 99, type: 'curse', target: 'none', icon: '☠', hue: 90,
    fx: {}, up: {}, flavor: 'Unplayable. It just sits there, rotting.' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_DEFS.map((c) => [c.id, c]));
export const REWARD_POOL = CARD_DEFS.filter((c) => !['dart', 'guard', 'surge', 'cultivate', 'rot'].includes(c.id));

let uidCounter = 1;
export function makeCard(defId, upgraded = false) {
  return { uid: uidCounter++, defId, upgraded };
}
export function starterDeck() {
  return [
    ...Array.from({ length: 4 }, () => makeCard('dart')),
    ...Array.from({ length: 4 }, () => makeCard('guard')),
    makeCard('surge'),
    makeCard('cultivate'),
  ];
}
export function cardDef(card) { return CARD_BY_ID[card.defId]; }
export function cardFx(card) { const d = cardDef(card); return card.upgraded ? d.up : d.fx; }
export function cardName(card) { return cardDef(card).name + (card.upgraded ? '+' : ''); }

// Human-readable effect lines, generated from the same fx data combat uses,
// so the printed card can never promise something the engine does not do.
export function describeFx(fx) {
  const lines = [];
  if (fx.dmg) lines.push(`Deal ${fx.dmg} damage${fx.hits ? ` ×${fx.hits}` : ''}.`);
  if (fx.spore) lines.push(`Plant ${fx.spore} Spore.`);
  if (fx.sporeAll) lines.push(`Plant ${fx.sporeAll} Spore on ALL enemies.`);
  if (fx.detonate) lines.push(`DETONATE: every Spore bursts for ${fx.detonate} damage.`);
  if (fx.detonateOne) lines.push(`DETONATE target: each Spore bursts for ${fx.detonateOne}.`);
  if (fx.healPer) lines.push(`Heal ${fx.healPer} per Spore burst.`);
  if (fx.block) lines.push(`Gain ${fx.block} Block.`);
  if (fx.blockPerSpore) lines.push(`Gain ${fx.blockPerSpore} Block per Spore in play.`);
  if (fx.draw) lines.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) lines.push(`Gain ${fx.energy} Energy.`);
  if (fx.vuln) lines.push(`Apply ${fx.vuln} Vulnerable.`);
  if (fx.weak) lines.push(`Apply ${fx.weak} Weak.`);
  if (fx.weakAll) lines.push(`Apply ${fx.weakAll} Weak to ALL.`);
  if (fx.heal) lines.push(`Heal ${fx.heal} HP.`);
  if (fx.selfHurt) lines.push(`Lose ${fx.selfHurt} HP.`);
  if (fx.graft) lines.push(`GRAFT: copy ${fx.graft} random card${fx.graft > 1 ? 's' : ''} in hand.`);
  if (fx.power === 'bloomBonus') lines.push('POWER: Blooms deal +2 damage.');
  if (fx.power === 'bloomBonus2') lines.push('POWER: Blooms deal +3 damage.');
  if (fx.power === 'turnBlock') lines.push('POWER: gain 4 Block each turn.');
  if (fx.power === 'turnBlock2') lines.push('POWER: gain 6 Block each turn.');
  if (fx.exhaust) lines.push('Exhaust.');
  return lines;
}

// Controlled mutation: every 10 blooms the court offers one permanent change.
// Mutations are the run's build identity — they stack with card choices.
export const BLOOMS_PER_MUTATION = 10;
export const MUTATIONS = [
  { id: 'heart', icon: '♥', name: 'Sunless Heart', text: '+1 Energy every turn.' },
  { id: 'twin', icon: '⛓', name: 'Twin Hyphae', text: 'Blooms spread 2 Spore to each neighbour.' },
  { id: 'hide', icon: '⛨', name: 'Bloomhide', text: 'Gain 3 Block whenever a Bloom fires.' },
  { id: 'widecap', icon: '❧', name: 'Wide Cap', text: 'Draw +1 card every turn.' },
  { id: 'amberblood', icon: '✚', name: 'Amber Blood', text: 'Heal 1 HP whenever a Bloom fires.' },
  { id: 'dense', icon: '✦', name: 'Dense Spores', text: 'Your cards plant +1 extra Spore.' },
  { id: 'thorn', icon: '⚔', name: 'Thorn Court', text: 'Blooms deal +2 damage.' },
  { id: 'deepdeck', icon: '♛', name: 'Deep Roots+', text: '+12 Max HP and heal 12 now.' },
];
export const MUTATION_BY_ID = Object.fromEntries(MUTATIONS.map((m) => [m.id, m]));
