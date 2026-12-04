// STARFALL SURVEY — the survey itself: game state, scanning, the log, winning.
// One step advances the ship, refuelling, planet scans, anomaly surveys and
// the mission clock. main.js drives it; shots.js and the headless test use it too.
import { MISSION, SCAN, SHIP, STATION } from './config.js';
import { generateSector, distanceBetween } from './sector.js';
import { autopilotInput, resolvePlanetCollision, stepShipMotion } from './physics.js';

/** A fresh survey: ship docked at Haven Anchorage, log empty, fuel full. */
export function createSurvey(seed) {
  const sector = generateSector(seed);
  return {
    sector,
    seed,
    phase: 'title',
    time: 0,
    ship: {
      x: sector.station.x + sector.station.radius + 46,
      y: sector.station.y,
      angle: 0,
      vx: 0,
      vy: 0,
      fuel: SHIP.fuelMax,
      thrusting: false,
    },
    waypoint: null,
    resources: { 'Helium-3': 0, Crystals: 0, Data: 0 },
    log: [],
    scannedCount: 0,
    surveyedCount: 0,
    score: 0,
    message: '',
    messageTime: 0,
    scanTarget: null,
    completeAt: null,
  };
}

/** Add a line to the discovery log (newest first, capped at 8 shown). */
export function addLogEntry(state, text) {
  state.log.unshift({ time: state.time, text });
  if (state.log.length > 24) state.log.length = 24;
}

/** The nearest unscanned planet inside scan range, or null. */
export function planetInScanRange(state) {
  for (const planet of state.sector.planets) {
    if (!planet.scanned && distanceBetween(state.ship.x, state.ship.y, planet.x, planet.y) <= SCAN.range + planet.radius) {
      return planet;
    }
  }
  return null;
}

/** The nearest unsurveyed anomaly inside survey range, or null. */
export function anomalyInRange(state) {
  for (const anomaly of state.sector.anomalies) {
    if (!anomaly.surveyed && distanceBetween(state.ship.x, state.ship.y, anomaly.x, anomaly.y) <= SCAN.anomalyRange) {
      return anomaly;
    }
  }
  return null;
}

function finishScan(state, planet) {
  planet.scanned = true;
  planet.scanProgress = 0;
  state.scannedCount += 1;
  state.resources[planet.resource] += planet.yield;
  state.score += planet.yield * MISSION.scorePerResource;
  state.ship.fuel = Math.max(0, state.ship.fuel - SHIP.fuelPerScan);
  addLogEntry(state, `${planet.name} charted — +${planet.yield} ${planet.unit}`);
  state.message = `${planet.name} charted! +${planet.yield} ${planet.resource}`;
  state.messageTime = 3;
  if (state.scannedCount >= MISSION.planetsToChart) {
    state.phase = 'complete';
    state.completeAt = state.time;
    const bonus = Math.max(0, Math.round((MISSION.parSeconds - state.time) * MISSION.timeBonusPerSecond));
    state.score += bonus;
    state.scanTarget = null;
    addLogEntry(state, `Survey complete — bonus +${bonus}`);
    state.message = 'SURVEY COMPLETE';
    state.messageTime = 6;
  }
}

function finishAnomalySurvey(state, anomaly) {
  anomaly.surveyed = true;
  anomaly.surveyProgress = 0;
  state.surveyedCount += 1;
  state.resources.Data += anomaly.yield;
  state.score += MISSION.scorePerAnomaly;
  addLogEntry(state, `${anomaly.name} surveyed — +${anomaly.yield} Data`);
  state.message = `${anomaly.name} surveyed! +${anomaly.yield} Data`;
  state.messageTime = 3;
}

/**
 * Advance the survey one step. `input` is { thrust, turnLeft, turnRight,
 * brake, scan } plus an optional waypoint; when a waypoint is set and the
 * pilot is not steering, the autopilot flies to it.
 */
export function stepSurvey(state, input, dt) {
  if (state.phase !== 'playing') return state;
  state.time += dt;
  if (state.messageTime > 0) state.messageTime -= dt;

  let effective = input;
  if (state.waypoint && !input.thrust && !input.turnLeft && !input.turnRight && !input.brake) {
    effective = { ...autopilotInput(state.ship, state.waypoint.x, state.waypoint.y), scan: input.scan };
    if (distanceBetween(state.ship.x, state.ship.y, state.waypoint.x, state.waypoint.y) < 40) {
      state.waypoint = null;
    }
  }
  stepShipMotion(state.ship, effective, dt);
  for (const planet of state.sector.planets) resolvePlanetCollision(state.ship, planet);

  // Refuel while docked close to Haven Anchorage.
  const stationDistance = distanceBetween(state.ship.x, state.ship.y, state.sector.station.x, state.sector.station.y);
  if (stationDistance <= SHIP.refuelRange + state.sector.station.radius) {
    state.ship.fuel = Math.min(SHIP.fuelMax, state.ship.fuel + SHIP.refuelPerSecond * dt);
  }

  // Planet scan: hold the scan key inside range until the ring fills.
  const planet = planetInScanRange(state);
  state.scanTarget = planet;
  if (planet && effective.scan && state.ship.fuel > 0) {
    planet.scanProgress += dt / SCAN.holdSeconds;
    if (planet.scanProgress >= 1) finishScan(state, planet);
  } else if (planet) {
    planet.scanProgress = Math.max(0, planet.scanProgress - dt * 0.5);
  }

  // Anomaly survey: hold still nearby and the survey runs itself.
  const anomaly = anomalyInRange(state);
  if (anomaly) {
    anomaly.surveyProgress += dt / SCAN.anomalyHoldSeconds;
    if (anomaly.surveyProgress >= 1) finishAnomalySurvey(state, anomaly);
  }
  for (const other of state.sector.anomalies) {
    if (other !== anomaly) other.surveyProgress = Math.max(0, other.surveyProgress - dt * 0.5);
  }
  return state;
}

/** Total resources gathered, for the HUD figure. */
export function totalResources(state) {
  return state.resources['Helium-3'] + state.resources.Crystals + state.resources.Data;
}

/** Mission progress as a fraction (planets charted). */
export function surveyProgress(state) {
  return state.scannedCount / MISSION.planetsToChart;
}
