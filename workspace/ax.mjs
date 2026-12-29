export const AX_REVIEWED='2026-12-29';
export const AX_RESOURCES=[
 {id:'nia-guide',category:'전략·사례',publisher:'NIA',title:'공공부문 AI 도입·활용 가이드',date:'2026.06',url:'https://www.nia.or.kr/site/nia_kor/ex/bbs/View.do?bcIdx=29526&cbIdx=37989&parentSeq=29526',summary:'공공 서비스의 수요 분석부터 예산, 구현, 운영까지의 도입 절차를 살펴볼 수 있는 한국어 자료.',apply:'공공 SaaS에서 AI 기능을 제안할 때 도입 필요성, 운영 책임, 비용 항목을 정리한다.'},
 {id:'nia-cases',category:'전략·사례',publisher:'NIA',title:'공공부문 AI 도입 활용 사례집',date:'2025.12',url:'https://www.nia.or.kr/site/nia_kor/ex/bbs/View.do?bcIdx=28925&cbIdx=27974',summary:'공공기관의 AI 도입과 데이터 기반 행정 사례를 확인할 수 있는 자료.',apply:'사례를 기능 목록이 아닌 문제, 업무 흐름, 측정 결과의 형태로 비교한다.'},
 {id:'stanford-index',category:'전략·사례',publisher:'Stanford HAI',title:'2026 AI Index · Economy',date:'2026',url:'https://hai.stanford.edu/ai-index/2026-ai-index-report/economy',summary:'AI 활용 확산, 노동시장과 생산성 관련 연구를 정리한 보고서.',apply:'도입 사례와 생산성 연구를 참고하되 자신의 프로젝트에서 별도 기준선을 측정한다.'},
 {id:'ms-adoption',category:'전략·사례',publisher:'Microsoft Learn',title:'AI Adoption 전략',date:'상시 업데이트',url:'https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ai/strategy',summary:'비즈니스 목표에 맞춰 AI 활용 형태와 도입 전략을 선택하는 안내.',apply:'AI 도입 자체가 아닌 사용자 문제와 실질적인 성과를 먼저 정의한다.'},
 {id:'anthropic-agents',category:'설계·개발',publisher:'Anthropic',title:'Building effective AI agents',date:'2024.12',url:'https://www.anthropic.com/research/building-effective-agents',summary:'고정된 워크플로우와 자율 에이전트를 구분하고 필요한 복잡도를 선택하는 설계 참고 자료.',apply:'단순한 규칙과 단계별 AI 처리부터 시도하고, 사람 승인과 검증 단계를 설계한다.'},
 {id:'openai-evals',category:'검증·운영',publisher:'OpenAI',title:'Evaluation best practices',date:'상시 업데이트',url:'https://developers.openai.com/api/docs/guides/evaluation-best-practices',summary:'생성형 AI의 출력 변동성을 고려한 평가 설계와 실제 성능 점검 안내.',apply:'실제 작업과 유사한 평가 사례를 만들고 정확성, 실패율, 비용, 지연 시간을 비교한다.'},
 {id:'nist-rmf',category:'보안·거버넌스',publisher:'NIST',title:'AI RMF · Generative AI Profile',date:'2024',url:'https://nvlpubs.nist.gov/nistpubs/AI/NIST.AI.600-1.pdf',summary:'생성형 AI의 위험과 관리 활동을 정리한 AI 위험관리 프레임워크 보완 자료.',apply:'개인정보, 검증 책임, 오작동 대응과 운영 중 위험 추적 기준을 정한다.'},
 {id:'owasp',category:'보안·거버넌스',publisher:'OWASP',title:'GenAI LLM Top 10',date:'2026.08 릴리스',url:'https://github.com/GenAI-Security-Project/GenAI-LLM-Top10',summary:'LLM 애플리케이션에서 중요한 보안 위험을 식별하는 공식 프로젝트 자료.',apply:'입력과 출력의 신뢰 경계, 도구 권한, 정보 노출, 승인 절차를 검토한다.'}
];
export const AX_STAGES=[
 ['업무 파악','반복 작업, 지연, 오류, 사용자 불편을 기록한다.'],
 ['전환 후보 선정','규칙 기반 자동화와 AI 보조·에이전트를 비교한다.'],
 ['작게 실험','승인된 데이터로 제한된 범위에서 시제품과 평가 세트를 만든다.'],
 ['검증·운영','기존 기준 대비 시간, 오류, 비용과 실패 대응을 측정한다.']
];
export const AX_EXAMPLES=[
 {id:'docs',title:'문서 초안 및 검토 보조',problem:'반복 문서 작성·누락 점검에 시간이 걸린다.',method:'정형 템플릿 + AI 초안 + 필수 항목 규칙 검사',metric:'건당 소요 시간, 필수 항목 누락률, 사람 수정 횟수',safety:'승인된 예시 또는 합성 데이터; 제출 전 사람이 확인'},
 {id:'qa',title:'테스트 시나리오 생성',problem:'예외 시나리오와 회귀 테스트 누락을 찾기 어렵다.',method:'요구사항 요약 + AI 테스트 후보 생성 + 개발자 검토',metric:'검토 시간, 유효 테스트 비율, 발견된 누락',safety:'허용된 코드만 로컬 분석; 테스트 실행과 수정은 별도 승인'},
 {id:'knowledge',title:'업무 지식 검색',problem:'업무 정책과 기존 의사결정 근거를 찾기 어렵다.',method:'허용된 문서 검색 + 근거 링크를 포함한 답변(RAG)',metric:'검색 시간, 근거 정확도, 답변 불가 처리율',safety:'접근 권한별 검색 범위 제한; 근거 없으면 답변 보류'}
];
export const AX_CATEGORIES=[...new Set(AX_RESOURCES.map(r=>r.category))];
export function axNoteId(id){return 'ax-note-'+id;}
export function axExperimentDescription(fields){
 const keys=[['problem','현재 업무·문제'],['baseline','기준선(측정 방법/현재 수치)'],['method','전환 방식과 대안'],['data','사용 데이터·권한'],['metric','성공 지표와 검증 기준'],['safety','사람 승인·실패 대응']];
 const parts=keys.map(([key,label])=>{const value=String(fields[key]||'').trim();if(!value||value.length>550)throw Error(label+'을 1~550자로 입력하세요.');return label+': '+value;});
 if(fields.reference)parts.push('참고 자료: '+String(fields.reference).slice(0,180));
 return parts.join('\n');
}
