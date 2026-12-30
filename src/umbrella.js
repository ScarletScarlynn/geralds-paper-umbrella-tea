export const UMBRELLA_STATES = { UP: 'up', INSIDE_OUT: 'inside_out', SNAGGED: 'snagged' };
export const DRIP_SECONDS = 3;
export const TEACUP_POSITION = 0.7;
export const RAILING_POSITION = 0.35;
export const RAILING_SNAG_RADIUS = 0.05;
export const TEA_DIP_RADIUS = 0.08;
export const TEA_DIP_SECONDS = 0.8;
export const FLOOD_SECONDS = 3.0;
export const MOVE_SPEED = 0.35;
export const ACCEL = 8;
export const POINTER_GAIN = 12;
export const POINTER_SETTLE = 0.02;

export function createGerald() {
  return { x: 0.5, vx: 0, umbrella: UMBRELLA_STATES.UP, drip: 0, incidents: 0, incidentLog: [], teaDwell: 0, floodDwell: 0 };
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
    state.incidentLog.push('Snagged on the railing: Gerald performs an unrequested umbrella pirouette.');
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
    state.incidentLog.push("Drip: Gerald's umbrella sheds a tragic little indoor puddle.");
    sipped = true;
  }
  return sipped;
}

export function updateTeaDip(state, dt) {
  if (state.umbrella === UMBRELLA_STATES.UP) {
    state.teaDwell = 0;
    state.floodDwell = 0;
    return { teaDip: false, flood: false };
  }
  const nearTeacup = Math.abs(state.x - TEACUP_POSITION) < TEA_DIP_RADIUS;
  if (!nearTeacup) {
    state.teaDwell = 0;
    state.floodDwell = 0;
    return { teaDip: false, flood: false };
  }
  state.teaDwell += dt;
  state.floodDwell += dt;
  let teaDip = false;
  let flood = false;
  if (state.teaDwell >= TEA_DIP_SECONDS) {
    state.teaDwell -= TEA_DIP_SECONDS;
    state.incidents += 1;
    state.incidentLog.push("Soggy-sorry: Gerald's umbrella dipped into his teacup for a mischievous slurp.");
    teaDip = true;
  }
  if (state.floodDwell >= FLOOD_SECONDS) {
    state.floodDwell = 0;
    state.teaDwell = 0;
    state.incidents += 1;
    state.incidentLog.push('Path flood: Gerald hovers with a soggy umbrella, and the terrace becomes a shallow indoor pond.');
    flood = true;
  }
  return { teaDip, flood };
}

export function stepUmbrella(state, input, dt, bounds) {
  updateMovement(state, input, dt, bounds);
  if (state.umbrella === UMBRELLA_STATES.INSIDE_OUT && Math.abs(state.x - RAILING_POSITION) < RAILING_SNAG_RADIUS) {
    snagUmbrella(state);
  }
  const sipped = updateDrip(state, dt);
  const tea = updateTeaDip(state, dt);
  return { sipped, ...tea };
}
