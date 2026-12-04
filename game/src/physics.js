// STARFALL SURVEY — ship physics.
// Thrust, turning, drag, braking, soft planet collisions and the waypoint
// autopilot that steers the ship toward a clicked point on the star map.
import { SECTOR_HEIGHT, SECTOR_WIDTH, SHIP } from './config.js';

/** Wrap an angle to the range -PI..PI. */
export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

/** Move the ship one step under manual input (thrust / turn / brake). */
export function stepShipMotion(ship, input, dt) {
  if (input.turnLeft) ship.angle -= SHIP.turnRate * dt;
  if (input.turnRight) ship.angle += SHIP.turnRate * dt;
  const thrusting = input.thrust && ship.fuel > 0;
  if (thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerThrustSecond * dt);
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const slow = Math.min(speed, SHIP.brakeAccel * dt);
      ship.vx -= (ship.vx / speed) * slow;
      ship.vy -= (ship.vy / speed) * slow;
    }
  }
  const drag = Math.max(0, 1 - SHIP.dragPerSecond * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The sector edge bounces the ship back in, gently.
  if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > SECTOR_WIDTH - SHIP.radius) { ship.x = SECTOR_WIDTH - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > SECTOR_HEIGHT - SHIP.radius) { ship.y = SECTOR_HEIGHT - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }
  ship.thrusting = thrusting;
  return ship;
}

/** Push the ship out of a planet it drifted into (soft collision, no damage). */
export function resolvePlanetCollision(ship, planet) {
  const dx = ship.x - planet.x;
  const dy = ship.y - planet.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = planet.radius + SHIP.radius;
  if (distance > 0 && distance < minDistance) {
    const push = minDistance - distance;
    ship.x += (dx / distance) * push;
    ship.y += (dy / distance) * push;
    const outward = (ship.vx * dx + ship.vy * dy) / distance;
    if (outward < 0) {
      ship.vx -= (dx / distance) * outward * 1.4;
      ship.vy -= (dy / distance) * outward * 1.4;
    }
  }
}

/**
 * Autopilot input toward a target point: turn toward it, thrust while the
 * nose is close to the bearing, brake hard when close and fast. Returns an
 * input object shaped like the keyboard input.
 */
export function autopilotInput(ship, targetX, targetY) {
  const dx = targetX - ship.x;
  const dy = targetY - ship.y;
  const distance = Math.hypot(dx, dy);
  const bearing = Math.atan2(dy, dx);
  const error = wrapAngle(bearing - ship.angle);
  const speed = Math.hypot(ship.vx, ship.vy);
  const closing = (ship.vx * dx + ship.vy * dy) / (distance || 1);
  return {
    turnLeft: error < -0.06,
    turnRight: error > 0.06,
    thrust: Math.abs(error) < 0.5 && distance > 60 && closing < 240,
    brake: distance < 220 && speed > 90,
    scan: false,
  };
}
