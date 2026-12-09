import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEventPayload } from './event-utils.js';

test('normaliza un evento válido y elimina campos vacíos',()=>{
  const result=buildEventPayload({title:'  Festival SHOW OS  ',client_name:' ',venue:'Madrid',starts_at:'2026-12-10T10:00',ends_at:'2026-12-10T22:00',status:'confirmed',notes:'  Producción  '});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.title,'Festival SHOW OS');
  assert.equal(result.payload.client_name,null);
  assert.equal(result.payload.venue,'Madrid');
  assert.equal(result.payload.status,'confirmed');
  assert.equal(result.payload.notes,'Producción');
  assert.ok(result.payload.starts_at.endsWith('Z'));
});

test('rechaza título vacío o demasiado corto',()=>{
  assert.match(buildEventPayload({title:'x',starts_at:'2026-12-10T10:00'}).error,/título/);
});

test('rechaza inicio ausente o inválido',()=>{
  assert.match(buildEventPayload({title:'Evento'}).error,/inicio/);
  assert.match(buildEventPayload({title:'Evento',starts_at:'fecha-mal'}).error,/inicio/);
});

test('rechaza fin anterior al inicio',()=>{
  const result=buildEventPayload({title:'Evento',starts_at:'2026-12-10T10:00',ends_at:'2026-12-10T09:00'});
  assert.match(result.error,/fin/);
});

test('permite evento sin fecha de fin',()=>{
  const result=buildEventPayload({title:'Evento válido',starts_at:'2026-12-10T10:00'});
  assert.equal(result.payload.ends_at,null);
});
