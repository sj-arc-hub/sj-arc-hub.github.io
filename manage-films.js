import {client,result,esc,field,modal,saveRecord,fail,photoUrl,check} from './community-core.js?v=20261213';
import {videoUrl} from './gallery-view.js?v=20261213';
import {prepareVideo} from './video-upload.js?v=20261214';
import {albumId,displayOrder,heroOrder,library,readFilms} from './film-library.js';
let clips;
export async function filmManagement(){
 clips=library(await readFilms(client),videoUrl,photoUrl);
 return '<h2>홈 영상</h2><p>첫 화면에서는 각 영상의 처음 6초가 무음으로 반복됩니다. 가로 영상을 권장합니다. 현장 영상 목록에는 전체 길이로 표시됩니다.</p><p>교체한 영상은 공개 저장소에 남습니다. 원래 영상으로 되돌릴 수도 있습니다.</p><div class="grid">'+displayOrder.map(n=>{
 const c=clips[n],i=heroOrder.indexOf(n);
 const where=[i>=0?'첫 화면 '+(i+1):'',n===8?'시뮬레이션':n===4?'기체 점검':'','현장 영상'].filter(Boolean).join(' · ');
 return `<article class="card"><video style="width:100%;aspect-ratio:16/9;background:#10231d" controls playsinline preload="none" src="${esc(c.src)}" poster="${esc(c.poster)}"></video><div class="card-body"><small>${where}</small><h3>${esc(c.title)}</h3><button class="primary" data-action="film" data-id="${n}">영상 교체</button></div></article>`;
 }).join('')+'</div>';
}
export function filmForm(id,saved){
 const c=clips[id],hero=heroOrder.includes(c.n);
 modal('홈 영상 교체',field('title','영상 제목',c.title,'required maxlength="60"')+
 (hero?field('label','첫 화면 짧은 이름',c.label,'required maxlength="5"'):'')+
 '<label>새 영상 · MP4 또는 WebM, 최대 50MB<input name="clip" type="file" accept="video/mp4,video/webm"></label><video id="local-film" controls muted playsinline hidden style="width:100%;max-height:32vh"></video><p>저장하면 바로 공개됩니다. 소리가 있는 파일은 전체 영상 재생 시 소리도 공개됩니다.</p>'+
 (c.custom?check('resetClip','기본 영상으로 복원',false):'')+'<p role="status" id="film-message"></p>',async d=>{
  if(d.has('resetClip')){
   await saveRecord('album_photos',{active:false},c.row);
   return saved('기본 영상으로 복원했습니다.');
  }
  const title=d.get('title').trim(),label=d.get('label')?.trim()||'',file=d.get('clip');
  if(!title||hero&&!label||/[|]/.test(title+label))fail('제목과 짧은 이름을 확인하세요. | 문자는 사용할 수 없습니다.');
  if(!file?.size)fail('교체할 영상을 선택하세요.');
  const msg=document.querySelector('#film-message');
  try{
  msg.textContent='영상을 확인하고 있습니다…';
  let media;
  try{media=await prepareVideo(file)}catch(e){fail(e.message)}
  if(!media.poster||!Number.isFinite(media.duration))fail('미리보기를 만들 수 없습니다. MP4로 변환해 주세요.');
  const sec=Math.max(1,Math.round(media.duration));
  const duration=[Math.floor(sec/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':');
  const album=await result(client.from('albums').select('id').eq('id',albumId).maybeSingle());
  if(!album)await saveRecord('albums',{id:albumId,title:'홈 영상',published:true,category:'기타'});
  msg.textContent='업로드 중입니다. 창을 열어 두세요.';
  const path='video/'+crypto.randomUUID()+'.'+media.ext,poster_path='gallery/'+crypto.randomUUID()+'.webp';
  await result(client.storage.from('sjarc-videos').upload(path,file,{contentType:media.mime}));
  await result(client.storage.from('sjarc-media').upload(poster_path,media.poster,{contentType:'image/webp'}));
  await saveRecord('album_photos',{album_id:albumId,path,poster_path,caption:[title,label,duration].join('|'),sort_order:c.n,media_kind:'video',active:true,...(!c.row?{id:albumId.slice(0,-1)+id}:{})},c.row);
  await saved('홈 영상을 교체했습니다. 홈페이지를 새로 열어 확인하세요.');
  }finally{msg.textContent=''}
 });
 const v=document.querySelector('#local-film'),form=document.querySelector('#dialog-form');
 let url;
 form.elements.clip.onchange=e=>{
  if(url)URL.revokeObjectURL(url);
  const file=e.target.files[0];v.hidden=!file;
  if(file)v.src=url=URL.createObjectURL(file);
 };
 form.closest('dialog').addEventListener('close',()=>{v.pause();if(url)URL.revokeObjectURL(url)},{once:true});
}
