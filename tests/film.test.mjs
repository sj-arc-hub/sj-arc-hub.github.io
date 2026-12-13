import test from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import {library,heroOrder,displayOrder} from '../film-library.js';

test('eight complete clips, four hero positions and the original university footer',async()=>{
 const clips=library();
 assert.equal(new Set(displayOrder).size,8);
 assert.equal(new Set(heroOrder).size,4);
 for(const n of heroOrder)assert.ok(clips[n].label);
 for(const c of Object.values(clips)){
  for(const path of [c.poster,c.src])await access(new URL('../'+path,import.meta.url));
 }
 const html=await readFile(new URL('../SJ-ARC-Home.dc.html',import.meta.url),'utf8');
 assert.match(html,/<footer[^]*assets\/univ-logo.jpg" alt="세종사이버대학교"/);
 for(const name of ['Team','Levels','Gallery','Projects','Board'])assert.ok(html.includes('SJ-ARC-'+name+'.dc.html'));
});
test('replacing and restoring a hero clip also updates its full playback entry',()=>{
 const row={sort_order:7,active:true,media_kind:'video',path:'new.mp4',poster_path:'new.webp',caption:'새 활동|비행|00:22'};
 const read=()=>library([row],x=>x,x=>x);
 assert.equal(read()[heroOrder[0]].src,'new.mp4');
 assert.equal(read()[displayOrder[0]].poster,'new.webp');
 assert.equal(read()[7].duration,'00:22');
 assert.equal(read()[8].src,library()[8].src);
 row.active=false;
 assert.equal(read()[7].src,library()[7].src);
 assert.equal(read()[7].row,row);
});
