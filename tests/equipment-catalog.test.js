import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentCatalog} from '../src/design/showDesignCatalog.js';
import {auditEquipmentCatalog,normalizeEquipmentCatalogItem,getEquipmentRecordKind} from '../src/design/equipmentCatalogQuality.js';

test('catálogo curado: identidad, categorías, URLs e IDs estables',()=>{
 const audit=auditEquipmentCatalog(equipmentCatalog);
 assert.equal(audit.valid,true,audit.errors.join('\n'));
 assert.equal(audit.total,190);
 assert.equal(audit.uniqueIds,190);
 assert.ok(equipmentCatalog.every(x=>x.brand.trim()===x.brand&&x.model.trim()===x.model));
});

test('familias técnicas no se contabilizan como modelos/SKU exactos',()=>{
 const families=equipmentCatalog.filter(x=>getEquipmentRecordKind(x)==='family');
 const components=equipmentCatalog.filter(x=>getEquipmentRecordKind(x)==='component');
 const models=equipmentCatalog.filter(x=>['model','variant'].includes(getEquipmentRecordKind(x)));
 assert.equal(families.length,106);
 assert.equal(components.length,15);
 assert.equal(models.length,69);
 assert.ok(models.every(x=>x.source),'cada modelo/variante debe tener una fuente enlazada');
 assert.ok(families.some(x=>x.category==='CABLE'));
 assert.ok(families.some(x=>x.category==='LX'||x.category==='LED'));
 assert.ok(equipmentCatalog.some(x=>x.category==='VIDEO'));
 assert.ok(equipmentCatalog.some(x=>x.category==='DJ'));
});

test('ninguna especificación de la semilla se autodeclara verificada',()=>{
 assert.ok(equipmentCatalog.filter(x=>x.technical).every(x=>x.technical.source_verified===false));
});

test('normalizador corrige espacios y reconoce familias',()=>{
 const item=normalizeEquipmentCatalogItem({id:' x ',brand:' Marca ',model:' Modelo (familia) ',category:'cable'});
 assert.equal(item.id,'x');
 assert.equal(item.brand,'Marca');
 assert.equal(item.model,'Modelo (familia)');
 assert.equal(item.category,'CABLE');
 assert.equal(item.recordKind,'family');
});

test('auditor detecta identificadores duplicados y categorías inválidas',()=>{
 const audit=auditEquipmentCatalog([
  {id:'same',brand:'A',model:'B',category:'SO'},
  {id:'same',brand:'A',model:'C',category:'INVALID'}
 ]);
 assert.equal(audit.valid,false);
 assert.ok(audit.errors.some(x=>x.includes('id duplicado')));
 assert.ok(audit.errors.some(x=>x.includes('categoría')));
});
test('la taxonomía no confunde familias genéricas ni componentes con SKU de equipo',()=>{
 assert.equal(getEquipmentRecordKind({brand:'Genérico',model:'HDMI'}),'family');
 assert.equal(getEquipmentRecordKind({brand:'Belden / Canare / equivalente',model:'SDI 12G'}),'family');
 assert.equal(getEquipmentRecordKind({brand:'Neutrik',model:'speakON NL2/NL4/NL8'}),'family');
 assert.equal(getEquipmentRecordKind({brand:'Neutrik',model:'NC3MXX',type:'Conector XLR macho cable'}),'component');
});
