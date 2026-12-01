import { clamp, distance } from './config.js';
import { createCreature } from './world.js';

export function createOrchardCrown(positionX, positionY, random) {
  return { ...createCreature('crown', positionX, positionY, random), hp: 140, maxHp: 140, signalbound: true };
}

export function insideCrownStomp(player, crown) {
  return Math.hypot((player.x - crown.x) / 150, (player.y - crown.y) / 95) < 1;
}

export function updateOrchardCrown(state, crown, delta) {
  const events = [];
  if (state.mode !== 'playing' || crown.hp <= 0 || state.player.hp <= 0) return events;
  crown.phase += delta * 1.8;
  crown.attack = Math.max(0, crown.attack - delta);
  crown.hurt = Math.max(0, crown.hurt - delta);
  crown.stunned = Math.max(0, crown.stunned - delta);
  const oldWindup = crown.windup;
  crown.windup = Math.max(0, crown.windup - delta);
  if (crown.stunned > 0) { crown.windup = 0; return events; }
  const player = state.player;
  let direction = Math.atan2(player.y - crown.y, player.x - crown.x);
  const ward = state.world.structures.find(structure => structure.kind === 'fire' && structure.ward && structure.fuel > 0 && distance(crown, structure) < 255);
  let speed = ward ? 32 : 49;
  crown.retreat = state.flare > 0 && distance(player, crown) < 300 ? 1 : 0;
  if (crown.retreat) { direction += Math.PI; speed = 72; crown.windup = 0; }
  const striking = oldWindup > 0 && crown.windup === 0 && !crown.retreat;
  if (insideCrownStomp(player, crown) && crown.attack <= 0 && crown.windup === 0 && !striking && !crown.retreat) {
    crown.windup = 0.95; crown.attack = 3.1;
    events.push('warning');
  }
  if (crown.windup > 0 || striking) speed = 0;
  crown.x = clamp(crown.x + Math.cos(direction) * speed * delta, 55, state.world.width - 55);
  crown.y = clamp(crown.y + Math.sin(direction) * speed * delta, 55, state.world.height - 55);
  for (const structure of state.world.structures) {
    if (structure.kind === 'snare' && structure.charges > 0 && distance(crown, structure) < 48) {
      structure.charges--; crown.stunned = 2.4; crown.windup = 0; crown.hp -= 12; events.push('snared');
      break;
    }
  }
  if (striking && crown.stunned <= 0.5) events.push('stomp');
  if (striking && crown.stunned <= 0.5 && insideCrownStomp(player, crown) && player.invulnerable <= 0) {
    player.hp = Math.max(0, player.hp - 18); player.warmth = Math.max(0, player.warmth - 8); player.invulnerable = 1;
    player.x = clamp(player.x + Math.cos(direction) * 22, 55, state.world.width - 55);
    player.y = clamp(player.y + Math.sin(direction) * 22, 55, state.world.height - 55);
    state.shake = 8; events.push('strike');
  }
  return events;
}

export function paintCrownStompGroundWarning(context, crown) {
  const positionX = crown.x;
  const positionY = crown.y;
  if (crown.windup <= 0) return;
  context.save();
  const progress = 1 - crown.windup / 0.95;
  context.fillStyle = `rgba(239,140,97,${0.07 + progress * 0.16})`;
  context.strokeStyle = '#ffbc8e'; context.lineWidth = 2.5;
  context.beginPath(); context.ellipse(positionX, positionY, 150, 95, 0, 0, Math.PI * 2); context.fill(); context.stroke();
  context.restore();
}

export function paintOrchardCrown(context, crown, state) {
  const positionX = crown.x;
  const positionY = crown.y;
  context.save();
  context.translate(positionX, positionY);
  crownEllipse(context, 0, 5, 52, 18, '#122d387d');
  const sway = Math.sin(crown.phase) * 3;
  for (const side of [-1, 1]) {
    for (let index = 0; index < 3; index++) {
      const extension = 38 + index * 10;
      context.strokeStyle = index % 2 ? '#7daaa4' : '#a9b5a0'; context.lineWidth = 4;
      context.beginPath(); context.moveTo(side * 22, -44 + index * 12);
      context.quadraticCurveTo(side * extension, -35 + sway, side * (extension + 7), 5 + Math.sin(crown.phase + index) * 5); context.stroke();
    }
  }
  if (crown.hurt > 0) { context.shadowColor = '#ffe6bc'; context.shadowBlur = 12; }
  crownPolygon(context, [[0, -117], [-30, -83], [-39, -38], [-23, -9], [0, 3], [23, -9], [39, -38], [30, -83]], '#385865', '#b5c7b0');
  crownPolygon(context, [[0, -117], [-21, -77], [0, -53], [21, -77]], '#93b6a4', '#e0dcb5');
  crownPolygon(context, [[-29, -73], [-22, -33], [0, -13], [22, -33], [29, -73], [0, -56]], '#243f4a', '#829f93');
  for (const offset of [-23, 0, 23]) {
    const height = offset === 0 ? 150 : 132;
    crownPolygon(context, [[offset - 8, -103], [offset - 10, -height + 18], [offset, -height], [offset + 10, -height + 18], [offset + 8, -103]], '#77c6b9', '#d4ead1');
    context.strokeStyle = '#fff1c2'; context.lineWidth = 1;
    context.beginPath(); context.moveTo(offset, -height); context.lineTo(offset, -107); context.stroke();
  }
  for (const offset of [-11, 0, 11]) crownEllipse(context, offset, -85 - (offset === 0 ? 5 : 0), 3.5, 5, '#ffe6aa');
  crownEllipse(context, 0, -45, 17, 24, '#debd7c', '#fff0b4');
  crownEllipse(context, 0, -44, 11, 17, '#526f6c', '#98bda7');
  crownEllipse(context, 0, -43, 5, 8, '#ffe5a0');
  for (const offset of [-17, 17]) {
    context.strokeStyle = '#d2c89b'; context.lineWidth = 2;
    context.beginPath(); context.moveTo(offset, -58); context.lineTo(offset * 1.8, -85); context.lineTo(offset * 2.5, -117 + sway); context.stroke();
  }
  if (crown.stunned > 0.5) {
    context.strokeStyle = '#ffe1a0'; context.lineWidth = 2;
    context.beginPath(); context.ellipse(0, -157, 29, 8, 0, 0, Math.PI * 2); context.stroke();
    crownEllipse(context, Math.cos(state.time * 5) * 29, -157 + Math.sin(state.time * 5) * 8, 3, 3, '#ffedb4');
  }
  context.restore();
}

function crownEllipse(context, positionX, positionY, radiusX, radiusY, fillColor, strokeColor) {
  context.beginPath(); context.ellipse(positionX, positionY, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fillStyle = fillColor; context.fill();
  if (strokeColor) { context.strokeStyle = strokeColor; context.lineWidth = 1.5; context.stroke(); }
}

function crownPolygon(context, points, fillColor, strokeColor) {
  context.beginPath(); context.moveTo(points[0][0], points[0][1]);
  for (const point of points.slice(1)) context.lineTo(point[0], point[1]);
  context.closePath(); context.fillStyle = fillColor; context.fill();
  context.strokeStyle = strokeColor; context.lineWidth = 1.5; context.stroke();
}
