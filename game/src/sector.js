// STARFALL SURVEY — the survey sector.
// Builds the star map from a seed: the central star, five chartable planets,
// three anomaly sites, the home station and the background starfield.
// Planet positions come from their orbit around the sector star, nudged by
// the seeded generator, so the same seed always draws the same map.
import { ANOMALY_DEFS, PLANET_DEFS, SECTOR_HEIGHT, SECTOR_STAR, SECTOR_WIDTH, STATION } from './config.js';
import { makeRandom, randomRange } from './random.js';

/** Build the whole sector (planets, anomalies, stars) for a seed. */
export function generateSector(seed) {
  const random = makeRandom(seed);
  const centreX = SECTOR_STAR.x;
  const centreY = SECTOR_STAR.y;
  const planets = PLANET_DEFS.map((def) => {
    const wobble = randomRange(random, -0.12, 0.12);
    const distance = def.orbit + randomRange(random, -40, 40);
    const angle = def.angle + wobble;
    const x = centreX + Math.cos(angle) * distance;
    const y = centreY + Math.sin(angle) * distance * 0.82;
    return {
      name: def.name,
      resource: def.resource,
      unit: def.unit,
      yield: def.yield,
      hue: def.hue,
      radius: def.radius,
      blurb: def.blurb,
      x: Math.max(140, Math.min(SECTOR_WIDTH - 140, x)),
      y: Math.max(140, Math.min(SECTOR_HEIGHT - 140, y)),
      craters: Array.from({ length: 7 }, () => ({
        dx: randomRange(random, -0.55, 0.55),
        dy: randomRange(random, -0.55, 0.55),
        r: randomRange(random, 0.08, 0.22),
      })),
      ringed: def.name === 'Thalassa',
      scanned: false,
      scanProgress: 0,
    };
  });
  const anomalies = ANOMALY_DEFS.map((def) => {
    const distance = def.orbit + randomRange(random, -30, 30);
    const angle = def.angle + randomRange(random, -0.1, 0.1);
    return {
      name: def.name,
      kind: def.kind,
      yield: def.yield,
      x: centreX + Math.cos(angle) * distance,
      y: centreY + Math.sin(angle) * distance * 0.82,
      surveyed: false,
      surveyProgress: 0,
      pulse: randomRange(random, 0, Math.PI * 2),
    };
  });
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    for (let index = 0; index < 140 - layer * 35; index += 1) {
      stars.push({
        x: random() * SECTOR_WIDTH,
        y: random() * SECTOR_HEIGHT,
        size: randomRange(random, 0.6, 1.6 + layer * 0.7),
        depth: 0.35 + layer * 0.3,
        twinkle: randomRange(random, 0, Math.PI * 2),
      });
    }
  }
  const nebulae = Array.from({ length: 6 }, () => ({
    x: random() * SECTOR_WIDTH,
    y: random() * SECTOR_HEIGHT,
    radius: randomRange(random, 260, 520),
    hue: randomRange(random, 200, 320),
    alpha: randomRange(random, 0.05, 0.1),
  }));
  return {
    seed,
    star: SECTOR_STAR,
    station: STATION,
    planets,
    anomalies,
    stars,
    nebulae,
    width: SECTOR_WIDTH,
    height: SECTOR_HEIGHT,
  };
}

/** Distance between two points. */
export function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
