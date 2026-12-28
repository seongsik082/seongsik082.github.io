import {decodeBase32,matchCounter} from './totp.mjs';
const ORIGIN='https://seongsik082.github.io';
const MAX=1024*1024;
const BASE=Deno.env.get('SUPABASE_URL')||'';
const legacy=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
const key=legacy||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization,content-type','Vary':'Origin','Cache-Control':'no-store'};
const json=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
const hash=async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,'0')).join('');
async function db(path:string,method='GET',body?:unknown,representation=false){
  const r=await fetch(BASE+'/rest/v1/'+path,{method,headers:{apikey:key,...(legacy?{Authorization:'Bearer '+legacy}:{}),'Content-Type':'application/json',...(representation?{Prefer:'return=representation'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  if(!r.ok)throw Error('Database request failed');const text=await r.text();return text?JSON.parse(text):null;
}
function validData(d:any){return d&&d.schema===1&&typeof d==='object'&&['projects','methods','assets','reviews','publications'].every(k=>Array.isArray(d[k]))&&d.methods.length>0;}
Deno.serve(async(req:Request)=>{
  if(req.headers.get('origin')!==ORIGIN)return json(403,{error:'허용되지 않은 출처입니다.'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return json(405,{error:'허용되지 않은 요청입니다.'});
  try{
    if(!BASE||!key||!Deno.env.get('WORKSPACE_TOTP_SECRET'))return json(503,{error:'인증 서버가 아직 설정되지 않았습니다.'});
    const declared=Number(req.headers.get('content-length')||0);if(declared>MAX)return json(413,{error:'요청 크기 제한을 초과했습니다.'});
    const body=await req.text();if(body.length>MAX)return json(413,{error:'요청 크기 제한을 초과했습니다.'});
    let input;try{input=JSON.parse(body)}catch{return json(400,{error:'잘못된 요청입니다.'});}
    if(!input||typeof input!=='object')return json(400,{error:'잘못된 요청입니다.'});
    if(input.action==='login'){
      if(!await db('rpc/workspace_otp_take_attempt','POST',{}))return json(429,{error:'인증 시도 제한입니다. 5분 후 다시 시도하고 계속 차단되면 관리 설정에서 잠금을 해제하세요.'});
      const seed=decodeBase32(Deno.env.get('WORKSPACE_TOTP_SECRET'));
      const counter=await matchCounter(seed,String(input.code||''));
      if(counter===null||!await db('rpc/workspace_otp_consume','POST',{p_counter:counter}))return json(401,{error:'코드가 유효하지 않거나 이미 사용되었습니다. 새 코드를 확인하세요.'});
      const token=randomToken(),digest=await hash(token),expires=new Date(Date.now()+8*3600*1000).toISOString();
      await db('workspace_otp_sessions?expires_at=lt.'+encodeURIComponent(new Date().toISOString()),'DELETE');
      await db('workspace_otp_sessions','POST',{token_hash:digest,expires_at:expires});
      return json(200,{token});
    }
    const auth=req.headers.get('authorization')||'';if(!/^Bearer [a-f0-9]{64}$/.test(auth))return json(401,{error:'다시 인증하세요.'});
    const digest=await hash(auth.slice(7));const sess='workspace_otp_sessions?token_hash=eq.'+digest;
    const matches=await db(sess+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=token_hash');
    if(!matches?.length)return json(401,{error:'인증이 만료되었습니다. 다시 인증하세요.'});
    if(input.action==='logout'){await db(sess,'DELETE');return json(200,{ok:true});}
    if(input.action==='load'){const rows=await db('workspace_otp_state?id=eq.1&select=data,revision');return json(200,rows[0]);}
    if(input.action==='save'){
      if(!validData(input.data)||!Number.isSafeInteger(input.revision)||input.revision<0)return json(400,{error:'지원하지 않는 데이터 형식입니다.'});
      const rows=await db('workspace_otp_state?id=eq.1&revision=eq.'+input.revision,'PATCH',{data:input.data,revision:input.revision+1},true);
      if(!rows?.length)return json(409,{error:'다른 기기에서 데이터가 변경되었습니다. 백업 후 다시 인증하세요.'});
      return json(200,{revision:rows[0].revision});
    }
    return json(400,{error:'잘못된 요청입니다.'});
  }catch{return json(500,{error:'인증 또는 저장 서버에 오류가 발생했습니다.'});}
});
