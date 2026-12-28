import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,newProject,recordStep} from '../workspace/model.mjs';
import {renderView} from '../workspace/views.mjs';
test('empty home guides first project and avoids placeholder data',()=>{const state=initialState(),html=renderView(state,'dashboard',null,false);assert.match(html,/첫 프로젝트 만들기/);assert.match(html,/이렇게 사용하세요/);assert.match(html,/8단계/);assert.doesNotMatch(html,/NaN/);});
test('project page shows current stage and success criterion, escapes values',()=>{const state=initialState();let p=newProject(state,'<unsafe>','Goal','Verified');state.projects=[p];let html=renderView(state,'projects',p.id,false);assert.match(html,/현재 단계/);assert.match(html,/Verified/);assert.match(html,/&lt;unsafe&gt;/);assert.doesNotMatch(html,/<unsafe>/);p=recordStep(p,0,'Done',true);state.projects=[p];html=renderView(state,'projects',p.id,false);assert.match(html,/현황 분석/);assert.match(html,/1\/8 단계 완료/);});
test('finished project suggests retrospective and portfolio',()=>{const state=initialState();let p=newProject(state,'Test','Goal');p.steps.forEach((_,i)=>p=recordStep(p,i,'Verified',true));state.projects=[p];const html=renderView(state,'projects',p.id,false);assert.match(html,/회고 쓰기/);assert.match(html,/성과 정리/);assert.match(html,/100%/);});
