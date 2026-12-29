import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,newProject} from '../workspace/model.mjs';
import {mergeBackup} from '../workspace/transfer.mjs';
test('JSONB key order does not change the method or project',()=>{
 const original=initialState();
 original.projects.push(newProject(original,'Sample','Goal'));
 const reordered=JSON.parse(JSON.stringify(original),(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).reverse()):v);
 const result=mergeBackup(reordered,original);
 assert.deepEqual(result.conflicts,[]);
 assert.equal(result.added.projects,0);
 reordered.projects[0].steps.reverse();
 assert.equal(mergeBackup(reordered,original).conflicts.length,1);
});
test('different IDs with the same normalized name require review',()=>{
 const a=initialState(),b=initialState();
 a.projects.push(newProject(a,'Sample','Old'));
 b.projects.push(newProject(b,'sample','New'));
 const result=mergeBackup(a,b);
 assert.equal(result.conflicts.length,1);
 assert.deepEqual(result.state.projects,a.projects);
});
