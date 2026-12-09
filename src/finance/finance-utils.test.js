import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFinancePayload } from './finance-utils.js';

test('normaliza un ingreso con referencias y tipo impositivo',()=>{
  const result=buildFinancePayload({entry_type:'income',concept:'Alquiler pantalla LED',net_amount:'1200',tax_rate:'21',entry_date:'2026-12-10',due_date:'2026-12-20',status:'pending',company_id:'company-1'});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.net_amount,1200);
  assert.equal(result.payload.tax_rate,21);
  assert.equal(result.payload.currency,'EUR');
  assert.equal(result.payload.company_id,'company-1');
});

test('valida importes, tipo y estado',()=>{
  assert.match(buildFinancePayload({concept:'Gasto',net_amount:0}).error,/neto/);
  assert.match(buildFinancePayload({concept:'Gasto',net_amount:10,tax_rate:101}).error,/impositivo/);
  assert.match(buildFinancePayload({concept:'Gasto',net_amount:10,entry_type:'gift'}).error,/tipo/);
  assert.match(buildFinancePayload({concept:'Gasto',net_amount:10,status:'unknown'}).error,/estado/);
});

test('valida fechas y vencimiento',()=>{
  assert.match(buildFinancePayload({concept:'Gasto',net_amount:10,entry_date:'bad'}).error,/fecha/);
  assert.match(buildFinancePayload({concept:'Gasto',net_amount:10,entry_date:'2026-12-10',due_date:'2026-12-09'}).error,/vencimiento/);
});

test('admite campos opcionales vacíos',()=>{
  const result=buildFinancePayload({concept:'Compra material',net_amount:'50',entry_date:'2026-12-10'});
  assert.equal(result.payload.company_id,null);
  assert.equal(result.payload.tax_rate,0);
  assert.equal(result.payload.due_date,null);
});
