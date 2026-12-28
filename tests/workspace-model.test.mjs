import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,newProject,reviseMethod,progress,portfolioMarkdown} from '../workspace/model.mjs';
test('project captures a method snapshot and starts empty',()=>{const s=initialState();const p=newProject(s,' Test ',' Scope ');assert.equal(p.name,'Test');assert.equal(p.methodVersion,1);assert.equal(p.steps.length,8);assert.equal(progress(p),0);p.steps.forEach(x=>x.done=true);assert.equal(progress(p),100);assert.equal(s.methods[0].phases[0].done,undefined);});
test('method revision does not alter earlier projects',()=>{const s=initialState();const p=newProject(s,'First','');const next=reviseMethod(s,[{name:'New',criterion:'Verified'}]);const another=newProject(next,'Second','');assert.equal(p.steps.length,8);assert.equal(another.steps.length,1);assert.equal(another.methodVersion,2);assert.equal(s.methods.length,1);});
test('method rejects missing criteria',()=>{assert.throws(()=>reviseMethod(initialState(),[{name:'A',criterion:''}]));assert.throws(()=>reviseMethod(initialState(),[]));});
test('markdown contains only selected public fields',()=>{const md=portfolioMarkdown({title:'Case',problem:'P',approach:'A',result:'R',secret:'private'},{name:'Public',notes:[{body:'secret'}]});assert.match(md,/Case/);assert.match(md,/Public/);assert.doesNotMatch(md,/secret|private/);});
