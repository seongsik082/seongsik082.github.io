import {config} from './config.mjs';
export const configured=Boolean(config.supabaseUrl&&config.publishableKey);
const key='seongsik-workspace-local-v1';
export const localStore={async get(){return JSON.parse(localStorage.getItem(key)||'null');},async save(data){localStorage.setItem(key,JSON.stringify(data));},async logout(){}};
export async function signIn(email,password){
 const base=new URL(config.supabaseUrl);if(base.protocol!=='https:')throw Error('HTTPS Supabase URL이 필요합니다.');
 async function request(path,opts={},token=''){const r=await fetch(new URL(path,base),{...opts,headers:{apikey:config.publishableKey,'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{ }),...opts.headers}});let json=null;try{json=await r.json()}catch{}if(!r.ok)throw Error(json?.message||json?.error_description||'서버 요청 실패 ('+r.status+')');return json;}
 const session=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});const user=session.user.id;const token=session.access_token;let revision=null;
 const path='/rest/v1/workspace_state?user_id=eq.'+encodeURIComponent(user);
 return {email:session.user.email,async get(){const rows=await request(path+'&select=data,revision',{},token);revision=rows[0]?.revision??null;return rows[0]?.data??null;},async save(data){if(revision===null){const rows=await request('/rest/v1/workspace_state',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({user_id:user,data,revision:0})},token);revision=rows[0].revision;}else{const rows=await request(path+'&revision=eq.'+revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({data,revision:revision+1})},token);if(!rows.length)throw Error('다른 탭에서 데이터가 변경되었습니다. 백업한 뒤 새로 로그인해 주세요.');revision=rows[0].revision;}},async logout(){await request('/auth/v1/logout',{method:'POST'},token);}};
}
