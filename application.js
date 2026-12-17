const choices=['기체 제작','조종','소프트웨어','자율비행'];
export async function application(client,user,root){
 const {data:a,error}=await client.from('club_applications').select('*').eq('user_id',user.id).maybeSingle();
 if(!root.isConnected)return;
 if(error){root.textContent='가입 신청서를 불러올 수 없습니다. 새로고침하거나 chungh@sjcu.ac.kr로 문의해 주세요.';return}
 if(a?.state==='submitted'){
  root.textContent='신청서를 받았어요. 운영진이 신청 내용과 회비 납부를 확인한 뒤 이곳에서 승인 결과를 알려드릴게요.';
  return;
 }
 const returned=a?.state==='returned';
 root.innerHTML=`<p class="status"></p>
 <form class="application">
 <div class="editor-grid"><label>이름<input name="name" required maxlength="80"></label>
 <label>학번<input name="student_no" required pattern="[0-9A-Za-z\\-]{3,24}" maxlength="24" title="숫자, 영문, 하이픈 3~24자"></label>
 <label>학과<input name="department" required maxlength="100"></label>
 <label>학적 상태<select name="enrollment" required><option value="">선택해 주세요</option><option>재학생</option><option>휴학생</option><option>졸업생</option></select></label></div>
 <label>Google 이메일<input readonly name="email" type="email"></label>
 <fieldset><legend>관심 분야 · 복수 선택</legend>${choices.map(x=>`<label><input type="checkbox" name="interests" value="${x}"> ${x}</label>`).join('')}</fieldset>
 <label>가입 동기<textarea name="motivation" rows="4" required maxlength="1000" placeholder="동아리에서 배우고 싶은 내용을 알려 주세요."></textarea></label>
 <div class="terms"><strong>신청 정보 이용 안내</strong><p>운영진은 위 정보로 본인을 확인하고 가입 신청과 회비 납부 여부를 관리합니다. 신청 정보는 계정 삭제 시까지 보관합니다. 동의하지 않으면 온라인으로 신청할 수 없습니다. 문의는 chungh@sjcu.ac.kr로 보내 주세요.</p>
 <label><input type="checkbox" required name="privacy"> 개인정보 수집 및 이용에 동의합니다.</label>
 <label><input type="checkbox" required name="directory"> 승인 후 이름·트랙·레벨·점수·최근 승급일이 홈페이지에 공개되는 데 동의합니다.</label></div>
 <p role="alert"></p><button class="primary">${returned?'수정 후 다시 제출':'가입 신청서 제출'}</button></form>`;
 root.querySelector('.status').textContent=returned?'보완 요청 · '+a.feedback:'회비는 학기당 10만 원입니다. 운영진이 신청 내용과 회비 납부를 확인한 뒤 가입을 승인해요.';
 const form=root.querySelector('form'),fields=form.elements;
 fields.email.value=user.email||'';
 for(const key of ['name','student_no','department','enrollment','motivation'])fields[key].value=a?.[key]??'';
 for(const item of fields.interests)item.checked=!!a?.interests.includes(item.value);
 form.onsubmit=async event=>{
  event.preventDefault();
  const d=new FormData(form),msg=form.querySelector('[role=alert]'),button=form.querySelector('button');
  const data={interests:d.getAll('interests'),consent:d.has('privacy')&&d.has('directory')};
  for(const key of ['name','student_no','department','enrollment','motivation'])data[key]=d.get(key).trim();
  if(!data.interests.length||Object.values(data).includes('')){msg.textContent='모든 항목을 입력하고 관심 분야를 선택해 주세요.';return}
  button.disabled=true;
  const {error}=await client.rpc('submit_application',{p_data:data,p_revision:a?.revision??-1});
  if(error){button.disabled=false;msg.textContent=error.code==='40001'?'신청 상태가 바뀌었습니다. 새로고침해 주세요.':'제출하지 못했습니다. 입력값과 연결 상태를 확인해 주세요.';return}
  root.textContent='신청서를 받았어요. 운영진이 신청 내용과 회비 납부를 확인한 뒤 이곳에서 승인 결과를 알려드릴게요.';
 };
}
