import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateLed,calculateLedMulti,calculateTruss,calculateProjector} from '../src/design/calculations.js';

test('LED: calcula matriz, potencia, peso y estimaciones nominales',()=>{
 const r=calculateLed({cols:12,rows:4,pitch:3.91,cw:500,ch:500,auto:true,watts:180,kg:7.5,typical:.35,amps:16,use:.8,capacity:650000});
 assert.equal(r.count,48); assert.equal(r.pixelsX,1536); assert.equal(r.pixelsY,512);
 assert.equal(r.totalPixels,786432); assert.equal(r.maxW,8640); assert.equal(r.typicalW,3024);
 assert.equal(r.kg,360); assert.equal(r.processors,2); assert.equal(r.circuits,3);
});
test('LED: acepta matriz manual y limita entradas fuera de rango',()=>{
 const r=calculateLed({cols:0,rows:999,pitch:0,cw:500,ch:500,auto:false,px:64,py:64,watts:-10,kg:2,typical:2,amps:16,use:.8,capacity:1});
 assert.equal(r.cols,1); assert.equal(r.rows,300); assert.equal(r.pixelsX,64); assert.equal(r.maxW,0);
});
test('Truss: redondea módulos y multiplica líneas',()=>{
 const r=calculateTruss({span:12.1,module:2,lines:3});
 assert.equal(r.count,7); assert.equal(r.total,21); assert.equal(r.installed,14); assert.ok(Math.abs(r.excess-1.9)<1e-9);
});
test('Projector: ratio, geometría y compatibilidad',()=>{
 const r=calculateProjector({width:8,distance:14,min:1.5,max:2.2,lumen:12000,gain:2,aspect:'16:9'});
 assert.equal(r.ratio,1.75); assert.equal(r.height,4.5); assert.equal(r.area,36);
 assert.equal(r.compatible,true); assert.equal(r.illuminance,12000/36); // Screen gain affects perceived luminance, not incident illuminance.
});
test('Projector: detecta rango de lente inválido',()=>{
 const r=calculateProjector({width:8,distance:14,min:2.2,max:1.5,lumen:12000,gain:1,aspect:'4:3'});
 assert.equal(r.valid,false); assert.equal(r.compatible,false);
});

test('LED multi: suma pantallas y calcula envolvente unida',()=>{
 const base={cols:12,rows:4,pitch:3.91,cw:500,ch:500,auto:true,watts:180,kg:7.5,typical:.35,amps:16,use:.8,capacity:650000};
 const extra=[{id:'side',name:'Lateral derecha',position:'Lateral derecha',x:12,y:0,cols:4,rows:4},{id:'top',name:'Superior',position:'Superior',x:0,y:-2,cols:12,rows:2}];
 const r=calculateLedMulti(base,extra,true);
 assert.equal(r.totalScreens,3);
 assert.equal(r.totalCabinets,88);
 assert.equal(r.totalMaxW,15840);
 assert.equal(r.displayWidth,8);
 assert.equal(r.displayHeight,3);
 assert.equal(r.screens[1].calc.w,2);
});
test('LED multi: las pantallas separadas no fuerzan una dimensión global',()=>{
 const base={cols:12,rows:4,pitch:3.91,cw:500,ch:500,auto:true,watts:180,kg:7.5,typical:.35,amps:16,use:.8,capacity:650000};
 const r=calculateLedMulti(base,[{id:'side',name:'Lateral',position:'Lateral derecha',x:12,y:0,cols:4,rows:4}],false);
 assert.equal(r.totalScreens,2);
 assert.equal(r.displayWidth,null);
 assert.equal(r.displayHeight,null);
 assert.equal(r.totalCabinets,64);
});
