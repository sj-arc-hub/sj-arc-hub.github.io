import test from 'node:test';
import assert from 'node:assert/strict';
import '../supabase-client.js';

// These modules register browser event listeners during import.
globalThis.window=new EventTarget();
globalThis.document=new EventTarget();
const {showcase,activityPreview}=await import('../project-view.js');
delete globalThis.window;
delete globalThis.document;

const demo={id:'one',title:'시연 영상',media_kind:'youtube',youtube_id:'abcdefghijk',
  description:'실습 목표',technologies:'PX4, Gazebo, ROS 2',source_url:'https://example.org/code'};

test('only the first public result is featured, with both video formats and deep links intact',()=>{
  const html=showcase([demo,{...demo,id:'two',media_kind:'video',path:'video/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.mp4'}]);
  assert.equal(html.match(/대표 프로젝트/g).length,1);
  assert.match(html,/featured" id="project-one"/);
  assert.match(html,/data-youtube="abcdefghijk"/);
  assert.match(html,/id="project-two"/);
  assert.match(html,/<video controls playsinline/);
  assert.match(html,/<li>PX4<\/li><li>Gazebo<\/li><li>ROS 2<\/li>/);
  assert.match(html,/href="https:\/\/example.org\/code"/);
});
test('long project descriptions retain a summary and escape all user-supplied text',()=>{
  const body='설명'.repeat(150);
  const html=showcase([{...demo,title:'<img>',description:'목표\n\n'+body,technologies:'<test>',source_url:'javascript:alert(1)'}]);
  assert.ok(html.includes('<p>목표</p><details>'));
  assert.ok(html.includes(body));
  assert.doesNotMatch(html,/<img>|<test>|javascript:/);
  assert.match(showcase([{...demo,description:body}]),/project-excerpt/);
  assert.doesNotMatch(showcase([demo]),/<details>|project-list/);
});
test('the activity preview identifies the existing film separately from published projects',()=>{
  const html=activityPreview({title:'실습',src:'./assets/films/3.mp4'});
  assert.match(html,/활동 미리보기/);
  assert.match(html,/Home.dc.html#films/);
  assert.doesNotMatch(html,/대표 프로젝트|poster=""/);
});
