import { CYCLE_SECONDS, RECIPES, ITEMS, clamp, distance } from './config.js';
import { createSaltOrchard, landDepth, createCreature, closestInteractable } from './world.js';
import { salvageAtLowTide, temperHearthWithSaltglass, availableBellglassHearts } from './exploration.js';
import { updateFerryDefense } from './rescue.js';
import { updateOrchardCrown } from './crown.js';
import { tideHeightAt } from './tides.js';
import { rearmBellSnare } from './tending.js';

export function createSurvivalState(seed) {
  return {
    world: createSaltOrchard(seed), mode: 'title', time: 0, day: 1, night: 0, weather: 'clear', tide: tideHeightAt(0),
    player: { x: 1260, y: 1050, hp: 100, hunger: 92, warmth: 100, stamina: 100, lamp: 100, angle: -0.3, attack: 0, invulnerable: 0, walking: 0, spear: false },
    inventory: { wood: 2, reed: 1, berry: 2, glass: 0, coal: 0 },
    build: null, preview: null, interact: null, gatherProgress: 0, gatherTarget: null, spawnClock: 12, shake: 0, flare: 0, flareCooldown: 0,
    message: 'The orchard is quiet. It will not stay that way.', messageTime: 6,
    journal: ['Three wrecks hold three bellglass hearts. Make them into lenses, and the ferryman will answer.'],
    stats: { gathered: 0, built: 0, defeated: 0, nights: 0, salvaged: 0 }, rescue: 0, rescueDefense: null,
  };
}

export function announce(state, text, sound, event = 'gather') {
  state.message = text;
  state.messageTime = 5;
  if (state.journal[0] !== text) state.journal.unshift(text);
  state.journal.length = Math.min(12, state.journal.length);
  sound?.play(event);
}

export function canAfford(state, recipe) {
  if (recipe.id === 'lens' && availableBellglassHearts(state) < 1) return false;
  return Object.entries(recipe.cost).every(([kind, count]) => state.inventory[kind] >= count);
}

export function selectCraft(state, recipeId, sound) {
  const recipe = RECIPES.find(candidate => candidate.id === recipeId);
  if (!recipe || state.mode !== 'playing') return;
  if (recipeId === 'lens' && state.world.beacon.lenses >= 3) { announce(state, 'All three lenses are fitted. Hold E at the beacon to light the signal.', sound, ''); return; }
  if (recipeId === 'lens' && availableBellglassHearts(state) < 1) { announce(state, 'Each lens needs a bellglass heart. Salvage an unopened wreck at low tide; Tab opens your chart.', sound, ''); return; }
  if (!canAfford(state, recipe)) { announce(state, 'Gather more supplies for ' + recipe.name.toLowerCase() + '.', sound, ''); return; }
  if (recipeId === 'spear') {
    if (state.player.spear) { announce(state, 'Your saltglass spear is already ready.', sound, ''); return; }
    spendRecipe(state, recipe);
    state.player.spear = true;
    announce(state, 'Saltglass spear crafted. Keep the fog at arm’s length.', sound, 'build');
    return;
  }
  if (recipeId === 'lens') {
    if (distance(state.player, state.world.beacon) > 115) { announce(state, 'Bring these supplies to the old beacon, north of camp.', sound, ''); return; }
    if (state.world.beacon.lenses >= 3) return;
    spendRecipe(state, recipe);
    state.world.beacon.lenses++;
    announce(state, `Beacon lens ${state.world.beacon.lenses}/3 fitted. ${state.world.beacon.lenses === 3 ? 'Hold E to light the signal.' : 'The ferryman is one step closer.'}`, sound, 'bell');
    return;
  }
  state.build = recipeId;
  announce(state, 'Choose dry ground. Click to build; Esc cancels.', sound, '');
}

function spendRecipe(state, recipe) {
  for (const [kind, count] of Object.entries(recipe.cost)) state.inventory[kind] -= count;
}

export function placeStructure(state, position, sound) {
  const recipe = RECIPES.find(candidate => candidate.id === state.build);
  if (!recipe || !canAfford(state, recipe)) { state.build = null; return false; }
  if (distance(state.player, position) > 155 || landDepth(state.world, position.x, position.y) > 0.92 || state.world.structures.some(structure => distance(position, structure) < 60) || distance(position, state.world.beacon) < 70) {
    announce(state, 'Build nearby, on dry ground, away from other structures.', sound, '');
    return false;
  }
  spendRecipe(state, recipe);
  const structure = { kind: state.build, x: position.x, y: position.y, fuel: state.build === 'fire' ? 90 : 0, timer: 0, charges: state.build === 'snare' ? 3 : 0, dew: 0, hp: 100 };
  state.world.structures.push(structure);
  state.stats.built++;
  state.build = null;
  burstParticles(state, position, '#ffd58a', 20);
  announce(state, recipe.name + ' built. A little more of this place is yours.', sound, 'build');
  return true;
}

export function eatSunfruit(state, sound) {
  if (state.inventory.berry < 1) { announce(state, 'No sunfruit. Look for coral-colored shrubs.', sound, ''); return; }
  state.inventory.berry--;
  const warmMeal = state.world.structures.some(structure => structure.kind === 'fire' && structure.fuel > 0 && distance(state.player, structure) < 140);
  state.player.hunger = clamp(state.player.hunger + (warmMeal ? 34 : 24), 0, 100);
  state.player.hp = clamp(state.player.hp + (warmMeal ? 12 : 3), 0, 100);
  announce(state, warmMeal ? 'Warm sunfruit. +34 food, +12 health.' : 'Sunfruit eaten. +24 food, +3 health.', sound, 'eat');
}

export function burnEmberFlare(state, sound) {
  if (state.flareCooldown > 0) { announce(state, 'Let the lantern settle before another flare.', sound, ''); return; }
  if (state.inventory.coal < 1) { announce(state, 'A flare needs one ember. Your hearth makes them slowly.', sound, ''); return; }
  state.inventory.coal--;
  state.flare = 4;
  state.flareCooldown = 12;
  state.player.warmth = clamp(state.player.warmth + 15, 0, 100);
  state.shake = 3;
  for (const enemy of state.world.enemies) {
    if (distance(state.player, enemy) > 220) continue;
    const angle = Math.atan2(enemy.y - state.player.y, enemy.x - state.player.x);
    enemy.x += Math.cos(angle) * 48;
    enemy.y += Math.sin(angle) * 48;
    enemy.stunned = Math.max(enemy.stunned, 1.4);
    enemy.windup = 0;
  }
  burstParticles(state, state.player, '#ffe2a1', 32);
  announce(state, 'Ember flare. Four seconds of breathing room; one less rescue ember.', sound, 'bell');
}

export function temperHearth(state, sound) {
  if (state.mode !== 'playing') return;
  const result = temperHearthWithSaltglass(state);
  if (result.upgraded) burstParticles(state, result.position, '#c5fae1', 30);
  announce(state, result.message, sound, result.upgraded ? 'bell' : '');
}

export function updateSurvival(state, input, delta, camera, sound) {
  if (state.mode !== 'playing') return;
  const player = state.player;
  const oldNight = state.night;
  state.time += delta;
  state.day = Math.floor(state.time / CYCLE_SECONDS) + 1;
  const phase = (state.time % CYCLE_SECONDS) / CYCLE_SECONDS;
  state.night = clamp((phase - 0.5) * 8, 0, 1) * clamp((1 - phase) * 9, 0, 1);
  state.tide = tideHeightAt(state.time);
  state.weather = state.day % 3 === 0 || (state.day === 2 && phase > 0.3 && phase < 0.78) ? 'rain' : state.night > 0.65 ? 'fog' : 'clear';
  if (oldNight < 0.5 && state.night >= 0.5) announce(state, 'Nightfall. The hushlings follow light. Keep your hearth fed.', sound, 'bell');
  if (oldNight > 0.3 && state.night <= 0.3) { state.stats.nights++; announce(state, 'Dawn. You kept the light alive.', sound, 'bell'); }
  state.messageTime = Math.max(0, state.messageTime - delta);
  state.shake = Math.max(0, state.shake - delta * 18);
  state.flare = Math.max(0, state.flare - delta);
  state.flareCooldown = Math.max(0, state.flareCooldown - delta);
  player.attack = Math.max(0, player.attack - delta);
  player.invulnerable = Math.max(0, player.invulnerable - delta);
  const move = input.movement();
  const walking = Math.hypot(move.x, move.y) > 0;
  const wet = landDepth(state.world, player.x, player.y) > (1.03 - state.tide * 0.1);
  const sprinting = walking && move.sprint && player.stamina > 3;
  const speed = (sprinting ? 225 : 142) * (wet ? 0.48 : 1);
  player.x = clamp(player.x + move.x * speed * delta, 55, state.world.width - 55);
  player.y = clamp(player.y + move.y * speed * delta, 55, state.world.height - 55);
  player.walking += walking ? delta * (sprinting ? 15 : 9) : -player.walking * delta * 8;
  player.stamina = clamp(player.stamina + (sprinting ? -22 : 18) * delta, 0, 100);
  if (input.mouse.active) player.angle = Math.atan2(input.mouse.y + camera.y - player.y, input.mouse.x + camera.x - player.x);
  else if (walking) player.angle = Math.atan2(move.y, move.x);
  player.hunger = clamp(player.hunger - delta * (sprinting ? 0.32 : 0.22), 0, 100);
  const nearFire = state.world.structures.find(structure => structure.kind === 'fire' && structure.fuel > 0 && distance(player, structure) < 150);
  const nearShelter = state.world.structures.find(structure => structure.kind === 'shelter' && distance(player, structure) < 90);
  const cold = wet || (state.night > 0.4 && !nearFire) || (state.weather === 'rain' && !nearShelter);
  player.warmth = clamp(player.warmth + (nearFire ? 5 : cold ? wet ? -0.75 : -0.55 : 1.4) * delta, 0, 100);
  if (nearFire) player.lamp = clamp(player.lamp + delta * 5, 0, 100);
  else if (state.night > 0.3) player.lamp = clamp(player.lamp - delta * 0.15, 0, 100);
  if (player.hunger === 0 || player.warmth === 0) player.hp = Math.max(0, player.hp - delta * 1.4);
  if (nearShelter && nearFire && !walking && player.hp < 100 && player.hunger > 25) { player.hp = clamp(player.hp + delta * 1.2, 0, 100); player.hunger = Math.max(0, player.hunger - delta * 0.09); }
  if (input.consume('KeyF')) eatSunfruit(state, sound);
  if (input.consume('KeyQ')) burnEmberFlare(state, sound);
  if (input.consume('KeyU')) temperHearth(state, sound);
  for (const recipe of RECIPES) if (input.consume('Digit' + recipe.key)) selectCraft(state, recipe.id, sound);
  if (state.build && input.consume('Escape')) state.build = null;
  state.preview = state.build ? { x: input.mouse.active ? input.mouse.x + camera.x : player.x + 75, y: input.mouse.active ? input.mouse.y + camera.y : player.y + 35 } : null;
  if (state.build && input.mouse.down) { placeStructure(state, state.preview, sound); input.mouse.down = false; }
  if (!state.build && (input.mouse.down || input.keys.has('Space')) && player.attack <= 0 && player.stamina > 12) swingWeapon(state, sound);
  state.interact = closestInteractable(state);
  const targetKey = state.interact ? `${state.interact.type}:${state.interact.x}:${state.interact.y}` : null;
  if (targetKey !== state.gatherTarget) { state.gatherProgress = 0; state.gatherTarget = targetKey; }
  if (input.keys.has('KeyE')) interactWithOrchard(state, delta, sound);
  else state.gatherProgress = 0;
  updateStructures(state, delta);
  updateThreats(state, delta, sound);
  updateParticles(state, delta);
  for (const node of state.world.nodes) {
    if (node.remaining === 0) { node.respawn += delta; if (node.respawn > CYCLE_SECONDS * 1.1) { node.remaining = 3; node.respawn = 0; } }
  }
  for (const message of updateFerryDefense(state, delta)) announce(state, message, sound, 'bell');
  if (player.hp <= 0) { state.mode = 'lost'; announce(state, 'The orchard keeps your lantern. Try again.', sound, 'hurt'); }
  sound?.ambience(state);
}

function interactWithOrchard(state, delta, sound) {
  const target = state.interact;
  if (!target) { state.gatherProgress = 0; return; }
  if (target.type === 'salvage' && state.tide > target.ref.tideLimit) {
    state.gatherProgress = 0;
    const warning = 'The tide covers this wreck. Return when the water falls.';
    if (state.message !== warning) announce(state, warning, sound, '');
    return;
  }
  const interval = target.type === 'node' ? 0.65 : target.type === 'salvage' ? 1.4 : 0.9;
  state.gatherProgress += delta / interval;
  if (state.gatherProgress < 1) return;
  state.gatherProgress = 0;
  if (target.type === 'node') {
    target.ref.remaining--;
    state.inventory[target.kind]++;
    state.stats.gathered++;
    burstParticles(state, target, ITEMS[target.kind].color, 9);
    floatingText(state, target, '+1 ' + ITEMS[target.kind].name, ITEMS[target.kind].color);
    sound?.play('gather');
    if (state.stats.gathered === 1) announce(state, 'Gathered supplies. Press 1 to craft a hearth lantern.', sound, '');
  } else if (target.type === 'salvage') {
    const result = salvageAtLowTide(state, target.ref);
    if (result.opened) { burstParticles(state, target, '#f4ce8a', 28); floatingText(state, target, 'SALVAGE RECOVERED', '#ffe2a7'); }
    announce(state, result.message, sound, result.opened ? 'build' : '');
  } else if (target.type === 'beacon') {
    if (target.ref.lenses < 3) announce(state, 'Fit three lenses [6]. Each needs a wreck heart, 3 saltglass, 2 wood and 1 ember.', sound, '');
    else if (target.ref.charge >= 100) announce(state, 'The signal is lit. Keep your lantern alive until the ferry arrives.', sound, '');
    else if (state.inventory.wood > 0) { state.inventory.wood--; target.ref.charge = clamp(target.ref.charge + 25, 0, 100); floatingText(state, target, 'Signal +25', '#ffdc98'); sound?.play('bell'); }
    else announce(state, 'The signal needs driftwood. Four pieces will call the ferryman.', sound, '');
  } else if (target.kind === 'fire') {
    if (target.ref.fuel > 85) { announce(state, 'Hearth is bright. Save your wood for the dark.', sound, ''); return; }
    if (state.inventory.wood > 0) { state.inventory.wood--; target.ref.fuel = clamp(target.ref.fuel + 40, 0, 100); floatingText(state, target, '+40 firelight', '#ffce80'); sound?.play('build'); }
    else announce(state, 'The hearth needs driftwood. Gather nearby fallen branches.', sound, '');
  } else if (target.kind === 'still' && target.ref.dew > 0) {
    target.ref.dew--; state.inventory.berry += 2; announce(state, 'Sweet dew collected. +2 food portions.', sound, 'gather');
  } else if (target.kind === 'snare') {
    const result = rearmBellSnare(state, target.ref);
    if (result.rearmed) { burstParticles(state, target, '#ffe1a0', 12); floatingText(state, target, '+1 snare charge', '#ffe1a0'); }
    announce(state, result.message, sound, result.rearmed ? 'bell' : '');
  } else if (target.kind === 'shelter') announce(state, 'Rest here beside a lit hearth to heal. Warm meals heal faster [F].', sound, '');
}

function updateStructures(state, delta) {
  for (const structure of state.world.structures) {
    if (structure.kind === 'fire' && structure.fuel > 0) {
      const protectedFromRain = state.world.structures.some(shelter => shelter.kind === 'shelter' && distance(shelter, structure) < 120);
      structure.fuel = Math.max(0, structure.fuel - delta * (state.weather === 'rain' && !protectedFromRain ? 0.43 : structure.ward ? 0.24 : 0.28));
      structure.timer += delta;
      if (structure.timer > 38) { structure.timer -= 38; state.inventory.coal++; floatingText(state, structure, '+1 ember', '#ffd386'); }
    }
    if (structure.kind === 'still') {
      if (structure.dew < 3) structure.timer += delta * (state.weather === 'rain' ? 3 : 1);
      if (structure.timer > 70 && structure.dew < 3) { structure.dew++; structure.timer = 0; }
    }
  }
}

export function swingWeapon(state, sound) {
  const player = state.player;
  player.attack = player.spear ? 0.38 : 0.5;
  player.stamina = Math.max(0, player.stamina - 11);
  sound?.play('attack');
  for (const enemy of state.world.enemies) {
    const angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    const difference = Math.atan2(Math.sin(angle - player.angle), Math.cos(angle - player.angle));
    if (distance(player, enemy) < (player.spear ? 120 : 83) && Math.abs(difference) < 1.45) {
      enemy.hp -= player.spear ? 26 : 14;
      enemy.hurt = 0.24;
      enemy.stunned = Math.max(enemy.stunned, enemy.kind === 'crown' ? 0 : 0.35);
      enemy.x += Math.cos(angle) * 19;
      enemy.y += Math.sin(angle) * 19;
      burstParticles(state, enemy, enemy.kind === 'crab' ? '#e7ac81' : '#8edcdb', 12);
      floatingText(state, enemy, player.spear ? '26' : '14', '#ffe4aa');
      state.shake = 2;
    }
  }
}

function updateThreats(state, delta, sound) {
  const player = state.player;
  const daylight = state.night < 0.12 && state.time % CYCLE_SECONDS < CYCLE_SECONDS * 0.5;
  state.world.enemies = state.world.enemies.filter(enemy => enemy.signalbound || (!(daylight && enemy.kind !== 'crab') && !(state.night > 0.4 && enemy.kind === 'crab' && distance(player, enemy) > 450)));
  state.spawnClock -= delta;
  if (state.spawnClock <= 0 && state.world.enemies.length < 9 && state.world.beacon.charge < 100) {
    const angle = state.world.random() * Math.PI * 2;
    const radius = 380 + state.world.random() * 170;
    const kind = state.night > 0.4 ? (state.day > 1 && state.world.random() < 0.38 ? 'wraith' : 'moth') : 'crab';
    state.world.enemies.push(createCreature(kind, clamp(player.x + Math.cos(angle) * radius, 80, 2520), clamp(player.y + Math.sin(angle) * radius, 80, 2020), state.world.random));
    state.spawnClock = state.night > 0.5 ? 14 : 30;
  }
  for (const enemy of state.world.enemies) {
    if (enemy.kind === 'crown') {
      for (const event of updateOrchardCrown(state, enemy, delta)) {
        if (event === 'warning') sound?.play('crown-warning');
        if (event === 'stomp') { burstParticles(state, enemy, '#e2bd8c', 24); sound?.play('crown-stomp'); }
        if (event === 'strike') { burstParticles(state, player, '#ffa780', 22); sound?.play('hurt'); }
        if (event === 'snared') { burstParticles(state, enemy, '#ffe1a0', 26); announce(state, 'A bell snare staggered the Orchard Crown. Take your opening!', sound, 'bell'); }
      }
      continue;
    }
    enemy.phase += delta * (enemy.kind === 'moth' ? 7 : 2);
    enemy.attack = Math.max(0, enemy.attack - delta);
    const oldWindup = enemy.windup || 0;
    enemy.windup = Math.max(0, oldWindup - delta);
    const striking = oldWindup > 0 && enemy.windup === 0;
    enemy.hurt = Math.max(0, enemy.hurt - delta);
    enemy.stunned = Math.max(0, enemy.stunned - delta);
    if (enemy.hp <= 0 || enemy.stunned > 0) continue;
    let direction = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    let speed = enemy.kind === 'crab' ? 43 : enemy.kind === 'moth' ? 73 : 62;
    if (enemy.kind === 'wraith' && Math.sin(enemy.phase) > 0.82) speed = 115;
    const nearestFire = state.world.structures.find(structure => structure.kind === 'fire' && structure.fuel > 0 && distance(enemy, structure) < (structure.ward ? 235 : 155) + structure.fuel * 0.35);
    if (nearestFire && enemy.kind !== 'crab' && (enemy.kind !== 'wraith' || nearestFire.ward)) {
      direction = Math.atan2(enemy.y - nearestFire.y, enemy.x - nearestFire.x) + Math.sin(enemy.phase) * 0.8;
      speed *= 0.85;
      enemy.retreat = 1;
    } else { enemy.retreat = 0; if (nearestFire && enemy.kind === 'wraith') speed *= 0.6; }
    if (state.flare > 0 && distance(player, enemy) < 265) { direction = Math.atan2(enemy.y - player.y, enemy.x - player.x); speed *= 1.4; enemy.retreat = 1; }
    if (enemy.kind === 'crab' && distance(player, enemy) > 260) { direction = enemy.phase * 0.35; speed = 11; }
    if (enemy.windup > 0) speed *= 0.12;
    if (distance(player, enemy) < 62 && enemy.attack <= 0 && !enemy.retreat && enemy.windup === 0 && !striking) { enemy.windup = enemy.kind === 'wraith' ? 0.7 : 0.5; enemy.attack = 1.7; }
    enemy.x += Math.cos(direction) * speed * delta;
    enemy.y += Math.sin(direction) * speed * delta;
    for (const structure of state.world.structures) {
      if (structure.kind === 'snare' && structure.charges > 0 && distance(enemy, structure) < 43) {
        structure.charges--; enemy.stunned = 5; enemy.hp -= 12; burstParticles(state, enemy, '#ffd798', 22); announce(state, 'Bell snare caught a ' + creatureName(enemy.kind) + '!', sound, 'bell');
      }
    }
    if (striking && distance(player, enemy) < 65 && !enemy.retreat && player.invulnerable <= 0) {
      player.hp = Math.max(0, player.hp - (enemy.kind === 'wraith' ? 18 : enemy.kind === 'crab' ? 11 : 8));
      player.invulnerable = 1;
      enemy.windup = 0;
      player.x += Math.cos(direction) * 15;
      player.y += Math.sin(direction) * 15;
      state.shake = 7;
      burstParticles(state, player, '#ff9b88', 15);
      sound?.play('hurt');
    }
  }
  state.world.enemies = state.world.enemies.filter(enemy => {
    if (enemy.hp > 0) return distance(player, enemy) < 1050;
    state.stats.defeated++;
    const item = enemy.kind === 'crab' ? 'berry' : 'glass';
    state.inventory[item]++;
    floatingText(state, enemy, '+1 ' + ITEMS[item].name, ITEMS[item].color);
    return false;
  });
}

export function creatureName(kind) { return kind === 'crown' ? 'orchard crown' : kind === 'crab' ? 'brineback' : kind === 'moth' ? 'hushling' : 'fog strider'; }

export function burstParticles(state, position, color, count) {
  for (let index = 0; index < count; index++) {
    const angle = state.world.random() * 6.28;
    const speed = 18 + state.world.random() * 80;
    state.world.particles.push({ x: position.x, y: position.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 15, life: 0.5 + state.world.random() * 0.4, max: 0.9, color, size: 1.5 + state.world.random() * 2 });
  }
}

function floatingText(state, position, text, color) { state.world.texts.push({ x: position.x, y: position.y - 45, text, color, life: 1.7 }); }
function updateParticles(state, delta) {
  for (const particle of state.world.particles) { particle.x += particle.vx * delta; particle.y += particle.vy * delta; particle.vy += delta * 45; particle.life -= delta; }
  for (const text of state.world.texts) { text.y -= delta * 21; text.life -= delta; }
  state.world.particles = state.world.particles.filter(particle => particle.life > 0);
  state.world.texts = state.world.texts.filter(text => text.life > 0);
}
