// A dedicated album keeps home video overrides under the existing media policies.
export const albumId='d322f0ce-17ab-4c80-9d1f-703be8571329';
export const heroOrder=[7,3,5,4];
export const displayOrder=[7,8,3,4,5,1,2,6];
const names=['','10월 옥상 비행 실습','야간 비행장 모임','조종기 화면 살펴보기','실내 기체 점검','눈 내린 캠퍼스에서','실습 모니터 기록','옥상에서 함께한 비행','Gazebo 시뮬레이션'];
const labels={7:'옥상 비행',3:'조종기',5:'야외 실습',4:'기체 점검'};
const times=['','10','14','13','35','13','12','11','17'];
export function library(rows=[],videoUrl,photoUrl){
 const clips={};
 for(const n of displayOrder){
  const row=rows.find(r=>r.sort_order===n);
  const base='./assets/films/'+n;
  const custom=row?.active&&row.media_kind==='video'&&videoUrl(row.path);
  const [title,label,duration]=(row?.caption||'').split('|');
  clips[n]={n,row,title:custom?title:names[n],label:custom?label:labels[n],duration:custom?duration:'00:'+times[n],
   src:custom||base+'.mp4',poster:custom?photoUrl(row.poster_path):base+'.jpg',custom:!!custom};
 }
 return clips;
}
export async function readFilms(client){
 const {data,error}=await client.from('album_photos').select('*').eq('album_id',albumId).order('updated_at',{ascending:false});
 if(error)throw error;
 return data;
}
