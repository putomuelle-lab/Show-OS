import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCompanyPayload } from './company-utils.js';

test('normaliza la ficha de empresa',()=>{
  const result=buildCompanyPayload({name:'  Muelle Audiovisuales ',company_type:'supplier',tax_id:' B123 ',email:' ',website:'https://example.com',address:' Sevilla '});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.name,'Muelle Audiovisuales');
  assert.equal(result.payload.company_type,'supplier');
  assert.equal(result.payload.tax_id,'B123');
  assert.equal(result.payload.email,null);
  assert.equal(result.payload.address,'Sevilla');
});

test('valida nombre y tipo',()=>{
  assert.match(buildCompanyPayload({name:'A'}).error,/nombre/);
  assert.match(buildCompanyPayload({name:'Empresa',company_type:'admin'}).error,/tipo/);
});

test('rechaza URL inválida o protocolo no permitido',()=>{
  assert.match(buildCompanyPayload({name:'Empresa',website:'javascript:alert(1)'}).error,/HTTP/);
  assert.match(buildCompanyPayload({name:'Empresa',website:'not a url'}).error,/web/);
});

test('permite ficha sin campos opcionales',()=>{
  const result=buildCompanyPayload({name:'Empresa válida'});
  assert.equal(result.payload.company_type,'client');
  assert.equal(result.payload.website,null);
  assert.equal(result.payload.phone,null);
});
