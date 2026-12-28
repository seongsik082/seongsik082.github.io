export const phases = [
 ['문제 정의','문제·목표·성공 기준을 정의한다.'],['현황 분석','사실, 가정, 제약 및 AS-IS를 구분한다.'],['요구사항 정의','범위·우선순위·예외 상황을 확인한다.'],['해결 방안 설계','대안 비교와 선택 근거를 기록한다.'],['실행 및 구현','작업 계획과 구현 결과를 확인한다.'],['검증','정상·예외·실패 시나리오를 확인한다.'],['운영 및 개선','운영 기준과 후속 개선을 정리한다.'],['회고 및 자산화','성과와 재사용 가능한 지식을 정리한다.']
];
export const uid = () => globalThis.crypto.randomUUID();
export function initialState(){return {schema:1,projects:[],methods:[{id:'v1',version:1,createdAt:'',phases:phases.map(([name,criterion])=>({name,criterion}))}],assets:[],reviews:[],publications:[]};}
export function newProject(state,name,description){const method=state.methods.at(-1);return {id:uid(),name:name.trim(),description:description.trim(),createdAt:new Date().toISOString(),methodVersion:method.version,steps:method.phases.map(p=>({...p,done:false,evidence:''})),notes:[]};}
export const progress=p=>p.steps.length?Math.round(100*p.steps.filter(x=>x.done).length/p.steps.length):0;
export function reviseMethod(state,items){const cleaned=items.map(x=>({name:x.name.trim(),criterion:x.criterion.trim()}));if(!cleaned.length||cleaned.some(x=>!x.name||!x.criterion))throw Error('모든 단계에 이름과 완료 기준을 입력하세요.');return {...state,methods:[...state.methods,{id:uid(),version:state.methods.at(-1).version+1,createdAt:new Date().toISOString(),phases:cleaned}]};}
export const projectName=(state,id)=>state.projects.find(p=>p.id===id)?.name||'공통';
export function portfolioMarkdown(item,project){return `# ${item.title}\n\n## 프로젝트\n${project?.name||'공통'}\n\n## 문제\n${item.problem}\n\n## 접근\n${item.approach}\n\n## 결과\n${item.result}\n`;}
