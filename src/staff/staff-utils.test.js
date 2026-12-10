import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStaffPayload } from './staff-utils.js';

test('normaliza perfil técnico y listas',()=>{
  const result=buildStaffPayload({full_name:'  Ana Pérez ',professional_role:'Técnica de vídeo',email:'ana@example.com',status:'assigned',skills:'Resolume, NovaStar\nWATCHOUT',certifications:'PRL; Alturas'});
  assert.equal(result.error,undefined);
  assert.equal(result.payload.full_name,'Ana Pérez');
  assert.deepEqual(result.payload.skills,['Resolume','NovaStar','WATCHOUT']);
  assert.deepEqual(result.payload.certifications,['PRL','Alturas']);
});

test('valida nombre, rol, email y estado',()=>{
  assert.match(buildStaffPayload({full_name:'A',professional_role:'LX'}).error,/nombre/);
  assert.match(buildStaffPayload({full_name:'Ana',professional_role:'X'}).error,/especialidad/);
  assert.match(buildStaffPayload({full_name:'Ana',professional_role:'LX',email:'mal'}).error,/correo/);
  assert.match(buildStaffPayload({full_name:'Ana',professional_role:'LX',status:'root'}).error,/estado/);
});

test('rechaza demasiadas habilidades',()=>{
  const result=buildStaffPayload({full_name:'Ana',professional_role:'LX',skills:Array.from({length:31},(_,i)=>'skill'+i).join(',')});
  assert.match(result.error,/Máximo/);
});

test('acepta campos opcionales vacíos',()=>{
  const result=buildStaffPayload({full_name:'Técnico',professional_role:'Sonido'});
  assert.deepEqual(result.payload.skills,[]);
  assert.equal(result.payload.email,null);
});
