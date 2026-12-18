import {dual,summary} from './member-tracks.js';
import {trackOptions} from './track-labels.js';
import {client,esc,rpc,select,area,check,modal,fail} from './community-core.js?v=20261213';
let applications=[];
export async function queue(accounts){
 const {data,error}=await client.from('club_applications').select('*').order('updated_at',{ascending:true});
 applications=data||[];
 if(error)return '<p class="status">가입 신청서 목록을 불러올 수 없습니다. 서버 설정과 연결을 확인해 주세요.</p>';
 const rows=applications.filter(a=>a.state!=='approved'&&accounts.find(u=>u.id===a.user_id)?.role==='pending');
 const open=rows.filter(a=>a.state==='submitted');
 return `<section class="panel"><div class="heading"><h2>가입 신청 · 검토 대기 ${open.length}건</h2><a href="?section=accounts">목록 새로고침</a></div>
 <p>학적과 회비 납부 여부를 확인한 뒤 승인하세요. 신청자에게 보완을 요청할 수도 있습니다.</p>
 ${rows.map(a=>`<div class="heading"><div><strong>${esc(a.name)} · ${esc(a.enrollment)}</strong><p>${esc(a.department)} · ${new Date(a.updated_at).toLocaleDateString('ko-KR')}</p></div>${a.state==='submitted'?`<button class="primary" data-action="application" data-id="${a.user_id}">신청서 검토</button>`:'보완 요청 중'}</div>`).join('')||'<p>접수된 신청이 없습니다.</p>'}</section>`;
}
export function review(id,accounts,members,saved){
 const a=applications.find(x=>x.user_id===id),user=accounts.find(x=>x.id===id);
 if(!a||!user)return;
 const linked=members.find(m=>m.user_id===id);
 const matches=linked?[linked]:members.filter(m=>!m.user_id&&m.name===a.name);
 const roster=matches.length?[['','기존 명단 확인 후 선택'],...matches.filter(m=>m.active).map(m=>[m.id,m.name+' · '+summary(m)+' · '+m.score+'점'])]:[['new','신규 등록 · LV1 / 0점']];
 modal('가입 신청 검토',`<div class="panel" style="overflow-wrap:anywhere"><h3>${esc(a.name)} · ${esc(a.enrollment)}</h3><p>${esc(user.email)}<br>${esc(a.department)} · ${esc(a.student_no)}</p><strong>${esc(a.interests.join(' · '))}</strong><p class="body-text">${esc(a.motivation)}</p><small>정보 이용 및 명단 공개 동의 · ${new Date(a.consent_at).toLocaleString('ko-KR')}</small></div>
 ${select('action','심사 결과',[['','선택해 주세요'],['approve','가입 승인 및 명단 등록'],['return','보완 요청']])}
 <div id="approval-fields" hidden>${select('member','회원 명단',roster)}
 ${matches.length?'<p>동명이인은 본인 확인 후 연결하세요. 기존 레벨과 점수는 유지됩니다. 비활동 회원은 명단에서 먼저 확인하세요.</p>':select('track',dual(members[0])?'처음 활동할 트랙 (두 트랙 모두 LV1로 등록)':'배정 트랙',[['','트랙 선택'],...trackOptions])}
 ${check('paid','이번 학기 회비 10만 원 입금을 확인했습니다.',false)}</div>
 <div id="return-fields" hidden>${area('feedback','신청자에게 전달할 보완 내용','','maxlength="500"')}</div>`,async d=>{
  const action=d.get('action'),member=d.get('member'),note=d.get('feedback').trim();
  if(!action)fail('심사 결과를 선택해 주세요.');
  if(action==='return'&&!note)fail('보완할 내용을 작성해 주세요.');
  if(action==='approve'&&(!member||!d.has('paid')||(member==='new'&&!d.get('track'))))fail('명단과 트랙, 회비 확인을 완료해 주세요.');
  try{await rpc('review_application',{p_user:id,p_revision:a.revision,p_action:action,p_paid:d.has('paid'),p_track:d.get('track')||null,p_member:member&&member!=='new'?member:null,p_note:note});}
  catch(e){if(e.code==='23505')fail('이미 승인된 학번 또는 연결된 계정입니다. 기존 명단을 확인하세요.');throw e}
  await saved(action==='approve'?'동아리원 승인과 회원 명단 등록을 완료했습니다.':'내 계정에 보완 요청을 남겼습니다.');
 });
 const form=document.getElementById('dialog-form');
 form.elements.namedItem('action').onchange=e=>{
  document.getElementById('approval-fields').hidden=e.target.value!=='approve';
  document.getElementById('return-fields').hidden=e.target.value!=='return';
  form.querySelector('[type=submit]').textContent=({'approve':'승인하고 명단 등록','return':'보완 요청 보내기'})[e.target.value]||'저장';
 };
}
