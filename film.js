import {library,heroOrder as order,displayOrder,readFilms} from './film-library.js';
const $=s=>document.querySelector(s),reel=$('#reel'),pause=$('#pause'),dialog=$('.cinema dialog'),player=dialog.querySelector('video'),sim=$('.screen video');
const menu=$('.menu');
document.addEventListener('click',e=>{if(!menu.querySelector('summary').contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
const heading=$('.title h1');
function accent(){
 if(heading.textContent.endsWith('.')&&!heading.querySelector('span')){
  const dot=document.createElement('span');dot.textContent='.';
  heading.replaceChildren(heading.textContent.slice(0,-1),dot);
 }
 heading.classList.toggle('long',heading.textContent.length>22);
}
new MutationObserver(accent).observe(heading,{childList:true});
accent();
const editor=location.search.includes('copy-preview');
if(editor)$('.curriculum').open=true;
let current=0,selected=7,manual=editor||matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false;
let clips=library();
const buttons=order.map((n,i)=>{
 const b=document.createElement('button');
 b.onclick=()=>change(i);$('#shots').append(b);return b;
});
function play(){if(visible&&!manual&&!dialog.open&&!document.hidden)reel.play().catch(state)}
function change(i){
 current=i;
 buttons.forEach((b,j)=>{b.classList.toggle('active',j===i);b.style.removeProperty('--progress')});
 const c=clips[order[i]];
 reel.poster=c.poster;reel.src=c.src;reel.style.objectPosition=i===0&&!c.custom?'82% center':'center';play();
}
function state(){pause.textContent=reel.paused?'▶':'Ⅱ';pause.setAttribute('aria-label',reel.paused?'영상 재생':'영상 일시정지')}
reel.onplay=reel.onpause=state;
pause.onclick=()=>{manual=!reel.paused;manual?reel.pause():play()};
function advance(){change((current+1)%order.length)}
reel.ontimeupdate=()=>{
 buttons[current].style.setProperty('--progress',Math.min(100,reel.currentTime/6*100)+'%');
 if(!reel.paused&&reel.currentTime>=6)advance();
};
reel.onended=advance;
document.addEventListener('visibilitychange',()=>document.hidden?reel.pause():play());
function watch(n){
 reel.pause();sim.pause();dialog.querySelector('strong').textContent=clips[n].title;
 player.src=clips[n].src;dialog.showModal();player.play().catch(()=>{});
}
dialog.querySelector('button').onclick=()=>dialog.close();
dialog.onclose=()=>{player.pause();player.removeAttribute('src');player.load();play()};
$('#watch').onclick=()=>watch(order[current]);$('[data-film]').onclick=()=>watch(4);
const list=displayOrder.map((n,i)=>{
 const b=document.createElement('button');
 b.onmouseenter=b.onfocus=()=>preview(n);
 b.onclick=()=>{preview(n);watch(n)};$('#list').append(b);return {b,n};
});
function preview(n){
 selected=n;$('.preview img').src=clips[n].poster;$('.preview img').alt=clips[n].title;
 list.forEach(x=>x.b.classList.toggle('active',n===x.n));
}
$('.preview').onclick=()=>watch(selected);
function render(){
 buttons.forEach((b,i)=>{
  const number=document.createElement('span');number.textContent='0'+(i+1);
  b.replaceChildren(number,' '+clips[order[i]].label);
 });
 list.forEach(({b,n},i)=>{
  const number=document.createElement('b'),time=document.createElement('small');
  number.textContent='0'+(i+1);time.textContent=clips[n].duration+'　▶';
  b.replaceChildren(number,clips[n].title,time);
 });
 $('[data-film]').textContent='▶　'+clips[4].title+' 영상 보기';
 $('.screen small').textContent=clips[8].title;
 if(sim.getAttribute('src')!==clips[8].src){sim.poster=clips[8].poster;sim.src=clips[8].src}
 preview(selected);
 if(reel.getAttribute('src')!==clips[order[current]].src)change(current);
 state();
}
render();
const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;visible?play():reel.pause()});
const load=async()=>{
 const {client,photoUrl}=await import('./community-core.js?v=20261213');
 const {videoUrl}=await import('./gallery-view.js?v=20261213');
 const rows=await readFilms(client);
 if(rows.length){clips=library(rows,videoUrl,photoUrl);render()}
};
Promise.race([load().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,1100))]).then(()=>observer.observe(reel));
