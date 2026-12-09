import test from 'node:test';
import assert from 'node:assert/strict';
import { summaryToCsv } from './report-utils.js';

test('exporta resumen con BOM y separador europeo',()=>{
  const csv=summaryToCsv([{area:'Eventos',metric:'Total',value:8,status:'Disponible'}]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv,/"Eventos";"Total";"8";"Disponible"/);
});

test('neutraliza fórmulas en valores de informe',()=>{
  const csv=summaryToCsv([{area:'=CMD',metric:'@sum',value:'+1',status:'-draft'}]);
  assert.match(csv,/"'=CMD"/);
  assert.match(csv,/"'@sum"/);
  assert.match(csv,/"'\+1"/);
  assert.match(csv,/"'-draft"/);
});

test('rechaza entrada inválida',()=>{
  assert.throws(()=>summaryToCsv(null),TypeError);
});
