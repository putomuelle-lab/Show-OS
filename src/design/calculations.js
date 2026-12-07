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
 return {w,dist,min,max,height,area,ratio,diagonal:Math.hypot(w,height),central:w*(min+max)/2,valid,compatible:valid&&ratio>=min&&ratio<=max,illuminance:area?clamp(proj.lumen)*clamp(proj.gain,1,0,1e4)/area:0};
}
