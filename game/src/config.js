export const CYCLE_SECONDS = 180;
export const RESCUE_SECONDS = 24;
export const RESCUE_RADIUS = 310;
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 2100;
export const ITEMS = {
  wood: { name: 'Driftwood', mark: 'I', color: '#d3aa74' },
  reed: { name: 'Marsh reed', mark: 'Y', color: '#a4c79a' },
  berry: { name: 'Sunfruit', mark: '●', color: '#ee9373' },
  glass: { name: 'Saltglass', mark: '◇', color: '#8be2dc' },
  coal: { name: 'Ember', mark: '✦', color: '#ffc36c' },
};
export const RECIPES = [
  { id: 'fire', name: 'Hearth lantern', key: '1', cost: { wood: 3, reed: 2 }, detail: 'Light repels the fog. Feed it wood.', label: 'LIGHT / DEFENSE' },
  { id: 'shelter', name: 'Reed refuge', key: '2', cost: { wood: 4, reed: 4 }, detail: 'Shelter from rain. Rest to mend wounds.', label: 'SHELTER / REST' },
  { id: 'spear', name: 'Saltglass spear', key: '3', cost: { wood: 2, glass: 2 }, detail: 'Longer reach; stronger attacks.', label: 'WEAPON / REACH' },
  { id: 'snare', name: 'Bell snare', key: '4', cost: { reed: 3, glass: 1 }, detail: 'Stuns a creature. Three charges.', label: 'TRAP / CONTROL' },
  { id: 'still', name: 'Dew catcher', key: '5', cost: { wood: 3, reed: 2, glass: 2 }, detail: 'Collects nourishing dew each dawn.', label: 'FOOD / RENEWAL' },
  { id: 'lens', name: 'Beacon lens', key: '6', cost: { glass: 3, wood: 2, coal: 1 }, detail: 'Each lens needs a heart from a different wreck.', label: 'RESCUE / OBJECTIVE' },
];
export const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
export const distance = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let mixed = Math.imul(state ^ state >>> 15, 1 | state);
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed);
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
  };
}
