import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIncidentPayload } from './incident-utils.js';

test('normaliza una incidencia y sus referencias',()=>{
  const result=buildIncidentPayload({title:'Fallo de señal SDI',category:'technical',severity:'high',status:'open',event_id:'event-1',description:'Pérdida intermitente'});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.title,'Fallo de señal SDI');
  assert.equal(result.payload.event_id,'event-1');
  assert.equal(result.payload.resolved_at,null);
});

test('valida título, categoría, severidad y estado',()=>{
  assert.match(buildIncidentPayload({title:'x'}).error,/título/);
  assert.match(buildIncidentPayload({title:'Incidencia',category:'invalid'}).error,/categoría/);
  assert.match(buildIncidentPayload({title:'Incidencia',severity:'urgent'}).error,/severidad/);
  assert.match(buildIncidentPayload({title:'Incidencia',status:'pending'}).error,/estado/);
});

test('marca fecha de resolución al cerrar y la limpia al reabrir',()=>{
  const fixed=new Date('2026-12-09T10:00:00Z');
  const closed=buildIncidentPayload({title:'Incidencia',status:'closed'},fixed);
  assert.equal(closed.payload.resolved_at,'2026-12-09T10:00:00.000Z');
  const reopened=buildIncidentPayload({title:'Incidencia',status:'in_progress'},fixed);
  assert.equal(reopened.payload.resolved_at,null);
});

test('acepta referencias opcionales vacías',()=>{
  const result=buildIncidentPayload({title:'Incidencia válida'});
  assert.equal(result.payload.project_id,null);
  assert.equal(result.payload.assigned_staff_id,null);
});
