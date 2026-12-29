import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnoseAX,measureAX,axMetrics,axDraft} from '../workspace/ax-evaluate.mjs';
const base={repeat:'yes',data:'yes',metric:'yes',rule:'no',review:'yes'};
test('AX diagnosis prioritizes data and human review, then rules',()=>{assert.equal(diagnoseAX(base).result,'소규모 AX 실험 후보');assert.equal(diagnoseAX({...base,data:'unknown',rule:'yes'}).result,'안전 조건 확인 우선');assert.equal(diagnoseAX({...base,rule:'yes'}).result,'규칙 기반 자동화 우선');assert.throws(()=>diagnoseAX({}));});
const data={cases:'10',beforeMinutes:'100',afterMinutes:'50',beforeErrors:'2',afterErrors:'1',beforeCost:'',afterCost:'',evidence:'같은 작업 10건'};
test('AX comparison validates matched counts and optional cost',()=>{const m=measureAX(data);assert.equal(axMetrics(m)[0][1],'50%');assert.equal(axMetrics(m)[2][1],'20% → 10%');assert.equal(axMetrics(m)[3][1],'미측정');assert.throws(()=>measureAX({...data,beforeMinutes:'0'}));assert.throws(()=>measureAX({...data,afterErrors:'11'}));assert.throws(()=>measureAX({...data,afterCost:'0'}));assert.throws(()=>measureAX({...data,evidence:''}));});
test('AX portfolio draft never auto-publishes and keeps evidence',()=>{const p={id:'p'},i={title:'AX · test',description:'test',axMeasurement:measureAX(data)};const draft=axDraft(p,i);assert.equal(draft.reviewed,false);assert.match(draft.result,/50%/);assert.match(draft.result,/같은 작업 10건/);assert.throws(()=>axDraft(p,{}));});
