// EMBERFALL boot: wire the canvas, the input and the audio, run the fixed-step
// loop, and stage a screenshot scene when the URL asks for one (?shot=...).
// The game never fetches anything: every file it loads lives under game/.
import { FIELD, STEP } from './config.js';
import { makeAudio } from './audio.js';
import { ACTION_MUTE, ACTION_PAUSE, ACTION_START, makeInput } from './input.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_COLLECT, EVENT_HIT, EVENT_OVER, EVENT_SUN, EVENT_WAVE, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, makeWorld, resetWorld, startRun, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

const audio = makeAudio();
const input = makeInput(canvas);
const world = makeWorld(seed);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}

function announce() {
  const state = world.state;
  if (status === null) return;
  status.textContent =
    state.screen === SCREEN_OVER
      ? `Game over. Final score ${state.score}. Best ${state.best}.`
      : `Score ${state.score}, ${state.lives} lives, wave ${state.wave}.`;
}

function handleEvents(events) {
  if (events & EVENT_COLLECT) audio.collect(world.state.combo);
  if (events & EVENT_SUN) audio.sunSpark();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_OVER) {
    audio.over();
    announce();
  }
}

function handleActions() {
  for (const action of input.takeActions()) {
    if (action === ACTION_MUTE) {
      const muted = audio.toggleMute();
      if (status !== null) status.textContent = muted ? 'Sound off.' : 'Sound on.';
    }
    if (action === ACTION_START) {
      audio.unlock();
      const state = world.state;
      if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) {
        startRun(world);
        announce();
      } else if (state.screen === SCREEN_PAUSE) {
        state.screen = SCREEN_PLAY;
      }
    }
    if (action === ACTION_PAUSE) {
      const state = world.state;
      if (state.screen === SCREEN_PLAY) state.screen = SCREEN_PAUSE;
      else if (state.screen === SCREEN_PAUSE) state.screen = SCREEN_PLAY;
    }
  }
}

const shot = params.get('shot');
if (shot !== null) {
  // Screenshot mode: stage the scene once and draw one frame. No loop, no
  // input, no audio — the frame is the game, played forward for real.
  fitCanvas();
  stageShot(shot, world);
  drawGame(ctx, world.state);
  document.title = `EMBERFALL — ${shot}`;
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(0.1, (now - last) / 1000);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const state = world.state;
      const steer = state.screen === SCREEN_PLAY ? input.steer() : { x: 0, y: 0 };
      const pointer = state.screen === SCREEN_PLAY ? input.pointerTarget() : null;
      const events = stepWorld(world, STEP, steer, pointer);
      handleEvents(events);
    }
    drawGame(ctx, world.state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
