import { clamp, distance } from './config.js';
import { approachingFerryPosition } from './scenery.js';

export class FirelightAndWeather {
  constructor() {
    this.veil = document.createElement('canvas');
    this.context = this.veil.getContext('2d');
  }
  paintNightVeil(context, state, camera, width, height) {
    if (this.veil.width !== width || this.veil.height !== height) { this.veil.width = width; this.veil.height = height; }
    const veil = this.context;
    veil.clearRect(0, 0, width, height);
    const darkness = state.night * 0.73 + (state.weather === 'rain' ? 0.09 : 0);
    veil.globalCompositeOperation = 'source-over';
    veil.fillStyle = `rgba(8, 23, 41, ${darkness})`;
    veil.fillRect(0, 0, width, height);
    veil.globalCompositeOperation = 'destination-out';
    const lights = [];
    for (const enemy of state.world.enemies) {
      if (enemy.kind === 'crown' && enemy.hp > 0) lights.push({ x: enemy.x - camera.x, y: enemy.y - camera.y - 63, radius: 116, strength: 0.6, color: '#ffe3a3' });
    }
    for (const structure of state.world.structures) {
      if (structure.kind !== 'fire' || structure.fuel <= 0) continue;
      const radius = (structure.ward ? 235 : 155) + structure.fuel * 0.42;
      const flicker = 1 + Math.sin(state.time * 7.3 + structure.x) * 0.025;
      lights.push({ x: structure.x - camera.x, y: structure.y - camera.y - 17, radius: radius * flicker, strength: 0.96, color: structure.ward ? '#ffe0a0' : '#ffc47b' });
    }
    const player = state.player;
    if (player.lamp > 0) lights.push({ x: player.x - camera.x + 18, y: player.y - camera.y - 14, radius: 76 + player.lamp * 0.45, strength: 0.76, color: '#ffe0a0' });
    const beacon = state.world.beacon;
    if (beacon.lenses > 0) lights.push({ x: beacon.x - camera.x, y: beacon.y - camera.y - 112, radius: 52 + beacon.charge * 1.5, strength: beacon.charge > 0 ? 0.95 : 0.46, color: '#e1eab7' });
    if (beacon.charge >= 100) {
      const ferry = approachingFerryPosition(state);
      lights.push({ x: ferry.x + 66 - camera.x, y: ferry.y - 21 - camera.y, radius: 140, strength: 0.95, color: '#ffe3a3' });
    }
    if (state.flare > 0) lights.push({ x: player.x - camera.x, y: player.y - camera.y - 28, radius: 140 + state.flare * 45, strength: 0.97, color: '#ffe5a8' });
    for (const light of lights) {
      const gradient = veil.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.radius);
      gradient.addColorStop(0, `rgba(0,0,0,${light.strength})`);
      gradient.addColorStop(0.32, `rgba(0,0,0,${light.strength})`);
      gradient.addColorStop(0.73, `rgba(0,0,0,${light.strength * 0.54})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      veil.fillStyle = gradient; veil.fillRect(light.x - light.radius, light.y - light.radius, light.radius * 2, light.radius * 2);
    }
    veil.globalCompositeOperation = 'source-over';
    context.drawImage(this.veil, 0, 0);
    if (state.night > 0.08) {
      context.save(); context.globalCompositeOperation = 'screen';
      for (const light of lights) {
        const glow = context.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.radius * 0.9);
        glow.addColorStop(0, light.color + '42'); glow.addColorStop(0.38, light.color + '1e'); glow.addColorStop(1, light.color + '00');
        context.fillStyle = glow; context.fillRect(light.x - light.radius, light.y - light.radius, light.radius * 2, light.radius * 2);
      }
      context.restore();
    }
    this.paintAtmosphere(context, state, camera, width, height);
    this.paintGlowingCreatureEyes(context, state, camera);
  }
  paintAtmosphere(context, state, camera, width, height) {
    const fogAmount = state.weather === 'fog' ? 0.065 : state.weather === 'rain' ? 0.035 : 0.012;
    for (let index = 0; index < 6; index++) {
      const fogX = ((index * 290 + state.time * (index % 2 ? 4 : -3)) % (width + 500) + width + 500) % (width + 500) - 250;
      const fogY = 130 + index * 95 + Math.sin(state.time * 0.05 + index) * 45;
      const gradient = context.createRadialGradient(fogX, fogY, 5, fogX, fogY, 250);
      gradient.addColorStop(0, `rgba(187,216,204,${fogAmount})`); gradient.addColorStop(1, 'rgba(187,216,204,0)');
      context.fillStyle = gradient; context.fillRect(fogX - 250, fogY - 250, 500, 500);
    }
    if (state.weather === 'rain') {
      context.strokeStyle = '#d2e6d95a'; context.lineWidth = 1;
      for (let index = 0; index < 130; index++) {
        const x = ((index * 153.71 - state.time * 165) % width + width) % width;
        const y = (index * 87.4 + state.time * 460) % height;
        context.beginPath(); context.moveTo(x, y); context.lineTo(x - 5, y + 18); context.stroke();
      }
      context.strokeStyle = '#bad8c04a';
      for (let index = 0; index < 15; index++) {
        const life = (state.time * 1.2 + index * 0.53) % 1;
        const x = (index * 131.8 + 37 - camera.x * 0.17 + width) % width;
        const y = (index * 73.4 + 210 - camera.y * 0.13 + height) % height;
        context.globalAlpha = 1 - life; context.beginPath(); context.ellipse(x, y, 2 + life * 9, 1 + life * 4, 0, 0, Math.PI * 2); context.stroke();
      }
      context.globalAlpha = 1;
    }
    for (let index = 0; index < 22; index++) {
      const x = ((index * 97.3 + Math.sin(state.time * 0.2 + index) * 25 - camera.x * 0.3) % width + width) % width;
      const y = 130 + (index * 51.7 + Math.cos(state.time * 0.5 + index) * 14) % Math.max(100, height - 210);
      context.fillStyle = state.night > 0.4 ? '#def3ac99' : '#f3e2b060';
      context.beginPath(); context.arc(x, y, 1 + Math.sin(state.time * 2 + index) * 0.3, 0, Math.PI * 2); context.fill();
    }
    if (state.night < 0.35 && state.weather === 'clear') {
      const sunlight = context.createLinearGradient(0, 0, width, height);
      sunlight.addColorStop(0, '#ffe6a315'); sunlight.addColorStop(0.65, '#ffd89800');
      context.fillStyle = sunlight; context.fillRect(0, 0, width, height);
    }
  }
  paintGlowingCreatureEyes(context, state, camera) {
    if (state.night < 0.3) return;
    context.save(); context.shadowColor = '#b8ffe4'; context.shadowBlur = 8;
    for (const enemy of state.world.enemies) {
      if (enemy.kind === 'crab' || distance(state.player, enemy) > 600) continue;
      if (enemy.kind === 'crown') {
        context.shadowColor = '#ffe0a3';
        for (const offset of [-11, 0, 11]) { context.fillStyle = '#ffe6aa'; context.beginPath(); context.ellipse(enemy.x - camera.x + offset, enemy.y - camera.y - 85 - (offset === 0 ? 5 : 0), 3.5, 5, 0, 0, Math.PI * 2); context.fill(); }
        continue;
      }
      context.shadowColor = '#b8ffe4';
      const y = enemy.y - camera.y - (enemy.kind === 'wraith' ? 58 : 26) + Math.sin(enemy.phase) * 4;
      for (const offset of [-4, 4]) { context.fillStyle = '#d2ffe3'; context.beginPath(); context.ellipse(enemy.x - camera.x + offset, y, 1.8, 2.5, 0, 0, Math.PI * 2); context.fill(); }
      context.globalAlpha = clamp(0.18 + state.night * 0.12, 0, 1);
      context.strokeStyle = '#9ad8cb'; context.lineWidth = 1;
      context.beginPath(); context.ellipse(enemy.x - camera.x, enemy.y - camera.y - 25, 24, 26, 0, 0, Math.PI * 2); context.stroke(); context.globalAlpha = 1;
    }
    context.restore();
  }
}
