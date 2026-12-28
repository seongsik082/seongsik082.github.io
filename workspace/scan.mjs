export const SCAN_TOOLS=['@angular/core','@nestjs/core','@playwright/test','@prisma/client','angular','cypress','django','eslint','express','fastapi','fastify','flask','jest','next','playwright','prisma','pytest','react','typescript','vitest','vue'];
const knownTools=new Set(SCAN_TOOLS);
const dateOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const label=(v,required=false)=>{if(v==null&&!required)return '';if(typeof v!=='string'||v.length>80||/[\x00-\x1f<>]/.test(v)||/https?:\/\/|[\\/]|@/.test(v))throw Error('이름에는 경로나 주소가 아닌 짧은 별칭을 넣어 주세요.');if(required&&!v.trim())throw Error('프로젝트 별칭이 필요합니다.');return v.trim();};
const count=(v,nullable=false)=>{if(v==null&&nullable)return null;if(!Number.isInteger(v)||v<0||v>10000000)throw Error('유효하지 않은 집계 값입니다.');return v;};
const bool=v=>{if(typeof v!=='boolean')throw Error('유효하지 않은 확인 값입니다.');return v;};
export function normalizeScan(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!['workspace-local-scan-v1','workspace-local-scan-v2','workspace-local-scan-v3'].includes(raw.schema))throw Error('지원하는 프로젝트 수집 JSON 파일이 아닙니다.');
 if(!dateOK(raw.date)||!(raw.lastCommitDate==null||dateOK(raw.lastCommitDate)))throw Error('수집 날짜가 올바르지 않습니다.');
 if(!Array.isArray(raw.detectedTools)||raw.detectedTools.length>100||raw.detectedTools.some(x=>typeof x!=='string'||!knownTools.has(x)))throw Error('지원하지 않는 기술 구성입니다.');
 const v2=!raw.schema.endsWith('v1'),v3=raw.schema.endsWith('v3'),sourceId=v2?raw.sourceId:null;
 if(v2&&(typeof sourceId!=='string'||!/^src-[a-f0-9]{64}$/.test(sourceId)))throw Error('수집 원본 식별자가 올바르지 않습니다.');
 const scannedAt=v2?raw.scannedAt:null;
 if(v2&&(typeof scannedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(scannedAt)||Number.isNaN(Date.parse(scannedAt))))throw Error('수집 시간이 올바르지 않습니다.');
 const extra={};if(v3){for(const k of ['commitFingerprint','statusFingerprint']){const v=raw[k];if(v!==null&&(typeof v!=='string'||!/^fp-[a-f0-9]{64}$/.test(v)))throw Error('수집 지문이 올바르지 않습니다.');extra[k]=v;}if(!raw.quality||typeof raw.quality!=='object')throw Error('품질 수집 요약이 없습니다.');extra.quality=Object.fromEntries(['readme','lockfile','ci','lint','typecheck','build'].map(k=>[k,bool(raw.quality[k])]));}
 return {...extra,schema:raw.schema,alias:label(raw.alias,true),date:raw.date,scannedAt,sourceId,device:label(raw.device),account:label(raw.account),git:bool(raw.git),lastCommitDate:raw.lastCommitDate??null,trackedChanges:count(raw.trackedChanges,true),manifestCount:count(raw.manifestCount),detectedTools:[...new Set(raw.detectedTools)].sort(),testScriptDeclared:bool(raw.testScriptDeclared),testsExecuted:false,dockerComposePresent:bool(raw.dockerComposePresent)};
}
export function findScanProject(state,scan){return scan.sourceId?state.projects.find(p=>(p.scans||[]).some(s=>s.sourceId===scan.sourceId))||null:null;}
export function appendScan(project,scan){
 const history=project.scans||[];
 if(history.some(s=>JSON.stringify(s)===JSON.stringify(scan)))return project;
 return {...project,scans:[...history,scan].sort((a,b)=>(a.scannedAt||a.date).localeCompare(b.scannedAt||b.date))};
}
export function scanChanges(latest,previous){
 if(!previous)return [];
 const out=[],added=latest.detectedTools.filter(x=>!previous.detectedTools.includes(x)),removed=previous.detectedTools.filter(x=>!latest.detectedTools.includes(x));
 if(added.length)out.push('기술 구성 추가: '+added.join(', '));if(removed.length)out.push('기술 구성 제거: '+removed.join(', '));
 if(latest.commitFingerprint&&previous.commitFingerprint&&latest.commitFingerprint!==previous.commitFingerprint)out.push('Git HEAD 변경 확인');
 if(latest.statusFingerprint&&previous.statusFingerprint&&latest.statusFingerprint!==previous.statusFingerprint)out.push('추적 파일 상태 구성 변경');
 if(latest.quality&&previous.quality)for(const k of Object.keys(latest.quality))if(latest.quality[k]!==previous.quality[k])out.push('점검 구성 변경: '+k);
 if(latest.lastCommitDate!==previous.lastCommitDate)out.push('최근 커밋 날짜 변경');
 if(latest.trackedChanges!==previous.trackedChanges)out.push('추적 파일 변경 수: '+(previous.trackedChanges??'미확인')+' → '+(latest.trackedChanges??'미확인'));
 if(latest.testScriptDeclared!==previous.testScriptDeclared)out.push('테스트 스크립트 선언 변경');
 if(latest.dockerComposePresent!==previous.dockerComposePresent)out.push('Docker Compose 구성 변경');
 if(latest.manifestCount!==previous.manifestCount)out.push('패키지 매니페스트 수 변경');
 return out.length?out:['수집 항목에서 달라진 점 없음'];
}
export function scanGroups(project){
 const groups=new Map();
 for(const scan of project.scans||[]){const key=scan.sourceId||'legacy:'+scan.alias;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(scan);}
 return [...groups.values()].map(history=>({latest:history.at(-1),previous:history.at(-2),history:[...history].reverse()}));
}
