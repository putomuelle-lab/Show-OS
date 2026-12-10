const clamp=(value,fallback=0,min=0,max=1e7)=>{const n=Number(value);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):fallback;};

export function calculateLed(led){
 const cols=clamp(led.cols,1,1,500),rows=clamp(led.rows,1,1,300),pitch=clamp(led.pitch,3.91,.1,100),cw=clamp(led.cw,500,1,5000),ch=clamp(led.ch,500,1,5000);
 const px=led.auto?Math.max(1,Math.round(cw/pitch)):clamp(led.px,1,1,10000),py=led.auto?Math.max(1,Math.round(ch/pitch)):clamp(led.py,1,1,10000);
 const count=cols*rows,w=cols*cw/1000,h=rows*ch/1000,pixelsX=cols*px,pixelsY=rows*py,totalPixels=pixelsX*pixelsY,maxW=count*clamp(led.watts,0,0,1e5),typicalW=maxW*clamp(led.typical,.35,0,1),usable=clamp(led.amps,16,1,125)*clamp(led.use,.8,.1,1);
 return {cols,rows,count,w,h,area:w*h,pixelsX,pixelsY,totalPixels,maxW,typicalW,kg:count*clamp(led.kg,0,0,1e4),current:maxW/230,circuits:usable?Math.ceil(maxW/230/usable):0,processors:Math.ceil(totalPixels/clamp(led.capacity,650000,1,1e8))};
}
export function calculateTruss(truss){
 const span=clamp(truss.span),mod=clamp(truss.module,2,.1,20),lines=clamp(truss.lines,1,1,100),count=span?Math.ceil(span/mod):0;
 return {span,mod,lines,count,total:count*lines,installed:count*mod,excess:count*mod-span};
}
export function calculateProjector(proj){
 const w=clamp(proj.width),dist=clamp(proj.distance),min=clamp(proj.min),max=clamp(proj.max),height=proj.aspect==='16:9'?w*9/16:proj.aspect==='16:10'?w*10/16:w*3/4,area=w*height,ratio=w?dist/w:0,valid=min<=max;
 return {w,dist,min,max,height,area,ratio,diagonal:Math.hypot(w,height),central:w*(min+max)/2,valid,compatible:valid&&ratio>=min&&ratio<=max,illuminance:area?clamp(proj.lumen)/area:0};
}


/**
 * Calcula una composición de varias pantallas LED.
 * x/y expresan la posición de cada pantalla secundaria en módulos de cabinet
 * respecto al origen de la pantalla central. Es una envolvente geométrica,
 * no una validación de continuidad física ni de estructura.
 */
export function calculateLedMulti(led, extraScreens=[], joined=true){
 const primary=calculateLed(led);
 const all=[{id:'central',name:'Pantalla central',position:'Central',x:0,y:0,cols:primary.cols,rows:primary.rows,calc:primary},...extraScreens.map((s,i)=>{
  const calc=calculateLed({...led,cols:s.cols,rows:s.rows});
  return {...s,id:s.id||'screen-'+i,calc};
 })];
 const totalCabinets=all.reduce((n,s)=>n+s.calc.count,0);
 const totalPixels=all.reduce((n,s)=>n+s.calc.totalPixels,0);
 const totalMaxW=all.reduce((n,s)=>n+s.calc.maxW,0);
 const totalTypicalW=all.reduce((n,s)=>n+s.calc.typicalW,0);
 const totalKg=all.reduce((n,s)=>n+s.calc.kg,0);
 const totalArea=all.reduce((n,s)=>n+s.calc.area,0);
 const minX=Math.min(...all.map(s=>Number(s.x)||0));
 const minY=Math.min(...all.map(s=>Number(s.y)||0));
 const maxX=Math.max(...all.map(s=>(Number(s.x)||0)+s.cols));
 const maxY=Math.max(...all.map(s=>(Number(s.y)||0)+s.rows));
 const envelopeW=(maxX-minX)*primary.w/primary.cols;
 const envelopeH=(maxY-minY)*primary.h/primary.rows;
 return {screens:all,totalScreens:all.length,totalCabinets,totalPixels,totalMaxW,totalTypicalW,totalKg,totalArea,
  current:totalMaxW/230,circuits:Math.ceil(totalMaxW/230/(clamp(led.amps,16,1,125)*clamp(led.use,.8,.1,1))),
  processors:Math.ceil(totalPixels/clamp(led.capacity,650000,1,1e8)),
  joined:!!joined,envelopeW,envelopeH,displayWidth:joined?envelopeW:null,displayHeight:joined?envelopeH:null,
  note:joined?'Dimensiones de envolvente según las posiciones y offsets configurados.':'Pantallas independientes; las dimensiones se muestran por pantalla.'};
}
