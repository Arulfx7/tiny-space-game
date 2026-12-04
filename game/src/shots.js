// STARFALL SURVEY — the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real survey rules forward from a fresh sector for a
// fixed number of steps, steered by the same autopilot that flies a clicked
// waypoint, so every frame is what a short game really looks like and the
// same seed always gives the same frame.
import { SCAN } from './config.js';
import { distanceBetween } from './sector.js';
import { autopilotInput } from './physics.js';
import { createSurvey, planetInScanRange, stepSurvey } from './survey.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const START_SECONDS = 4;
const PLAY_SECONDS = 45;
const END_LIMIT_SECONDS = 420;

/** Pick the next unscanned planet nearest the ship. */
function nearestUnscannedPlanet(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of state.sector.planets) {
    if (planet.scanned) continue;
    const distance = distanceBetween(state.ship.x, state.ship.y, planet.x, planet.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = planet;
    }
  }
  return best;
}

/**
 * Autopilot for the staged scenes: fly to the nearest unscanned planet,
 * scan it, refuel at the station when fuel runs low, then move on.
 */
function sceneAutopilot(state) {
  const ship = state.ship;
  if (ship.fuel < 32) {
    const station = state.sector.station;
    if (distanceBetween(ship.x, ship.y, station.x, station.y) > 150) {
      return autopilotInput(ship, station.x, station.y);
    }
    return { thrust: false, turnLeft: false, turnRight: false, brake: true, scan: false };
  }
  const planet = nearestUnscannedPlanet(state);
  if (!planet) return { thrust: false, turnLeft: false, turnRight: false, brake: true, scan: false };
  const distance = distanceBetween(ship.x, ship.y, planet.x, planet.y);
  const inRange = distance <= SCAN.range + planet.radius - 10;
  if (inRange) {
    return { thrust: false, turnLeft: false, turnRight: false, brake: true, scan: true };
  }
  return { ...autopilotInput(ship, planet.x, planet.y), scan: false };
}

/**
 * Build the named scene (start, play or end; any other name is start) and
 * return the survey state plus the screen to draw over it.
 */
export function stageShot(name, seed) {
  const state = createSurvey(seed);
  state.phase = 'playing';
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      stepSurvey(state, { thrust: false, turnLeft: false, turnRight: false, brake: false, scan: false }, STEP);
    }
    state.phase = 'title';
    return { state, screen: SCREEN_TITLE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const wantAll = name === 'end';
  for (let index = 0; index < limit / STEP; index += 1) {
    stepSurvey(state, sceneAutopilot(state), STEP);
    if (state.phase === 'complete') break;
    // Play scene: stop mid-scan of the next planet, once two are charted,
    // so the frame shows a scan ring, a full log and resources at once.
    if (!wantAll && state.scannedCount >= 2) {
      const target = planetInScanRange(state);
      if (target && target.scanProgress >= 0.5) break;
    }
  }
  return { state, screen: state.phase === 'complete' ? SCREEN_OVER : SCREEN_PLAY };
}
