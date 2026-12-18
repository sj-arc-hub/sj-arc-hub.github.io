import {trackOptions} from './track-labels.js';
import {client,modal,field,select,check,fail,result,saveRecord} from './community-core.js?v=20261213';

export function directMember(saved,both=false){
  modal('회원 간편 등록',`
    <p>학우님의 Google 로그인이나 온라인 신청 없이 명단에 등록합니다. 새 회원은 ${both?'운용과 개발 모두 ':''}LV1, 0점으로 시작합니다.</p>
    ${field('name','학우 이름','','required maxlength="80" autocomplete="off" placeholder="이름을 입력하세요"')}
    ${select('track',both?'처음 활동할 트랙':'활동 트랙',[['','트랙 선택'],...trackOptions])}
    <p>이름과 트랙, 레벨, 점수, 최근 승급일은 레벨 현황에 공개됩니다.</p>
    ${check('permission','본인에게 명단 등록과 공개 동의를 받았습니다.',false)}
    ${check('paid','이번 학기 회비 10만 원 납부를 확인했습니다.',false)}
    <p class="small muted">게시판 글쓰기가 필요할 때만 학우님이 Google로 한 번 로그인하면 됩니다. 이후 회원 승인에서 기존 명단과 연결하세요.</p>`,async data=>{
    const name=data.get('name').trim(),track=data.get('track');
    if(!name||!track)fail('이름과 활동 트랙을 입력해 주세요.');
    if(!data.has('permission')||!data.has('paid'))fail('공개 동의와 회비 납부 여부를 모두 확인해 주세요.');
    const existing=await result(client.from('club_members').select('id').eq('name',name).limit(1));
    if(existing.length)fail('같은 이름이 이미 있습니다. 명단을 확인하고, 동명이인이면 회원 직접 등록을 이용하세요.');
    const note='운영진 간편 등록 · 공개 동의 및 회비 확인 · '+new Date().toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'});
    await saveRecord('club_members',{name,track,level:1,score:0,active:true,note,change_reason:note});
    await saved(name+' 학우님을 명단에 등록했습니다. Google 계정은 나중에 회원 승인에서 연결할 수 있습니다.');
  });
  document.querySelector('#dialog-form [type=submit]').textContent='명단에 등록';
}
