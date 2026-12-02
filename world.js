// EMBERFALL's world: the bird, the falling sparks and shards, the score, the
// waves. Pure logic — no canvas, no DOM — so the screenshot autopilot can play
// the real rules forward and the renderer only draws what this holds.
import { FIELD, PLAYER, SPARK, SHARD, SUNSPARK, COMBO_WINDOW, COMBO_MAX, SPARKS_PER_WAVE, LIVES_START, STEP } from './config.js';
import { makeRandom, range } from './random.js';

export const KIND_SPARK = 'spark';
export const KIND_SHARD = 'shard';
export const KIND_SUN = 'sun';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_COLLECT = 1 << 0;
export const EVENT_SUN = 1 << 1;
export const EVENT_HIT = 1 << 2;
export const EVENT_WAVE = 1 << 3;
export const EVENT_OVER = 1 << 4;

const TAU = Math.PI * 2;

function makeStars(random) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * (FIELD.height - 90),
      radius: range(random, 0.6, 2.1),
      phase: random() * TAU,
      speed: range(random, 0.6, 2.2),
    });
  }
  return stars;
}

function spawnSpark(world, kind) {
  const spec = kind === KIND_SHARD ? SHARD : kind === KIND_SUN ? SUNSPARK : SPARK;
  const wave = world.state.wave;
  const speed = spec.fallSpeed + (kind === KIND_SUN ? 0 : (wave - 1) * (spec.fallSpeedPerWave ?? 0));
  world.state.entities.push({
    kind,
    x: range(world.random, 30, FIELD.width - 30),
    y: -30,
    radius: spec.radius,
    speed: range(world.random, speed * 0.9, speed * 1.1),
    wobble: range(world.random, 0, TAU),
    wobbleSpeed: kind === KIND_SPARK ? SPARK.wobbleFrequency : 0,
    spin: range(world.random, 0, TAU),
    active: true,
  });
}

export function makeWorld(seed) {
  const world = {
    random: makeRandom(seed),
    state: null,
  };
  world.state = freshState(world);
  return world;
}

function freshState(world) {
  return {
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    lives: LIVES_START,
    wave: 1,
    sparksCollected: 0,
    sparkTimer: 0.3,
    shardTimer: 0.9,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    flash: 0,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height - 120,
      vx: 0,
      vy: 0,
      invulnerable: 0,
      trailTimer: 0,
    },
    entities: [],
    particles: [],
    popups: [],
    stars: makeStars(world.random),
  };
}

export function resetWorld(world, keepBest) {
  const best = keepBest ? world.state.best : 0;
  world.state = freshState(world);
  world.state.best = best;
}

function addParticles(state, x, y, count, color, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * TAU;
    const velocity = speed * (0.3 + Math.random() * 0.7);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 30,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      radius: 2 + Math.random() * 3,
      color,
    });
  }
}

function collectSpark(world, entity) {
  const state = world.state;
  state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, COMBO_MAX) : 1;
  state.comboTimer = COMBO_WINDOW;
  const points = (entity.kind === KIND_SUN ? SUNSPARK.basePoints : SPARK.basePoints) * state.combo;
  state.score += points;
  state.popups.push({
    x: entity.x,
    y: entity.y,
    text: `+${points}`,
    life: 0.9,
    maxLife: 0.9,
    color: entity.kind === KIND_SUN ? '#ffb347' : '#ffd75e',
  });
  addParticles(state, entity.x, entity.y, entity.kind === KIND_SUN ? 22 : 10, entity.kind === KIND_SUN ? '#ffb347' : '#ffd75e', 160);
  if (entity.kind === KIND_SUN) return EVENT_SUN;
  state.sparksCollected += 1;
  if (state.sparksCollected % SPARKS_PER_WAVE === 0) {
    state.wave += 1;
    state.banner = `WAVE ${state.wave}`;
    state.bannerTimer = 1.8;
    spawnSpark(world, KIND_SUN);
    return EVENT_COLLECT | EVENT_WAVE;
  }
  return EVENT_COLLECT;
}

function hitShard(world, entity) {
  const state = world.state;
  state.lives -= 1;
  state.player.invulnerable = PLAYER.invulnerableSeconds;
  state.combo = 0;
  state.comboTimer = 0;
  state.shake = 0.35;
  state.flash = 0.35;
  addParticles(state, state.player.x, state.player.y, 26, '#ff5d73', 260);
  addParticles(state, entity.x, entity.y, 14, '#8b93b8', 200);
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.bannerTimer = 0;
    state.best = Math.max(state.best, state.score);
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

function stepEntities(world, dt) {
  const state = world.state;
  for (const entity of state.entities) {
    if (!entity.active) continue;
    entity.y += entity.speed * dt;
    if (entity.kind === KIND_SPARK) {
      entity.wobble += entity.wobbleSpeed * dt;
      entity.x += Math.sin(entity.wobble) * SPARK.wobbleAmplitude * dt;
    }
    if (entity.kind === KIND_SHARD) entity.spin += SHARD.spinSpeed * dt;
    if (entity.y - entity.radius > FIELD.height) entity.active = false;
  }
  state.entities = state.entities.filter((entity) => entity.active);
}

function stepCollisions(world) {
  const state = world.state;
  const player = state.player;
  let events = EVENT_NONE;
  for (const entity of state.entities) {
    if (!entity.active) continue;
    const dx = entity.x - player.x;
    const dy = entity.y - player.y;
    const reach = entity.radius + PLAYER.radius - 2;
    if (dx * dx + dy * dy > reach * reach) continue;
    entity.active = false;
    if (entity.kind === KIND_SHARD) {
      if (player.invulnerable > 0) continue;
      events |= hitShard(world, entity);
      if (state.screen === SCREEN_OVER) break;
    } else {
      events |= collectSpark(world, entity);
    }
  }
  state.entities = state.entities.filter((entity) => entity.active);
  return events;
}

function stepSpawning(world, dt) {
  const state = world.state;
  const wave = state.wave;
  state.sparkTimer -= dt;
  if (state.sparkTimer <= 0) {
    spawnSpark(world, KIND_SPARK);
    state.sparkTimer = Math.max(SPARK.spawnFloor, SPARK.spawnEvery - (wave - 1) * SPARK.spawnStepPerWave);
  }
  state.shardTimer -= dt;
  if (state.shardTimer <= 0) {
    spawnSpark(world, KIND_SHARD);
    state.shardTimer = Math.max(SHARD.spawnFloor, SHARD.spawnEvery - (wave - 1) * SHARD.spawnStepPerWave);
  }
}

function stepParticlesAndPopups(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 60 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  for (const popup of state.popups) {
    popup.y -= 42 * dt;
    popup.life -= dt;
  }
  state.popups = state.popups.filter((popup) => popup.life > 0);
}

/**
 * Advance the world one fixed step. `steer` is {x, y} in [-1, 1] from keys or
 * from the autopilot; `pointer` is a {x, y} target the bird eases toward, or
 * null. Returns the events of this step (collect, hit, wave, over).
 */
export function stepWorld(world, dt, steer, pointer) {
  const state = world.state;
  state.time += dt;
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.shake > 0) state.shake -= dt;
  if (state.flash > 0) state.flash -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  if (state.player.invulnerable > 0) state.player.invulnerable -= dt;

  // Ambient sky always drifts, even on the title screen.
  for (const star of state.stars) star.phase += star.speed * dt;

  if (state.screen !== SCREEN_PLAY) {
    stepParticlesAndPopups(state, dt);
    return EVENT_NONE;
  }

  const player = state.player;
  // Pointer steering wins when the pointer moved recently; keys otherwise.
  let tx = 0;
  let ty = 0;
  if (pointer !== null) {
    const dx = pointer.x - player.x;
    const dy = pointer.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 4) {
      const pull = Math.min(1, distance / 90);
      tx = (dx / distance) * pull;
      ty = (dy / distance) * pull;
    }
  } else {
    tx = steer.x;
    ty = steer.y;
  }
  player.vx += (tx * PLAYER.speed - player.vx) * Math.min(1, (PLAYER.accel / PLAYER.speed) * dt);
  player.vy += (ty * PLAYER.speed - player.vy) * Math.min(1, (PLAYER.accel / PLAYER.speed) * dt);
  player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + player.vx * dt));
  player.y = Math.min(FIELD.bottom, Math.max(FIELD.top + PLAYER.radius, player.y + player.vy * dt));

  // Ember trail.
  player.trailTimer -= dt;
  if (player.trailTimer <= 0 && (Math.abs(player.vx) > 40 || Math.abs(player.vy) > 40)) {
    state.particles.push({
      x: player.x - player.vx * 0.03,
      y: player.y + 10,
      vx: -player.vx * 0.08 + (Math.random() - 0.5) * 20,
      vy: 40 + Math.random() * 30,
      life: 0.45,
      maxLife: 0.45,
      radius: 2.5 + Math.random() * 2.5,
      color: Math.random() < 0.5 ? '#ff9a3d' : '#ffd75e',
    });
    player.trailTimer = 1 / PLAYER.trailPerSecond;
  }

  stepSpawning(world, dt);
  stepEntities(world, dt);
  const events = stepCollisions(world);
  stepParticlesAndPopups(state, dt);
  return events;
}

/** Start a fresh run from the title screen. */
export function startRun(world) {
  resetWorld(world, true);
  world.state.screen = SCREEN_PLAY;
  world.state.banner = 'WAVE 1';
  world.state.bannerTimer = 1.6;
}
