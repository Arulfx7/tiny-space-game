// STARFALL SURVEY — main loop and screens.
// Owns the animation frame loop, the title → playing → complete state
// machine, sounds, waypoint clicks and the ?shot= screenshot scenes.
// The game is a single full-window canvas; the HUD is drawn on it.
import { CANVAS_HEIGHT, CANVAS_WIDTH, SECTOR_SEED_DEFAULT } from './config.js';
import { attachInput, createInput } from './input.js';
import { createAudio, playDiscoveryChime, playMissionFanfare, setMuted, setThrustHum } from './audio.js';
import { createSurvey, stepSurvey } from './survey.js';
import { renderGame, screenToWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || SECTOR_SEED_DEFAULT;
const shotName = params.get('shot');

const input = createInput();
const audio = createAudio();
let state = createSurvey(seed);
let screen = SCREEN_TITLE;
let lastTime = performance.now();
let paused = false;
let lastScannedCount = 0;
let lastSurveyedCount = 0;

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

attachInput(input, canvas, (sx, sy) => screenToWorld(state, sx, sy));

function startSurvey() {
  state = createSurvey(seed);
  state.phase = 'playing';
  screen = SCREEN_PLAY;
  lastScannedCount = 0;
  lastSurveyedCount = 0;
}

function restartSurvey() {
  startSurvey();
  paused = false;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (input.muted !== audio.muted) setMuted(audio, input.muted);
  if (input.restartRequested) {
    input.restartRequested = false;
    restartSurvey();
  }
  if (input.startRequested) {
    input.startRequested = false;
    if (state.phase === 'title') startSurvey();
    else if (state.phase === 'complete') restartSurvey();
  }
  if (input.clickWorld) {
    const world = input.clickWorld;
    input.clickWorld = null;
    if (state.phase === 'title') {
      startSurvey();
    } else if (state.phase === 'playing') {
      state.waypoint = world;
    } else if (state.phase === 'complete') {
      restartSurvey();
    }
  }
  if (input.paused !== paused) paused = input.paused;
  if (state.phase === 'playing' && !paused) {
    stepSurvey(state, input, dt);
    if (state.scannedCount > lastScannedCount || state.surveyedCount > lastSurveyedCount) {
      lastScannedCount = state.scannedCount;
      lastSurveyedCount = state.surveyedCount;
      playDiscoveryChime(audio);
    }
    if (state.phase === 'complete') {
      playMissionFanfare(audio);
      screen = SCREEN_OVER;
    }
    setThrustHum(audio, state.ship.thrusting);
  } else {
    setThrustHum(audio, false);
  }
  if (paused && state.phase === 'playing') {
    renderGame(ctx, state, SCREEN_PLAY, now / 1000);
    ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#dfe9ff';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    ctx.font = '16px monospace';
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText('Press P to resume · R to restart the survey', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 36);
  } else {
    renderGame(ctx, state, screen, now / 1000);
  }
  window.requestAnimationFrame(frame);
}

// Screenshot scenes: stage the named scene, draw one frame and stop —
// the browser that opens ?shot=start|play|end takes the picture from it.
if (shotName) {
  const staged = stageShot(shotName, seed);
  state = staged.state;
  screen = staged.screen;
  document.title = `STARFALL SURVEY — ${shotName}`;
  renderGame(ctx, state, screen, 4.2);
} else {
  window.requestAnimationFrame(frame);
}
