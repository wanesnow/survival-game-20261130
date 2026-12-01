import { clamp, createRandom, ITEMS, distance, CYCLE_SECONDS } from './config.js';
import { landDepth } from './world.js';
import { creatureName } from './survival.js';
import { FirelightAndWeather } from './lighting.js';
import { paintTideSalvageWreck, paintSaltglassHearthWard, paintApproachingFerry } from './scenery.js';
import { paintSignalWaveWarnings } from './rescue.js';
import { paintOrchardCrown, paintCrownStompGroundWarning } from './crown.js';
import { describeTendingInteraction } from './tending.js';

export class SaltOrchardRenderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d', { alpha: false });
    this.camera = { x: 760, y: 625 };
    this.lighting = new FirelightAndWeather();
    this.terrain = document.createElement('canvas');
    this.terrain.width = world.width;
    this.terrain.height = world.height;
    this.paintOrchardTerrain(this.terrain.getContext('2d'), world);
    this.width = canvas.width;
    this.height = canvas.height;
  }
  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
    this.width = width;
    this.height = height;
  }
  draw(state, delta) {
    this.resize();
    const context = this.context;
    const player = state.player;
    const lookAhead = state.mode === 'playing' ? Math.cos(player.angle) * 38 : 0;
    const goalX = player.x - this.width * (this.width > 1000 ? 0.41 : 0.46) + lookAhead;
    const goalY = player.y - this.height * 0.53;
    const smoothing = 1 - Math.exp(-delta * 7);
    this.camera.x += (goalX - this.camera.x) * smoothing;
    this.camera.y += (goalY - this.camera.y) * smoothing;
    const tremor = Math.sin(state.time * 100) * state.shake;
    context.save();
    context.translate(-Math.round(this.camera.x) + tremor, -Math.round(this.camera.y) + tremor * 0.6);
    this.paintWater(context, state);
    context.drawImage(this.terrain, 0, 0);
    this.paintTide(context, state);
    paintApproachingFerry(context, state);
    this.paintWreck(context, 1210, 1280);
    for (const enemy of state.world.enemies) if (enemy.kind === 'crown') paintCrownStompGroundWarning(context, enemy);
    const objects = [
      ...state.world.nodes.map(node => ({ y: node.y, kind: 'node', ref: node })),
      ...state.world.structures.map(structure => ({ y: structure.y, kind: 'structure', ref: structure })),
      ...state.world.enemies.map(enemy => ({ y: enemy.y, kind: 'enemy', ref: enemy })),
      ...state.world.salvage.map(site => ({ y: site.y, kind: 'salvage', ref: site })),
      { y: state.world.beacon.y, kind: 'beacon', ref: state.world.beacon },
      { y: player.y, kind: 'player', ref: player },
    ].sort((first, second) => first.y - second.y);
    for (const object of objects) {
      if (!this.visible(object.ref, 150)) continue;
      if (object.kind === 'node') this.paintResource(context, object.ref, state);
      if (object.kind === 'structure') this.paintBuiltStructure(context, object.ref, state);
      if (object.kind === 'beacon') this.paintRescueBeacon(context, object.ref, state);
      if (object.kind === 'enemy') this.paintThreat(context, object.ref, state);
      if (object.kind === 'player') this.paintSurvivor(context, player, state);
      if (object.kind === 'salvage') paintTideSalvageWreck(context, object.ref, state);
    }
    if (state.preview) this.paintBuildPreview(context, state);
    context.restore();
    this.lighting.paintNightVeil(context, state, this.camera, this.width, this.height);
    context.save();
    context.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));
    this.paintWorldReadouts(context, state);
    paintSignalWaveWarnings(context, state);
    this.paintParticles(context, state);
    context.restore();
    this.paintVignette(context);
    this.paintCompass(context, state);
    this.paintThreatWarnings(context, state);
  }
  visible(position, padding = 70) {
    return position.x > this.camera.x - padding && position.x < this.camera.x + this.width + padding && position.y > this.camera.y - padding && position.y < this.camera.y + this.height + padding;
  }
  paintOrchardTerrain(context, world) {
    for (const island of world.islands) {
      context.save();
      context.translate(0, 18);
      smoothIsland(context, island.points);
      context.fillStyle = '#173b3c'; context.fill();
      context.lineWidth = 30; context.strokeStyle = '#1e4645'; context.stroke();
      context.restore();
      smoothIsland(context, island.points);
      context.strokeStyle = '#91a496'; context.lineWidth = 20; context.stroke();
      context.fillStyle = '#b5ac89'; context.fill();
      context.save(); context.translate(0, -8); smoothIsland(context, island.points);
      const gradient = context.createLinearGradient(island.x - island.rx, island.y - island.ry, island.x, island.y + island.ry);
      gradient.addColorStop(0, '#acb187'); gradient.addColorStop(0.6, island.color); gradient.addColorStop(1, '#657d69');
      context.fillStyle = gradient; context.fill(); context.restore();
      context.lineWidth = 2; context.strokeStyle = '#a8b895'; context.stroke();
      context.save(); smoothIsland(context, island.points); context.clip();
      const random = createRandom(Math.round(island.x + island.y));
      for (let index = 0; index < 120; index++) {
        const x = island.x + (random() * 2 - 1) * island.rx;
        const y = island.y + (random() * 2 - 1) * island.ry;
        ellipse(context, x, y, 20 + random() * 60, 7 + random() * 23, ['#74846920', '#c3ba8d25', '#354f4625', '#adc09320'][index % 4]);
      }
      context.restore();
      context.font = '600 13px Georgia'; context.textAlign = 'center'; context.fillStyle = '#d5d0ab85';
      context.fillText(island.name, island.x, island.y + island.ry * 0.7);
    }
    for (const decoration of world.decorations) {
      const { x, y, size, kind } = decoration;
      if (kind < 3) {
        context.strokeStyle = kind === 0 ? '#b5bb8b' : kind === 1 ? '#3e6251' : '#8ca381';
        context.lineWidth = 1.2;
        context.beginPath();
        context.moveTo(x - size * 0.6, y - size); context.quadraticCurveTo(x, y - 3, x, y);
        context.moveTo(x + size * 0.55, y - size * 0.8); context.lineTo(x, y);
        context.moveTo(x + 1, y - size * 1.3); context.lineTo(x, y); context.stroke();
      } else if (kind === 3) {
        ellipse(context, x, y, size, size * 0.45, '#4a6658'); ellipse(context, x - 1, y - 2, size * 0.8, size * 0.4, '#a9ad90');
      } else {
        ellipse(context, x, y, 1.4, 1.4, '#eadbad'); ellipse(context, x + 4, y - 2, 1, 1, '#ddd19d');
      }
    }
    const stones = [[1290, 917], [1430, 911], [1475, 954], [1375, 1203], [1200, 889]];
    for (const [x, y] of stones) {
      ellipse(context, x + 2, y + 5, 22, 10, '#3c5b50');
      polygon(context, [[x - 22, y], [x - 13, y - 24], [x + 13, y - 29], [x + 24, y - 11], [x + 17, y + 5]], '#9da592');
      polygon(context, [[x - 13, y - 24], [x + 13, y - 29], [x + 24, y - 11], [x, y - 8]], '#b6b8a1');
    }
  }
  paintWater(context, state) {
    const gradient = context.createLinearGradient(0, this.camera.y, 0, this.camera.y + this.height);
    gradient.addColorStop(0, '#416968'); gradient.addColorStop(0.5, '#315c5b'); gradient.addColorStop(1, '#214d50');
    context.fillStyle = gradient;
    context.fillRect(this.camera.x - 10, this.camera.y - 10, this.width + 20, this.height + 20);
    const random = createRandom(873);
    context.lineCap = 'round';
    for (let index = 0; index < 440; index++) {
      const x = random() * state.world.width;
      const y = random() * state.world.height;
      if (!this.visible({ x, y }, 50)) continue;
      const length = 8 + random() * 37;
      const offset = Math.sin(state.time * 0.8 + x * 0.008) * 5;
      context.strokeStyle = index % 3 === 0 ? '#b4c3a338' : '#91b6ae22'; context.lineWidth = index % 3 === 0 ? 2 : 1;
      context.beginPath(); context.moveTo(x + offset, y); context.lineTo(x + length + offset, y); context.stroke();
    }
    const phase = state.time / CYCLE_SECONDS % 1;
    const sunX = this.camera.x + 160 + phase * 400;
    const sunY = this.camera.y + 190;
    if (state.night < 0.7) {
      radialLight(context, sunX, sunY, 160, '#f6cd922b');
      ellipse(context, sunX, sunY, 29, 29, '#dfd3a324');
    }
  }
  paintTide(context, state) {
    for (const island of state.world.islands) {
      if (!this.visible(island, 600)) continue;
      context.save();
      context.translate(island.x, island.y);
      context.scale(1.03 - state.tide * 0.015, 1.03 - state.tide * 0.015);
      context.translate(-island.x, -island.y);
      smoothIsland(context, island.points);
      context.lineWidth = 2.5; context.strokeStyle = '#c6d6be45'; context.stroke();
      context.restore();
    }
  }
  paintWreck(context, x, y) {
    ellipse(context, x, y + 5, 92, 26, '#1d3b363b');
    polygon(context, [[x - 90, y - 15], [x - 60, y + 17], [x + 58, y + 12], [x + 97, y - 30], [x + 58, y - 42], [x - 56, y - 33]], '#5a6150', '#c0ae83', 3);
    polygon(context, [[x - 68, y - 15], [x - 40, y + 4], [x + 49, y], [x + 68, y - 25], [x + 43, y - 30], [x - 43, y - 23]], '#384d45');
    for (let index = 0; index < 5; index++) line(context, x - 50 + index * 25, y - 25, x - 46 + index * 25, y + 7, '#9f9270', 5);
    line(context, x - 32, y - 27, x - 40, y - 106, '#5c6654', 5);
    polygon(context, [[x - 39, y - 98], [x + 5, y - 69], [x - 35, y - 52]], '#b9ba954d');
  }
  paintResource(context, node, state) {
    const { x, y, kind } = node;
    const wave = Math.sin(state.time * 1.5 + x) * 2;
    if (node.remaining <= 0) { ellipse(context, x, y, 7, 3, '#425f50'); if (kind === 'wood') ellipse(context, x, y - 5, 5, 5, '#b7aa80'); return; }
    ellipse(context, x + 5, y + 3, kind === 'wood' ? 28 : 23, 10, '#274d403c');
    if (kind === 'wood') {
      const height = 56 + node.variation * 39;
      line(context, x + 2, y, x - 3, y - height, '#475745', 9);
      line(context, x - 2, y - 22, x - 24, y - height * 0.62, '#51614b', 6);
      line(context, x - 24, y - height * 0.62, x - 29, y - height * 0.85, '#55654e', 3);
      line(context, x - 1, y - 33, x + 28, y - height * 0.8, '#58674f', 5);
      line(context, x + 18, y - height * 0.72, x + 25, y - height, '#69765a', 3);
      line(context, x + 1, y - 4, x - 1, y - height * 0.85, '#b1ac80', 2);
      for (let index = 0; index < 5; index++) {
        const branchX = x - 28 + index * 13;
        const branchY = y - height * 0.65 - Math.sin(index) * 10;
        ellipse(context, branchX + wave, branchY, 20, 8, '#8b9b75b0');
        line(context, branchX, branchY + 4, branchX + wave, branchY + 21, '#b0b39260', 1.5);
      }
      ellipse(context, x - 4, y - height, 3.5, 3.5, '#dcc691');
    } else if (kind === 'reed') {
      for (let index = 0; index < 9; index++) {
        const spread = (index - 4) * 6;
        const height = 24 + Math.sin(index * 2.7) * 8 + node.variation * 14;
        context.beginPath(); context.moveTo(x + spread * 0.25, y); context.quadraticCurveTo(x + spread, y - height * 0.4, x + spread + wave, y - height);
        context.strokeStyle = index % 2 ? '#c2bc86' : '#8aa27c'; context.lineWidth = 2; context.stroke();
        line(context, x + spread + wave, y - height, x + spread + wave - 1, y - height - 6, '#d8ce9d', 3);
      }
    } else if (kind === 'berry') {
      for (let index = 0; index < 6; index++) ellipse(context, x + Math.cos(index * 2.4) * 14, y - 13 + Math.sin(index * 2.4) * 9, 13, 10, index % 2 ? '#506f51' : '#668259');
      for (let index = 0; index < 6; index++) { const fruitX = x + Math.cos(index * 2.3 + 0.6) * 17; const fruitY = y - 13 + Math.sin(index * 2.3 + 0.6) * 10; ellipse(context, fruitX, fruitY, 4.4, 4.4, '#ec9472'); ellipse(context, fruitX - 1, fruitY - 1, 1.4, 1.4, '#fbd5a2'); }
    } else {
      for (let index = 0; index < 3; index++) {
        const offset = (index - 1) * 12;
        const height = index === 1 ? 37 : 23;
        polygon(context, [[x + offset - 6, y - 2], [x + offset - 9, y - height * 0.5], [x + offset, y - height], [x + offset + 8, y - height * 0.65], [x + offset + 6, y + 2]], index % 2 ? '#9bd7cb' : '#69b5b0', '#c6e1c8', 1);
        line(context, x + offset, y - height, x + offset + 1, y - 4, '#e3e7c5', 1);
      }
      ellipse(context, x + 9, y - 39, 1.5, 1.5, '#d4ffed');
    }
  }
  paintBuiltStructure(context, structure, state) {
    const { x, y, kind } = structure;
    ellipse(context, x, y + 8, kind === 'shelter' ? 68 : 37, kind === 'shelter' ? 26 : 15, '#203e3659');
    if (kind === 'fire') {
      paintSaltglassHearthWard(context, structure, state);
      ellipse(context, x, y, 31, 15, '#534e40');
      for (let index = 0; index < 9; index++) { const angle = index / 9 * Math.PI * 2; ellipse(context, x + Math.cos(angle) * 30, y + Math.sin(angle) * 15, 7, 5, '#b2af8e'); }
      line(context, x - 23, y - 7, x + 17, y + 4, '#705338', 6);
      line(context, x + 21, y - 8, x - 17, y + 5, '#9b7243', 5);
      line(context, x - 23, y - 1, x - 1, y - 61, '#776749', 4);
      line(context, x + 26, y - 1, x - 1, y - 61, '#d0b480', 3);
      line(context, x + 3, y + 7, x - 1, y - 61, '#9d865e', 3);
      polygon(context, [[x - 15, y - 45], [x + 13, y - 45], [x + 10, y - 19], [x - 13, y - 19]], '#ad8954', '#e8c995', 2);
      if (structure.fuel > 0) {
        radialLight(context, x, y - 30, 65, '#ffbb5347');
        polygon(context, [[x - 7, y - 23], [x - 9, y - 33], [x - 2 + Math.sin(state.time * 8) * 2, y - 43], [x + 5, y - 31], [x + 7, y - 23]], '#ffda87');
        ellipse(context, x - 1, y - 28, 3, 8, '#fff0b1');
        for (let index = 0; index < 5; index++) { const rise = (state.time * 13 + index * 17) % 75; ellipse(context, x + Math.sin(rise * 0.08) * 8, y - 43 - rise, 1.2, 1.2, '#f8c875' + Math.floor((1 - rise / 75) * 120).toString(16).padStart(2, '0')); }
      }
    } else if (kind === 'shelter') {
      polygon(context, [[x - 60, y - 1], [x - 13, y + 23], [x + 63, y + 6], [x + 19, y - 18]], '#8a7955', '#c6b387', 2);
      for (let index = 0; index < 7; index++) line(context, x - 53 + index * 14, y + index * 2, x - 11 + index * 10, y + 19 - index * 2, '#b8a27a', 1);
      polygon(context, [[x - 54, y - 5], [x - 7, y - 79], [x + 17, y - 71], [x + 63, y - 10], [x + 21, y + 10]], '#597766', '#a9b692', 2);
      polygon(context, [[x - 54, y - 5], [x - 7, y - 79], [x + 21, y + 10]], '#87967a', '#c5c09c', 2);
      for (let index = 0; index < 9; index++) line(context, x - 1 + index * 5, y - 66 + index * 6, x + 20 + index * 4, y + 4 - index * 2, '#b0b49345', 2);
      polygon(context, [[x - 25, y - 3], [x - 10, y - 47], [x + 5, y + 1]], '#293e36');
      polygon(context, [[x - 19, y - 4], [x - 10, y - 27], [x - 1, y]], '#e0ad623a');
      line(context, x - 7, y - 79, x - 7, y - 105, '#bbaa7d', 3);
      polygon(context, [[x - 6, y - 102], [x + 18, y - 97 + Math.sin(state.time * 2) * 2], [x - 5, y - 90]], '#d7aa78');
      line(context, x - 56, y - 4, x - 74, y + 10, '#c5c299', 1);
      line(context, x + 62, y - 9, x + 76, y + 9, '#c5c299', 1);
    } else if (kind === 'still') {
      ellipse(context, x, y - 7, 19, 12, '#54877b');
      context.fillStyle = '#77694d'; context.fillRect(x - 18, y - 23, 36, 25);
      ellipse(context, x, y - 23, 18, 9, '#c3c4a0'); ellipse(context, x, y - 23, 13, 6, '#84c4bc');
      line(context, x - 31, y, x - 27, y - 62, '#b0a77e', 3); line(context, x + 33, y, x + 29, y - 55, '#b0a77e', 3);
      polygon(context, [[x - 31, y - 61], [x - 4, y - 76], [x + 31, y - 55], [x + 3, y - 33]], '#bec7ac', '#e2d7b2', 2);
      line(context, x - 31, y - 61, x + 3, y - 33, '#e5d9b2', 1);
      line(context, x + 3, y - 33, x + 2, y - 25, '#9ed8cd', 2);
    } else if (kind === 'snare') {
      ellipse(context, x, y, 29, 14, '#a3a88425', '#ddd1a3', 2);
      for (let index = 0; index < 7; index++) { const angle = index / 7 * 6.28; line(context, x, y, x + Math.cos(angle) * 29, y + Math.sin(angle) * 14, '#b4b998', 1); }
      line(context, x + 28, y, x + 31, y - 44, '#8c9a74', 3);
      line(context, x + 31, y - 44, x + 8, y - 42, '#b5ba8f', 2);
      polygon(context, [[x + 5, y - 34], [x + 14, y - 34], [x + 18, y - 22], [x + 1, y - 22]], '#e6bf7d');
      ellipse(context, x + 9, y - 20, 2, 3, '#b08d53');
    }
  }
  paintRescueBeacon(context, beacon, state) {
    const { x, y } = beacon;
    ellipse(context, x, y + 11, 70, 22, '#203e3559');
    polygon(context, [[x - 54, y + 5], [x - 19, y + 21], [x + 53, y + 3], [x + 20, y - 11]], '#7f8065', '#a7ac8d', 2);
    line(context, x - 33, y, x - 27, y - 133, '#59624e', 10);
    line(context, x + 34, y, x + 23, y - 133, '#a7a480', 7);
    line(context, x - 30, y - 7, x + 24, y - 124, '#858364', 4);
    line(context, x + 30, y - 9, x - 25, y - 124, '#858364', 4);
    for (let index = 0; index < 8; index++) line(context, x - 11, y - index * 12, x + 9, y - index * 12, '#b4a880', 2);
    polygon(context, [[x - 39, y - 135], [x + 35, y - 135], [x + 29, y - 86], [x - 32, y - 86]], '#444f42', '#adb18e', 3);
    for (let index = 0; index < 3; index++) {
      const lensX = x - 21 + index * 21;
      ellipse(context, lensX, y - 112, 8, 11, index < beacon.lenses ? '#bfe5c5' : '#263e35', '#bead7e', 1.8);
      if (index < beacon.lenses) ellipse(context, lensX - 2, y - 115, 2, 4, '#fff1bb');
    }
    polygon(context, [[x - 46, y - 133], [x - 3, y - 170], [x + 45, y - 131]], '#77806a', '#bcc1a0', 2);
    line(context, x - 3, y - 170, x - 3, y - 188, '#b3b49a', 3);
    ellipse(context, x - 3, y - 190, 4, 4, '#e4c689');
    if (beacon.charge > 0) {
      radialLight(context, x, y - 110, 150, '#ffdc924a');
      context.save(); context.globalAlpha = beacon.charge / 100 * 0.12; polygon(context, [[x, y - 113], [x - 160, y - 1000], [x + 160, y - 1000]], '#ffefc5'); context.restore();
    }
  }
  paintSurvivor(context, player, state) {
    context.save();
    context.translate(player.x, player.y);
    context.scale(1.36, 1.36);
    const x = 0;
    const y = 0;
    const step = Math.sin(player.walking) * 3;
    ellipse(context, x + 2, y + 3, 16, 8, '#173e365e');
    context.save();
    if (player.invulnerable > 0 && Math.sin(state.time * 35) > 0) context.globalAlpha = 0.5;
    line(context, x - 5, y - 3, x - 7, y + step, '#313f3a', 6);
    line(context, x + 5, y - 3, x + 7, y - step, '#313f3a', 6);
    polygon(context, [[x - 12, y - 30], [x + 9, y - 32], [x + 15, y - 4], [x + 5, y + 1], [x - 15, y - 5]], '#c87853', '#edb07b', 1.5);
    polygon(context, [[x - 12, y - 30], [x - 15, y - 5], [x - 4, y - 1], [x + 1, y - 28]], '#96674c');
    ellipse(context, x - 1, y - 36, 8, 9, '#d7ac81');
    polygon(context, [[x - 14, y - 38], [x - 8, y - 47], [x + 7, y - 46], [x + 14, y - 37]], '#586955', '#b7b18b', 1.5);
    line(context, x - 16, y - 36, x + 15, y - 36, '#bdb78b', 3);
    line(context, x - 10, y - 23, x - 16, y - 14, '#dda478', 5);
    line(context, x + 9, y - 23, x + 18, y - 15, '#dda478', 5);
    polygon(context, [[x - 14, y - 24], [x - 23, y - 21], [x - 20, y - 5], [x - 11, y - 7]], '#748066', '#b2ae85', 1);
    ellipse(context, x + 18, y - 10, 4, 6, '#ffe1a0', '#ae8b56', 1.5);
    radialLight(context, x + 18, y - 10, 25, '#ffe1a02f');
    const swing = player.attack > 0 ? Math.sin(player.attack * 9) * 1.6 : 0;
    const angle = player.angle + swing;
    const weaponLength = player.spear ? 46 : 24;
    const weaponX = x + Math.cos(angle) * weaponLength;
    const weaponY = y - 20 + Math.sin(angle) * weaponLength * 0.65;
    line(context, x + 9, y - 20, weaponX, weaponY, '#c8b685', player.spear ? 3 : 4);
    if (player.spear) polygon(context, [[weaponX, weaponY], [weaponX + Math.cos(angle) * 14 - Math.sin(angle) * 4, weaponY + Math.sin(angle) * 9 + Math.cos(angle) * 4], [weaponX + Math.cos(angle) * 21, weaponY + Math.sin(angle) * 14], [weaponX + Math.cos(angle) * 14 + Math.sin(angle) * 4, weaponY + Math.sin(angle) * 9 - Math.cos(angle) * 4]], '#c1e8d6');
    else ellipse(context, weaponX, weaponY, 7, 4, '#bfccbd');
    if (player.attack > 0) {
      context.beginPath(); context.ellipse(x, y - 15, player.spear ? 96 : 68, player.spear ? 59 : 43, 0, player.angle - 1.1, player.angle + 1.1);
      context.strokeStyle = '#ffe5ae99'; context.lineWidth = 3; context.stroke();
    }
    context.restore();
    context.restore();
  }
  paintThreat(context, enemy, state) {
    if (enemy.kind === 'crown') { paintOrchardCrown(context, enemy, state); return; }
    const { x, y, kind } = enemy;
    const bob = Math.sin(enemy.phase) * (kind === 'crab' ? 1 : 4);
    ellipse(context, x, y + 3, kind === 'wraith' ? 26 : 23, 9, '#16383970');
    context.save(); context.translate(x, y + bob); context.scale(kind === 'wraith' ? 1.38 : 1.18, kind === 'wraith' ? 1.38 : 1.18);
    if (enemy.hurt > 0) { context.shadowColor = '#ffffff'; context.shadowBlur = 9; }
    if (kind === 'crab') {
      for (let index = 0; index < 3; index++) {
        const offset = Math.sin(enemy.phase * 3 + index) * 3;
        line(context, -12, -7 + index * 3, -25, -7 + index * 8 + offset, '#836846', 3);
        line(context, 12, -7 + index * 3, 26, -7 + index * 8 - offset, '#ac8659', 3);
      }
      line(context, -13, -11, -29, -22, '#b8895b', 4); line(context, 13, -12, 30, -25, '#bc9a6e', 5);
      polygon(context, [[-31, -22], [-37, -31], [-27, -32], [-22, -25]], '#ba9265');
      polygon(context, [[30, -25], [22, -38], [37, -39], [39, -25]], '#d0aa75');
      ellipse(context, 0, -9, 18, 13, '#8c7554', '#baa078', 2);
      polygon(context, [[-13, -16], [0, -25], [13, -17], [8, -7], [-8, -7]], '#99a188');
      line(context, -5, -19, -6, -27, '#a5b98f', 2); line(context, 5, -19, 7, -27, '#a5b98f', 2);
      ellipse(context, -6, -27, 2.5, 2.5, '#fff1ac'); ellipse(context, 7, -27, 2.5, 2.5, '#fff1ac');
    } else if (kind === 'moth') {
      const spread = 27 + Math.sin(enemy.phase * 2) * 7;
      polygon(context, [[-4, -21], [-spread, -42], [-spread - 9, -11], [-18, -6], [-6, 0]], '#405e6d', '#9ac5bb', 1.6);
      polygon(context, [[4, -21], [spread, -42], [spread + 9, -11], [18, -6], [6, 0]], '#54737b', '#a2c9b7', 1.6);
      ellipse(context, -spread * 0.6, -25, 5, 7, '#b8d1a37d'); ellipse(context, spread * 0.6, -25, 5, 7, '#b8d1a37d');
      line(context, -6, -16, -spread, -30, '#83bfbb', 1); line(context, 6, -16, spread, -30, '#83bfbb', 1);
      ellipse(context, 0, -15, 9, 17, '#1b343f');
      ellipse(context, -4, -22, 2.5, 3, '#b9fff0'); ellipse(context, 4, -22, 2.5, 3, '#b9fff0');
      line(context, -3, -29, -11, -41, '#b1d7c5', 1); line(context, 3, -29, 11, -41, '#b1d7c5', 1);
      radialLight(context, 0, -22, 27, '#80e1d31c');
    } else {
      line(context, -7, -14, -22, 4, '#527c7f', 3); line(context, 7, -14, 20, 4, '#8dafaa', 3);
      line(context, -11, -32, -29, -10, '#79a9a3', 3); line(context, 11, -32, 32, -8, '#79a9a3', 3);
      polygon(context, [[0, -70], [-20, -39], [-12, -13], [0, -4], [15, -13], [20, -39]], '#284552', '#6b9191', 1);
      polygon(context, [[0, -70], [-9, -41], [0, -27], [9, -41]], '#82bcb2');
      ellipse(context, -4, -42, 2, 3, '#dcffe7'); ellipse(context, 4, -42, 2, 3, '#dcffe7');
      line(context, -12, -48, -31, -65, '#81a7a0', 2); line(context, 12, -48, 31, -65, '#81a7a0', 2);
      line(context, -24, -59, -20, -78, '#aac3ab', 2); line(context, 24, -59, 20, -78, '#aac3ab', 2);
      line(context, -24, -60, -40, -69, '#8aaea5', 2); line(context, 24, -60, 40, -69, '#8aaea5', 2);
      radialLight(context, 0, -43, 32, '#89e8db1c');
    }
    if (enemy.stunned > 0.5) {
      context.strokeStyle = '#ffd896'; context.lineWidth = 1.5;
      context.beginPath(); context.ellipse(0, -50, 18, 5, 0, 0, 6.28); context.stroke(); ellipse(context, Math.cos(state.time * 5) * 18, -50 + Math.sin(state.time * 5) * 5, 2, 2, '#ffe4ad');
    }
    if (enemy.windup > 0) {
      context.strokeStyle = '#f8a779'; context.lineWidth = 2;
      context.beginPath(); context.ellipse(0, 3, 31 + enemy.windup * 16, 13 + enemy.windup * 7, 0, 0, Math.PI * 2); context.stroke();
    }
    context.restore();
  }
  paintBuildPreview(context, state) {
    const position = state.preview;
    const valid = distance(state.player, position) <= 155 && landDepth(state.world, position.x, position.y) < 0.92 && !state.world.structures.some(structure => distance(position, structure) < 60) && distance(position, state.world.beacon) >= 70;
    context.save(); context.globalAlpha = 0.52;
    this.paintBuiltStructure(context, { ...position, kind: state.build, fuel: 90 }, state);
    ellipse(context, position.x, position.y + 8, 52, 24, valid ? '#c5f2bf25' : '#fc957525', valid ? '#c5f2bf' : '#fc9575', 2);
    context.restore();
  }
  paintWorldReadouts(context, state) {
    context.textAlign = 'center';
    const labels = [];
    const playerBounds = { left: state.player.x - 27, right: state.player.x + 27, top: state.player.y - 82, bottom: state.player.y + 17 };
    const enemyBounds = state.world.enemies.filter(enemy => distance(enemy, state.player) < 220).map(enemy => ({ left: enemy.x - (enemy.kind === 'crown' ? 75 : 40), right: enemy.x + (enemy.kind === 'crown' ? 75 : 40), top: enemy.y - (enemy.kind === 'crown' ? 177 : enemy.kind === 'wraith' ? 120 : 70), bottom: enemy.y + 20 }));
    const overlaps = (first, second) => first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top;
    const drawPlaque = (x, y, title, detail, color, width, threatWarning = false) => {
      const shifts = [[0, 0], [0, -55], [0, 55], [-width - 10, 0], [width + 10, 0]];
      for (const [shiftX, shiftY] of shifts) {
        const bounds = { left: x + shiftX - width / 2, right: x + shiftX + width / 2, top: y + shiftY - 13, bottom: y + shiftY + (detail ? 20 : 9) };
        if (threatWarning && (bounds.left < this.camera.x + 20 || bounds.right > this.camera.x + this.width - (this.width > 1050 ? 295 : 248) || bounds.top < this.camera.y + 210 || bounds.bottom > this.camera.y + this.height - 185)) continue;
        if (overlaps(bounds, playerBounds) || enemyBounds.some(enemy => overlaps(bounds, enemy)) || labels.some(label => overlaps(bounds, label))) continue;
        if (shiftX || shiftY) line(context, x, y - 15, x + shiftX, y + shiftY - 15, '#c4cda440', 0.8);
        plaque(context, x + shiftX, y + shiftY, title, detail, color, width);
        labels.push(bounds);
        return;
      }
    };
    for (const enemy of state.world.enemies) {
      if (enemy.kind === 'crown' && enemy.windup > 0) drawPlaque(enemy.x, enemy.y + 112, 'BELL STOMP', 'SPRINT OUTSIDE THE RING', '#ffc69d', 174, true);
    }
    for (const structure of state.world.structures) {
      if (!this.visible(structure, 100)) continue;
      const label = structure.kind === 'fire' ? structure.ward ? 'SALTGLASS HEARTH' : 'HEARTH LANTERN' : structure.kind === 'shelter' ? 'REED REFUGE' : structure.kind === 'snare' ? 'BELL SNARE' : 'DEW CATCHER';
      const detail = structure.kind === 'fire' ? `FIRELIGHT ${Math.ceil(structure.fuel)}%` : structure.kind === 'shelter' ? 'SHELTER BUILT' : structure.kind === 'snare' ? structure.charges < 3 ? `${structure.charges}/3 · E + 1 REED` : '3/3 · READY' : `${structure.dew} / 3 SWEET DEW`;
      drawPlaque(structure.x, structure.y + 34, label, detail, '#e6d5a3', 130);
    }
    const beacon = state.world.beacon;
    if (this.visible(beacon, 200)) drawPlaque(beacon.x, beacon.y - 213, 'THE FERRY BEACON', `${beacon.lenses} / 3 LENSES${beacon.charge ? ' · SIGNAL ' + beacon.charge + '%' : ''}`, '#d2dac0', 154);
    for (const enemy of state.world.enemies) {
      if (distance(enemy, state.player) < 330 && this.visible(enemy)) {
        context.font = 'bold 10px sans-serif'; context.fillStyle = enemy.stunned > 0.5 ? '#ffe3a6' : '#c9e0d5';
        context.fillText(creatureName(enemy.kind).toUpperCase(), enemy.x, enemy.y - (enemy.kind === 'crown' ? 176 : enemy.kind === 'wraith' ? 113 : 66));
        const maximum = enemy.maxHp || (enemy.kind === 'crab' ? 36 : enemy.kind === 'wraith' ? 56 : 22);
        const width = enemy.kind === 'crown' ? 64 : 36;
        const height = enemy.y - (enemy.kind === 'crown' ? 163 : 49);
        context.fillStyle = '#163131'; context.fillRect(enemy.x - width / 2, height, width, 3);
        context.fillStyle = enemy.kind === 'crown' ? '#efc78f' : enemy.kind === 'crab' ? '#d8b681' : '#96d0c7'; context.fillRect(enemy.x - width / 2, height, width * clamp(enemy.hp / maximum, 0, 1), 3);
      }
    }
    const target = state.interact;
    const tending = target ? describeTendingInteraction(state, target) : null;
    const closeCombat = state.world.enemies.some(enemy => enemy.hp > 0 && distance(enemy, state.player) < 170);
    if (target && !state.build && (!closeCombat || state.gatherProgress > 0) && (target.type === 'node' || target.type === 'salvage' || tending.actionable || state.gatherProgress > 0)) {
      const y = state.player.y + 57;
      drawPlaque(state.player.x, y, tending.label, tending.detail, '#f5e4b5', 172);
      if (state.gatherProgress > 0) {
        context.beginPath(); context.arc(target.x, target.y - 12, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.gatherProgress); context.strokeStyle = '#ffe5a7'; context.lineWidth = 3; context.stroke();
      }
    }
    const player = state.player;
    context.font = 'bold 10px sans-serif';
    context.fillStyle = '#f2dfb5';
    context.fillText('KEEPER', player.x, player.y - 70);
    ellipse(context, player.x, player.y + 6, 20, 9, null, '#ebd9ad70', 1);
  }
  paintParticles(context, state) {
    for (const particle of state.world.particles) { context.globalAlpha = clamp(particle.life / particle.max, 0, 1); ellipse(context, particle.x, particle.y, particle.size, particle.size, particle.color); }
    context.globalAlpha = 1; context.font = 'bold 13px sans-serif'; context.textAlign = 'center';
    for (const text of state.world.texts) { context.globalAlpha = Math.min(1, text.life * 2); context.fillStyle = '#20332c'; context.fillText(text.text, text.x + 1, text.y + 1); context.fillStyle = text.color; context.fillText(text.text, text.x, text.y); }
    context.globalAlpha = 1;
  }
  paintVignette(context) {
    const gradient = context.createRadialGradient(this.width * 0.45, this.height * 0.48, this.height * 0.25, this.width * 0.45, this.height * 0.48, this.width * 0.7);
    gradient.addColorStop(0, '#11272600'); gradient.addColorStop(1, '#102b3268'); context.fillStyle = gradient; context.fillRect(0, 0, this.width, this.height);
  }
  paintCompass(context, state) {
    if (state.mode === 'title') return;
    const x = 44;
    const y = this.height - 106;
    context.save(); context.translate(x, y);
    ellipse(context, 0, 0, 21, 21, '#172e29bd', '#a7ad8780', 1);
    const angle = Math.atan2(state.world.beacon.y - state.player.y, state.world.beacon.x - state.player.x);
    context.rotate(angle + Math.PI / 2);
    polygon(context, [[0, -15], [-5, 7], [0, 3], [5, 7]], '#e5d39e'); context.restore();
    context.font = '10px sans-serif'; context.textAlign = 'left'; context.fillStyle = '#d8dac0'; context.fillText('BEACON', x + 30, y + 4);
  }
  paintThreatWarnings(context, state) {
    if (state.mode !== 'playing') return;
    const right = this.width - (this.width > 1050 ? 295 : 248);
    for (const enemy of state.world.enemies) {
      if (distance(enemy, state.player) > 420 || enemy.kind === 'crab') continue;
      const x = enemy.x - this.camera.x;
      const y = enemy.y - this.camera.y;
      if (x > 18 && x < right && y > 190 && y < this.height - 150) continue;
      const edgeX = clamp(x, 22, right - 12);
      const edgeY = clamp(y, 192, this.height - 155);
      context.save(); context.translate(edgeX, edgeY); context.rotate(Math.atan2(y - edgeY, x - edgeX));
      polygon(context, [[9, 0], [-5, -5], [-5, 5]], '#bcd7c3'); context.restore();
    }
    if (state.player.hp < 30) {
      context.strokeStyle = '#e798764d'; context.lineWidth = 9 + Math.sin(state.time * 4) * 3; context.strokeRect(0, 0, this.width, this.height);
    }
    if (state.flare > 0) {
      const radius = (4 - state.flare) * 76 + 30;
      context.globalAlpha = state.flare / 4;
      ellipse(context, state.player.x - this.camera.x, state.player.y - this.camera.y - 15, radius, radius * 0.62, null, '#ffe1a7', 2);
      context.globalAlpha = 1;
    }
  }
}

function smoothIsland(context, points) {
  context.beginPath();
  const last = points[points.length - 1];
  context.moveTo((last.x + points[0].x) / 2, (last.y + points[0].y) / 2);
  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    const next = points[(index + 1) % points.length];
    context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  }
  context.closePath();
}
function ellipse(context, x, y, radiusX, radiusY, fill, stroke, width = 1) {
  context.beginPath(); context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.lineWidth = width; context.stroke(); }
}
function polygon(context, points, fill, stroke, width = 1) {
  context.beginPath(); context.moveTo(points[0][0], points[0][1]);
  for (const point of points.slice(1)) context.lineTo(point[0], point[1]); context.closePath();
  if (fill) { context.fillStyle = fill; context.fill(); }
  if (stroke) { context.strokeStyle = stroke; context.lineWidth = width; context.stroke(); }
}
function line(context, startX, startY, endX, endY, color, width) { context.beginPath(); context.moveTo(startX, startY); context.lineTo(endX, endY); context.strokeStyle = color; context.lineWidth = width; context.lineCap = 'round'; context.stroke(); }
function radialLight(context, x, y, radius, color) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color); gradient.addColorStop(0.45, color.slice(0, 7) + '18'); gradient.addColorStop(1, color.slice(0, 7) + '00');
  context.fillStyle = gradient; context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function plaque(context, x, y, title, detail, color, width) {
  context.fillStyle = '#152e2bba'; context.fillRect(x - width / 2, y - 13, width, detail ? 33 : 22);
  context.fillStyle = '#b9b691'; context.fillRect(x - width / 2, y - 13, 2, detail ? 33 : 22);
  context.font = 'bold 10px sans-serif'; context.textAlign = 'center'; context.fillStyle = color; context.fillText(title, x, y);
  if (detail) { context.font = '10px sans-serif'; context.fillStyle = '#d0d7bd'; context.fillText(detail, x, y + 13); }
}
