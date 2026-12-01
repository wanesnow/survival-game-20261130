import { ITEMS } from './config.js';

export function rearmBellSnare(state, snare) {
  if (state.mode !== 'playing' || snare.kind !== 'snare') return { rearmed: false, message: '' };
  if (snare.charges >= 3) return { rearmed: false, message: 'Bell snare is fully armed. Save your reeds.' };
  if (state.inventory.reed < 1) return { rearmed: false, message: 'Rearming costs one marsh reed per charge. Gather reeds or save this trap for later.' };
  state.inventory.reed--;
  snare.charges++;
  return { rearmed: true, message: `Bell snare rearmed. ${snare.charges}/3 charges; one reed spent.` };
}

export function describeTendingInteraction(state, target) {
  if (target.type === 'node') return { label: 'E  GATHER ' + ITEMS[target.kind].name.toUpperCase(), detail: target.ref.remaining + ' remaining', actionable: true };
  if (target.type === 'salvage') return { label: state.tide > target.ref.tideLimit ? 'WAIT FOR LOW TIDE' : 'E  SALVAGE WRECK HEART', detail: state.tide > target.ref.tideLimit ? 'RETURN WHEN THE WATER FALLS' : 'ONE HEART · GUARDIAN WAKES', actionable: state.tide <= target.ref.tideLimit };
  if (target.type === 'beacon') return { label: target.ref.charge >= 100 ? 'THE SIGNAL IS LIT' : 'E  TEND BEACON', detail: target.ref.lenses < 3 ? 'FIT THREE WRECK HEARTS [6]' : target.ref.charge >= 100 ? 'HOLD THE BEACON CIRCLE' : '1 WOOD · +25 SIGNAL', actionable: target.ref.lenses === 3 && target.ref.charge < 100 };
  if (target.kind === 'fire') return { label: target.ref.fuel > 85 ? 'HEARTH IS BRIGHT' : 'E  FEED DRIFTWOOD', detail: target.ref.fuel > 85 ? 'SAVE WOOD FOR THE DARK' : state.inventory.wood ? '1 WOOD · +40 FIRELIGHT' : 'NEEDS 1 DRIFTWOOD', actionable: target.ref.fuel <= 85 };
  if (target.kind === 'still') return { label: target.ref.dew ? 'E  COLLECT SWEET DEW' : 'DEW IS GATHERING', detail: target.ref.dew ? '1 DEW · +2 SUNFRUIT' : 'FILLS FASTER IN RAIN', actionable: target.ref.dew > 0 };
  if (target.kind === 'snare') return { label: target.ref.charges >= 3 ? 'BELL SNARE IS ARMED' : 'E  REARM BELL SNARE', detail: target.ref.charges >= 3 ? '3 / 3 CHARGES' : state.inventory.reed ? '1 REED · +1 CHARGE' : 'NEEDS 1 MARSH REED', actionable: target.ref.charges < 3 };
  return { label: 'REST BESIDE HEARTH', detail: 'LIT HEARTH + FOOD · HEAL', actionable: false };
}
