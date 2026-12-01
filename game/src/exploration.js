import { distance } from './config.js';
import { createCreature } from './world.js';

export function availableBellglassHearts(state) {
  const recovered = state.world.salvage.filter(site => site.opened).length;
  return Math.max(0, recovered - state.world.beacon.lenses);
}

export function salvageAtLowTide(state, site) {
  if (site.opened) return { opened: false, message: 'Only an empty hull remains.' };
  if (state.tide > site.tideLimit) return { opened: false, message: 'The tide covers this wreck. Return when the water falls.' };
  site.opened = true;
  for (const [kind, count] of Object.entries(site.supplies)) state.inventory[kind] += count;
  state.stats.salvaged++;
  const guardian = createCreature('crab', site.x + 100, site.y + 45, state.world.random);
  state.world.enemies.push(guardian);
  return { opened: true, message: site.name + ' recovered. One bellglass heart for a beacon lens — and a guardian woke up.' };
}

export function temperHearthWithSaltglass(state) {
  const hearth = state.world.structures.find(structure => structure.kind === 'fire' && distance(state.player, structure) < 110);
  if (!hearth) return { upgraded: false, message: 'Stand beside your hearth to temper its lantern.' };
  if (hearth.ward) return { upgraded: false, message: 'This hearth already holds a saltglass ward.' };
  if (state.inventory.glass < 2 || state.inventory.coal < 1) return { upgraded: false, message: 'A saltglass ward costs 2 glass and 1 ember — the same supplies the ferry needs.' };
  state.inventory.glass -= 2;
  state.inventory.coal--;
  hearth.ward = true;
  return { upgraded: true, position: hearth, message: 'Saltglass ward tempered. A wider firelight circle now repels fog striders.' };
}

export function nearestUnsalvagedWreck(state) {
  return state.world.salvage.filter(site => !site.opened).sort((first, second) => distance(state.player, first) - distance(state.player, second))[0] || null;
}
