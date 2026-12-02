// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot — chase the nearest spark, shy away from shards — so the
// frame is what a short game really looks like, and the same seed always deals
// the same opening.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_SHARD, KIND_SPARK, KIND_SUN, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startRun, stepWorld } from './world.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 26;
const WAVE_SECONDS = 46;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/**
 * Steer toward the nearest spark while keeping clear of shards: the desired
 * velocity is the pull of the closest spark plus a push away from any shard
 * inside the danger radius. Returns {x, y} in [-1, 1].
 */
export function autopilot(state) {
  const player = state.player;
  let spark = null;
  let sparkDistance = Infinity;
  for (const entity of state.entities) {
    if (!entity.active || (entity.kind !== KIND_SPARK && entity.kind !== KIND_SUN)) continue;
    const distance = Math.hypot(entity.x - player.x, entity.y - player.y);
    if (distance < sparkDistance) {
      sparkDistance = distance;
      spark = entity;
    }
  }
  let ax = 0;
  let ay = 0;
  if (spark !== null && sparkDistance > 6) {
    const weight = spark.kind === KIND_SUN ? 1.4 : 1;
    ax += ((spark.x - player.x) / sparkDistance) * weight;
    ay += ((spark.y - player.y) / sparkDistance) * weight;
  } else {
    ax += (FIELD.width / 2 - player.x) / FIELD.width;
  }
  for (const entity of state.entities) {
    if (!entity.active || entity.kind !== KIND_SHARD) continue;
    const dx = player.x - entity.x;
    const dy = player.y - entity.y;
    const distance = Math.hypot(dx, dy);
    const danger = 150;
    if (distance < danger && distance > 0.01) {
      const push = (1 - distance / danger) * 2.4;
      ax += (dx / distance) * push;
      ay += (dy / distance) * push;
    }
  }
  const length = Math.hypot(ax, ay);
  if (length < 0.01) return { x: 0, y: 0 };
  const scale = Math.min(1, length);
  return { x: (ax / length) * scale, y: (ay / length) * scale };
}

function playFor(world, seconds, horizon) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const steer = autopilot(world.state);
    if (stepWorld(world, STEP, steer, null) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen after a few seconds of drifting sky.
 * play: a busy mid-game frame, wave 1–2, score already on the board.
 * wave: the moment a new wave begins, banner up, sun spark falling.
 * end: a real game over, the autopilot finally caught out.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      stepWorld(world, STEP, { x: 0, y: 0 }, null);
    }
    return SCREEN_TITLE;
  }
  startRun(world);
  if (name === 'play') {
    playFor(world, PLAY_SECONDS);
    return world.state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY;
  }
  if (name === 'wave') {
    // Play until the wave-2 banner is showing, or the time budget runs out.
    const startedWave = world.state.wave;
    for (let index = 0; index < WAVE_SECONDS / STEP; index += 1) {
      const steer = autopilot(world.state);
      if (stepWorld(world, STEP, steer, null) & EVENT_OVER) break;
      if (world.state.wave > startedWave && world.state.bannerTimer > 1.0) break;
    }
    return world.state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY;
  }
  // end: the autopilot plays until its luck runs out.
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    const steer = autopilot(world.state);
    if (stepWorld(world, STEP, steer, null) & EVENT_OVER) break;
  }
  return SCREEN_OVER;
}
