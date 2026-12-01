import { RESCUE_SECONDS, RESCUE_RADIUS, clamp } from './config.js';
import { createCreature } from './world.js';
import { createOrchardCrown } from './crown.js';

const SIGNAL_WAVES = [
  { time: 0, creatures: ['crown', 'moth'], angles: [0.35, 3.6] },
  { time: 8, creatures: ['wraith', 'moth'], angles: [1.2, 4.6] },
  { time: 16, creatures: ['moth', 'wraith'], angles: [2.4, 5.7] },
];

export function keeperWithinBeaconCircle(state) {
  return Math.hypot(state.player.x - state.world.beacon.x, (state.player.y - state.world.beacon.y) * 1.4) <= RESCUE_RADIUS;
}

export function updateFerryDefense(state, delta) {
  const beacon = state.world.beacon;
  const messages = [];
  if (state.mode !== 'playing' || state.player.hp <= 0 || beacon.charge < 100 || beacon.lenses < 3) return messages;
  if (!state.rescueDefense) state.rescueDefense = { wave: 0, rifts: [] };
  const defense = state.rescueDefense;
  if (!keeperWithinBeaconCircle(state)) {
    if (!defense.away) messages.push('The fog hides your light. Return inside the beacon circle to guide the ferry.');
    defense.away = true;
    return messages;
  }
  if (defense.away) messages.push('The ferry sees your light again. Hold the crossing.');
  defense.away = false;
  const wave = SIGNAL_WAVES[defense.wave];
  if (wave && state.rescue >= wave.time) {
    defense.wave++;
    for (const [index, kind] of wave.creatures.entries()) {
      const angle = wave.angles[index];
      defense.rifts.push({ x: clamp(beacon.x + Math.cos(angle) * 320, 80, state.world.width - 80), y: clamp(beacon.y + Math.sin(angle) * 320, 80, state.world.height - 80), kind, warning: 2.2 });
    }
    messages.push(defense.wave === 1 ? 'The Orchard Crown answers. A ward slows it; snares and flares buy time. Dodge its bell ring.' : `The fog answers again. Signal wave ${defense.wave}/3 — watch the gathering lights.`);
  }
  defense.rifts = defense.rifts.filter(rift => {
    rift.warning -= delta;
    if (rift.warning > 0) return true;
    const creature = rift.kind === 'crown' ? createOrchardCrown(rift.x, rift.y, state.world.random) : createCreature(rift.kind, rift.x, rift.y, state.world.random);
    creature.signalbound = true;
    state.world.enemies.push(creature);
    return false;
  });
  state.rescue = Math.min(RESCUE_SECONDS, state.rescue + delta);
  if (state.rescue >= RESCUE_SECONDS) {
    state.mode = 'won';
    messages.push('A lantern on the water. You held the last light. The ferryman heard you.');
  }
  return messages;
}

export function paintSignalWaveWarnings(context, state) {
  if (!state.rescueDefense || state.world.beacon.charge < 100) return;
  const beacon = state.world.beacon;
  context.save();
  context.strokeStyle = state.rescueDefense.away ? '#edbe85aa' : '#b8dbc170'; context.lineWidth = 1.5;
  context.beginPath(); context.ellipse(beacon.x, beacon.y, RESCUE_RADIUS, RESCUE_RADIUS / 1.4, 0, 0, Math.PI * 2); context.stroke();
  context.strokeStyle = '#fff0bf85'; context.lineWidth = 2;
  const radius = 30 + (state.time * 28 % 190);
  context.globalAlpha = 1 - (radius - 30) / 190;
  context.beginPath(); context.ellipse(beacon.x, beacon.y - 12, radius, radius * 0.5, 0, 0, Math.PI * 2); context.stroke();
  context.globalAlpha = 1;
  for (const rift of state.rescueDefense.rifts) {
    const pulse = 1 + Math.sin(state.time * 8) * 0.08;
    const glow = context.createRadialGradient(rift.x, rift.y - 18, 0, rift.x, rift.y - 18, 75);
    glow.addColorStop(0, '#bde9d465'); glow.addColorStop(1, '#8fd9c600');
    context.fillStyle = glow; context.fillRect(rift.x - 75, rift.y - 93, 150, 150);
    context.strokeStyle = '#f2ba86'; context.lineWidth = 2;
    context.beginPath(); context.ellipse(rift.x, rift.y, 34 * pulse, 16 * pulse, 0, 0, Math.PI * 2); context.stroke();
    context.fillStyle = '#fff0b8'; context.font = 'bold 10px sans-serif'; context.textAlign = 'center';
    context.fillText(rift.kind === 'crown' ? 'THE ORCHARD CROWN' : 'THE FOG GATHERS', rift.x, rift.y - 58);
  }
  context.restore();
}
