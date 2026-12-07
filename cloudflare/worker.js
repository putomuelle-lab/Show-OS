function json(data,status,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...headers}});
}
function cors(request,env) {
  const origin=request.headers.get("Origin")||"";
  const allowed=String(env.ALLOWED_ORIGIN||"").trim();
  return {"Access-Control-Allow-Origin":origin&&origin===allowed?allowed:"","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"86400","Vary":"Origin"};
}
export default {
  async fetch(request,env) {
    const headers=cors(request,env),url=new URL(request.url);
    if(request.method==="OPTIONS") return new Response(null,{status:204,headers});
    if(request.headers.get("Origin") && request.headers.get("Origin")!==String(env.ALLOWED_ORIGIN||"")) return json({ok:false,error:"Origen no autorizado."},403,headers);
    if(url.pathname==="/" || url.pathname==="/api/agent/health") {
      if(request.method!=="GET") return json({ok:false,error:"Método no permitido."},405,headers);
      return json({ok:true,service:"SHOW OS Universal Agent Gateway",status:"foundation",version:"0.1.0",execution:"local-desktop-bridge",remote_pairing:false,mobile_clients:false},200,headers);
    }
    if(url.pathname.startsWith("/api/tinyfish/")) return json({ok:false,error:"La integración anterior ha sido retirada. Utiliza SHOW OS Universal Agent."},410,headers);
    return json({ok:false,error:"Ruta no encontrada."},404,headers);
  }
};
