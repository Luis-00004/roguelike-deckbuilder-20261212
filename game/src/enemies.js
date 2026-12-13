// The court's staff: seven enemy kinds plus the Pale Regent who judges you.
// Each kind owns an intent deck; combat.js rolls the next intent from it so
// the icon above a head is always an honest promise of its next move.
// Intent kinds: attack (dmg × hits), block, buff (+Strength), curse (Rot
// into your discard), debuff (Weak/Vulnerable on you), spores (counter-
// spores planted on YOU), summon (boss only).

export const ENEMY_DEFS = {
  gloamcap: { name: 'Gloamcap Bailiff', hp: 34, cap: '#2dd4bf', capDark: '#0f766e', robe: '#134e4a', shape: 'round',
    intents: [{ kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 9 }, { kind: 'block', amount: 8 }] },
  mite: { name: 'Amber Mite', hp: 22, cap: '#f59e0b', capDark: '#b45309', robe: '#78350f', shape: 'pointy',
    intents: [{ kind: 'attack', dmg: 4, hits: 2 }, { kind: 'buff', amount: 2 }, { kind: 'attack', dmg: 6 }] },
  scribe: { name: 'Thorn Scribe', hp: 30, cap: '#a78bfa', capDark: '#7c3aed', robe: '#4c1d95', shape: 'tall',
    intents: [{ kind: 'curse' }, { kind: 'attack', dmg: 8 }, { kind: 'debuff', weak: 1, vuln: 1 }] },
  widow: { name: 'Widowcap', hp: 40, cap: '#f472b6', capDark: '#be185d', robe: '#500724', shape: 'wide',
    intents: [{ kind: 'spores', amount: 3 }, { kind: 'attack', dmg: 10 }, { kind: 'attack', dmg: 5, hits: 2 }] },
  brute: { name: 'Ironcap Brute', hp: 58, cap: '#94a3b8', capDark: '#475569', robe: '#1e293b', shape: 'round',
    intents: [{ kind: 'attack', dmg: 13 }, { kind: 'block', amount: 14 }, { kind: 'attack', dmg: 8, hits: 2 }] },
  wraith: { name: 'Pollen Wraith', hp: 36, cap: '#67e8f9', capDark: '#0891b2', robe: '#164e63', shape: 'tall',
    intents: [{ kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 6, hits: 3 }, { kind: 'spores', amount: 2 }] },
  usher: { name: 'Gilded Usher', hp: 46, cap: '#facc15', capDark: '#a16207', robe: '#713f12', shape: 'wide',
    intents: [{ kind: 'buff', amount: 3 }, { kind: 'attack', dmg: 11 }, { kind: 'block', amount: 10 }] },
  regent: { name: 'THE PALE REGENT', hp: 152, cap: '#f8fafc', capDark: '#cbd5e1', robe: '#312e81', shape: 'crown', boss: true,
    intents: [
      { kind: 'attack', dmg: 12, hits: 2 }, { kind: 'summon' }, { kind: 'curse' },
      { kind: 'attack', dmg: 19 }, { kind: 'block', amount: 18 }, { kind: 'spores', amount: 4 },
    ] },
};

// Which staff show up on which floor; elites field a heavier bench.
const FLOOR_BENCHES = [
  [['gloamcap'], ['gloamcap', 'mite']],
  [['mite', 'scribe'], ['gloamcap', 'mite']],
  [['widow'], ['scribe', 'gloamcap'], ['mite', 'mite', 'scribe']],
  [['brute'], ['widow', 'mite'], ['usher', 'scribe']],
  [['wraith', 'gloamcap'], ['brute', 'mite'], ['widow', 'scribe']],
  [['usher', 'wraith'], ['brute', 'widow'], ['wraith', 'wraith']],
  [['brute', 'usher'], ['widow', 'wraith', 'mite']],
  [['regent']],
];
const ELITE_BENCHES = [['brute', 'usher'], ['widow', 'brute'], ['usher', 'wraith', 'mite']];

let enemyUid = 1;
export function spawnEnemy(defId, floor, rng, elite = false) {
  const def = ENEMY_DEFS[defId];
  const scale = 1 + floor * 0.07 + (elite ? 0.25 : 0);
  const hp = Math.round(def.hp * scale * (0.92 + rng.next() * 0.16));
  return {
    uid: enemyUid++, defId, name: def.name, boss: !!def.boss, elite,
    hp, maxHp: hp, block: 0, spore: 0, vuln: 0, weak: 0, str: elite ? 1 : 0,
    intent: null, intentIndex: rng.int(0, def.intents.length - 1),
  };
}

export function rollIntent(enemy, rng) {
  const def = ENEMY_DEFS[enemy.defId];
  // Mostly walk the intent deck in order (learnable), sometimes skip a card.
  enemy.intentIndex = (enemy.intentIndex + (rng.chance(0.25) ? 2 : 1)) % def.intents.length;
  enemy.intent = { ...def.intents[enemy.intentIndex] };
  return enemy.intent;
}

export function benchForFloor(floor, rng, elite = false) {
  const table = elite ? ELITE_BENCHES : FLOOR_BENCHES[Math.min(floor, 7)];
  return rng.pick(table).map((id) => spawnEnemy(id, floor, rng, elite));
}

export const INTENT_ICON = {
  attack: '⚔', block: '⛨', buff: '▲', curse: '☠', debuff: '▼', spores: '✦', summon: '♟',
};
export function intentLabel(intent, enemy) {
  if (!intent) return '';
  const str = enemy?.str ?? 0;
  switch (intent.kind) {
    case 'attack': return `${intent.dmg + str}${intent.hits ? `×${intent.hits}` : ''}`;
    case 'block': return `${intent.amount}`;
    case 'buff': return `+${intent.amount} STR`;
    case 'curse': return 'ROT';
    case 'debuff': return intent.weak && intent.vuln ? 'WEAK+VULN' : intent.weak ? `${intent.weak} WEAK` : `${intent.vuln} VULN`;
    case 'spores': return `${intent.amount} SPORE→YOU`;
    case 'summon': return 'SUMMON';
    default: return '';
  }
}
