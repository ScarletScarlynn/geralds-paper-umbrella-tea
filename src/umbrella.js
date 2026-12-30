export const UMBRELLA_STATES = { UP: 'up', INSIDE_OUT: 'inside_out', SNAGGED: 'snagged' };
export const DRIP_SECONDS = 3;
export const SILLIEST_MISHAP = 'tea-sipping catastrophe';
export const MOVE_SPEED = 0.35;
export const ACCEL = 8;
export const POINTER_GAIN = 12;
export const POINTER_SETTLE = 0.02;
export const FINISH_X_THRESHOLD = 0.98;
export const FINISH_HOLD_SECONDS = 2.0;

export function createGerald() {
  return {
    x: 0.5,
    vx: 0,
    umbrella: UMBRELLA_STATES.UP,
    drip: 0,
    incidents: 0,
    finishTimer: 0,
    won: false,
  };
}

export function updateMovement(state, input, dt, bounds = { min: 0, max: 1 }) {
  let desired;
  if (input.pointerX !== undefined && input.pointerX !== null) {
    const error = input.pointerX - state.x;
    if (Math.abs(error) < POINTER_SETTLE) {
      desired = 0;
    } else {
      desired = Math.max(-MOVE_SPEED, Math.min(MOVE_SPEED, error * POINTER_GAIN));
    }
  } else {
    desired = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * MOVE_SPEED;
  }
  const alpha = Math.min(1, dt * ACCEL);
  state.vx += (desired - state.vx) * alpha;
  state.x += state.vx * dt;
  if (state.x < bounds.min) {
    state.x = bounds.min;
    state.vx = 0;
  }
  if (state.x > bounds.max) {
    state.x = bounds.max;
    state.vx = 0;
  }
  return state;
}

export function flipUmbrella(state) {
  if (state.umbrella === UMBRELLA_STATES.UP) {
    state.umbrella = UMBRELLA_STATES.INSIDE_OUT;
  }
  return state.umbrella;
}

export function popUmbrellaOpen(state) {
  if (state.umbrella === UMBRELLA_STATES.INSIDE_OUT) {
    state.umbrella = UMBRELLA_STATES.UP;
  }
  return state.umbrella;
}

export function snagUmbrella(state) {
  if (state.umbrella === UMBRELLA_STATES.INSIDE_OUT) {
    state.umbrella = UMBRELLA_STATES.SNAGGED;
    state.incidents += 1;
  }
  return state.umbrella;
}

export function recoverUmbrella(state) {
  if (state.umbrella === UMBRELLA_STATES.SNAGGED) {
    state.umbrella = UMBRELLA_STATES.UP;
  }
  return state.umbrella;
}

export function updateDrip(state, dt) {
  if (state.umbrella === UMBRELLA_STATES.UP) return false;
  state.drip += dt;
  let sipped = false;
  while (state.drip >= DRIP_SECONDS) {
    state.drip -= DRIP_SECONDS;
    state.incidents += 1;
    sipped = true;
  }
  return sipped;
}

export function updateFinishState(state, dt, threshold = FINISH_X_THRESHOLD, holdSeconds = FINISH_HOLD_SECONDS) {
  if (state.won) return state;
  if (state.x >= threshold && state.umbrella === UMBRELLA_STATES.UP) {
    state.finishTimer += dt;
    if (state.finishTimer >= holdSeconds) {
      state.won = true;
      state.finishTimer = holdSeconds;
    }
  } else {
    state.finishTimer = 0;
  }
  return state;
}

export function stepUmbrella(state, input, dt, bounds) {
  if (state.won) {
    return { sipped: false, finished: true };
  }
  updateMovement(state, input, dt, bounds);
  const sipped = updateDrip(state, dt);
  updateFinishState(state, dt);
  return { sipped, finished: state.won };
}
