import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProjectPayload } from './project-utils.js';

test('normaliza proyecto con referencias y presupuesto',()=>{
  const result=buildProjectPayload({name:'  Tour 2027 ',project_code:' T-27 ',company_id:'company-1',event_id:'event-1',status:'active',priority:'high',starts_at:'2027-01-01',due_at:'2027-01-31',budget_estimate:'12500.50'});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.name,'Tour 2027');
  assert.equal(result.payload.project_code,'T-27');
  assert.equal(result.payload.budget_estimate,12500.5);
});

test('valida nombre, estado y prioridad',()=>{
  assert.match(buildProjectPayload({name:'x'}).error,/nombre/);
  assert.match(buildProjectPayload({name:'Evento',status:'unknown'}).error,/estado/);
  assert.match(buildProjectPayload({name:'Evento',priority:'urgent'}).error,/prioridad/);
});

test('valida fechas y presupuesto no negativo',()=>{
  assert.match(buildProjectPayload({name:'Proyecto',starts_at:'2027-02-01',due_at:'2027-01-01'}).error,/anterior/);
  assert.match(buildProjectPayload({name:'Proyecto',budget_estimate:'-5'}).error,/presupuesto/);
  assert.match(buildProjectPayload({name:'Proyecto',budget_estimate:'abc'}).error,/presupuesto/);
});

test('admite campos opcionales vacíos',()=>{
  const result=buildProjectPayload({name:'Proyecto'});
  assert.equal(result.payload.company_id,null);
  assert.equal(result.payload.event_id,null);
  assert.equal(result.payload.budget_estimate,null);
});
