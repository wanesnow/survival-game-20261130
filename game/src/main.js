import { createSurvivalState, updateSurvival, announce } from './survival.js';
import { SurvivalInput } from './input.js';
import { SaltOrchardRenderer } from './renderer.js';
import { KeeperInterface } from './ui.js';
import { OrchardSound } from './audio.js';

const canvas = document.getElementById('orchard');
const sound = new OrchardSound();
const input = new SurvivalInput(canvas);
const initialSeed = Number(new URLSearchParams(location.search).get('seed')) || 7319;
let state = createSurvivalState(initialSeed);
let renderer = new SaltOrchardRenderer(canvas, state.world);
let lastFrame = performance.now();
let accumulator = 0;
let nextSave = 20;

function saveVigil(quiet = false) {
  try {
    const saved = JSON.stringify(state, (key, value) => key === 'random' || key === 'interact' || key === 'preview' ? undefined : value);
    localStorage.setItem('lanternwake-vigil-v1', saved);
    if (!quiet) announce(state, 'Vigil saved on this device. Your lantern will be here.', sound, '');
    return true;
  } catch { announce(state, 'This browser cannot save. Your current vigil still continues.', sound, ''); return false; }
}
function startVigil() { state.mode = 'playing'; sound.wake(); input.clearEdges(); }
function restartVigil() {
  state = createSurvivalState(initialSeed);
  state.mode = 'playing';
  renderer = new SaltOrchardRenderer(canvas, state.world);
  ui.setState(state);
  accumulator = 0;
  nextSave = 20;
  sound.wake();
  input.clearEdges();
}
function loadVigil() {
  try {
    const saved = JSON.parse(localStorage.getItem('lanternwake-vigil-v1'));
    if (!saved || !saved.player || !saved.world || saved.player.hp <= 0 || saved.mode === 'won') { startVigil(); return; }
    const fresh = createSurvivalState(saved.world.seed);
    state = { ...fresh, ...saved, stats: { ...fresh.stats, ...saved.stats }, world: { ...fresh.world, ...saved.world, random: fresh.world.random, enemies: saved.world.enemies.map(enemy => ({ windup: 0, ...enemy })) }, mode: 'playing', build: null, interact: null, preview: null };
    renderer = new SaltOrchardRenderer(canvas, state.world);
    ui.setState(state);
    sound.wake();
    announce(state, 'Your light is still here. Welcome back, keeper.', sound, 'bell');
  } catch { startVigil(); }
}
function resumeVigil() { state.mode = 'playing'; input.clearEdges(); }
function pauseVigil(mode = 'paused') { if (state.mode === 'playing') { state.mode = mode; input.keys.clear(); } }
const ui = new KeeperInterface(state, sound, {
  start: startVigil, restart: restartVigil, load: loadVigil, resume: resumeVigil,
  pause: () => pauseVigil(), guide: () => pauseVigil('guide'), map: () => pauseVigil('map'), save: saveVigil,
  sound: () => { sound.wake(); sound.muted = !sound.muted; },
});
try { ui.elements['continue-button'].classList.toggle('hidden', !localStorage.getItem('lanternwake-vigil-v1')); } catch {}

function handleMenuKeys() {
  if (input.consume('KeyM')) { sound.wake(); sound.muted = !sound.muted; }
  if (state.mode === 'title') { if (input.consume('Enter') || input.consume('Space')) startVigil(); return; }
  if ((state.mode === 'won' || state.mode === 'lost') && (input.consume('KeyR') || input.consume('Enter'))) { restartVigil(); return; }
  if (input.consume('KeyP') || ((!state.build || state.mode !== 'playing') && input.consume('Escape'))) { if (state.mode === 'playing') pauseVigil(); else if (['paused', 'guide', 'map'].includes(state.mode)) resumeVigil(); }
  if (input.consume('KeyH')) { if (state.mode === 'guide') resumeVigil(); else pauseVigil('guide'); }
  if (input.consume('Tab')) { if (state.mode === 'map') resumeVigil(); else pauseVigil('map'); }
}

function advanceAndPaint(now) {
  const delta = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  handleMenuKeys();
  accumulator += delta;
  while (accumulator >= 1 / 60) { updateSurvival(state, input, 1 / 60, renderer.camera, sound); accumulator -= 1 / 60; }
  if (state.mode === 'playing' && state.time >= nextSave) { saveVigil(true); nextSave = state.time + 25; }
  renderer.draw(state, delta);
  ui.update();
  requestAnimationFrame(advanceAndPaint);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseVigil(); });
window.lanternwake = Object.freeze({ inspect: () => JSON.parse(JSON.stringify({ mode: state.mode, time: state.time, day: state.day, night: state.night, weather: state.weather, tide: state.tide, salvage: state.world.salvage, flare: state.flare, flareCooldown: state.flareCooldown, rescue: state.rescue, rescueDefense: state.rescueDefense, player: state.player, inventory: state.inventory, stats: state.stats, structures: state.world.structures, nodes: state.world.nodes, enemies: state.world.enemies, beacon: state.world.beacon, camera: renderer.camera })) });
requestAnimationFrame(advanceAndPaint);
