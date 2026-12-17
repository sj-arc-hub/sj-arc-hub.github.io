import {esc,external} from './community-core.js?v=20261213';
import {mediaView} from './gallery-view.js?v=20261213';

function details(text){
  if(!text?.trim())return '';
  const paragraphs=text.trim().split(/\n\s*\n/).filter(Boolean);
  const body=paragraphs.map(part=>`<p>${esc(part)}</p>`);
  if(text.length<=280)return body.join('');
  // Keep the first paragraph visible when the editor provides a short summary.
  const lead=body.length>1&&paragraphs[0].length<=280
    ?body.shift()
    :`<p class="project-excerpt">${esc([...paragraphs[0]].slice(0,140).join(''))}…</p>`;
  return `${lead}<details><summary>프로젝트 설명 더 보기</summary>${body.join('')}</details>`;
}
function project(p,featured){
  const tags=(p.technologies||'').split(/[,，]/).map(s=>s.trim()).filter(Boolean);
  return `<article class="showcase${featured?' featured':''}" id="project-${esc(p.id)}">
    <div class="demo">${mediaView({...p,caption:p.title})}</div>
    <div class="project-story">
      ${featured?'<div class="club-label">대표 프로젝트</div>':''}
      <h2>${esc(p.title)}</h2>
      ${details(p.description)}
      ${tags.length?`<ul class="technologies" aria-label="사용 기술">${tags.map(tag=>`<li>${esc(tag)}</li>`).join('')}</ul>`:''}
      ${external(p.source_url,'코드·관련 자료 ↗')}
    </div>
  </article>`;
}
export function showcase(projects){
  const [first,...others]=projects;
  return project(first,true)+(others.length?`<div class="project-list">${others.map(p=>project(p,false)).join('')}</div>`:'');
}
export function activityPreview(clip){
  return `<section class="showcase featured">
    <div class="demo"><div class="video-shell"><video controls playsinline preload="none" aria-label="${esc(clip.title)}" ${clip.poster?`poster="${esc(clip.poster)}"`:''} src="${esc(clip.src)}"></video></div>
      <p class="video-link"><a href="${esc(clip.src)}" target="_blank" rel="noopener">원본 영상 열기 ↗</a></p>
    </div>
    <div class="project-story"><div class="club-label">활동 미리보기</div>
      <h2>${esc(clip.title)}</h2>
      <p>첫 프로젝트를 소개하기 전에, 학우님들의 실습 현장을 영상으로 먼저 만나보세요.</p>
      <a href="./SJ-ARC-Home.dc.html#films">현장 영상 더 보기　→</a>
    </div>
  </section>`;
}
