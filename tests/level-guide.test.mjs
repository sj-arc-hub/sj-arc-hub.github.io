import test from 'node:test';
import assert from 'node:assert/strict';
import {levelGuide} from '../level-guide.js';
import {limits} from '../member-tracks.js';

const levels={'운영':['Beginner','Expert','Master'],'개발':['Intro','Middle','Advanced','Core']};
const open=html=>[...html.matchAll(/<details open>\s*<summary><span class="stage-no">LV(\d)/g)].map(m=>Number(m[1]));

test('every level explains a skill and an example, with optional first records',()=>{
  const html=levelGuide(levels);
  const count=Object.values(limits).reduce((a,b)=>a+b);
  for(const name of Object.values(levels).flat())assert.ok(html.includes(name));
  assert.equal(html.match(/class="stage-info"><p>[^<]+<\/p>/g).length,count);
  assert.equal(html.match(/class="stage-example"><strong>[^<]+<\/strong>[^<]+<\/p>/g).length,count);
  assert.equal(html.match(/첫 실습 기록 예시/g).length,2);
  assert.equal(html.match(/<strong>승급자료 예시/g).length,count-2);
  assert.deepEqual(open(html),[2,2]);
});

test('suggestions reflect both tracks, stop at the maximum, and exclude personal info',()=>{
  const member={active:true,track:'개발',level:3,other_level:1,name:'Private user'};
  const html=levelGuide(levels,member);
  assert.ok(!html.includes(member.name));
  assert.deepEqual(open(html),[2,4]);
  assert.deepEqual(open(levelGuide(levels,{...member,track:'운영',other_level:4})),[3,4]);
  assert.deepEqual(open(levelGuide(levels,{...member,active:false})),[2,2]);
});