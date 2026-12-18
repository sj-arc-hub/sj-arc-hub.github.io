import test from 'node:test';
import assert from 'node:assert/strict';
import {summary,nextSteps,levelValues} from '../member-tracks.js';

test('old snapshots show only recorded levels and current records keep both dates in their own slots',()=>{
  const m={track:'개발',level:4,active:true};
  assert.equal(summary(m),'개발 LV4');
  assert.deepEqual(nextSteps(m),[]);
  const both={...m,other_level:2};
  assert.equal(summary(both),'운용 LV2 · 개발 LV4');
  assert.deepEqual(nextSteps(both),[['운영','운용 · LV2 → LV3']]);
  assert.deepEqual(nextSteps({...both,active:false}),[]);
  const fields={level:4,other_level:3,promoted_on:'2025-05-03',other_promoted_on:'2026-10-20'};
  assert.deepEqual(levelValues(both,new Map(Object.entries(fields))),fields);
  assert.deepEqual(nextSteps({...both,track:'운영',level:2}).map(r=>r[0]),['운영','개발']);
});