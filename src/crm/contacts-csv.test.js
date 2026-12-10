import test from 'node:test';
import assert from 'node:assert/strict';
import { contactsToCsv } from './contacts-csv.js';

test('exporta encabezados y todos los campos en CSV UTF-8 con BOM', () => {
  const csv = contactsToCsv([{name:'Ana Pérez',company:'Luz; Sonido',email:'ana@example.com',phone:'+34 600',type:'Cliente',notes:'Dijo "llamar"',created_at:'2026-12-09'}]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /"Nombre";"Empresa";"Correo electrónico"/);
  assert.match(csv, /"Ana Pérez";"Luz; Sonido"/);
  assert.match(csv, /"Dijo ""llamar"""/);
});

test('neutraliza fórmulas de hoja de cálculo', () => {
  const csv = contactsToCsv([{name:'=HYPERLINK("https://evil.test")',company:'  +SUM(1,1)',email:'@cmd',phone:'-1',type:'Prospecto'}]);
  assert.match(csv, /"'=HYPERLINK/);
  assert.match(csv, /"'  \+SUM/);
  assert.match(csv, /"'@cmd"/);
  assert.match(csv, /"'-1"/);
});

test('rechaza entradas que no son arrays', () => {
  assert.throws(() => contactsToCsv(null), TypeError);
});
