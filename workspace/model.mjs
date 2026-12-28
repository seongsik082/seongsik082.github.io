export const phases = [
 ['문제 정의','문제·목표·성공 기준을 정의한다.'],['현황 분석','사실, 가정, 제약 및 AS-IS를 구분한다.'],['요구사항 정의','범위·우선순위·예외 상황을 확인한다.'],['해결 방안 설계','대안 비교와 선택 근거를 기록한다.'],['실행 및 구현','작업 계획과 구현 결과를 확인한다.'],['검증','정상·예외·실패 시나리오를 확인한다.'],['운영 및 개선','운영 기준과 후속 개선을 정리한다.'],['회고 및 자산화','성과와 재사용 가능한 지식을 정리한다.']
];
export const uid = () => globalThis.crypto.randomUUID();
export function initialState(){return {schema:1,projects:[],methods:[{id:'v1',version:1,createdAt:'',phases:phases.map(([name,criterion])=>({name,criterion}))}],assets:[],reviews:[],publications:[]};}
export function newProject(state,name,description,successCriteria=''){const method=state.methods.at(-1);return {id:uid(),name:name.trim(),description:description.trim(),successCriteria:successCriteria.trim(),createdAt:new Date().toISOString(),methodVersion:method.version,steps:method.phases.map(p=>({...p,done:false,evidence:''})),notes:[]};}
export const progress=p=>p.steps.length?Math.round(100*p.steps.filter(x=>x.done).length/p.steps.length):0;
export const nextStepIndex=p=>p.steps.findIndex(s=>!s.done);
export function recordStep(project,index,evidence,done){if(!Number.isInteger(index)||!project.steps[index])throw Error('단계를 찾을 수 없습니다.');const text=String(evidence||'').trim();if(done&&!text)throw Error('완료한 내용이나 확인 근거를 입력하세요.');return {...project,steps:project.steps.map((s,i)=>i===index?{...s,evidence:text,done:Boolean(done)}:s)};}
export function phaseGuide(name){const guides={
  '문제 정의':['누가 겪는 어떤 문제를 해결하나요?','사용자, 문제 상황, 해결 목표, 성공 기준을 간단하게 기록하세요.'],
  '현황 분석':['현재는 어떻게 업무가 진행되고 있나요?','현재 흐름, 확인된 사실, 제약 사항, 추가 확인할 가정을 적으세요.'],
  '요구사항 정의':['필요한 기능과 범위는 무엇인가요?','필수 기능, 제외 범위, 우선순위, 예외 상황을 정리하세요.'],
  '해결 방안 설계':['어떻게 해결하고, 왜 그 방법을 선택했나요?','대안, 선택 이유, 화면 또는 구조 설계, 위험 요소를 기록하세요.'],
  '실행 및 구현':['무엇을 구현했고 어디까지 동작하나요?','작업 결과, 관련 링크, 남은 작업을 기록하세요.'],
  '검증':['목표와 요구사항이 실제로 충족되었나요?','테스트 방법, 정상·예외·실패 결과, 확인 근거를 기록하세요.'],
  '운영 및 개선':['운영에 문제가 없도록 무엇을 확인했나요?','배포 결과, 모니터링 기준과 후속 조치를 기록하세요.'],
  '회고 및 자산화':['다음 프로젝트에 무엇을 재사용할 수 있나요?','잘한 점, 개선할 점, 재사용할 기준이나 지식을 정리하세요.']};return guides[name]||['이 단계에서 확인한 것은 무엇인가요?','완료 기준을 충족한 결과나 산출물 링크를 기록하세요.'];}
export function reviseMethod(state,items){const cleaned=items.map(x=>({name:x.name.trim(),criterion:x.criterion.trim()}));if(!cleaned.length||cleaned.some(x=>!x.name||!x.criterion))throw Error('모든 단계에 이름과 완료 기준을 입력하세요.');return {...state,methods:[...state.methods,{id:uid(),version:state.methods.at(-1).version+1,createdAt:new Date().toISOString(),phases:cleaned}]};}
export const projectName=(state,id)=>state.projects.find(p=>p.id===id)?.name||'공통';
export function portfolioMarkdown(item,project){return `# ${item.title}\n\n## 프로젝트\n${project?.name||'공통'}\n\n## 문제\n${item.problem}\n\n## 접근\n${item.approach}\n\n## 결과\n${item.result}\n`;}
