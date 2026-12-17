import {nav} from './site-shell.js?v=1215';
import {clubIntro} from './club-intro.js';
import {client,auth,message,errorText,result,photoUrl} from './community-core.js?v=20261213';
import {videoUrl} from './gallery-view.js?v=20261213';
import {library,readFilms} from './film-library.js';
import {showcase,activityPreview} from './project-view.js';
import {loadVisits,canCountVisit} from './site-visits.js';

const view=document.getElementById('view');
let account={};
try {
  account=await auth();
  nav('projects',account);
  const projects=await result(client.from('club_projects').select('*').eq('published',true).order('sort_order').order('updated_at',{ascending:false}));
  const intro=clubIntro('PROJECTS','프로젝트','학우님들이 직접 만든 드론과 프로그램을 시연 영상과 함께 소개합니다.',
    account.admin?'<a class="primary" href="./manage.html?section=projects">결과물 관리</a>':'');
  if(projects.length){
    view.innerHTML=intro+showcase(projects);
  }else{
    const rows=await readFilms(client).catch(()=>[]);
    view.innerHTML=intro+activityPreview(library(rows,videoUrl,photoUrl)[3]);
  }
  message('');
  if(location.hash.startsWith('#project-'))document.getElementById(location.hash.slice(1))?.scrollIntoView();
}catch(e){
  nav('projects',account);
  message(['42P01','PGRST205'].includes(e.code)?'프로젝트 결과물 공간을 준비하고 있습니다.':errorText(e),true);
}
if(canCountVisit(location))loadVisits(client).catch(()=>{});
