import {AX_QUESTIONS,diagnoseAX,measureAX,axDraft} from './ax-evaluate.mjs?v=8';
import {initialState,newProject,progress,reviseMethod,portfolioMarkdown,uid,nextStepIndex,recordStep,phaseGuide} from './model.mjs?v=8';
import {configured,localStore,signIn} from './storage.mjs?v=9';
import {renderView,esc,field} from './views.mjs?v=10';
import {normalizeScan,findScanProject,appendScan} from './scan.mjs?v=8';
import {addImprovement,updateImprovement,latestProjectScan,qualitySuggestions,reviewPrompt} from './quality.mjs?v=8';
import {mergeBackup,prepareCloudTransfer,readCloudTransfer} from './transfer.mjs?v=10';
import {AX_RESOURCES,AX_EXAMPLES,axNoteId,axExperimentDescription} from './ax.mjs?v=8';
const $=id=>document.getElementById(id),root=$('content'),dialog=$('dialog'),form=$('editor');
const preference='seongsik-workspace-local-open';
const names={dashboard:'홈',projects:'프로젝트',ax:'AX 연구실',methodology:'방법론',library:'지식 보관함',review:'회고',portfolio:'포트폴리오 성과',more:'더보기'};
let state=null,store=null,view='dashboard',selected=null,saving=false,submitEditor=null,afterSave=null,noticeTimer=null;
const date=()=>new Date().toLocaleDateString('sv-SE');
const textVal=(d,k)=>String(d.get(k)||'').trim();
const requireText=(value)=>{if(!value)throw Error('필수 내용을 입력하세요.');return value;};
const replace=(list,item)=>list.some(x=>x.id===item.id)?list.map(x=>x.id===item.id?item:x):[...list,item];
const updateProject=(id,fn)=>({...state,projects:state.projects.map(p=>p.id===id?fn(p):p)});
function notice(message='',kind='info'){clearTimeout(noticeTimer);$('notice').textContent=message;$('notice').dataset.kind=kind;if(message&&kind!=='error')noticeTimer=setTimeout(()=>{$('notice').textContent='';},3500);}
function setControls(active){$('export').hidden=!active;$('logout').hidden=!active;$('mobile-nav').hidden=!active;for(const b of document.querySelectorAll('#navigation button,#mobile-nav button'))b.disabled=!active;document.body.classList.toggle('workspace-active',active);}
function storageLabels(cloud=false){$('storage-label').dataset.cloud=String(cloud);$('storage-label').textContent=cloud?'클라우드 저장':configured?'OTP 인증 필요':'이 기기에 저장';$('mobile-storage').textContent=cloud?'DB 저장':configured?'OTP':'로컬 저장';if(!cloud&&!configured)$('mobile-storage').title='이 기기의 브라우저에만 저장됩니다. 민감 자료 입력 금지.';}
function landing(){state=null;store=null;setControls(false);storageLabels();$('current-view').textContent='시작';root.innerHTML=`<section class="panel login ux-login"><div class="login-symbol">W</div><h1>내 작업 공간</h1><p class="muted">하나의 프로젝트부터 시작하고, 업무 경험을 나만의 기준으로 쌓아 가세요.</p>${configured?`<form id="login-form"><div class="field"><label for="f-code">인증 앱의 6자리 코드</label><input id="f-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required></div><button class="login-start">Workspace 열기 →</button></form><p class="small muted">등록된 OTP 앱의 코드를 입력하세요.</p><details class="login-info"><summary>이 기기의 기존 로컬 기록 이전</summary><p class="small muted">이전 기록이 있다면 이 기기에 그대로 남아 있습니다. 클라우드에 자동 업로드하지 않습니다.</p><button type="button" class="secondary full-button" id="local-backup-legacy">기존 로컬 기록 전체 백업</button><button type="button" class="secondary full-button" id="local-transfer-legacy">개인 기록 선택 이전 파일 만들기</button></details>`:`<div class="login-info"><strong>현재는 로컬 모드입니다.</strong><p class="small muted">이 기기의 브라우저에만 저장됩니다. OTP 클라우드 연결 전에는 다른 기기와 동기화되지 않으므로 민감한 자료를 입력하지 마세요.</p></div><button id="local-start" class="login-start">내 작업 공간 시작 →</button>`}</section>`;}
async function openStore(s,remember=false){const loaded=await s.get();if(loaded&&loaded.schema!==1)throw Error('지원하지 않는 데이터 형식입니다.');store=s;state=loaded||initialState();if(remember&&s===localStore){try{localStorage.setItem(preference,'1')}catch{}}setControls(true);storageLabels(s!==localStore);view='dashboard';selected=null;notice('');render(true);}
function navigationState(){const mobileView=['methodology','review','portfolio','more'].includes(view)?'more':view;for(const b of document.querySelectorAll('#navigation button,#mobile-nav button')){const target=b.closest('#mobile-nav')?mobileView:view;if(b.dataset.view===target)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}$('current-view').textContent=names[view]||'홈';}
function render(top=false){if(!state)return;navigationState();root.innerHTML=renderView(state,view,selected,store!==localStore);if(top)window.scrollTo(0,0);}
function navigate(next,id=null){view=next;selected=id;notice('');render(true);}
async function save(next){if(saving)return false;saving=true;try{await store.save(next);state=next;notice('저장했습니다.','success');render();return true;}catch(e){notice('저장 실패: '+e.message,'error');return false;}finally{saving=false;}}
function editor(title,fields,callback,{submit='저장',draft='',after=null}={}){
  $('editor-body').innerHTML=`<h2>${esc(title)}</h2>${fields}<p id="editor-error" class="editor-error" role="alert" hidden></p>`;submitEditor=callback;afterSave=after;
  form.querySelector('.actions').innerHTML=`<button type="button" id="cancel" class="secondary">취소</button>${draft?`<button type="submit" name="mode" value="draft" class="secondary">${esc(draft)}</button>`:''}<button type="submit" name="mode" value="complete">${esc(submit)}</button>`;
  dialog.showModal();
}
function projectOptions(id=''){return `<div class="field"><label for="f-project">연결할 프로젝트</label><select name="project" id="f-project"><option value="">공통</option>${state.projects.map(p=>`<option value="${esc(p.id)}" ${p.id===id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>`;}
function download(filename,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function backup(){if(state&&confirm('백업에는 모든 개인 기록이 포함됩니다. 안전한 위치에 보관하세요.'))download('workspace-backup-'+date()+'.json',JSON.stringify(state,null,2),'application/json');}
async function exit(){if(saving)return;try{await store?.logout();}catch{}try{localStorage.removeItem(preference)}catch{}landing();notice('작업 공간을 종료했습니다.');}
function phaseEditorRow(p={name:'',criterion:''}){return `<div class="phase-editor-row"><div class="row"><label>단계 이름</label><button type="button" data-action="remove-phase" class="danger">삭제</button></div><input name="phase-name" aria-label="단계 이름" value="${esc(p.name)}" required placeholder="예: 요구사항 정의"><label>완료 기준</label><textarea name="phase-criterion" aria-label="완료 기준" required placeholder="이 단계가 완료되려면 무엇을 확인해야 하나요?">${esc(p.criterion)}</textarea></div>`;}
function showScanImport(target){
 if(store!==localStore){notice('업무용 수집 파일은 로컬 모드에서만 가져올 수 있습니다. 클라우드 저장 정책은 별도로 설정하세요.','error');return;}
 let scan=null,imported=null,reading=false;
 editor('PC 프로젝트 가져오기',`<p class="muted form-help">PC에서 생성한 수집 JSON을 선택하세요. 파일의 허용된 요약 항목만 이 브라우저에 저장하며, 소스 코드와 Git 자격 증명은 가져오지 않습니다.</p><div class="field"><label for="scan-file">수집 JSON 파일</label><input type="file" id="scan-file" accept=".json,application/json" required></div><div id="scan-preview" aria-live="polite"></div><div class="field"><label for="scan-target">등록할 프로젝트</label><select id="scan-target" name="target"><option value="new">새 프로젝트 만들기</option>${state.projects.map(p=>`<option value="${esc(p.id)}" ${p.id===target?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div><label class="task"><input type="checkbox" name="approved" required>요약 정보가 개인 Workspace에 저장되어도 되는지 확인했습니다.</label>`,d=>{
 if(reading||!scan)throw Error('유효한 수집 JSON 파일을 선택하세요.');
 const matched=findScanProject(state,scan),chosen=textVal(d,'target');
 if(matched&&chosen!==matched.id)throw Error('이미 연결된 원본이므로 기존 프로젝트에만 갱신할 수 있습니다.');
 let p=state.projects.find(x=>x.id===chosen);
 if(!p&&chosen!=='new')throw Error('대상 프로젝트가 없습니다.');
 if(!p)p=newProject(state,scan.alias,'기존 프로젝트의 개발 현황과 개선 활동을 기록합니다.','검증 근거와 개선 이력을 지속적으로 관리한다.');
 p=appendScan(p,scan);imported=p;
 return {...state,projects:replace(state.projects,p)};
 },{submit:'검토한 정보 저장',after:()=>{if(imported)navigate('projects',imported.id);}});
 const input=$('scan-file'),preview=$('scan-preview'),select=$('scan-target');
 input.addEventListener('change',async()=>{scan=null;const f=input.files?.[0];if(!f){preview.textContent='';return;}reading=true;
 try{if(f.size>65536)throw Error('64KB 이하 수집 JSON만 허용합니다.');const parsed=normalizeScan(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));if(input.files?.[0]!==f)return;scan=parsed;const matched=findScanProject(state,scan);for(const option of select.options)option.disabled=Boolean(matched&&option.value!==matched.id);if(matched)select.value=matched.id;else select.value=target&&state.projects.some(p=>p.id===target)?target:'new';
 preview.innerHTML=`<div class="criterion"><strong>${esc(scan.alias)} · ${esc(scan.date)}</strong><p>${esc(scan.device||'기기 미표시')} / ${esc(scan.account||'계정 별칭 미표시')}</p><p>${esc(scan.detectedTools.join(', ')||'기술 구성 미확인')}</p><p>Git: ${scan.git?'확인':'미확인'} · 테스트 선언: ${scan.testScriptDeclared?'있음':'미확인'} · 실행 결과 미검증</p><p>${matched?'기존 연결 프로젝트에 변경 이력을 추가합니다.':'기존 프로젝트를 선택하면 기록을 유지하며 연결합니다.'}</p></div>`;
 }catch(e){if(input.files?.[0]===f){scan=null;preview.textContent=e.message;}}finally{if(input.files?.[0]===f)reading=false;}
 });
}
async function loadAxFeed(){
 const box=$('ax-feed-results');if(!box)return;box.textContent='공개 목록을 불러오는 중…';
 try{
 const r=await fetch('https://raw.githubusercontent.com/seongsik082/seongsik082.github.io/main/workspace/ax-feed.json',{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error();const feed=await r.json();const allowed=new Set(['openai.com','www.openai.com','github.blog','www.github.blog','blog.github.com']);
 const items=(Array.isArray(feed.items)?feed.items:[]).filter(i=>{try{const u=new URL(i.url);return u.protocol==='https:'&&allowed.has(u.hostname)&&(!u.port||u.port==='443')&&!u.username&&!u.password&&typeof i.title==='string';}catch{return false;}}).slice(0,20);
 if(!items.length){box.textContent='아직 수집된 목록이 없습니다. 공식 출처에서 최신 소식을 확인하세요.';return;}
 box.innerHTML=`<p class="muted small">수집 시각: ${esc(feed.updated||'미확인')}${feed.failed?.length?' · 일부 출처 수집 실패':''}</p>`+items.map(i=>`<div class="improvement-row"><small class="muted">${esc(i.publisher)} · ${esc(String(i.date).slice(0,10))}</small><p><a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.title)}</a></p></div>`).join('');
 }catch{box.textContent='공개 목록을 불러오지 못했습니다. 인터넷 연결 또는 수집 상태를 확인하세요.';}
}
function showAxDiagnosis(id){
 const p=state.projects.find(x=>x.id===id);if(!p)return;
 const questions=AX_QUESTIONS.map(([k,label])=>`<div class="field"><label for="ax-${k}">${esc(label)}</label><select id="ax-${k}" name="${k}" required><option value="">선택</option>${[['yes','예'],['no','아니요'],['unknown','모르겠음']].map(([v,t])=>`<option value="${v}" ${p.axDiagnosis?.answers?.[k]===v?'selected':''}>${t}</option>`).join('')}</select></div>`).join('');
 editor('AX 적용 가능성 진단',`<p class="muted">${esc(p.name)} · 직접 입력한 답변을 기준으로 규칙 기반 추천을 제공합니다. AI 자동 판정은 아닙니다.</p>`+questions,d=>updateProject(id,x=>({...x,axDiagnosis:{...diagnoseAX(Object.fromEntries(d)),date:date()}})),{submit:'진단 결과 저장'});
}
function findAxItem(id){for(const p of state.projects){const i=(p.improvements||[]).find(x=>x.id===id&&x.title.startsWith('AX · '));if(i)return {p,i};}return null;}
function showAxMeasure(id){
 const found=findAxItem(id);if(!found)return;const {p,i}=found,m=i.axMeasurement||{};
 const num=(k,label,req=true)=>field(k,label,m[k]??'','number',req).replace('type="number"','type="number" min="0" step="any"');
 editor('AX 전후 성과 기록',`<p class="muted">${esc(i.title)} · 동일한 비교 건수와 조건으로 측정하세요. 오류 건수는 오류가 발생한 작업 수를 뜻합니다.</p>`+num('cases','비교 작업 건수 (각 방식)')+num('beforeMinutes','기존 총 소요 시간 (분)')+num('afterMinutes','AI 적용 후 총 소요 시간 (분)')+num('beforeErrors','기존 오류 작업 수')+num('afterErrors','AI 적용 후 오류 작업 수')+num('beforeCost','기존 총 비용 (원, 선택)',false)+num('afterCost','AI 적용 후 총 비용 (원, 선택)',false)+field('evidence','측정 조건·근거',m.evidence||'','textarea',true,'비교 범위, 측정일, 검토 기준. 기밀이나 개인 정보는 제외하세요.'),d=>updateProject(p.id,x=>({...x,improvements:x.improvements.map(y=>y.id===id?{...y,axMeasurement:{...measureAX(Object.fromEntries(d)),date:date()}}:y)})),{submit:'측정 결과 저장'});
}
function showAxNote(id){
 const source=AX_RESOURCES.find(x=>x.id===id);if(!source)throw Error('자료를 찾을 수 없습니다.');const old=state.assets.find(a=>a.id===axNoteId(id));
 editor('AX 자료 메모',`<p class="muted">${esc(source.publisher)} · ${esc(source.title)}</p><p>${esc(source.apply)}</p>`+field('note','배운 점과 내 프로젝트에 적용할 아이디어',old?.body||'','textarea',true,'예: 업무 흐름에서 사람이 승인할 지점과 평가 기준을 설계한다.'),d=>({...state,assets:replace(state.assets,{id:axNoteId(id),kind:'AX 자료',title:source.title,body:requireText(textVal(d,'note'))})}));
}
function showAxExperiment(id){
 if(!state.projects.length){navigate('projects');notice('프로젝트를 먼저 만들고 AX 후보를 등록하세요.','error');return;}
 let targetId=null;
 const example=AX_EXAMPLES.find(x=>x.id===id),resource=AX_RESOURCES.find(x=>x.id===id);
 const select=`<div class="field"><label for="ax-project">적용할 프로젝트</label><select id="ax-project" name="project" required><option value="">프로젝트 선택</option>${state.projects.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div>`;
 editor('AX 실험 설계',`<p class="muted">AI 적용 전후의 효과를 비교할 수 있도록 기준선과 검증 목표를 정하세요. 회사 기밀이나 개인 식별 정보는 입력하지 마세요.</p>${resource?`<p class="criterion">참고: ${esc(resource.title)}</p>`:''}`+select+field('title','실험 제목',example?.title||'')+field('problem','현재 업무와 해결할 문제',example?.problem||'','textarea')+field('baseline','현재 기준선 (수치 또는 측정 계획)','','textarea',true,'예: 10개 작업의 평균 소요 시간 측정 예정')+field('method','AI 적용 방식과 기존 방식 비교',example?.method||'','textarea')+field('data','사용할 데이터와 접근 권한','','textarea',true,'예: 합성 데이터 및 승인된 샘플만 사용')+field('metric','성공 지표와 검증 기준',example?.metric||'','textarea')+field('safety','사람 승인과 실패 시 대응',example?.safety||'','textarea')+`<div class="field"><label for="ax-priority">우선순위</label><select id="ax-priority" name="priority"><option>보통</option><option>높음</option><option>낮음</option></select></div>`,d=>{
 const p=state.projects.find(x=>x.id===textVal(d,'project'));if(!p)throw Error('프로젝트를 선택하세요.');
 const description=axExperimentDescription({...Object.fromEntries(d),reference:resource?.title||example?.title||''});targetId=p.id;
 return updateProject(p.id,x=>addImprovement(x,{title:'AX · '+requireText(textVal(d,'title')),description,priority:textVal(d,'priority')}));
 },{submit:'프로젝트 개선 사항에 등록',after:()=>navigate('ax')});
}
function showImprovement(p,idea=null,existing=null){
 const priority=existing?.priority||idea?.priority||'보통';
 editor(existing?'개선 사항 업데이트':'개선 사항 등록',existing?`<p><strong>${esc(existing.title)}</strong></p><p class="muted">${esc(existing.description)}</p><div class="field"><label for="improvement-status">상태</label><select id="improvement-status" name="status">${['할 일','진행 중','완료'].map(x=>`<option ${x===existing.status?'selected':''}>${x}</option>`).join('')}</select></div>`+field('evidence','검증 근거 (완료 시 필수)',existing.evidence,'textarea',false,'실행 결과 또는 확인 근거') :field('title','개선 제목',idea?.title||'')+field('description','개선 방법 또는 완료 기준',idea?.action||'','textarea',false)+`<div class="field"><label for="improvement-priority">우선순위</label><select name="priority" id="improvement-priority">${['높음','보통','낮음'].map(x=>`<option ${x===priority?'selected':''}>${x}</option>`).join('')}</select></div>`,d=>updateProject(p.id,x=>existing?updateImprovement(x,existing.id,textVal(d,'status'),textVal(d,'evidence')):addImprovement(x,{title:textVal(d,'title'),description:textVal(d,'description'),priority:textVal(d,'priority'),source:idea?.key||''})));
}
function showReviewPrompt(p){
 const prompt=reviewPrompt(latestProjectScan(p));
 editor('AI 검토 요청',`<p class="muted">자동 분석 API를 호출하지 않습니다. 이 프롬프트를 현재 프로젝트를 읽을 수 있는 승인된 AI 도구에 전달하세요. 회사 코드와 비밀 정보는 반출하지 마세요.</p><div class="field"><label for="review-prompt">검토 요청 프롬프트</label><textarea id="review-prompt" rows="12" readonly>${esc(prompt)}</textarea></div><button type="button" class="secondary full-button" data-action="copy-review-prompt">프롬프트 복사</button>`,()=>null,{submit:'닫기'});
}
function showCloudExport(source=state){
 if(!source||source.schema!==1||(!source.projects.length&&!source.assets.length)){notice('이전할 기록이 없습니다.','error');return;}
 let transfer=null;
 editor('클라우드 이전용 파일 만들기',`<p class="muted">반출 권한이 있는 개인 프로젝트와 지식만 선택하세요. PC 수집 이력은 제외합니다. 선택한 프로젝트의 목표, 단계 기록, 방법론, 개선 사항, 회고 및 성과와 선택한 지식 본문이 포함되므로 반드시 파일 내용을 검토하세요. 이 동작은 업로드하지 않습니다.</p><h3>프로젝트</h3>${source.projects.map(p=>`<label class="task"><input type="checkbox" name="projects" value="${esc(p.id)}">${esc(p.name)}</label>`).join('')||'<p class="muted">프로젝트 없음</p>'}<h3>지식 보관함</h3>${source.assets.map(a=>`<label class="task"><input type="checkbox" name="assets" value="${esc(a.id)}">${esc(a.title)} · ${esc(a.kind)}</label>`).join('')||'<p class="muted">지식 없음</p>'}<label class="task"><input type="checkbox" required>반출 권한이 있는 개인 기록만 선택했습니다.</label>`,d=>{transfer=prepareCloudTransfer(source,d.getAll('projects'),d.getAll('assets'));download('workspace-cloud-transfer-'+date()+'.json',JSON.stringify(transfer,null,2),'application/json');return null;},{submit:'이전용 JSON 내려받기'});
}
function showRestore(){
 const cloud=store!==localStore;
 let result=null,reading=false;
 editor(cloud?'검토한 클라우드 이전 파일 가져오기':'백업 병합 가져오기',`<p class="muted">${cloud?'개인 기록만 포함한 이전 전용 JSON을 선택하세요. 검토 후 저장하면 인증된 DB에 전송됩니다. ':''}기존 기록은 덮어쓰지 않습니다. 동일 ID의 다른 내용, 방법론 버전 또는 수집 원본 충돌이 있으면 전체 병합을 중단합니다.</p><div class="field"><label for="backup-file">Workspace 백업 JSON</label><input type="file" id="backup-file" accept=".json,application/json" required></div><div id="backup-preview" aria-live="polite"></div><label class="task"><input type="checkbox" name="approved" required>${cloud?'선택 파일 전체의 내용을 검토했으며 클라우드 저장 권한이 있습니다.':'이 브라우저에만 저장되는 백업인지 확인했습니다.'}</label>`,()=>{if(reading||!result)throw Error('검증된 백업을 먼저 선택하세요.');if(result.conflicts.length)throw Error('충돌이 있어 저장할 수 없습니다. 기존 기록은 변경되지 않았습니다.');if(!Object.values(result.added).some(Boolean))throw Error('모두 등록된 기록입니다. 추가할 내용이 없습니다.');return result.state;},{submit:'검토 후 병합',after:()=>navigate('dashboard')});
 const input=$('backup-file'),preview=$('backup-preview');input.addEventListener('change',async()=>{result=null;const f=input.files?.[0];if(!f){preview.textContent='';return;}reading=true;try{if(f.size>1048576)throw Error('1MB 이하 백업만 가져올 수 있습니다.');const raw=JSON.parse((await f.text()).replace(/^\uFEFF/,''));const incoming=cloud?readCloudTransfer(raw):raw;const r=mergeBackup(state,incoming);if(input.files?.[0]!==f)return;result=r;preview.textContent=r.conflicts.length?'충돌 '+r.conflicts.length+'건 · '+r.conflicts.slice(0,3).join(', ')+' · 병합하지 않습니다.':'추가할 프로젝트 '+r.added.projects+'개, 지식 '+r.added.assets+'개, 회고 '+r.added.reviews+'개, 방법론 '+r.added.methods+'개, 성과 '+r.added.publications+'개';
 if(!r.conflicts.length){
  const list=document.createElement('ul');
  for(const p of incoming.projects){
   const li=document.createElement('li');
   li.textContent=p.name+' · '+(state.projects.some(x=>x.id===p.id)?'기존 유지':'추가 · 개선 항목 '+(p.improvements||[]).length+'개');
   list.append(li);
  }
  preview.append(list);
 }}catch(e){if(input.files?.[0]===f)preview.textContent=e.message;}finally{if(input.files?.[0]===f)reading=false;}});
}
function showProjectEditor(p){let created=null;editor(p?'프로젝트 수정':'새 프로젝트',`<p class="muted form-help">${p?'목표와 성공 기준을 변경할 수 있습니다.':'이름과 목표만 정하면 현재 방법론의 '+state.methods.at(-1).phases.length+'단계가 자동 생성됩니다.'}</p>`+field('name','프로젝트 이름',p?.name||'','text',true,'예: 개인 포트폴리오 개선')+field('description','어떤 문제를 해결할 건가요?',p?.description||'','textarea',true,'예: 방문자가 내 프로젝트 성과를 쉽게 이해하도록 개선')+field('success','완료하면 어떤 상태가 되어야 하나요? (선택)',p?.successCriteria||'','textarea',false,'예: 모바일에서 핵심 사례를 확인하고 문의할 수 있다'),d=>{const name=requireText(textVal(d,'name')),description=requireText(textVal(d,'description')),successCriteria=textVal(d,'success');if(p)return updateProject(p.id,x=>({...x,name,description,successCriteria}));created=newProject(state,name,description,successCriteria);return {...state,projects:[...state.projects,created]};},{submit:p?'수정 저장':'프로젝트 시작',after:()=>{if(created)navigate('projects',created.id);}});}
function showStep(p,index){const s=p.steps[index];if(!s)throw Error('단계를 찾을 수 없습니다.');const isCurrent=nextStepIndex(p)===index,canFinish=isCurrent||s.done,guide=phaseGuide(s.name);editor(s.name,`<div class="form-step"><span>단계 ${index+1} / ${p.steps.length}</span><strong>${esc(guide[0])}</strong><p>${esc(guide[1])}</p></div><div class="criterion"><strong>완료 기준</strong><p>${esc(s.criterion)}</p></div>${!canFinish?'<p class="muted small">이전 단계가 끝나면 완료할 수 있습니다. 지금은 초안만 작성하세요.</p>':''}`+field('evidence','작업한 내용 또는 확인 근거',s.evidence,'textarea',false,'간단한 내용, 결과, 산출물 링크 등을 작성'),(d,mode)=>updateProject(p.id,x=>recordStep(x,index,textVal(d,'evidence'),canFinish&&mode==='complete')),{submit:s.done?'수정 저장':canFinish?'완료하고 다음 단계':'초안 저장',draft:canFinish?(s.done?'다시 진행':'임시 저장'):'',after:()=>render(true)});}
function showReview(r,project=''){editor(r?'회고 수정':'프로젝트 회고',`<p class="muted form-help">잘된 점과 부족한 점을 한 가지씩 남겨도 충분합니다.</p>`+projectOptions(r?.project||project)+field('title','회고 제목',r?.title||'','text',true,'예: 요구사항 정의 과정 회고')+field('lesson','무엇을 배웠나요?',r?.lesson||'','textarea',true,'잘된 점, 실수, 발견한 내용')+field('improvement','다음에는 어떻게 개선할 건가요?',r?.improvement||'','textarea',true,'예: 구현 전에 예외 상황 3개를 확인한다'),d=>({...state,reviews:replace(state.reviews,{id:r?.id||uid(),project:textVal(d,'project'),title:requireText(textVal(d,'title')),lesson:requireText(textVal(d,'lesson')),improvement:requireText(textVal(d,'improvement')),date:date()})}),{after:()=>navigate('review')});}
function showPublication(r,project=''){editor(r?'성과 초안 수정':'포트폴리오 성과',projectOptions(r?.project||project)+field('title','성과 제목',r?.title||'')+field('problem','해결할 문제',r?.problem||'','textarea')+field('approach','어떻게 해결했나요?',r?.approach||'','textarea')+field('result','검증된 결과',r?.result||'','textarea'),d=>({...state,publications:replace(state.publications,{id:r?.id||uid(),project:textVal(d,'project'),title:requireText(textVal(d,'title')),problem:requireText(textVal(d,'problem')),approach:requireText(textVal(d,'approach')),result:requireText(textVal(d,'result')),reviewed:false})}),{after:()=>navigate('portfolio')});}
async function action(a,id){const p=state.projects.find(x=>x.id===id),current=state.projects.find(x=>x.id===selected);
 if(a==='open'){navigate('projects',id);return;}if(a==='back'){navigate('projects');return;}
 if(a==='ax-feed'){await loadAxFeed();return;}
 if(a==='ax-diagnosis'){showAxDiagnosis(id);return;}
 if(a==='ax-measure'){showAxMeasure(id);return;}
 if(a==='ax-draft'){const f=findAxItem(id);if(f)showPublication(state.publications.find(x=>x.id==='ax-draft-'+id)||{...axDraft(f.p,f.i),id:'ax-draft-'+id},f.p.id);return;}
 if(a==='ax-note'){showAxNote(id);return;}
 if(a==='ax-experiment'){showAxExperiment(id);return;}
 if(a==='cloud-export'){showCloudExport();return;}
 if(a==='restore'){showRestore();return;}
 if(a==='new-improvement'){if(p)showImprovement(p);return;}
 if(a==='suggest-improvement'){if(current){const idea=qualitySuggestions(latestProjectScan(current)).find(x=>x.key===id);if(idea)showImprovement(current,idea);}return;}
 if(a==='update-improvement'){if(current){const item=(current.improvements||[]).find(x=>x.id===id);if(item)showImprovement(current,null,item);}return;}
 if(a==='review-prompt'){if(p)showReviewPrompt(p);return;}
 if(a==='copy-review-prompt'){try{await navigator.clipboard.writeText($('review-prompt').value);notice('프롬프트를 복사했습니다.');}catch{$('review-prompt').select();notice('텍스트를 선택했습니다. 직접 복사하세요.');}return;}
 if(a==='import-scan'){showScanImport(id||selected);return;}
 if(a==='new-project'||a==='edit-project'){showProjectEditor(p);return;}
 if(a==='guided-step'){showStep(current,Number(id));return;}
 if(a==='decision'){editor('의사결정 기록',field('title','의사결정 주제','','text',true,'예: 저장 방식 선택')+field('body','대안·선택 이유·결과','','textarea',true,'어떤 선택지를 비교했고 왜 결정했나요?'),d=>updateProject(id,x=>({...x,notes:[...x.notes,{id:uid(),title:requireText(textVal(d,'title')),body:requireText(textVal(d,'body')),date:date()}]})));return;}
 if(a==='delete-project'){if(state.reviews.some(r=>r.project===id)||state.publications.some(r=>r.project===id)){notice('연결된 회고나 성과를 먼저 다른 프로젝트로 변경하세요.','error');return;}if(confirm('프로젝트와 내부 기록을 삭제할까요?'))if(await save({...state,projects:state.projects.filter(x=>x.id!==id)}))navigate('projects');return;}
 if(a==='method'){const m=state.methods.at(-1),r=state.reviews.find(x=>x.id===id);editor('방법론 새 버전',`<p class="muted form-help">완료 기준을 편집하고 새 버전을 만들면 다음 프로젝트에 적용됩니다.</p>${r?`<p class="criterion">회고 개선 계획: ${esc(r.improvement)}</p>`:''}<div id="phase-rows">${m.phases.map(phaseEditorRow).join('')}</div><button type="button" class="secondary full-button" data-action="add-phase">+ 단계 추가</button>`,d=>{const ns=d.getAll('phase-name'),cs=d.getAll('phase-criterion');return reviseMethod(state,ns.map((n,i)=>({name:String(n),criterion:String(cs[i]||'')})));},{submit:'새 버전 만들기',after:()=>navigate('methodology')});return;}
 if(a==='method-view'){const m=state.methods.find(x=>x.id===id);editor('방법론 v'+m.version+'.0',m.phases.map((p,i)=>`<div class="method-row"><span class="step-index">${i+1}</span><div><strong>${esc(p.name)}</strong><p>${esc(p.criterion)}</p></div></div>`).join(''),()=>null,{submit:'닫기'});return;}
 if(a==='asset'){const r=state.assets.find(x=>x.id===id);editor(r?'지식 수정':'재사용할 지식 기록',`<div class="field"><label for="f-kind">무엇을 기록하나요?</label><select id="f-kind" name="kind">${['지식','템플릿','AI 프롬프트','AX 자료'].map(k=>`<option ${r?.kind===k?'selected':''}>${k}</option>`).join('')}</select></div>`+field('title','제목',r?.title||'')+field('body','내용',r?.body||'','textarea'),d=>({...state,assets:replace(state.assets,{id:r?.id||uid(),kind:textVal(d,'kind'),title:requireText(textVal(d,'title')),body:requireText(textVal(d,'body'))})}));return;}
 if(a==='review'||a==='review-project'){showReview(a==='review'?state.reviews.find(x=>x.id===id):null,a==='review-project'?id:'');return;}
 if(a==='publication'||a==='publication-project'){showPublication(a==='publication'?state.publications.find(x=>x.id===id):null,a==='publication-project'?id:'');return;}
 if(a==='publication-export'){const r=state.publications.find(x=>x.id===id);if(!r.reviewed){editor('공개 전 확인','<p>프로젝트 이름과 본문에서 회사 기밀, 개인정보를 제거하고 결과의 근거를 확인하세요.</p><label class="task"><input name="ok" type="checkbox" required>공개 가능한 내용임을 확인했습니다.</label>',()=>({...state,publications:replace(state.publications,{...r,reviewed:true})}),{submit:'검토 완료'});}else download('portfolio-'+r.id+'.md',portfolioMarkdown(r,state.projects.find(p=>p.id===r.project)),'text/markdown;charset=utf-8');return;}
 if(a==='delete-asset'||a==='delete-publication'){const collection=a==='delete-asset'?'assets':'publications';if(confirm('이 기록을 삭제할까요?'))await save({...state,[collection]:state[collection].filter(x=>x.id!==id)});return;}
 if(a==='backup'){backup();return;}if(a==='install-help'){if(!$('install').hidden)$('install').click();else alert('설치된 앱에서는 홈 화면 아이콘을 이용해 Workspace를 열 수 있습니다.');return;}if(a==='exit'){await exit();return;}
}
document.addEventListener('input',e=>{
 if(e.target.id!=='project-query')return;
 const query=e.target.value.trim().toLowerCase();
 let count=0;
 for(const card of document.querySelectorAll('.project-grid .project-card')){
  const match=['h3','.project-desc'].some(s=>card.querySelector(s).textContent.toLowerCase().includes(query));
  card.style.display=match?'':'none';
  if(match)count++;
 }
 $('project-count').textContent=count?count+'개 표시':'검색 결과가 없습니다. 다른 이름이나 목표를 입력하세요.';
});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.id==='cancel'){dialog.close();return;}if(b.id==='local-backup-legacy'||b.id==='local-transfer-legacy'){try{const legacy=await localStore.get();if(!legacy){notice('이 기기에 기존 로컬 기록이 없습니다.');return;}if(legacy.schema!==1)throw Error('지원하지 않는 기존 데이터입니다.');if(b.id==='local-transfer-legacy')showCloudExport(legacy);else if(confirm('기존 로컬 기록 전체를 이 기기에만 내려받습니다. 안전한 위치에 보관하세요.'))download('workspace-local-backup-'+date()+'.json',JSON.stringify(legacy,null,2),'application/json');}catch(err){notice(err.message,'error')}return;}if(b.id==='local-start'){try{await openStore(localStore,true)}catch(err){notice(err.message,'error')}return;}if(b.dataset.action==='add-phase'){$('phase-rows').insertAdjacentHTML('beforeend',phaseEditorRow());return;}if(b.dataset.action==='remove-phase'){if($('phase-rows').children.length>1)b.closest('.phase-editor-row').remove();return;}if(!state)return;if(b.dataset.view){navigate(b.dataset.view);return;}if(b.dataset.action){try{await action(b.dataset.action,b.dataset.id)}catch(err){notice(err.message,'error')}}});
document.addEventListener('submit',async e=>{if(e.target.id!=='login-form')return;e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const data=new FormData(e.target);await openStore(await signIn(data.get('code')));}catch(err){notice('인증 실패: '+err.message,'error');b.disabled=false;}});
form.addEventListener('submit',async e=>{e.preventDefault();if(!submitEditor||saving)return;const error=$('editor-error');error.hidden=true;try{const next=submitEditor(new FormData(form),e.submitter?.value||'complete');if(next===null){dialog.close();return;}if(await save(next)){dialog.close();afterSave?.();}else{error.textContent=$('notice').textContent;error.hidden=false;}}catch(err){error.textContent=err.message;error.hidden=false;}});
$('logout').onclick=exit;$('export').onclick=backup;
landing();if(!configured){try{if(localStorage.getItem(preference)==='1')openStore(localStore).catch(err=>notice(err.message,'error'));}catch{}}
