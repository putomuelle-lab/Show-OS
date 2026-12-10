import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLogisticsPayload } from './logistics-utils.js';

test('normaliza un movimiento logístico completo',()=>{
  const result=buildLogisticsPayload({title:'Transporte LED',origin:'Almacén Sevilla',destination:'Recinto FIBES',departure_at:'2026-12-10T08:00',arrival_at:'2026-12-10T10:00',return_at:'2026-12-11T03:00',status:'in_transit',carrier:'Transporte SL'});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.origin,'Almacén Sevilla');
  assert.equal(result.payload.status,'in_transit');
  assert.ok(result.payload.departure_at.endsWith('Z'));
});

test('valida campos obligatorios y estado',()=>{
  assert.match(buildLogisticsPayload({title:'X',origin:'A',destination:'B'}).error,/nombre/);
  assert.match(buildLogisticsPayload({title:'Carga',origin:'A',destination:'B'}).error,/origen/);
  assert.match(buildLogisticsPayload({title:'Carga',origin:'Sevilla',destination:'B'}).error,/destino/);
  assert.match(buildLogisticsPayload({title:'Carga',origin:'Sevilla',destination:'Madrid',status:'lost'}).error,/estado/);
});

test('rechaza fechas en orden incorrecto o inválidas',()=>{
  assert.match(buildLogisticsPayload({title:'Carga',origin:'Sevilla',destination:'Madrid',departure_at:'2026-12-10T12:00',arrival_at:'2026-12-10T10:00'}).error,/llegada/);
  assert.match(buildLogisticsPayload({title:'Carga',origin:'Sevilla',destination:'Madrid',arrival_at:'bad-date'}).error,/fechas/);
  assert.match(buildLogisticsPayload({title:'Carga',origin:'Sevilla',destination:'Madrid',arrival_at:'2026-12-10T10:00',return_at:'2026-12-10T09:00'}).error,/retorno/);
});

test('acepta fechas opcionales vacías',()=>{
  const result=buildLogisticsPayload({title:'Carga',origin:'Sevilla',destination:'Cádiz'});
  assert.equal(result.payload.departure_at,null);
  assert.equal(result.payload.event_id,null);
});
