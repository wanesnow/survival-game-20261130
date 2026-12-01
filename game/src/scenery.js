import { RESCUE_SECONDS } from './config.js';

export function paintTideSalvageWreck(context, site, state) {
  const { x, y } = site;
  context.save(); context.translate(x, y);
  context.fillStyle = '#173b4266'; context.beginPath(); context.ellipse(0, 10, 98, 27, -0.08, 0, Math.PI * 2); context.fill();
  const flooded = state.tide > site.tideLimit;
  context.globalAlpha = flooded ? 0.72 : 1;
  context.beginPath(); context.moveTo(-93, -5); context.quadraticCurveTo(-73, 38, 58, 28); context.lineTo(89, -15); context.quadraticCurveTo(20, 5, -93, -5);
  context.fillStyle = '#725d43'; context.fill(); context.strokeStyle = '#c1aa79'; context.lineWidth = 3; context.stroke();
  context.beginPath(); context.ellipse(-3, -3, 82, 19, -0.05, 0, Math.PI * 2); context.fillStyle = '#35483d'; context.fill();
  for (let index = 0; index < 8; index++) { context.beginPath(); context.moveTo(-65 + index * 17, -15); context.lineTo(-61 + index * 17, 13); context.strokeStyle = '#aa9470'; context.lineWidth = 2; context.stroke(); }
  context.beginPath(); context.moveTo(-22, 6); context.lineTo(-12, -108); context.strokeStyle = '#b7a174'; context.lineWidth = 5; context.stroke();
  context.beginPath(); context.moveTo(-10, -98); context.lineTo(49, -31); context.lineTo(24, -41); context.lineTo(12, -27); context.lineTo(-9, -30); context.closePath();
  context.fillStyle = '#c1be92'; context.fill(); context.strokeStyle = '#ded6ae'; context.lineWidth = 1.5; context.stroke();
  context.beginPath(); context.moveTo(-50, 0); context.lineTo(-11, -95); context.lineTo(61, -5); context.strokeStyle = '#ada47b'; context.lineWidth = 1; context.stroke();
  context.fillStyle = site.opened ? '#4e5b46' : '#bb8952'; context.fillRect(3, -24, 34, 22); context.strokeStyle = '#eed29a'; context.strokeRect(3, -24, 34, 22);
  context.beginPath(); context.moveTo(8, -25); context.lineTo(8, -3); context.moveTo(30, -25); context.lineTo(30, -3); context.strokeStyle = '#d6bd84'; context.lineWidth = 3; context.stroke();
  if (!site.opened) {
    context.fillStyle = '#ffe1a0'; context.font = '18px Georgia'; context.textAlign = 'center'; context.fillText('✧', 20, -32);
    context.fillStyle = '#ecd7a4'; context.font = 'bold 9px sans-serif'; context.fillText(flooded ? 'HEART SUBMERGED BY TIDE' : 'BELLGLASS HEART AT LOW TIDE', 0, 51);
  }
  if (flooded) {
    context.strokeStyle = '#88b8b29e'; context.lineWidth = 2;
    for (let index = 0; index < 4; index++) { context.beginPath(); context.ellipse(2, 15 + index * 4, 72 + index * 8, 8, 0, 0, Math.PI); context.stroke(); }
  }
  context.restore();
}

export function paintSaltglassHearthWard(context, structure, state) {
  if (!structure.ward) return;
  context.save(); context.translate(structure.x, structure.y);
  context.beginPath(); context.ellipse(0, 0, 62, 28, 0, 0, Math.PI * 2); context.fillStyle = '#63887538'; context.fill(); context.strokeStyle = '#c6ddba8c'; context.lineWidth = 2; context.stroke();
  for (const [offsetX, offsetY] of [[-43, 5], [43, 5], [0, -29]]) {
    const height = 46 + Math.sin(state.time * 2 + offsetX) * 2;
    context.beginPath(); context.moveTo(offsetX - 8, offsetY); context.lineTo(offsetX - 10, offsetY - 24); context.lineTo(offsetX, offsetY - height); context.lineTo(offsetX + 10, offsetY - 24); context.lineTo(offsetX + 8, offsetY); context.closePath();
    context.fillStyle = structure.fuel > 0 ? '#91d5bb' : '#527768'; context.fill(); context.strokeStyle = '#e7f2cd'; context.lineWidth = 1.5; context.stroke();
    context.beginPath(); context.moveTo(offsetX, offsetY - height + 2); context.lineTo(offsetX, offsetY - 6); context.strokeStyle = '#eef1cd'; context.stroke();
    if (structure.fuel > 0) { context.shadowColor = '#c9ffe0'; context.shadowBlur = 12; context.fillStyle = '#e6ffce'; context.beginPath(); context.arc(offsetX, offsetY - 28, 2, 0, Math.PI * 2); context.fill(); context.shadowBlur = 0; }
  }
  context.restore();
}

export function approachingFerryPosition(state) {
  const approach = Math.min(1, state.rescue / RESCUE_SECONDS);
  return { x: state.world.beacon.x + 300 + (1 - approach) * 300, y: state.world.beacon.y + 175 + (1 - approach) * 100 };
}

export function paintApproachingFerry(context, state) {
  if (state.world.beacon.charge < 100) return;
  const position = approachingFerryPosition(state);
  context.save(); context.translate(position.x, position.y);
  context.beginPath(); context.ellipse(0, 12, 86, 24, 0.18, 0, Math.PI * 2); context.fillStyle = '#bdcfb525'; context.fill();
  context.beginPath(); context.moveTo(-75, -6); context.lineTo(-57, 21); context.quadraticCurveTo(15, 43, 84, 5); context.lineTo(94, -18); context.quadraticCurveTo(14, 13, -75, -6);
  context.fillStyle = '#665339'; context.fill(); context.strokeStyle = '#c4b17b'; context.lineWidth = 3; context.stroke();
  context.beginPath(); context.ellipse(12, -2, 70, 18, 0.05, 0, Math.PI * 2); context.fillStyle = '#345246'; context.fill();
  context.fillStyle = '#ad9567'; context.fillRect(-30, -6, 69, 6);
  context.beginPath(); context.moveTo(9, 0); context.lineTo(7, -91); context.strokeStyle = '#c6b57d'; context.lineWidth = 4; context.stroke();
  context.beginPath(); context.moveTo(8, -84); context.lineTo(55, -28); context.lineTo(8, -29); context.closePath(); context.fillStyle = '#dde0b7'; context.fill();
  context.fillStyle = '#ddab70'; context.beginPath(); context.ellipse(-34, -29, 7, 9, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#798768'; context.fillRect(-42, -22, 17, 22);
  context.beginPath(); context.moveTo(-38, -14); context.lineTo(-73, 30); context.strokeStyle = '#d2b981'; context.lineWidth = 4; context.stroke();
  const glow = context.createRadialGradient(66, -21, 0, 66, -21, 90);
  glow.addColorStop(0, '#fff1a67a'); glow.addColorStop(1, '#ffe7a000'); context.fillStyle = glow; context.fillRect(-24, -111, 180, 180);
  context.fillStyle = '#ffe6a5'; context.fillRect(61, -29, 10, 16);
  context.fillStyle = '#eee1b4'; context.font = 'bold 10px sans-serif'; context.textAlign = 'center'; context.fillText('THE FERRYMAN ANSWERS', 9, -111);
  context.restore();
}
