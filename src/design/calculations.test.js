import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLed, calculateLedMulti, calculateTruss, calculateProjector } from './calculations.js';

const led = {
  cols: 12, rows: 4, pitch: 3.91, cw: 500, ch: 500, auto: true,
  px: 128, py: 128, watts: 180, kg: 7.5, typical: 0.35,
  amps: 16, use: 0.8, capacity: 650000
};

test('LED calculator derives cabinet count, geometry, pixel matrix and electrical estimate', () => {
  const result = calculateLed(led);
  assert.equal(result.count, 48);
  assert.equal(result.w, 6);
  assert.equal(result.h, 2);
  assert.equal(result.pixelsX, 1536);
  assert.equal(result.pixelsY, 512);
  assert.equal(result.totalPixels, 786432);
  assert.equal(result.maxW, 8640);
  assert.equal(result.typicalW, 3024);
  assert.equal(result.kg, 360);
  assert.equal(result.processors, 2);
  assert.equal(result.circuits, 3);
});

test('LED calculator supports manufacturer-supplied pixel matrix', () => {
  const result = calculateLed({ ...led, auto: false, px: 128, py: 128 });
  assert.equal(result.pixelsX, 1536);
  assert.equal(result.pixelsY, 512);
});

test('multi-screen calculator aggregates screens and retains separate/combined mode', () => {
  const screens = [{ id: 'side', name: 'Lateral', cols: 4, rows: 2, x: 12, y: 0 }];
  const combined = calculateLedMulti(led, screens, true);
  assert.equal(combined.totalScreens, 2);
  assert.equal(combined.totalCabinets, 56);
  assert.equal(combined.totalPixels, 917504);
  assert.equal(combined.envelopeW, 8);
  assert.equal(combined.envelopeH, 2);
  assert.equal(combined.displayWidth, 8);
  const separate = calculateLedMulti(led, screens, false);
  assert.equal(separate.displayWidth, null);
  assert.equal(separate.totalCabinets, 56);
});

test('truss calculator rounds up to complete stock modules without claiming structural capacity', () => {
  const result = calculateTruss({ span: 11.2, module: 2, lines: 2 });
  assert.equal(result.count, 6);
  assert.equal(result.total, 12);
  assert.equal(result.installed, 12);
  assert.ok(Math.abs(result.excess - 0.8) < 1e-10);
});

test('projector calculator checks throw range and calculates idealized geometry', () => {
  const result = calculateProjector({ width: 8, distance: 14, min: 1.5, max: 2.2, lumen: 12000, aspect: '16:9' });
  assert.equal(result.ratio, 1.75);
  assert.equal(result.compatible, true);
  assert.equal(result.height, 4.5);
  assert.equal(result.area, 36);
  assert.equal(result.illuminance, 12000 / 36);
});

test('projector calculator rejects an inverted lens range', () => {
  const result = calculateProjector({ width: 8, distance: 14, min: 2.2, max: 1.5, lumen: 12000, aspect: '16:9' });
  assert.equal(result.valid, false);
  assert.equal(result.compatible, false);
});
