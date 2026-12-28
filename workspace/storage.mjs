import {config} from './config.mjs?v=3';
export const configured=Boolean(config.otpEndpoint);
const key='seongsik-workspace-local-v1';
export const localStore={async get(){return JSON.parse(localStorage.getItem(key)||'null');},async save(data){localStorage.setItem(key,JSON.stringify(data));},async logout(){}};

// Opaque, short-lived session stays in memory. Never store it with project data.
export async function signIn(code){
 const url=new URL(config.otpEndpoint);if(url.protocol!=='https:'||url.username||url.password)throw Error('HTTPS OTP API 주소가 필요합니다.');
 let token='',revision=null;
 async function request(action,body={}){
   const response=await fetch(url,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify({action,...body})});
   let payload;try{payload=await response.json()}catch{throw Error('인증 서버에 연결할 수 없습니다.');}
   if(!response.ok)throw Error(payload.error||'서버 요청 실패');return payload;
 }
 const session=await request('login',{code:String(code)});token=session.token;
 return {async get(){const row=await request('load');revision=row.revision;return row.data;},async save(data){const row=await request('save',{data,revision});revision=row.revision;},async logout(){try{await request('logout');}finally{token='';}}};
}
