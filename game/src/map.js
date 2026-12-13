// The mycelium map: eight floors of nodes strung on a diagonal that climbs
// left → right, like a hyphal thread reaching for the Regent's bench.
// Each node links to one or two nodes on the next floor; you may only walk
// along a living thread from where you stand.

export const NODE_META = {
  combat: { icon: '⚔', label: 'Hearing', color: '#2dd4bf' },
  elite: { icon: '♜', label: 'Elite Bench', color: '#f472b6' },
  rest: { icon: '☾', label: 'Rest Hollow', color: '#a78bfa' },
  event: { icon: '✦', label: 'Amber Market', color: '#fbbf24' },
  boss: { icon: '♛', label: 'Pale Regent', color: '#f8fafc' },
  start: { icon: '❧', label: 'Spore Gate', color: '#34d399' },
};

const FLOOR_SHAPE = [1, 2, 3, 2, 3, 2, 2, 1]; // nodes per floor, boss last
const FLOOR_KINDS = [
  ['combat'],
  ['combat', 'event'],
  ['combat', 'combat', 'rest'],
  ['elite', 'combat'],
  ['combat', 'event', 'combat'],
  ['elite', 'rest'],
  ['rest', 'combat'],
  ['boss'],
];

export function generateMap(rng) {
  const floors = FLOOR_SHAPE.map((count, floor) => {
    const kinds = rng.shuffle(FLOOR_KINDS[floor]);
    return Array.from({ length: count }, (_, i) => ({
      id: `f${floor}n${i}`,
      floor,
      kind: kinds[i % kinds.length],
      // Diagonal spine: x climbs with the floor, y climbs too, branches
      // fan out perpendicular to the spine.
      x: 6 + floor * 12.4,
      y: 82 - floor * 9.5 + (i - (count - 1) / 2) * 17,
      next: [],
      done: false,
    }));
  });
  for (let f = 0; f < floors.length - 1; f++) {
    for (const node of floors[f]) {
      const sorted = [...floors[f + 1]].sort((a, b) => Math.abs(a.y - node.y) - Math.abs(b.y - node.y));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Guarantee every next-floor node is reachable from somewhere.
    for (const target of floors[f + 1]) {
      if (!floors[f].some((n) => n.next.includes(target.id))) {
        const nearest = [...floors[f]].sort((a, b) => Math.abs(a.y - target.y) - Math.abs(b.y - target.y))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return floors.flat();
}

export function nodeById(map, id) { return map.find((n) => n.id === id); }

// Nodes you may walk to now: floor 0 at the start, else the threads out of
// the node you just cleared.
export function reachableNodes(state) {
  if (!state.currentNodeId) return state.map.filter((n) => n.floor === 0);
  const here = nodeById(state.map, state.currentNodeId);
  return here.next.map((id) => nodeById(state.map, id)).filter((n) => n && !n.done);
}
