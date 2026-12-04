// STARFALL SURVEY — survey-ship game configuration.
// Every tunable number for the sector, the ship and the survey rules lives here.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The survey sector the ship flies in (world units, larger than the screen).
export const SECTOR_WIDTH = 3600;
export const SECTOR_HEIGHT = 2600;
export const SECTOR_SEED_DEFAULT = 7;

// The survey ship: thrust, turn rate, drag and speed cap.
export const SHIP = {
  radius: 14,
  thrustAccel: 250,
  turnRate: 3.4,
  dragPerSecond: 0.45,
  maxSpeed: 260,
  brakeAccel: 220,
  fuelMax: 100,
  fuelPerThrustSecond: 4,
  fuelPerScan: 5,
  refuelPerSecond: 40,
  refuelRange: 130,
};

// Scanning a planet: how close, how long to hold the scan key.
export const SCAN = {
  range: 170,
  holdSeconds: 2.2,
  anomalyRange: 120,
  anomalyHoldSeconds: 1.0,
};

// The five planets worth charting. Each carries one resource the survey needs.
export const PLANET_DEFS = [
  { name: 'Aurelia', resource: 'Helium-3', unit: 'He-3', yield: 42, hue: 38, radius: 58, orbit: 520, angle: 0.35, blurb: 'Amber gas giant, rich He-3 clouds.' },
  { name: 'Kethra', resource: 'Crystals', unit: 'xtal', yield: 36, hue: 190, radius: 44, orbit: 760, angle: 1.85, blurb: 'Frozen world, crystal fields glow.' },
  { name: 'Vireo', resource: 'Helium-3', unit: 'He-3', yield: 28, hue: 150, radius: 40, orbit: 980, angle: 3.35, blurb: 'Verdant ocean world, thin He-3 haze.' },
  { name: 'Thalassa', resource: 'Data', unit: 'data', yield: 31, hue: 265, radius: 52, orbit: 700, angle: 4.55, blurb: 'Storm-wrapped giant, old signal buried.' },
  { name: 'Pyrrhos', resource: 'Crystals', unit: 'xtal', yield: 48, hue: 8, radius: 46, orbit: 1080, angle: 5.55, blurb: 'Scorched rock, crystal veins exposed.' },
];

// Anomaly sites: fly close and hold still to survey them for data.
export const ANOMALY_DEFS = [
  { name: 'Derelict Relay', kind: 'derelict', yield: 18, angle: 1.15, orbit: 420 },
  { name: 'Ion Storm', kind: 'storm', yield: 14, angle: 2.75, orbit: 880 },
  { name: 'Crystal Field', kind: 'field', yield: 22, angle: 5.05, orbit: 620 },
];

// Home station, where the ship starts and refuels.
export const STATION = { name: 'Haven Anchorage', x: 520, y: 1300, radius: 34 };
export const SECTOR_STAR = { name: 'Helios Prime', x: 1800, y: 1300, radius: 96 };

// Mission: chart every planet. Anomalies are bonus data.
export const MISSION = {
  planetsToChart: 5,
  parSeconds: 360,
  scorePerResource: 10,
  scorePerAnomaly: 150,
  timeBonusPerSecond: 5,
};

// Colours for the HUD and the log.
export const COLOURS = {
  ink: '#dfe9ff',
  dim: '#8fa3c8',
  gold: '#ffd166',
  teal: '#5eead4',
  red: '#ff6b6b',
  panel: 'rgba(8, 16, 34, 0.78)',
  panelEdge: 'rgba(120, 160, 255, 0.35)',
};
