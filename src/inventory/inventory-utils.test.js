import test from 'node:test';
import assert from 'node:assert/strict';
import { buildInventoryPayload } from './inventory-utils.js';

test('normaliza un artículo de inventario',()=>{
  const result=buildInventoryPayload({item_name:'  Panel LED P3.9 ',brand:'Absen',model:'A3',quantity:'12',item_condition:'good',status:'available',storage_location:'Almacén A'});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.item_name,'Panel LED P3.9');
  assert.equal(result.payload.quantity,12);
  assert.equal(result.payload.storage_location,'Almacén A');
});

test('valida cantidades y serialización unitaria',()=>{
  assert.match(buildInventoryPayload({item_name:'Panel',quantity:'1.5'}).error,/entero/);
  assert.match(buildInventoryPayload({item_name:'Panel',quantity:0}).error,/entero/);
  const depleted=buildInventoryPayload({id:'item-1',item_name:'Panel',quantity:0});
  assert.equal(depleted.error,undefined);
  assert.equal(depleted.payload.quantity,0);
  assert.match(buildInventoryPayload({item_name:'Panel',quantity:2,serial_number:'SN-1'}).error,/unidad individual/);
});

test('valida estado y conservación',()=>{
  assert.match(buildInventoryPayload({item_name:'Panel',status:'lost'}).error,/disponibilidad/);
  assert.match(buildInventoryPayload({item_name:'Panel',item_condition:'broken'}).error,/conservación/);
});

test('rechaza un activo serializado creado directamente como reservado',()=>{
  assert.match(buildInventoryPayload({item_name:'Proyector',serial_number:'SN-123',quantity:1,status:'reserved'}).error,/ciclo de vida auditado/);
});

test('acepta campos opcionales vacíos',()=>{
  const result=buildInventoryPayload({item_name:'Cable SDI'});
  assert.equal(result.payload.brand,null);
  assert.equal(result.payload.serial_number,null);
  assert.equal(result.payload.quantity,1);
});
