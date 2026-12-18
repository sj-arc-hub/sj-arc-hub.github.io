import {dual,progress,nextSteps} from './member-tracks.js';
import {trackText,searchPostTitles,trackLabel,trackKey,trackOptions} from './track-labels.js';
import {clubIntro} from './club-intro.js';
import {nav} from './site-shell.js?v=1215';
import {albumId as filmAlbum} from './film-library.js';
import {mediaView} from './gallery-view.js?v=20261213';
import {loadVisits,canCountVisit} from './site-visits.js';
import {client,esc,result,rpc,auth,message,errorText,photoUrl,external,options,field,area,select,empty,categories,albumCategories,statuses,levels,levelLabel,task,modal,attachFile,downloadFile,fail} from './community-core.js?v=20261213';
const page=document.body.dataset.page, view=document.getElementById('view'), params=new URLSearchParams(location.search);
let account={},post=null,files=[],request=null,reviews=[];
const id=params.get('id');
const heading=(title,description,action='')=>`<div class="heading"><div><h1>${esc(title)}</h1><p>${esc(description)}</p></div>${action}</div>`;
const manager=section=>account.admin?`<a class="primary" href="./manage.html?section=${section}">관리하기</a>`:'';
function pager(count,size=24,anchor='') {
  const current=Math.max(0,Number(params.get('page'))||0), link=n=>{const p=new URLSearchParams(params);p.set('page',n);return '?'+p+anchor;};
  return count>size?`<nav class="pagination" aria-label="페이지">${current?`<a href="${esc(link(current-1))}">이전</a>`:''}<span>${current+1} / ${Math.ceil(count/size)}</span>${(current+1)*size<count?`<a href="${esc(link(current+1))}">다음</a>`:''}</nav>`:'';
}
function person(p,role) {
  const portrait=photoUrl(p.photo_path);
  const links=[
    external(p.website,p.kind==='staff'?'홈페이지':'교수 소개'),
    external(p.github,'GitHub'),
    p.contact_email?`<a href="mailto:${esc(p.contact_email)}">이메일</a>`:''
  ].join('');
  return `<article class="profile">
    ${portrait?`<img src="${esc(portrait)}" alt="${esc(p.name)}" loading="lazy">`:''}
    <h3>${esc(p.name)}${p.title&&p.title!==role?` <span>${esc(p.title)}</span>`:''}</h3>
    ${p.department?`<p>${esc(p.department)}</p>`:''}
    ${p.bio&&p.bio.trim()!==role?`<p>${esc(p.bio)}</p>`:''}
    ${links?`<div class="actions">${links}</div>`:''}
  </article>`;
}
async function team() {
  const people=await result(client.from('team_people').select('*').eq('active',true).order('sort_order').order('name'));
  const roles=[['advisor','지도교수'],['mentor','동아리 지도 및 자문'],['staff','운영진']];
  const groups=roles.map(([kind,role])=>{
    const members=people.filter(p=>p.kind===kind);
    return members.length?`<section><h2>${role}</h2>${members.map(p=>person(p,role)).join('')}</section>`:'';
  }).join('');
  view.innerHTML=clubIntro('TEAM','운영진과 지도교수','기체 조립부터 첫 비행까지, 학우님들과 함께하는 교수님과 운영진을 소개합니다.',manager('team'))+
    (groups?`<div class="club-people">${groups}</div>`:empty('운영진 소개를 준비하고 있어요.'))+
    '<div class="club-next"><h2>SJ-ARC와 함께하고 싶으신가요?</h2><a href="./SJ-ARC-Home.dc.html#join">가입 안내 보기　→</a></div>';
}
function tracks(){
  return `<div class="tracks">${Object.entries(levels).map(([track,stages])=>`
    <section><h2>${trackLabel(track)} 트랙</h2>
      <ol>${stages.map((name,i)=>`<li><span>LV${i+1}</span> ${name}</li>`).join('')}</ol>
    </section>`).join('')}</div>`;
}
function memberRow(m){
  const cells=progress(m).map(r=>{
    const bar=levels[r.track].map((_,i)=>`<span class="${i<r.level?'filled':''}"></span>`).join('');
    return `<td class="level-cell"><span class="level-track">${r.label} </span><span class="level-name">${esc(levelLabel(r.track,r.level))}</span>
      <div class="steps" aria-hidden="true">${bar}</div>
      ${r.date?`<small>최근 승급 ${esc(r.date)}</small>`:''}</td>`;
  }).join('');
  return `<tr><td>${esc(m.name)}</td>${cells}<td class="level-score">${esc(m.score)}점</td></tr>`;
}
async function directory() {
  const value=trackKey(params.get('track')||''),track=trackOptions.some(([key])=>key===value)?value:'';
  const q=(params.get('q')||'').trim(),offset=Math.max(0,Number(params.get('page'))||0)*50;
  const order=trackKey(params.get('order')||'');
  const sort=order==='개발'?'development_level':order==='운영'?'operation_level':'highest_level';
  const read=column=>{
    let query=client.from('member_directory').select('*',{count:'exact'}).order(column,{ascending:false}).order('name').order('id').range(offset,offset+49);
    if(track)query=query.eq('track',track);
    if(q)query=query.ilike('name',`%${q}%`);
    return query;
  };
  let response=await read(sort);
  const both=!['42703','PGRST204'].includes(response.error?.code);
  if(!both)response=await read('level');
  const {data,error,count}=response;if(error)throw error;
  const filtered=!!(track||q||(both&&order));
  view.innerHTML=clubIntro('LEVELS','레벨 현황',both?'운용과 개발, 두 트랙에서 함께 성장해요. 학우님들의 레벨과 승급 기록을 한눈에 살펴보세요.':'운용·개발 트랙별로 학우님들의 현재 레벨과 승급 기록을 확인해 보세요.',
    '<a href="#promotion">승급 신청 방법　↓</a>'+manager('members'))+
    tracks()+
    `<section class="directory" id="members">
      <div class="level-heading"><h2>${filtered?'검색 결과':'회원별 레벨'} <span>${count}명</span></h2>
        ${filtered?'<a href="./SJ-ARC-Levels.dc.html#members">전체 보기 ↺</a>':''}
      </div>
      <form class="toolbar" method="get" action="#members">
        ${field('q','이름 검색',q,'type="search" maxlength="80" placeholder="학우님 이름을 입력하세요"')}
        ${select('track',both?'첫 트랙':'트랙',[['','전체'],...trackOptions],track)}
        ${both?select('order','레벨 정렬',[['','높은 레벨순'],['운영','운용 레벨순'],['개발','개발 레벨순']],order):''}
        <button type="submit">검색</button>
      </form>
      ${data.length?`<div class="table-wrap"><table class="${both?'dual-levels':''}" aria-label="회원별 레벨과 승급 기록"><thead><tr><th>이름</th>${both?'<th>운용</th><th>개발</th>':'<th>현재 레벨</th>'}<th>누적 점수</th></tr></thead>
        <tbody>${data.map(memberRow).join('')}</tbody></table></div>`:empty(filtered?'검색 결과가 없어요. 이름이나 트랙을 다시 확인해 주세요.':'아직 등록된 회원이 없어요.')}
      ${pager(count,50,'#members')}
    </section>
    <section class="club-next" id="promotion"><div><h2>다음 레벨에 도전해 보세요.</h2>
      <p>${both?'승급자료를 작성할 때 운용과 개발 중 신청할 트랙을 골라 주세요. 두 트랙 모두 한 단계씩 따로 신청할 수 있어요. ':''}발표 자료, 실습 문서, 시연 영상 중 하나를 올려 주세요. ‘승급자료 공개·심사 요청’을 누르면 운영진이 검토하고, 승인 후 이곳에 새 레벨이 표시돼요.</p></div>
      <a href="./SJ-ARC-Board.dc.html?category=${encodeURIComponent('승급자료')}">승급자료 게시판　→</a>
    </section>`;
  if(['#members','#promotion'].includes(location.hash))document.getElementById(location.hash.slice(1)).scrollIntoView();
}
function albumFilters() {
  const query=new URLSearchParams();
  for(const key of ['category','page'])if(params.get(key))query.set(key,params.get(key));
  return query;
}
function albumLink(album) {
  const query=albumFilters();
  query.set('id',album.id);
  const cover=album.album_photos?.[0];
  return `<article><a href="?${esc(query.toString())}">
    <div class="album-frame">${cover?mediaView(cover,true):'<div class="no-photo">사진과 영상을 준비하고 있어요.</div>'}</div>
    <div class="album-meta">${esc(album.category)}<time datetime="${esc(album.event_date)}">${esc(album.event_date.replaceAll('-','.'))}</time></div>
    <h2>${esc(album.title)}</h2>
    ${album.description?`<p>${esc(trackText(album.description))}</p>`:''}
  </a></article>`;
}
async function gallery() {
  if(id) {
    const album=await result(client.from('albums').select('*').neq('id',filmAlbum).eq('id',id).eq('published',true).single());
    const photos=await result(client.from('album_photos').select('*').eq('album_id',id).eq('active',true).order('sort_order').order('updated_at'));
    const back=albumFilters();
    document.title=album.title+' · 활동 갤러리 · SJ-ARC';
    view.innerHTML=`<div class="album-heading">
      <div class="club-tools"><a href="./SJ-ARC-Gallery.dc.html${back.size?'?'+esc(back.toString()):''}#albums">← 앨범 목록</a>${manager('gallery')}</div>
      <div class="club-label">${esc(album.category)}　 /　 ${esc(album.event_date.replaceAll('-','.'))}</div>
      <h1>${esc(album.title)}</h1>
      ${album.description?`<p>${esc(trackText(album.description))}</p>`:''}
    </div>`+(photos.length?`<div class="album-media">${photos.map(p=>`<figure>${mediaView(p)}<figcaption>${esc(p.caption)}</figcaption></figure>`).join('')}</div>`:empty('사진과 영상을 준비하고 있어요.'));
    enablePhotoViewer();
    return;
  }
  const cat=params.get('category')||'',offset=Math.max(0,Number(params.get('page'))||0)*24;
  // '*' keeps existing photo albums readable before the optional video migration is applied.
  let query=client.from('albums').select('*,album_photos(*)',{count:'exact'}).neq('id',filmAlbum).eq('published',true).eq('album_photos.active',true).order('sort_order',{referencedTable:'album_photos'}).order('updated_at',{referencedTable:'album_photos'}).limit(1,{referencedTable:'album_photos'}).order('event_date',{ascending:false}).range(offset,offset+23);
  if(cat)query=query.eq('category',cat);
  const {data,error,count}=await query;if(error)throw error;
  view.innerHTML=clubIntro('GALLERY','활동 갤러리','함께 드론을 만들고 날리며 보낸 시간을 사진과 영상으로 담았어요.',
    '<a href="./SJ-ARC-Home.dc.html#films">현장 영상 보기　↗</a>'+manager('gallery'))+
    `<div class="club-tools" id="albums"><nav class="categories" aria-label="활동 분류">${['',...albumCategories].map(c=>`<a href="?category=${encodeURIComponent(c)}#albums" ${c===cat?'aria-current="page"':''}>${c||'전체'}</a>`).join('')}</nav></div>`+
    (data.length?`<div class="club-albums">${data.map(albumLink).join('')}</div>`:'<div class="empty">아직 공개된 앨범이 없어요. <a href="./SJ-ARC-Gallery.dc.html#albums">전체 앨범 보기 →</a></div>')+pager(count);
  if(location.hash==='#albums')view.querySelector('#albums').scrollIntoView();
}

function enablePhotoViewer(){
  const links=[...view.querySelectorAll('.gallery-photo')].map(image=>image.closest('a'));
  if(!links.length)return;
  const dialog=document.getElementById('dialog');
  dialog.className='photo-viewer';
  dialog.setAttribute('aria-label','사진 크게 보기');
  dialog.innerHTML=`<div><a target="_blank" rel="noopener">원본 보기 ↗</a><button type="button" autofocus>닫기　×</button></div>
    <img alt="">
    <div><button type="button" aria-label="이전 사진">←</button><span aria-live="polite"></span><button type="button" aria-label="다음 사진">→</button></div>`;
  const [close,prev,next]=dialog.querySelectorAll('button');
  const image=dialog.querySelector('img');
  let index=0;
  function show(i){
    index=(i+links.length)%links.length;
    const link=links[index];
    image.src=link.href;
    image.alt=link.querySelector('img').alt;
    dialog.querySelector('a').href=link.href;
    dialog.querySelector('span').textContent=[image.alt,`${index+1} / ${links.length}`].filter(Boolean).join('　');
  }
  links.forEach((link,i)=>{
    link.setAttribute('aria-label',`${link.querySelector('img').alt||'사진 '+(i+1)} 크게 보기`);
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      show(i);
      dialog.showModal();
    });
  });
  close.onclick=()=>dialog.close();
  if(links.length===1)prev.hidden=next.hidden=true;
  prev.onclick=()=>show(index-1);
  next.onclick=()=>show(index+1);
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')show(index-1);
    if(e.key==='ArrowRight')show(index+1);
  });
  let start;
  image.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  image.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))show(index+(dx<0?1:-1));
    start=null;
  });
}

function boardFilters(){
  const filters=new URLSearchParams();
  for(const key of ['scope','category','q','page'])if(params.get(key))filters.set(key,params.get(key));
  return filters;
}
function postRow(p){
  const url=boardFilters();
  url.set('id',p.id);
  return `<a class="post-row" href="?${esc(url.toString())}">
    <span class="tag">${esc(p.category)}</span>
    ${p.pinned?'<span class="tag pin">고정</span>':''}
    ${p.state!=='published'?`<span class="tag">${esc(statuses[p.state])}</span>`:''}
    <h2>${esc(trackText(p.title))}</h2>
    <span class="small muted">${esc(p.author_name)} · ${esc(p.created_at.slice(0,10))}</span>
  </a>`;
}
async function board() {
  if(id)return detail();
  const cat=params.get('category')||'',q=(params.get('q')||'').trim(),offset=Math.max(0,Number(params.get('page'))||0)*24;
  const scope=account.user&&['mine','archived'].includes(params.get('scope'))?params.get('scope'):'public';
  let query=client.from('community_posts').select('id,title,category,author_name,state,pinned,created_at',{count:'exact'}).order('pinned',{ascending:false}).order('created_at',{ascending:false}).range(offset,offset+23);
  if(scope==='mine')query=query.eq('author_id',account.user.id).neq('state','archived');
  else if(scope==='archived')query=query.eq('author_id',account.user.id).eq('state','archived');
  else query=query.eq('state','published');
  if(cat)query=query.eq('category',cat);
  if(q)query=searchPostTitles(query,q);
  const {data,error,count}=await query;if(error)throw error;
  const tabs=[['public','공개 게시판'],['mine','내 글·작성 중'],['archived','내 보관함']];
  const action=account.canWrite?'<button class="primary" data-action="new-post">글 작성</button>':
    `<a class="primary" href="./admin.html">${account.user?'가입 상태 확인':'로그인·가입 신청'}</a>`;
  const publicRequests=scope==='public'&&cat==='승급자료';
  const earlierRecords=scope==='public'&&cat==='자료'&&q==='승급자료';
  const blank=publicRequests&&!q&&!count?'아직 이 분류에 공개된 승급 신청 글이 없어요.':cat||q?'조건에 맞는 글이 없어요. 다른 분류나 검색어로 찾아보세요.':
    scope==='archived'?'보관한 글이 없어요.':scope==='mine'?'아직 작성한 글이 없어요.':'아직 공개된 글이 없어요.';
  view.innerHTML=clubIntro('BOARD','게시판','드론을 만들다 궁금한 점이 생겼나요? 학우님들과 질문도 나누고 실습 자료도 공유해 보세요.',
    '<a href="?category=승급자료#posts">승급자료 보기　↓</a>')+
    `<section id="posts">
      <div class="board-head">
        <nav class="tabs" aria-label="게시글 보기">${tabs.slice(0,account.user?3:1).map(([key,label])=>
          `<a href="?scope=${key}#posts" ${scope===key?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
        ${action}
      </div>
      ${cat==='승급자료'?`<div class="board-guide"><p>발표 자료나 실습 기록을 올려 다음 레벨에 도전해 보세요. 심사를 요청하면 글과 첨부파일이 공개돼요.</p><a href="./SJ-ARC-Levels.dc.html#promotion">승급 신청 방법 →</a>
        ${publicRequests?'<a href="?category=자료&amp;q=승급자료#posts">일반 자료로 올린 승급 기록 보기 →</a>':''}</div>`:''}
      ${earlierRecords?'<div class="board-guide"><p>일반 자료로 공유한 활동 기록이에요. 심사를 신청하려면 글을 쓸 때 ‘승급자료’를 선택해 주세요.</p><a href="?category=승급자료#posts">승급자료로 돌아가기 →</a></div>':''}
      <form class="toolbar" method="get" action="#posts">
        <input type="hidden" name="scope" value="${scope}">
        ${select('category','분류',[['','전체'],...categories],cat)}
        ${field('q','제목 검색',q,'type="search" maxlength="150" placeholder="제목을 입력하세요"')}
        <button type="submit">검색</button>
      </form>
      <div class="board-count"><strong>${esc(q?'검색 결과':cat||'전체 글')} ${count}건</strong>${cat||q?`<a href="?scope=${scope}#posts">검색 초기화 ↺</a>`:''}</div>
      ${data.length?`<div class="post-list">${data.map(postRow).join('')}</div>`:empty(blank)}
      ${pager(count,24,'#posts')}
    </section>`;
  if(location.hash==='#posts')document.getElementById('posts').scrollIntoView();
}
async function detail() {
  post=await result(client.from('community_posts').select('*').eq('id',id).single());
  files=await result(client.from('post_files').select('*').eq('post_id',id).order('created_at'));
  request=null;reviews=[];
  if(post.category==='승급자료') {
    if(account.admin||account.user?.id===post.author_id) {
      request=await result(client.from('promotion_requests').select('*').eq('post_id',id).maybeSingle());
      if(request)reviews=await result(client.from('promotion_reviews').select('*').eq('request_id',request.id).order('created_at'));
    } else request=await result(client.from('promotion_summary').select('*').eq('post_id',id).maybeSingle());
  }
  const owns=account.canWrite&&(account.admin||post.author_id===account.user?.id);
  const locked=['submitted','approved'].includes(request?.status);
  const fileList=files.length?`<div class="file-list">${files.map(f=>`<div><button data-action="file" data-id="${f.id}">${esc(f.filename)} · ${Math.ceil(f.size_bytes/1024)}KB</button>${owns&&post.state==='draft'&&!locked?` <button class="danger" data-action="remove-file" data-id="${f.id}">첨부 해제</button>`:''}</div>`).join('')}</div>`:empty('첨부파일이 없습니다.');
  const requestInfo=request?`<div class="panel"><div class="review-meta"><span class="tag">${esc(statuses[request.status])}</span><span>${esc(trackLabel(request.track))} · LV${request.from_level} → LV${request.target_level}</span><span>${esc(request.evidence_kind)}</span></div>${reviews.map(r=>`<div class="history"><strong>${esc(statuses[r.decision])} · ${esc(r.created_at.slice(0,10))}</strong><p class="body-text">${esc(r.comment)}</p><details><summary>심사 당시 제출 내용</summary><p><strong>${esc(r.snapshot?.post?.title||'')}</strong></p><p class="body-text">${esc(r.snapshot?.post?.body||'')}</p>${external(r.snapshot?.post?.link,'당시 자료 링크')}<p class="small">첨부: ${esc((r.snapshot?.files||[]).map(x=>x.filename).join(', ')||'없음')}</p></details></div>`).join('')}</div>`:'';
  document.title=trackText(post.title)+' · 게시판 · SJ-ARC';
  view.innerHTML=`<article class="article"><a class="board-back" href="./SJ-ARC-Board.dc.html?${esc(boardFilters().toString())}#posts">← 게시판 목록</a><div class="state-line"><span class="tag">${esc(post.category)}</span><span class="tag">${esc(statuses[post.state])}</span></div><h1>${esc(trackText(post.title))}</h1><p class="small muted">${esc(post.author_name)} · ${esc(post.created_at.slice(0,10))}</p>${requestInfo}`+
    (owns&&post.state==='draft'&&!locked?`<form id="edit-post" class="editor-form">${field('title','제목',post.title,'required maxlength="150"')}${area('body','활동 내용',post.body,'required minlength="10" maxlength="30000"')}${field('link','자료·유튜브 링크',post.link,'type="url" maxlength="2048"')}<button type="submit">본문 저장</button></form><section class="panel"><h2>첨부자료</h2>${fileList}<form id="attach"><label>파일 추가<input type="file" name="file" required accept=".pdf,.docx,.pptx,.xlsx,.txt,.zip,.jpg,.jpeg,.png,.webp"></label><p class="small muted">파일당 최대 25MB, 최대 10개. 영상은 유튜브 링크를 사용하세요.</p><button type="submit">파일 첨부</button></form></section><p class="readonly-note">공개하면 본문·자료 링크·첨부파일을 방문자 누구나 볼 수 있습니다. ${request?'제출 후에는 심사가 끝날 때까지 내용을 수정할 수 없습니다.':''}</p><div class="actions"><button class="primary" data-action="publish">${request?'승급자료 공개·심사 요청':'게시글 공개'}</button><button data-action="archive">작성 취소·보관</button></div>`:
      `<div class="body-text">${esc(post.body)}</div>${post.link?`<p>${external(post.link,'자료·영상 열기 ↗')}</p>`:''}<h2>첨부자료</h2>${fileList}<div class="actions">${owns&&!locked?`<button data-action="unpublish">작성 중으로 돌려 수정</button>${post.state!=='archived'?'<button data-action="archive">보관하기</button>':''}`:''}${account.admin?'<button data-action="pin">상단 고정 전환</button>':''}</div>`)+
    (account.admin&&request?.status==='submitted'?`<section class="panel"><h2>승급 심사</h2><p>자료를 확인한 뒤 승인하면 ${esc(trackLabel(request.track))} 트랙만 LV${request.target_level}로 올라갑니다.</p><form id="review">${area('comment','심사 의견','','required minlength="2" maxlength="2000"')}${select('decision','심사 결과',[['approved','승급 승인'],['rejected','보완 요청']],'rejected')}<button class="primary" type="submit">심사 결과 저장</button></form></section>`:'')+'</article>';
  view.querySelectorAll('.history details').forEach((item,index)=>{
    const list=document.createElement('div');list.className='file-list';
    for(const savedFile of reviews[index]?.snapshot?.files||[]) {
      const button=document.createElement('button');button.type='button';button.dataset.action='file';button.dataset.id=savedFile.id;
      button.textContent=savedFile.filename;list.append(button);
    }
    if(list.childElementCount)item.querySelector('p.small')?.replaceWith(list);
  });
  const edit=document.getElementById('edit-post');
  if(edit)edit.onsubmit=e=>{e.preventDefault();const d=new FormData(edit);task(async()=>{post=await rpc('cm_edit_draft',{p_id:post.id,p_revision:post.revision,p_title:d.get('title').trim(),p_body:d.get('body'),p_link:d.get('link').trim()});await detail();message('본문을 저장했습니다.');});};
  const attach=document.getElementById('attach');
  if(attach)attach.onsubmit=e=>{e.preventDefault();const file=new FormData(attach).get('file');task(async()=>{post=await attachFile(post,file,account.user.id);await detail();message('첨부했습니다. 공개 버튼을 누르기 전에는 방문자에게 보이지 않습니다.');});};
  const review=document.getElementById('review');
  if(review)review.onsubmit=e=>{e.preventDefault();const d=new FormData(review);if(!confirm(d.get('decision')==='approved'?'근거자료를 확인했고 다음 레벨로 승인하시겠습니까?':'보완 요청 의견을 저장하시겠습니까?'))return;task(async()=>{await rpc('cm_review',{p_request:request.id,p_attempt:request.attempt,p_decision:d.get('decision'),p_comment:d.get('comment').trim()});await detail();message('심사 결과를 저장했습니다.');});};
}
view.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button)return;
  const action=button.dataset.action;
  if(action==='new-post') {
    const choices=nextSteps(account.member);
    const promote=choices.length?select('track','승급할 트랙',[['','트랙을 선택해 주세요'],...choices],choices.length===1?choices[0][0]:''):'';
    const reason=account.member?.active?'신청 가능한 다음 레벨이 없어요.':'운영진에게 회원 명단과 Google 계정 연결을 요청해 주세요.';
    modal('글 작성',select('category','분류',categories.filter(c=>account.admin||c!=='공지'),!account.admin&&params.get('category')==='공지'?'자료':params.get('category')||'자료')+field('title','제목','','required maxlength="150"')+area('body','활동 내용','','required minlength="10" maxlength="30000"')+field('link','자료·유튜브 링크','','type="url" maxlength="2048"')+promote+select('kind','승급자료 유형',['세미나 발표','자료 문서화','영상 발표'])+`<p class="readonly-note">먼저 초안을 저장한 다음 파일을 첨부하고 공개할 수 있어요.</p><p id="promotion-note" class="readonly-note">${choices.length?'선택한 트랙의 다음 레벨을 신청해요. 파일이나 링크를 하나 이상 첨부해 주세요. 심사를 요청하면 본문과 첨부자료가 모두에게 공개됩니다.':reason}</p>`,async d=>{
      const promotion=d.get('category')==='승급자료';
      if(promotion&&!choices.length)fail(reason);
      if(promotion&&!d.get('track'))fail('승급할 트랙을 선택해 주세요.');
      const args={p_category:d.get('category'),p_title:d.get('title').trim(),p_body:d.get('body'),p_link:d.get('link').trim(),p_kind:d.get('kind')};
      const created=promotion&&dual(account.member)
        ? await rpc('cm_create_track_post',{...args,p_track:d.get('track')})
        : await rpc('cm_create_post',args);
      // Let the save task finish before navigation so its unload guard is released.
      setTimeout(()=>{location.href=`./SJ-ARC-Board.dc.html?id=${created.id}`;},0);
    });
    const form=document.getElementById('dialog-form');
    const updateKind=()=>{
      const hide=form.elements.category.value!=='승급자료';
      if(form.elements.track)form.elements.track.closest('label').hidden=hide;
      form.elements.kind.closest('label').hidden=hide;
      form.querySelector('#promotion-note').hidden=hide;
    };
    form.elements.category.addEventListener('change',updateKind);
    form.querySelector('button[type="submit"]').textContent='초안 저장';
    updateKind();
    return;
  }
  if(action==='file')return task(async()=>{await downloadFile([...files,...reviews.flatMap(r=>r.snapshot?.files||[])].find(f=>f.id===button.dataset.id));message('다운로드 링크를 열었습니다.');});
  if(action==='remove-file')return task(async()=>{post=await rpc('cm_remove_file',{p_post:post.id,p_revision:post.revision,p_file:button.dataset.id});await detail();message('첨부 연결을 해제했습니다.');});
  if(['publish','archive','unpublish','pin'].includes(action)) {
    if(action==='publish') {
      const edit=document.getElementById('edit-post');
      if(edit){const d=new FormData(edit);if(d.get('title').trim()!==post.title||d.get('body')!==post.body||d.get('link').trim()!==post.link){message('수정한 본문을 먼저 저장해 주세요.',true);return;}}
      if(!confirm('본문과 첨부파일을 모든 방문자에게 공개하시겠습니까?'))return;
    }
    task(async()=>{post=await rpc('cm_post_action',{p_id:post.id,p_revision:post.revision,p_action:action});await detail();message('반영했습니다.');});
  }
});
try { account=await auth();nav(page,account);await ({team,levels:directory,gallery,board}[page])();message(''); }
catch(e){nav(page,account);message(errorText(e),true);view.innerHTML=empty('내용을 불러오지 못했습니다. 설정을 확인한 후 페이지를 새로고침해 주세요.');}
if(canCountVisit(location))loadVisits(client).catch(()=>{});
