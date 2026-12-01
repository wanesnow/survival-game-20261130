import { createRandom, WORLD_WIDTH, WORLD_HEIGHT, distance } from './config.js';

export function createSaltOrchard(seed = 7319) {
  const random = createRandom(seed);
  const islands = [
    { x: 1260, y: 1050, rx: 550, ry: 345, name: 'THE SALT ORCHARD', color: '#76866a' },
    { x: 780, y: 690, rx: 310, ry: 205, name: 'REEDBANK', color: '#7d9074' },
    { x: 1770, y: 760, rx: 335, ry: 245, name: 'GLASS SHOAL', color: '#879580' },
    { x: 1630, y: 1460, rx: 335, ry: 220, name: 'THE PALE GROVE', color: '#7e8b71' },
    { x: 660, y: 1320, rx: 285, ry: 220, name: 'SUNFRUIT BANK', color: '#8b916c' },
    { x: 1130, y: 380, rx: 245, ry: 180, name: 'OLD BELL ISLE', color: '#879285' },
  ];
  for (const island of islands) {
    island.points = Array.from({ length: 26 }, (_, index) => {
      const angle = index / 26 * Math.PI * 2;
      const ripple = 0.92 + random() * 0.16;
      return { x: island.x + Math.cos(angle) * island.rx * ripple, y: island.y + Math.sin(angle) * island.ry * ripple };
    });
  }
  const world = { seed, islands, nodes: [], decorations: [], enemies: [], structures: [], particles: [], texts: [], salvage: [
    { name: 'The Reed Courier', x: 1480, y: 1255, tideLimit: 0.6, opened: false, supplies: { wood: 4, reed: 3, glass: 3 } },
    { name: 'The Sunfruit Skiff', x: 835, y: 790, tideLimit: 0.6, opened: false, supplies: { wood: 3, berry: 4, glass: 3 } },
    { name: 'The Glass Pilgrim', x: 1710, y: 930, tideLimit: 0.6, opened: false, supplies: { wood: 5, reed: 2, glass: 5 } },
  ], beacon: { x: 1350, y: 860, lenses: 0, charge: 0 }, random, width: WORLD_WIDTH, height: WORLD_HEIGHT };
  let serial = 0;
  for (const island of islands) {
    for (let index = 0; index < 33; index++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 0.87;
      const x = island.x + Math.cos(angle) * island.rx * radius;
      const y = island.y + Math.sin(angle) * island.ry * radius;
      if (Math.hypot(x - 1260, y - 1050) < 115 || Math.hypot(x - 1350, y - 860) < 100 || world.salvage.some(site => Math.hypot(x - site.x, y - site.y) < 72)) continue;
      const kind = island.name === 'GLASS SHOAL' ? (index % 3 === 0 ? 'wood' : 'glass') : ['wood', 'reed', 'berry', 'wood', 'reed', 'glass'][index % 6];
      world.nodes.push({ id: serial++, kind, x, y, remaining: kind === 'wood' ? 4 : 3, harvest: 0, variation: random(), respawn: 0 });
    }
    for (let index = 0; index < 155; index++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 0.99;
      world.decorations.push({ x: island.x + Math.cos(angle) * island.rx * radius, y: island.y + Math.sin(angle) * island.ry * radius, kind: index % 5, size: 3 + random() * 8, angle: random() * 6.28 });
    }
  }
  const startingNodes = [
    ['wood', 1190, 1040], ['reed', 1280, 1160], ['berry', 1100, 1110], ['glass', 1460, 1030], ['wood', 1120, 980], ['reed', 1350, 1130],
  ];
  for (const [kind, x, y] of startingNodes) world.nodes.push({ id: serial++, kind, x, y, remaining: 5, harvest: 0, variation: random(), respawn: 0 });
  world.enemies.push(createCreature('crab', 1640, 1170, random), createCreature('crab', 970, 950, random));
  return world;
}

export function landDepth(world, x, y) {
  let best = 5;
  for (const island of world.islands) best = Math.min(best, Math.hypot((x - island.x) / island.rx, (y - island.y) / island.ry));
  return best;
}

export function createCreature(kind, x, y, random) {
  return { kind, x, y, originX: x, originY: y, hp: kind === 'wraith' ? 56 : kind === 'crab' ? 36 : 22, phase: random() * 6.28, attack: 0, windup: 0, stunned: 0, hurt: 0, retreat: 0 };
}

export function closestInteractable(state) {
  const player = state.player;
  const choices = state.world.nodes.filter(node => node.remaining > 0).map(node => ({ ...node, type: 'node', ref: node }));
  for (const structure of state.world.structures) choices.push({ ...structure, type: 'structure', ref: structure });
  for (const site of state.world.salvage) if (!site.opened) choices.push({ ...site, type: 'salvage', ref: site });
  choices.push({ ...state.world.beacon, type: 'beacon', ref: state.world.beacon });
  let nearest = null;
  let nearestDistance = 78;
  for (const choice of choices) {
    const candidateDistance = distance(player, choice);
    if (candidateDistance < nearestDistance) { nearest = choice; nearestDistance = candidateDistance; }
  }
  return nearest;
}
