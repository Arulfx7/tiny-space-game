// STARFALL SURVEY — canvas rendering.
// Draws the star map (nebulae, parallax stars, the sector star, planets,
// anomalies, the station and the ship), the HUD (fuel, resources, objective,
// timer, discovery log, minimap) and the title / pause / complete screens.
// Everything is drawn with canvas primitives: no image assets.
import { CANVAS_HEIGHT, CANVAS_WIDTH, COLOURS, MISSION, SCAN, SECTOR_HEIGHT, SECTOR_WIDTH, SHIP } from './config.js';
import { totalResources } from './survey.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function cameraFor(state) {
  const x = Math.max(0, Math.min(SECTOR_WIDTH - CANVAS_WIDTH, state.ship.x - CANVAS_WIDTH / 2));
  const y = Math.max(0, Math.min(SECTOR_HEIGHT - CANVAS_HEIGHT, state.ship.y - CANVAS_HEIGHT / 2));
  return { x, y };
}

/** Convert a screen point to world coordinates through the camera. */
export function screenToWorld(state, sx, sy) {
  const camera = cameraFor(state);
  return { x: sx + camera.x, y: sy + camera.y };
}

function drawStarfield(ctx, state, camera, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, '#050914');
  gradient.addColorStop(0.6, '#0a1030');
  gradient.addColorStop(1, '#12082e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  for (const nebula of state.sector.nebulae) {
    const nx = nebula.x - camera.x;
    const ny = nebula.y - camera.y;
    const glow = ctx.createRadialGradient(nx, ny, 0, nx, ny, nebula.radius);
    glow.addColorStop(0, `hsla(${nebula.hue}, 70%, 45%, ${nebula.alpha})`);
    glow.addColorStop(1, 'hsla(260, 70%, 40%, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(nx - nebula.radius, ny - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }
  for (const star of state.sector.stars) {
    const sx = (star.x - camera.x * star.depth + SECTOR_WIDTH) % SECTOR_WIDTH - 0;
    const sy = (star.y - camera.y * star.depth + SECTOR_HEIGHT) % SECTOR_HEIGHT;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.5 + star.twinkle);
    ctx.fillStyle = `rgba(230, 238, 255, ${0.35 + 0.6 * twinkle * star.depth})`;
    ctx.fillRect(((sx % CANVAS_WIDTH) + CANVAS_WIDTH) % CANVAS_WIDTH, ((sy % CANVAS_HEIGHT) + CANVAS_HEIGHT) % CANVAS_HEIGHT, star.size, star.size);
  }
}

function drawSectorStar(ctx, state, camera, time) {
  const star = state.sector.star;
  const x = star.x - camera.x;
  const y = star.y - camera.y;
  const pulse = 1 + 0.03 * Math.sin(time * 2);
  const glow = ctx.createRadialGradient(x, y, star.radius * 0.4, x, y, star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.5)');
  glow.addColorStop(0.4, 'rgba(255, 160, 60, 0.16)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - star.radius * 3.2, y - star.radius * 3.2, star.radius * 6.4, star.radius * 6.4);
  const body = ctx.createRadialGradient(x - 20, y - 20, 8, x, y, star.radius * pulse);
  body.addColorStop(0, '#fff7d6');
  body.addColorStop(0.55, '#ffd166');
  body.addColorStop(1, '#ff8c42');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, star.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(star.name, x, y + star.radius + 18);
}

function drawPlanet(ctx, planet, camera, time) {
  const x = planet.x - camera.x;
  const y = planet.y - camera.y;
  const glow = ctx.createRadialGradient(x, y, planet.radius * 0.7, x, y, planet.radius * 1.9);
  glow.addColorStop(0, `hsla(${planet.hue}, 80%, 60%, 0.28)`);
  glow.addColorStop(1, `hsla(${planet.hue}, 80%, 60%, 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(x - planet.radius * 2, y - planet.radius * 2, planet.radius * 4, planet.radius * 4);
  if (planet.ringed) {
    ctx.strokeStyle = 'rgba(220, 200, 255, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, planet.radius * 1.7, planet.radius * 0.45, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const body = ctx.createRadialGradient(x - planet.radius * 0.35, y - planet.radius * 0.35, planet.radius * 0.15, x, y, planet.radius);
  body.addColorStop(0, `hsl(${planet.hue}, 65%, 62%)`);
  body.addColorStop(0.7, `hsl(${planet.hue}, 60%, 38%)`);
  body.addColorStop(1, `hsl(${planet.hue}, 65%, 22%)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `hsla(${planet.hue}, 50%, 20%, 0.55)`;
  for (const crater of planet.craters) {
    ctx.beginPath();
    ctx.arc(x + crater.dx * planet.radius, y + crater.dy * planet.radius, crater.r * planet.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = planet.scanned ? COLOURS.teal : 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, planet.radius + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = planet.scanned ? COLOURS.teal : '#ffffff';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name, x, y - planet.radius - 12);
  ctx.font = '12px monospace';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText(planet.scanned ? `✓ ${planet.yield} ${planet.resource}` : `${planet.yield} ${planet.resource} — hold E to scan`, x, y + planet.radius + 20);
  if (planet.scanProgress > 0 && !planet.scanned) {
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, planet.radius + 10, -Math.PI / 2, -Math.PI / 2 + planet.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawAnomaly(ctx, anomaly, camera, time) {
  const x = anomaly.x - camera.x;
  const y = anomaly.y - camera.y;
  const pulse = 0.6 + 0.4 * Math.sin(time * 3 + anomaly.pulse);
  ctx.strokeStyle = anomaly.surveyed ? COLOURS.teal : `rgba(255, 209, 102, ${0.5 + 0.5 * pulse})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(x, y, 26 + pulse * 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = anomaly.surveyed ? COLOURS.teal : COLOURS.gold;
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('?', x, y + 6);
  ctx.font = '12px monospace';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText(anomaly.surveyed ? `✓ ${anomaly.name}` : anomaly.name, x, y + 46);
  if (anomaly.surveyProgress > 0 && !anomaly.surveyed) {
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + anomaly.surveyProgress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(ctx, state, camera, time) {
  const station = state.sector.station;
  const x = station.x - camera.x;
  const y = station.y - camera.y;
  const spin = time * 0.25;
  ctx.strokeStyle = 'rgba(180, 210, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, station.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  for (let arm = 0; arm < 4; arm += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#9db8e8';
    ctx.fillRect(-2, -station.radius - 12, 4, 14);
  }
  ctx.restore();
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${station.name} — refuel`, x, y + station.radius + 18);
}

function drawShip(ctx, state, camera) {
  const ship = state.ship;
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 16 + Math.random() * 10;
    const flameGrad = ctx.createLinearGradient(-12, 0, -12 - flame, 0);
    flameGrad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flameGrad.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f0ff';
  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#123';
  ctx.beginPath();
  ctx.arc(5, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (state.waypoint) {
    const wx = state.waypoint.x - camera.x;
    const wy = state.waypoint.y - camera.y;
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.7)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(wx, wy, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  const ship = state.ship;
  const fuelWidth = 200;
  const fuelX = 16;
  const fuelY = 76;
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(8, 8, CANVAS_WIDTH - 16, 88, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.ink;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('STARFALL SURVEY', 16, 32);
  ctx.font = '13px monospace';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText(`Chart ${state.scannedCount}/${MISSION.planetsToChart} planets  ·  Score ${state.score}  ·  ${formatTime(state.time)}`, 16, 54);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '13px monospace';
  ctx.fillText('FUEL', fuelX, fuelY - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(fuelX + 44, fuelY - 12, fuelWidth, 12);
  ctx.fillStyle = ship.fuel > 25 ? COLOURS.teal : COLOURS.red;
  ctx.fillRect(fuelX + 44, fuelY - 12, fuelWidth * (ship.fuel / SHIP.fuelMax), 12);
  ctx.fillStyle = COLOURS.ink;
  ctx.fillText(`${Math.round(ship.fuel)}%`, fuelX + 44 + fuelWidth + 8, fuelY);
  const resources = totalResources(state);
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText(`⛏ ${resources} resources`, CANVAS_WIDTH - 16, 32);
  ctx.font = '13px monospace';
  ctx.fillStyle = COLOURS.ink;
  ctx.fillText(`He-3 ${state.resources['Helium-3']}  ·  xtal ${state.resources.Crystals}  ·  data ${state.resources.Data}`, CANVAS_WIDTH - 16, 54);
  ctx.textAlign = 'left';
  const banner = state.scanTarget
    ? `SCANNING ${state.scanTarget.name}… hold E  (${Math.round(state.scanTarget.scanProgress * 100)}%)`
    : (state.messageTime > 0 ? state.message : null);
  if (banner) {
    ctx.font = 'bold 14px monospace';
    const bannerWidth = ctx.measureText(banner).width + 20;
    ctx.fillStyle = 'rgba(8, 16, 34, 0.72)';
    ctx.fillRect(10, 100, bannerWidth, 24);
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(banner, 20, 117);
  }
}

function drawDiscoveryLog(ctx, state) {
  const panelX = CANVAS_WIDTH - 336;
  const panelY = 108;
  const panelW = 320;
  const panelH = 196;
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', panelX + 12, panelY + 20);
  ctx.font = '11px monospace';
  if (state.log.length === 0) {
    ctx.fillStyle = COLOURS.dim;
    ctx.fillText('Nothing found yet.', panelX + 12, panelY + 44);
    ctx.fillText('Fly to a planet, hold E to scan.', panelX + 12, panelY + 62);
  } else {
    state.log.slice(0, 7).forEach((entry, index) => {
      ctx.fillStyle = index === 0 ? COLOURS.ink : COLOURS.dim;
      let text = `${formatTime(entry.time)}  ${entry.text}`;
      while (text.length > 4 && ctx.measureText(text).width > panelW - 24) text = text.slice(0, -2);
      ctx.fillText(text, panelX + 12, panelY + 44 + index * 18);
    });
  }
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '12px monospace';
  ctx.fillText(`Planets ${state.scannedCount}/${MISSION.planetsToChart}  ·  Anomalies ${state.surveyedCount}/3`, panelX + 12, panelY + panelH - 10);
}

function drawMinimap(ctx, state) {
  const mapW = 200;
  const mapH = 144;
  const mapX = CANVAS_WIDTH - mapW - 16;
  const mapY = CANVAS_HEIGHT - mapH - 16;
  const scaleX = mapW / SECTOR_WIDTH;
  const scaleY = mapH / SECTOR_HEIGHT;
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.beginPath();
  ctx.roundRect(mapX, mapY, mapW, mapH, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(mapX + state.sector.star.x * scaleX, mapY + state.sector.star.y * scaleY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9db8e8';
  ctx.fillRect(mapX + state.sector.station.x * scaleX - 3, mapY + state.sector.station.y * scaleY - 3, 6, 6);
  for (const planet of state.sector.planets) {
    ctx.fillStyle = planet.scanned ? COLOURS.teal : `hsl(${planet.hue}, 70%, 60%)`;
    ctx.beginPath();
    ctx.arc(mapX + planet.x * scaleX, mapY + planet.y * scaleY, planet.scanned ? 4 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const anomaly of state.sector.anomalies) {
    if (!anomaly.surveyed) {
      ctx.fillStyle = COLOURS.gold;
      ctx.fillRect(mapX + anomaly.x * scaleX - 2, mapY + anomaly.y * scaleY - 2, 4, 4);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  const viewX = Math.max(mapX, Math.min(mapX + mapW - CANVAS_WIDTH * scaleX, mapX + (state.ship.x - CANVAS_WIDTH / 2) * scaleX));
  const viewY = Math.max(mapY, Math.min(mapY + mapH - CANVAS_HEIGHT * scaleY, mapY + (state.ship.y - CANVAS_HEIGHT / 2) * scaleY));
  ctx.strokeRect(viewX, viewY, CANVAS_WIDTH * scaleX, CANVAS_HEIGHT * scaleY);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + state.ship.x * scaleX, mapY + state.ship.y * scaleY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', mapX + 6, mapY + 14);
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(8, 16, 34, 0.6)';
  ctx.fillRect(16, CANVAS_HEIGHT - 30, 560, 18);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('W/↑ thrust · A/D turn · S brake · E scan · click: waypoint · P pause · R restart', 20, CANVAS_HEIGHT - 17);
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('STARFALL SURVEY', CANVAS_WIDTH / 2, 170);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '20px monospace';
  ctx.fillText('Chart all 5 planets of the Helios Prime sector.', CANVAS_WIDTH / 2, 220);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '16px monospace';
  ctx.fillText('Scan planets for Helium-3, crystals and data. Watch your fuel —', CANVAS_WIDTH / 2, 256);
  ctx.fillText('refuel at Haven Anchorage. Click the map to set a waypoint.', CANVAS_WIDTH / 2, 280);
  ctx.fillStyle = COLOURS.teal;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('Press ENTER or click to launch', CANVAS_WIDTH / 2, 330);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '14px monospace';
  ctx.fillText('W / ↑ thrust · A / D turn · S brake · E scan · click waypoint · P pause', CANVAS_WIDTH / 2, 360);
}

function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.font = '16px monospace';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('Press P to resume · R to restart the survey', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 36);
}

function drawCompleteScreen(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 52px monospace';
  ctx.fillText('SURVEY COMPLETE', CANVAS_WIDTH / 2, 190);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '20px monospace';
  ctx.fillText(`All 5 planets charted in ${formatTime(state.completeAt || state.time)}`, CANVAS_WIDTH / 2, 240);
  ctx.font = '18px monospace';
  ctx.fillText(`Helium-3 ${state.resources['Helium-3']}  ·  Crystals ${state.resources.Crystals}  ·  Data ${state.resources.Data}`, CANVAS_WIDTH / 2, 280);
  ctx.fillStyle = COLOURS.teal;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`SCORE ${state.score}`, CANVAS_WIDTH / 2, 330);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '15px monospace';
  ctx.fillText('— DISCOVERY LOG —', CANVAS_WIDTH / 2, 380);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '14px monospace';
  state.log.slice(0, 8).forEach((entry, index) => {
    ctx.fillText(`${formatTime(entry.time)}  ${entry.text}`, CANVAS_WIDTH / 2, 410 + index * 22);
  });
  ctx.fillStyle = COLOURS.teal;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('Press R to survey a new sector', CANVAS_WIDTH / 2, 640);
}

/** Format seconds as M:SS. */
export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Draw one frame of the game for a screen state (title / play / over). */
export function renderGame(ctx, state, screen, time) {
  const camera = cameraFor(state);
  drawStarfield(ctx, state, camera, time);
  drawSectorStar(ctx, state, camera, time);
  for (const anomaly of state.sector.anomalies) drawAnomaly(ctx, anomaly, camera, time);
  drawStation(ctx, state, camera, time);
  for (const planet of state.sector.planets) drawPlanet(ctx, planet, camera, time);
  drawShip(ctx, state, camera);
  drawHud(ctx, state);
  drawDiscoveryLog(ctx, state);
  drawMinimap(ctx, state);
  drawControlsHint(ctx);
  if (screen === SCREEN_TITLE) drawTitleScreen(ctx, state);
  else if (screen === SCREEN_OVER) drawCompleteScreen(ctx, state);
}
