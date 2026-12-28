import {scanGroups} from './scan.mjs?v=6';
export const QUALITY_CHECKS=[
 ['readme','README 문서','프로젝트 실행 방법과 제한 사항을 문서에서 확인한다.'],
 ['lockfile','의존성 잠금 파일','재현 가능한 의존성 설치 여부를 확인한다.'],
 ['ci','CI 설정 파일','자동 검증 파이프라인의 실제 실행 결과를 확인한다.'],
 ['lint','Lint 스크립트','정적 검사 명령과 결과를 확인한다.'],
 ['typecheck','타입 검사 스크립트','타입 검사를 실행해 결과를 기록한다.'],
 ['build','빌드 스크립트','빌드 결과와 재현 절차를 확인한다.'],
 ['test','테스트 스크립트','핵심 정상·예외·실패 시나리오의 실행 결과를 확인한다.']
];
export function qualityChecks(scan){
 return QUALITY_CHECKS.map(([key,title,action])=>({key,title,action,status:scan?(key==='test'?scan.testScriptDeclared:scan.quality?.[key])===true?'detected':(key==='test'||scan.quality&&key in scan.quality)?'not-detected':'unknown':'unknown'}));
}
export function qualitySuggestions(scan){
 const checks=qualityChecks(scan);
 const suggestions=checks.filter(c=>c.status!=='detected').map(c=>({...c,priority:c.key==='test'||c.key==='ci'?'높음':'보통',title:c.title+' 확인'}));
 return [{key:'test-evidence',title:'실제 테스트 결과 기록',action:'선언된 테스트와 실제 통과 결과를 구분하고, 핵심 시나리오의 검증 근거를 남긴다.',priority:'높음'},...suggestions];
}
export function latestProjectScan(p){return scanGroups(p).map(g=>g.latest).sort((a,b)=>(a.scannedAt||a.date).localeCompare(b.scannedAt||b.date)).at(-1)||null;}
export function addImprovement(p,item){
 const title=String(item.title||'').trim(),description=String(item.description||'').trim(),priority=item.priority;
 if(!title||title.length>160||description.length>4000||!['높음','보통','낮음'].includes(priority))throw Error('제목, 우선순위 및 내용을 확인하세요.');
 const items=p.improvements||[];
 if(item.source&&items.some(x=>x.source===item.source&&x.status!=='완료'))throw Error('이미 등록한 개선 항목입니다.');
 const record={id:globalThis.crypto.randomUUID(),title,description,priority,status:'할 일',evidence:'',source:item.source||'',createdAt:new Date().toISOString()};
 return {...p,improvements:[...items,record]};
}
export function updateImprovement(p,id,status,evidence){
 if(!['할 일','진행 중','완료'].includes(status))throw Error('올바른 상태를 선택하세요.');
 if(!(p.improvements||[]).some(x=>x.id===id))throw Error('개선 항목을 찾을 수 없습니다.');
 evidence=String(evidence||'').trim();
 if(evidence.length>4000||status==='완료'&&!evidence)throw Error('완료 시 실제 검증 근거를 기록하세요.');
 return {...p,improvements:p.improvements.map(x=>x.id===id?{...x,status,evidence}:x)};
}
export function reviewPrompt(scan){
 const facts=scan?{git:scan.git,tools:scan.detectedTools,testScriptDeclared:scan.testScriptDeclared,quality:scan.quality||null,trackedChanges:scan.trackedChanges}:null;
 return ['현재 작업 중인 로컬 프로젝트를 읽기 전용으로 진단해 줘.','다음 수집 결과는 선언과 파일 존재 여부이며 실제 실행 결과가 아니다. 확인되지 않은 사실을 추정하거나 점수화하지 마.','수집 요약: '+JSON.stringify(facts),'1. 구조와 실행 흐름, 테스트·빌드·CI의 실제 증거를 확인하되, 명령 실행은 별도 승인을 받아라.','2. 보안·유지보수·데이터 무결성·예외 처리 관점의 개선 후보와 우선순위, 근거, 완료 기준을 작성하라.','3. 소스 코드, 경로, 고객정보, 사용자정보, Git 주소, 환경변수 및 비밀은 결과에서 제외하라.','4. 검증되지 않은 항목은 미검증이라고 명시하라. 결과는 Workspace 개선사항과 검증 근거에 붙여 넣을 수 있는 한국어 요약으로 작성하라.'].join('\n');
}
