import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRIP_SECONDS,
  UMBRELLA_STATES,
  createGerald,
  flipUmbrella,
  popUmbrellaOpen,
  recoverUmbrella,
  snagUmbrella,
  stepUmbrella,
  updateDrip,
  updateMovement,
} from '../src/umbrella.js';

test('starts upright, centered, dry, with no incidents', () => {
  const g = createGerald();
  assert.equal(g.x, 0.5);
  assert.equal(g.vx, 0);
  assert.equal(g.umbrella, UMBRELLA_STATES.UP);
  assert.equal(g.drip, 0);
  assert.equal(g.incidents, 0);
});

test('holding right moves Gerald right', () => {
  const g = createGerald();
  updateMovement(g, { left: false, right: true }, 0.25);
  assert.ok(g.x > 0.5);
});

test('holding left clamps at the path start', () => {
  const g = createGerald();
  for (let i = 0; i < 300; i++) {
    updateMovement(g, { left: true, right: false }, 0.05);
  }
  assert.equal(g.x, 0);
});

test('flipUmbrella turns an up umbrella inside out', () => {
  const g = createGerald();
  flipUmbrella(g);
  assert.equal(g.umbrella, UMBRELLA_STATES.INSIDE_OUT);
});

test('flipUmbrella does nothing twice', () => {
  const g = createGerald();
  flipUmbrella(g);
  flipUmbrella(g);
  assert.equal(g.umbrella, UMBRELLA_STATES.INSIDE_OUT);
});

test('popUmbrellaOpen only pops an inside-out umbrella', () => {
  const g = createGerald();
  popUmbrellaOpen(g);
  assert.equal(g.umbrella, UMBRELLA_STATES.UP);
  flipUmbrella(g);
  popUmbrellaOpen(g);
  assert.equal(g.umbrella, UMBRELLA_STATES.UP);
});

test('snagUmbrella catches an inside-out umbrella and logs an incident', () => {
  const g = createGerald();
  flipUmbrella(g);
  snagUmbrella(g);
  assert.equal(g.umbrella, UMBRELLA_STATES.SNAGGED);
  assert.equal(g.incidents, 1);
});

test('snagUmbrella ignores an upright umbrella', () => {
  const g = createGerald();
  snagUmbrella(g);
  assert.equal(g.umbrella, UMBRELLA_STATES.UP);
  assert.equal(g.incidents, 0);
});

test('recoverUmbrella opens a snagged umbrella without erasing the ledger', () => {
  const g = createGerald();
  flipUmbrella(g);
  snagUmbrella(g);
  recoverUmbrella(g);
  assert.equal(g.umbrella, UMBRELLA_STATES.UP);
  assert.equal(g.incidents, 1);
});

test('drip stays dry while the umbrella is up', () => {
  const g = createGerald();
  updateDrip(g, DRIP_SECONDS);
  assert.equal(g.drip, 0);
  assert.equal(g.incidents, 0);
});

test('drip spills tea after enough soggy seconds and resets', () => {
  const g = createGerald();
  flipUmbrella(g);
  updateDrip(g, DRIP_SECONDS);
  assert.equal(g.incidents, 1);
  assert.equal(g.drip, 0);
});

test('stepUmbrella moves Gerald and reports a sip', () => {
  const g = createGerald();
  flipUmbrella(g);
  const result = stepUmbrella(g, { left: false, right: true }, DRIP_SECONDS);
  assert.ok(g.x > 0.5);
  assert.equal(g.incidents, 1);
  assert.equal(result.sipped, true);
});

test('pointer input pulls Gerald to a target and settles', () => {
  const g = createGerald();
  for (let i = 0; i < 500; i++) {
    updateMovement(g, { left: false, right: false, pointerX: 0.75 }, 0.05);
  }
  assert.ok(Math.abs(g.x - 0.75) < 0.03);
  assert.ok(Math.abs(g.vx) < 0.01);
});