export const AX_CASES=[
 {title:'국내 공공부문 AI 실증·활용 사례집',publisher:'NIA',url:'https://www.nia.or.kr/site/nia_kor/ex/bbs/View.do?bcIdx=28925&cbIdx=27974',lesson:'업무 흐름의 병목과 적용 대상, 검증 방식을 비교하세요. 사례별 성과는 원문 확인이 필요합니다.'},
 {title:'영국 정부 Microsoft 365 Copilot 실험',publisher:'UK Government Digital Service · 2025',url:'https://www.gov.uk/government/publications/microsoft-365-copilot-experiment-cross-government-findings-report',lesson:'12개 기관, 약 2만 명이 참여한 실험으로 업무 시간·품질·사용자 만족도를 비교했습니다. 다른 조직에 동일 성과를 보장하지 않습니다.'}
];
export const AX_QUESTIONS=[
 ['repeat','반복적으로 발생하는 업무인가요?'],
 ['data','승인된 데이터 또는 합성 데이터로 검증 가능한가요?'],
 ['metric','전후의 시간·오류 등 지표를 측정할 수 있나요?'],
 ['rule','고정 규칙만으로 충분히 해결할 수 있나요?'],
 ['review','AI 결과를 사람이 검토하고 오류를 복구할 수 있나요?']
];
export function diagnoseAX(input){
 const answers=Object.fromEntries(AX_QUESTIONS.map(([k])=>[k,input[k]]));
 if(Object.values(answers).some(x=>!['yes','no','unknown'].includes(x)))throw Error('모든 질문에 답해주세요.');
 let result,reason;
 if(answers.data!=='yes'||answers.review!=='yes'){result='안전 조건 확인 우선';reason='사용 권한과 사람 검토·복구 절차를 확보하기 전에는 AI 실험을 시작하지 마세요.';}
 else if(answers.rule==='yes'){result='규칙 기반 자동화 우선';reason='단순 규칙으로 처리할 수 있는 부분은 AI 대신 기존 코드·스크립트부터 검증하세요.';}
 else if(answers.repeat==='yes'&&answers.metric==='yes'&&answers.rule==='no'){result='소규모 AX 실험 후보';reason='승인된 샘플로 기존 방식과 AI 지원 방식을 비교해 보세요.';}
 else{result='업무 분석 우선';reason='반복성, 현재 측정 기준과 규칙 기반 대안을 먼저 확인하세요.';}
 return {answers,result,reason};
}
export function measureAX(input){
 const keys=['cases','beforeMinutes','afterMinutes','beforeErrors','afterErrors','beforeCost','afterCost'];
 const m={};
 for(const k of keys){const raw=String(input[k]??'').trim(), optional=k.endsWith('Cost');if(!raw&&optional){m[k]=null;continue;}const n=Number(raw);if(!raw||!Number.isFinite(n)||n<0||n>1e12)throw Error('유효한 0 이상의 측정값을 입력하세요.');m[k]=n;}
 if(!Number.isInteger(m.cases)||m.cases<1||!Number.isInteger(m.beforeErrors)||!Number.isInteger(m.afterErrors)||m.beforeErrors>m.cases||m.afterErrors>m.cases||m.beforeMinutes<=0)throw Error('비교 건수와 오류 건수, 기존 소요 시간을 확인하세요.');
 if((m.beforeCost===null)!==(m.afterCost===null))throw Error('비용은 전후 모두 입력하거나 모두 비워주세요.');
 const evidence=String(input.evidence??'').trim();if(!evidence||evidence.length>1000)throw Error('비교 조건·근거를 1~1000자로 기록하세요.');
 return {...m,evidence};
}
const fmt=n=>Number(n.toFixed(2)).toLocaleString('ko-KR');
export function axMetrics(m){
 const delta=(m.beforeMinutes-m.afterMinutes)/m.beforeMinutes*100;
 const before=m.beforeMinutes/m.cases,after=m.afterMinutes/m.cases;
 const duration=before<1&&after<1?fmt(before*60)+' → '+fmt(after*60)+'초':fmt(before)+' → '+fmt(after)+'분';
 return [
 [delta<0?'시간 증가율':'시간 절감률',fmt(Math.abs(delta))+'%'],
 ['건당 시간',duration],
 ['오류율',fmt(m.beforeErrors/m.cases*100)+'% → '+fmt(m.afterErrors/m.cases*100)+'%'],
 ['비용 차이',m.beforeCost===null?'미측정':fmt(m.beforeCost-m.afterCost)+'원 (기존−변경)']
 ];
}
export function axDraft(p,i){
 if(!i.axMeasurement)throw Error('측정 근거를 먼저 기록하세요.');
 const m=measureAX(i.axMeasurement);
 return {project:p.id,title:i.title,problem:'기존 업무의 개선 가능성을 검증하기 위한 AX 실험',approach:i.description,result:['비교 건수: '+m.cases+'건',...axMetrics(m).map(([k,v])=>k+': '+v),'측정 근거: '+m.evidence,'자체 측정 결과이며 일반화할 수 없음. 공개 전 검토 필요.'].join('\n'),reviewed:false};
}
