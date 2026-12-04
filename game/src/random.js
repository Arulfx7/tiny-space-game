// STARFALL SURVEY — deterministic random numbers.
// A small mulberry32 generator so one seed always builds the same sector,
// which keeps the screenshot scenes and the headless simulation repeatable.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number between min (inclusive) and max (exclusive) from a generator. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry from an array using a generator. */
export function randomPick(random, array) {
  return array[Math.floor(random() * array.length)];
}
