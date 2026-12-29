import {normalizeScan} from './scan.mjs?v=6';
const lists=['projects','methods','assets','reviews','publications'];
const isRecord=x=>x&&typeof x==='object'&&!Array.isArray(x);
const str=x=>typeof x==='string';
function need(ok){if(!ok)throw Error('백업 데이터 형식이 올바르지 않습니다.');}
export function validateBackup(input){
 need(isRecord(input)&&input.schema===1&&lists.every(k=>Array.isArray(input[k]))&&input.methods.length>0);
 for(const k of lists){const ids=new Set();for(const x of input[k]){need(isRecord(x)&&str(x.id)&&x.id.length>0&&x.id.length<=100&&!ids.has(x.id));ids.add(x.id);}}
 const versions=new Set();
 for(const m of input.methods){need(Number.isInteger(m.version)&&m.version>0&&!versions.has(m.version)&&Array.isArray(m.phases)&&m.phases.length>0&&m.phases.every(p=>isRecord(p)&&str(p.name)&&str(p.criterion)));versions.add(m.version);}
 for(const p of input.projects){need(str(p.name)&&str(p.description)&&str(p.createdAt)&&versions.has(p.methodVersion)&&Array.isArray(p.steps)&&p.steps.every(s=>isRecord(s)&&str(s.name)&&str(s.criterion)&&str(s.evidence)&&typeof s.done==='boolean')&&Array.isArray(p.notes)&&p.notes.every(n=>isRecord(n)&&str(n.title)&&str(n.body)&&str(n.date)));
 if(p.scans!==undefined){need(Array.isArray(p.scans));for(const scan of p.scans)normalizeScan(scan);}
 if(p.improvements!==undefined){need(Array.isArray(p.improvements)&&p.improvements.every(i=>isRecord(i)&&str(i.id)&&str(i.title)&&str(i.description)&&str(i.evidence)&&['할 일','진행 중','완료'].includes(i.status)&&['높음','보통','낮음'].includes(i.priority)));}
 }
 for(const a of input.assets)need(str(a.title)&&str(a.kind)&&str(a.body));
 for(const r of input.reviews)need(str(r.project)&&str(r.title)&&str(r.lesson)&&str(r.improvement)&&str(r.date));
 for(const p of input.publications)need(str(p.project)&&str(p.title)&&str(p.problem)&&str(p.approach)&&str(p.result)&&typeof p.reviewed==='boolean');
 return input;
}
// Postgres JSONB may reorder object keys. Array order remains significant.
const canonical=value=>JSON.stringify(value,(_,v)=>isRecord(v)
 ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v);
export function mergeBackup(current,backup){
 validateBackup(backup);
 const result={...current},conflicts=[],added={};
 for(const k of lists){
  const existing=current[k];const map=new Map(existing.map(x=>[x.id,x]));
  for(const x of backup[k]){
   const old=map.get(x.id);
   if(old){if(canonical(old)!==canonical(x))conflicts.push(k+': '+x.id);continue;}
   if(k==='methods'&&[...map.values()].some(m=>m.version===x.version)){conflicts.push('methods: version '+x.version);continue;}
   if(k==='projects'&&[...map.values()].some(p=>p.name.trim().toLowerCase()===x.name.trim().toLowerCase())){
    conflicts.push('같은 이름의 프로젝트: '+x.name);continue;
   }
   map.set(x.id,x);
  }
  result[k]=[...map.values()];added[k]=result[k].length-existing.length;
 }
 const incompatible=result.projects.some(p=>!result.methods.some(m=>m.version===p.methodVersion));
 const crossConflict=backup.projects.some(p=>!current.projects.some(x=>x.id===p.id)&&backup.methods.some(m=>m.version===p.methodVersion&&!result.methods.some(v=>v.id===m.id&&canonical(v)===canonical(m))));
 const sources=new Set();let duplicateSource=false;for(const p of result.projects){for(const x of new Set((p.scans||[]).map(s=>s.sourceId).filter(Boolean))){if(sources.has(x))duplicateSource=true;sources.add(x);}}
 if(incompatible||crossConflict||duplicateSource)conflicts.push('프로젝트 원본 또는 방법론 버전 충돌');
 const projectIds=new Set(result.projects.map(p=>p.id));if([...result.reviews,...result.publications].some(r=>r.project&&!projectIds.has(r.project)))conflicts.push('연결된 프로젝트가 없습니다.');
 return {state:result,added,conflicts};
}
export function prepareCloudTransfer(current,selectedIds,selectedAssetIds=[]){
 validateBackup(current);const selected=new Set(selectedIds),assetIds=new Set(selectedAssetIds);
 if(!selected.size&&!assetIds.size)throw Error('이전할 개인 프로젝트 또는 지식을 선택하세요.');
 const projects=current.projects.filter(p=>selected.has(p.id)).map(({scans,...p})=>p);
 const assets=current.assets.filter(a=>assetIds.has(a.id)).map(({id,kind,title,body})=>({id,kind,title,body}));
 if(projects.length!==selected.size||assets.length!==assetIds.size)throw Error('선택한 기록이 없습니다.');
 const versions=new Set(projects.map(p=>p.methodVersion));
 const methods=projects.length?current.methods.filter(m=>versions.has(m.version)):[current.methods[0]];
 return {type:assets.length?'workspace-cloud-transfer-v2':'workspace-cloud-transfer-v1',data:{schema:1,projects,methods,assets,reviews:current.reviews.filter(r=>selected.has(r.project)),publications:current.publications.filter(r=>selected.has(r.project))}};
}
export function readCloudTransfer(input){
 need(isRecord(input)&&['workspace-cloud-transfer-v1','workspace-cloud-transfer-v2'].includes(input.type));const data=validateBackup(input.data);
 need(data.projects.every(p=>!('scans' in p))&&(input.type==='workspace-cloud-transfer-v1'?data.projects.length>0&&data.assets.length===0:data.assets.length>0));
 if(input.type==='workspace-cloud-transfer-v2')need(data.assets.every(a=>Object.keys(a).every(k=>['id','title','kind','body'].includes(k))));
 const ids=new Set(data.projects.map(p=>p.id));need([...data.reviews,...data.publications].every(r=>ids.has(r.project)));
 return data;
}
