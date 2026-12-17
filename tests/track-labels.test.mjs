import test from 'node:test';
import assert from 'node:assert/strict';
import {trackKey,trackLabel,trackOptions,trackText,searchPostTitles} from '../track-labels.js';
test('운용 is a display label and both spellings resolve to the existing roster key',()=>{
  assert.equal(trackLabel('운영'),'운용');
  assert.equal(trackKey('운용'),'운영');
  assert.equal(trackKey('운영'),'운영');
  assert.deepEqual(trackOptions,[['운영','운용'],['개발','개발']]);
  for(const [key,label] of trackOptions)assert.equal(trackKey(label),key);
  assert.equal(trackLabel('운영진'),'운영진');
});
test('only explicit legacy level references are relabelled',()=>{
  assert.equal(trackText('[운영 Lv.2] 운영진과 함께 (운영 LV1)'), '[운용 Lv.2] 운영진과 함께 (운용 LV1)');
  assert.equal(trackText('동아리 운영과 개발 Lv.2'), '동아리 운영과 개발 Lv.2');
});
test('both track spellings match legacy titles and other searches stay literal',()=>{
  const query={or:filter=>filter,ilike:(column,pattern)=>[column,pattern]};
  for(const q of ['운영 Lv.2','운용 Lv.2'])
    assert.equal(searchPostTitles(query,q),'title.ilike.%운영 Lv.2%,title.ilike.%운용 Lv.2%');
  assert.deepEqual(searchPostTitles(query,'운용,개발'),['title','%운용,개발%']);
});
