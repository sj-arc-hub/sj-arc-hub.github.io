import {applyCopy,createCopyApi,defaultCopy} from './site-copy.js?v=20261214';

const page=document.body.dataset.page;
const header=document.getElementById('nav');
const home='./SJ-ARC-Home.dc.html';
const section=id=>(page==='home'?'':home)+'#'+id;
const paths={
 home,team:'./SJ-ARC-Team.dc.html',levels:'./SJ-ARC-Levels.dc.html',
 gallery:'./SJ-ARC-Gallery.dc.html',projects:'./SJ-ARC-Projects.dc.html',
 board:'./SJ-ARC-Board.dc.html',account:'./admin.html',manage:'./manage.html',edit:'./edit-home.html'
};
const brand='<a class="arc-brand" href="'+home+'"><img src="./assets/sjarc-flight-mark.svg" alt="">SJ-ARC</a>';
const link=([key,title])=>'<a href="'+(paths[key]||key)+'"'+(page===key?' aria-current="page"':'')+'>'+title+'</a>';
const group=(name,items)=>{
 const current=items.some(([key])=>page===key);
 return '<details class="arc-group"><summary'+(current?' class="current"':'')+'>'+name+'</summary><div>'+items.map(link).join('')+'</div></details>';
};
const memberLinks=[
 group('동아리 소개',[[section('story'),'동아리 이야기'],['team','운영진'],['levels','레벨 현황'],[section('tools'),'실습 도구'],[section('join'),'가입 안내']]),
 group('활동 갤러리',[['gallery','활동 사진'],[section('films'),'현장 영상']]),
 link(['projects','프로젝트']),
 group('커뮤니티',[['board','게시판'],[paths.board+'?category=공지','공지사항'],[paths.board+'?category=승급자료','승급자료']]),
 link(['https://sentiery-labs.github.io/sjcu_drone/','실습 도구 ↗']),
 link(['account','내 계정'])
].join('');
const controls=[['manage','콘텐츠 관리'],['./manage.html?section=members','회원 관리'],['./manage.html?section=accounts','가입 승인'],['edit','홈 문구 편집'],['./manage.html?section=films','홈 영상 교체'],['./admin.html#editor','대표 활동 사진']];
export function nav(_,account={}){
 if(!header)return;
 const admin=!!account.admin;
 if(header.dataset.staff===String(admin))return;
 if(header.dataset.staff!==undefined){
  header.dataset.staff=String(admin);
  const navLinks=header.querySelector('#arc-links');
  if(admin)navLinks.querySelector('.arc-mail').insertAdjacentHTML('beforebegin',group('운영진 관리',controls));
  else navLinks.querySelector('.arc-group:last-of-type')?.remove();
  return;
 }
 header.dataset.staff=String(admin);
 header.innerHTML=brand+'<button class="arc-toggle" aria-label="전체 메뉴" aria-expanded="false" aria-controls="arc-links"><span></span></button>'+
 '<nav id="arc-links" aria-label="주 메뉴">'+memberLinks+(admin?group('운영진 관리',controls):'')+
 '<a class="arc-mail" data-copy-link="links.join" href="mailto:chungh@sjcu.ac.kr">가입 문의</a></nav>'+
 '<a href="./admin.html" class="arc-join">가입 신청　↗</a>';
 header.querySelector('.arc-mail').href=document.querySelector('footer [data-copy-link="links.join"]')?.href||defaultCopy['links.join'];
}
function dismiss(except){
 for(const group of header.querySelectorAll('details[open]'))if(group!==except)group.open=false;
}
if(header){
 const footer=document.querySelector('footer');
 footer.className='arc-foot';
 footer.innerHTML='<div>'+brand+'<span data-copy="footer.description"></span></div><div><img class="arc-univ" src="./assets/univ-logo.jpg" alt="세종사이버대학교"><div class="arc-social">'+
 [['join','가입 문의'],['discord','Discord'],['github','GitHub'],['notion','Notion']].map(([key,name])=>'<a data-copy-link="links.'+key+'" target="_blank" rel="noopener">'+name+'</a>').join('')+'</div></div>';
 applyCopy(footer,defaultCopy);
 nav(page);
 const toggle=()=>header.querySelector('.arc-toggle');
 const close=()=>{dismiss();toggle().setAttribute('aria-expanded','false')};
 document.addEventListener('click',e=>{
  if(!header.contains(e.target)||e.target.closest('a'))return close();
  dismiss(e.target.closest('details'));
  if(e.target.closest('.arc-toggle'))toggle().setAttribute('aria-expanded',String(toggle().getAttribute('aria-expanded')!=='true'));
 });
 document.addEventListener('focusin',e=>{if(!header.contains(e.target))close()});
 header.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const item=header.querySelector('details[open]');
  if(item){item.open=false;item.querySelector('summary').focus()}
  else{close();toggle().focus()}
 });
 import('./supabase-client.js').then(({client})=>{
  client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')nav()});
 }).catch(()=>{});
 if(page!=='home'){
  import('./supabase-client.js').then(async({client})=>{
   const {content}=await createCopyApi(client).read();
   applyCopy(footer,content);applyCopy(header,content);
  }).catch(()=>{});
 }
}
