import { CYCLE_SECONDS, RESCUE_SECONDS, ITEMS, RECIPES, clamp, distance } from './config.js';
import { canAfford, selectCraft, eatSunfruit, temperHearth } from './survival.js';
import { nearestUnsalvagedWreck, availableBellglassHearts } from './exploration.js';
import { inventoryGlyph } from './interface-art.js';
import { secondsUntilTideTurns } from './tides.js';

export class KeeperInterface {
  constructor(state, sound, handlers) {
    this.state = state;
    this.sound = sound;
    this.lastInventory = '';
    this.lastMode = '';
    this.previousStocks = {};
    this.stockEffects = {};
    this.nextUpdate = 0;
    this.nextMapUpdate = 0;
    this.handlers = handlers;
    this.elements = {};
    for (const element of document.querySelectorAll('[id]')) this.elements[element.id] = element;
    this.elements.recipes.innerHTML = RECIPES.map(recipe => `<button class="recipe" data-recipe="${recipe.id}" title="${recipe.detail}"><span class="recipe-key">${recipe.key}</span><span><strong>${recipe.name}</strong><span class="recipe-cost"></span><span class="recipe-description">${recipe.detail}</span></span></button>`).join('');
    this.elements.inventory.innerHTML = Object.entries(ITEMS).map(([kind, item]) => `<div class="item-slot" data-item="${kind}"><span class="item-mark">${inventoryGlyph(kind)}</span><strong>0</strong><small>${item.name}</small></div>`).join('');
    this.elements.recipes.addEventListener('click', event => { const button = event.target.closest('[data-recipe]'); if (button) selectCraft(this.state, button.dataset.recipe, this.sound); });
    this.elements['eat-button'].onclick = () => { if (this.state.mode === 'playing') eatSunfruit(this.state, this.sound); };
    this.elements['upgrade-button'].onclick = () => temperHearth(this.state, this.sound);
    const bindings = { 'start-button': 'start', 'continue-button': 'load', 'pause-button': 'pause', 'resume-button': 'resume', 'restart-button': 'restart', 'again-button': 'restart', 'help-button': 'guide', 'close-guide-button': 'resume', 'map-button': 'map', 'close-map-button': 'resume', 'save-button': 'save', 'sound-button': 'sound' };
    for (const [id, action] of Object.entries(bindings)) this.elements[id].onclick = () => handlers[action]();
  }
  setState(state) { this.state = state; this.lastInventory = ''; this.previousStocks = {}; this.stockEffects = {}; this.nextUpdate = 0; this.nextMapUpdate = 0; }
  update() {
    const state = this.state;
    const now = performance.now();
    const modeChanged = this.lastMode !== state.mode;
    if (!modeChanged && now < this.nextUpdate) return;
    this.nextUpdate = now + 80;
    const player = state.player;
    const phase = state.time / CYCLE_SECONDS % 1;
    const period = phase < 0.15 ? 'DAWN' : phase < 0.4 ? 'DAYLIGHT' : phase < 0.57 ? 'DUSK' : phase < 0.9 ? 'NIGHT' : 'FIRST LIGHT';
    this.elements['day-time'].textContent = `DAY ${state.day} · ${period}`;
    this.elements['sky-icon'].textContent = state.night > 0.5 ? '☾' : '☀';
    const until = phase < 0.56 ? Math.ceil((0.56 - phase) * CYCLE_SECONDS) : Math.ceil((1 - phase) * CYCLE_SECONDS);
    this.elements.forecast.textContent = `${state.weather === 'rain' ? 'Rainfall' : state.weather === 'fog' ? 'Sea fog' : 'Clear skies'} · ${state.tide > 0.65 ? 'high tide' : 'low tide'} · ${until}s to ${phase < 0.56 ? 'night' : 'dawn'}`;
    this.elements['phase-marker'].style.left = `${phase * 100}%`;
    for (const [name, value] of Object.entries({ health: player.hp, hunger: player.hunger, warmth: player.warmth, stamina: player.stamina })) {
      if (this.elements[name + '-value']) this.elements[name + '-value'].textContent = Math.ceil(value);
      this.elements[name + '-bar'].style.width = clamp(value, 0, 100) + '%';
      this.elements[name + '-bar'].closest('.vital, .stamina').classList.toggle('critical', value < 25);
    }
    this.elements.message.textContent = state.message;
    this.elements.message.classList.toggle('faded', state.messageTime <= 0);
    this.elements['build-notice'].classList.toggle('hidden', !state.build);
    const nearbyFire = state.world.structures.find(structure => structure.kind === 'fire' && structure.fuel > 0 && distance(player, structure) < 150);
    const resting = nearbyFire && state.world.structures.some(structure => structure.kind === 'shelter' && distance(player, structure) < 90) && player.walking < 0.05 && player.hp < 100 && player.hunger > 25;
    const crownAlarm = state.world.enemies.some(enemy => enemy.kind === 'crown' && enemy.windup > 0 && distance(player, enemy) < 350);
    this.elements['danger-notice'].classList.toggle('hidden', state.night < 0.5 && !nearbyFire && !state.rescueDefense);
    this.elements['danger-notice'].classList.toggle('stomp', crownAlarm);
    this.elements['danger-notice'].textContent = crownAlarm ? 'CROWN BELL · SPRINT OUT OF THE ORANGE RING' : resting ? 'RESTING IN REFUGE · HEALING SPENDS FOOD' : nearbyFire ? 'WARM FIRELIGHT · MEALS HEAL MORE [F]' : state.rescueDefense ? 'THE LAST CROSSING · KEEP YOUR LIGHT ALIVE' : 'THE FOG IS AWAKE · STAY NEAR FIRELIGHT';
    this.elements['flare-readout'].textContent = state.flare > 0 ? 'EMBER FLARE · THE FOG FALLS BACK' : state.flareCooldown > 0 ? `Q · LANTERN SETTLING ${Math.ceil(state.flareCooldown)}s` : `Q · EMBER FLARE · ${state.inventory.coal} EMBERS`;
    this.elements['flare-readout'].classList.toggle('ready', state.inventory.coal > 0 && state.flareCooldown <= 0);
    this.elements.equipment.textContent = player.spear ? 'SALTGLASS SPEAR EQUIPPED' : 'DRIFTWOOD HATCHET';
    this.elements['sound-button'].textContent = this.sound.muted ? '♩' : '♫';
    const hearts = availableBellglassHearts(state);
    const inventoryKey = JSON.stringify(state.inventory) + state.build + player.spear + ':' + hearts + ':' + state.world.beacon.lenses;
    if (inventoryKey !== this.lastInventory) {
      this.lastInventory = inventoryKey;
      for (const slot of this.elements.inventory.children) {
        const kind = slot.dataset.item;
        const stock = state.inventory[kind];
        const previous = this.previousStocks[kind];
        if (previous !== undefined && previous !== stock) {
          const change = stock - previous;
          this.stockEffects[kind] = state.time + 1.1;
          slot.dataset.change = change > 0 ? '+' + change : String(change);
          slot.classList.toggle('gained', change > 0); slot.classList.toggle('spent', change < 0);
        }
        this.previousStocks[kind] = stock;
        slot.querySelector('strong').textContent = stock;
      }
      for (const button of this.elements.recipes.children) {
        const recipe = RECIPES.find(candidate => candidate.id === button.dataset.recipe);
        button.classList.toggle('unavailable', !canAfford(state, recipe));
        button.classList.toggle('selected', state.build === recipe.id);
        button.querySelector('.recipe-cost').innerHTML = Object.entries(recipe.cost).map(([kind, count]) => `<span class="${state.inventory[kind] < count ? 'missing' : ''}">${count} ${kind === 'coal' ? 'ember' : kind}</span>`).join(' · ');
        if (recipe.id === 'spear' && player.spear) button.querySelector('.recipe-cost').textContent = 'EQUIPPED · LONG REACH';
        if (recipe.id === 'lens') {
          if (state.world.beacon.lenses === 3) button.querySelector('.recipe-cost').textContent = '3 / 3 FITTED · CROSSING READY';
          else button.querySelector('.recipe-cost').innerHTML += `<span class="recipe-heart ${hearts ? '' : 'missing'}">◇ 1 WRECK HEART · ${hearts} READY</span>`;
        }
      }
      this.elements['eat-button'].disabled = state.inventory.berry === 0;
    }
    for (const slot of this.elements.inventory.children) if ((this.stockEffects[slot.dataset.item] || 0) < state.time) { slot.classList.remove('gained', 'spent'); slot.dataset.change = ''; }
    const beacon = state.world.beacon;
    this.elements['lens-progress'].querySelector('span').textContent = `${beacon.lenses} / 3 LENSES`;
    for (const [index, lens] of [...this.elements['lens-progress'].querySelectorAll('i')].entries()) lens.classList.toggle('fitted', index < beacon.lenses);
    const hearth = state.world.structures.find(structure => structure.kind === 'fire');
    const shelter = state.world.structures.find(structure => structure.kind === 'shelter');
    this.elements['objective-title'].textContent = state.rescueDefense?.away ? 'Return to the beacon' : state.rescueDefense ? 'Hold the last light' : hearth && shelter && !hearts && beacon.lenses < 3 ? 'Recover the three hearts' : 'Wake the ferry beacon';
    this.elements['rescue-status'].classList.toggle('hidden', !state.rescueDefense);
    this.elements.hud.classList.toggle('signal-active', Boolean(state.rescueDefense));
    if (state.rescueDefense) {
      this.elements['rescue-seconds'].textContent = Math.max(0, Math.ceil(RESCUE_SECONDS - state.rescue)) + 's';
      this.elements['rescue-wave'].textContent = state.rescueDefense.away ? 'RETURN INSIDE THE CIRCLE' : `SIGNAL WAVE ${state.rescueDefense.wave} / 3`;
      this.elements['crossing-progress'].style.width = `${state.rescue / RESCUE_SECONDS * 100}%`;
    }
    const nearestWreck = nearestUnsalvagedWreck(state);
    const wreckHint = nearestWreck ? ` · ${nearestWreck.name.toUpperCase()} ${Math.ceil(distance(player, nearestWreck))}m` : ' · ALL WRECKS SALVAGED';
    const tideWait = secondsUntilTideTurns(state.time, nearestWreck?.tideLimit ?? 0.6);
    const tideForecast = state.tide <= 0.6 ? `LOW TIDE · RISE IN ${tideWait}s` : `HIGH TIDE · LOW IN ${tideWait}s`;
    this.elements['expedition-readout'].textContent = `${tideForecast} · ${state.stats.salvaged}/3 HEARTS${wreckHint}`;
    const nearbyHearth = state.world.structures.find(structure => structure.kind === 'fire' && distance(player, structure) < 110);
    this.elements['upgrade-button'].classList.toggle('hidden', !nearbyHearth || nearbyHearth.ward);
    this.elements['upgrade-button'].textContent = 'U · TEMPER HEARTH · 2 GLASS + 1 EMBER';
    this.elements['milestones'].textContent = `${state.stats.gathered ? '✓' : '○'} GATHER  ·  ${hearth && shelter ? '✓' : '○'} BUILD  ·  ${beacon.lenses}/3 RESCUE`;
    this.elements['objective-copy'].textContent = !hearth ? 'Gather wood & reeds. Build a hearth before nightfall [1].' : !shelter ? 'Hearth built. Weave a refuge [2] and prepare for the dark.' : beacon.lenses < 3 ? hearts ? `${hearts} bellglass heart${hearts === 1 ? '' : 's'} ready. Fit a lens at the beacon [6]: 3 glass, 2 wood, 1 ember. Each wreck holds one heart.` : 'Salvage the three wrecks at low tide [E]. Each heart makes one beacon lens; your hearth makes the embers. Tab charts the route.' : beacon.charge < 100 ? 'Three hearts, three lenses. Hold E at the beacon; spend 4 wood to call the ferry.' : state.rescueDefense?.away ? 'The ferry cannot follow you through the fog. Return inside the beacon circle; the crossing waits.' : 'Hold the beacon circle. The Crown ignores ordinary fire: dodge its ring, use snares or burn Q. Survive three waves.';
    this.updateOverlays();
    if (modeChanged || now >= this.nextMapUpdate) {
      this.nextMapUpdate = now + 160;
      if (!state.rescueDefense) this.paintMap(this.elements.minimap, state, false);
      if (state.mode === 'map') this.paintMap(this.elements['full-map'], state, true);
    }
  }
  updateOverlays() {
    const state = this.state;
    const mode = state.mode;
    if (mode === this.lastMode) return;
    this.lastMode = mode;
    for (const [id, visible] of Object.entries({ hud: mode !== 'title', 'title-screen': mode === 'title', 'pause-screen': mode === 'paused', 'guide-screen': mode === 'guide', 'map-screen': mode === 'map', 'end-screen': mode === 'won' || mode === 'lost' })) this.elements[id].classList.toggle('hidden', !visible);
    if (mode === 'lost' || mode === 'won') {
      const won = mode === 'won';
      this.elements['ending-kicker'].textContent = won ? 'THE FERRYMAN ANSWERED' : 'THE LAST LIGHT WENT OUT';
      this.elements['ending-title'].textContent = won ? 'You brought the light home.' : 'The fog remembers you.';
      this.elements['ending-copy'].textContent = won ? 'A warm lantern. A quiet boat. The orchard fades behind you, but the home you made was real.' : 'Every vigil teaches you something. Build your hearth early, eat warm meals, and let your traps do some of the fighting.';
      this.elements['ending-stats'].innerHTML = [['DAY', state.day], ['GATHERED', state.stats.gathered], ['BUILT', state.stats.built], ['SALVAGED', state.stats.salvaged], ['THREATS', state.stats.defeated]].map(([label, value]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join('');
    }
  }
  paintMap(canvas, state, expanded) {
    const context = canvas.getContext('2d');
    const scale = Math.min(canvas.width / state.world.width, canvas.height / state.world.height) * 0.96;
    const offsetX = (canvas.width - state.world.width * scale) / 2;
    const offsetY = (canvas.height - state.world.height * scale) / 2;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#234b43'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.save(); context.translate(offsetX, offsetY); context.scale(scale, scale);
    for (const island of state.world.islands) {
      context.beginPath(); context.ellipse(island.x, island.y, island.rx, island.ry, 0, 0, Math.PI * 2); context.fillStyle = '#788b68'; context.fill(); context.strokeStyle = '#adbc8c'; context.lineWidth = 1 / scale; context.stroke();
      if (expanded) { context.font = `${10 / scale}px Georgia`; context.textAlign = 'center'; context.fillStyle = '#e2ddbc'; context.fillText(island.name, island.x, island.y + island.ry + 45); }
    }
    for (const structure of state.world.structures) { context.fillStyle = structure.kind === 'fire' ? '#f2cf84' : '#d0d8b2'; context.fillRect(structure.x - 2 / scale, structure.y - 2 / scale, 4 / scale, 4 / scale); }
    for (const site of state.world.salvage) {
      context.fillStyle = site.opened ? '#8d9b7c' : '#e1b475'; context.font = `${expanded ? 18 / scale : 10 / scale}px Georgia`; context.textAlign = 'center'; context.fillText(site.opened ? '·' : '◇', site.x, site.y);
      if (expanded) { context.font = `${10 / scale}px sans-serif`; context.fillText(site.name.toUpperCase(), site.x, site.y + 29 / scale); }
    }
    context.fillStyle = '#f6dfa2'; context.font = `${expanded ? 22 / scale : 11 / scale}px Georgia`; context.textAlign = 'center'; context.fillText('✧', state.world.beacon.x, state.world.beacon.y + 3 / scale);
    context.beginPath(); context.arc(state.player.x, state.player.y, (expanded ? 5 : 3) / scale, 0, Math.PI * 2); context.fillStyle = '#ffe9b8'; context.fill();
    context.strokeStyle = '#e7dac155'; context.lineWidth = 1 / scale;
    if (!expanded) { context.strokeRect(state.player.x - 500, state.player.y - 320, 1000, 640); }
    if (expanded) for (const enemy of state.world.enemies) { context.beginPath(); context.arc(enemy.x, enemy.y, 3 / scale, 0, Math.PI * 2); context.fillStyle = '#d9987f'; context.fill(); }
    context.restore();
  }
}
