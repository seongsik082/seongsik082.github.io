import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeBase32,totp,matchCounter} from '../docs/workspace/edge/totp.mjs';
const seed=decodeBase32('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
test('RFC 6238 vector and six-digit truncation',async()=>{assert.equal(await totp(seed,1,8),'94287082');assert.equal(await totp(seed,1,6),'287082');});
test('current time window and adjacent clock drift',async()=>{assert.equal(await matchCounter(seed,'287082',59000),1);assert.equal(await matchCounter(seed,'287082',89000),1);assert.equal(await matchCounter(seed,'287082',120000),null);});
test('reject short or invalid key and malformed code',async()=>{assert.throws(()=>decodeBase32('ABCD'));assert.throws(()=>decodeBase32('abc0'));assert.equal(await matchCounter(seed,'12345',59000),null);});
