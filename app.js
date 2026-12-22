'use strict';
// Angular brush footprint: eight straight edges, a flat advancing edge, and bounded shoulders.
 // It is a real vector polygon, never a visual stamp or circle; the forward edge cannot overshoot b.
function atlasBrushRing(a,b,r,depth,t=1){
 const d=dist(a,b);if(d<1e-9||t<=0||!Number.isFinite(d))return [];
 const x=(b[0]-a[0])/d,y=(b[1]-a[1])/d,q=lerp(a,b,t),ax=Math.min(depth,r,d*.5+.002);
 const point=(p,along,across)=>[Math.round((p[0]+x*along-y*across)*1e7)/1e7,Math.round((p[1]+y*along+x*across)*1e7)/1e7];
 const ring=[point(q,0,-r*.62),point(q,0,r*.62),point(q,-ax,r),point(a,-ax,r),point(a,-2*ax,r*.62),point(a,-2*ax,-r*.62),point(a,-ax,-r),point(q,-ax,-r)];
 ring.push(ring[0].slice());return ring
}
// Clip legacy strokes to the opposing effective territory, excluding water and third parties.
function atlasLegacyBrushArea(side,ring){
 const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),b=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],mask=[[ring]];
 const near=ps=>ps.filter(p=>{const r=p[0];if(!r?.length)return false;let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;for(const q of r){loX=Math.min(loX,q[0]);loY=Math.min(loY,q[1]);hiX=Math.max(hiX,q[0]);hiY=Math.max(hiY,q[1])}return loX<=b[2]&&hiX>=b[0]&&loY<=b[3]&&hiY>=b[1]});
 const add=(a,p)=>a.length&&p.length?vectorClip.union(a,p):a.length?a:p,sub=(a,p)=>a.length&&p.length?vectorClip.difference(a,p):a;
 let base=[],land=[];
 for(const g of G.countries){const n=near(g.polys);if(!n.length)continue;const p=vectorClip.intersection(mask,n);land=add(land,p);if(S.base[g.id]===side)base=add(base,p)}
 for(const c of S.claims){const n=near(c.polys);if(!n.length)continue;const p=vectorClip.intersection(land,n);base=c.owner===side?add(base,p):sub(base,p)}
 let live=base;
 for(const c of S.occ){const n=near(c.polys);if(!n.length)continue;const p=vectorClip.intersection(land,n);live=c.owner===side?add(live,p):!c.owner?add(sub(live,p),vectorClip.intersection(base,p)):sub(live,p)}
 return live
}
const $=id=>document.getElementById(id), C=$('map'), G=window.GEO, img=new Image();let ctx=C.getContext('2d');const occCanvas=document.createElement('canvas');img.onload=()=>draw();const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),num=x=>Math.round(x).toLocaleString('ko-KR'),uid=()=>Math.random().toString(36).slice(2,10),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),copy=x=>JSON.parse(JSON.stringify(x)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),palette=['#7699ad','#c5a173','#8c9f6d','#bb7d81','#9b86bb','#b7b476','#719e99','#c38f70','#7590bf','#b7a0ad','#869cbd','#c6b574','#8cae85','#ae8b6d','#9c9fca','#7fa6b1','#c698a0','#9ea47e','#c4a38d','#7a9888','#a79cbc','#b98c7a','#82a9a2','#b5a76b'];
let S, speed=0, actor='', tool='select', tab='nation', chosen=null, points=[], hover=null, view={lon:16,lat:49,z:19}, W=1,H=1, history=[],importMode='save', imported=[], pres='';const layers={relief:false,road:true,river:true,politics:true,occupation:true,units:true,city:true,front:true,preset:true,labels:true};const layerNames={relief:'실제 음영 지형',road:'상세 도로 지도',river:'하천',politics:'법적 국경',occupation:'실효 지배 / 점령',units:'군사 부대',city:'도시',front:'전선 / 명령',preset:'보조 영토 분할',labels:'지도 이름 / 라벨'};
const riverBoxes=G.rivers.map(r=>r.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[180,90,-180,-90]));
const cityData=[['서울',126.978,37.566],['평양',125.75,39.03],['부산',129.075,35.18],['인천',126.705,37.456],['대전',127.385,36.35],['함흥',127.54,39.92],['신의주',124.4,40.1],['청진',129.78,41.8],['베이징',116.4,39.9],['상하이',121.47,31.23],['선양',123.43,41.8],['하얼빈',126.64,45.76],['블라디보스토크',131.89,43.12],['창춘',125.32,43.82],['난징',118.8,32.06],['도쿄',139.69,35.68],['타이베이',121.56,25.03],['우한',114.3,30.6],['충칭',106.55,29.56],['베를린',13.4,52.52],['파리',2.35,48.86],['런던',-.12,51.5],['바르샤바',21.01,52.23],['프라하',14.42,50.08],['빈',16.37,48.2],['로마',12.5,41.9],['모스크바',37.62,55.75],['키이우',30.52,50.45],['민스크',27.56,53.9],['빌뉴스',25.28,54.69],['리가',24.1,56.95],['탈린',24.75,59.44],['그단스크',18.65,54.35],['칼리닌그라드',20.51,54.71],['브로츠와프',17.04,51.11],['크라쿠프',19.94,50.06],['부다페스트',19.04,47.5],['마르세유',5.37,43.3],['리옹',4.84,45.76],['보르도',-.58,44.84],['비시',3.42,46.13],['마드리드',-3.7,40.42],['리스본',-9.14,38.72],['이스탄불',28.97,41],['헬싱키',24.94,60.17],['스톡홀름',18.07,59.33],['오슬로',10.75,59.91],['코펜하겐',12.57,55.68],['암스테르담',4.9,52.37],['브뤼셀',4.35,50.85],['뮌헨',11.58,48.14],['함부르크',9.99,53.55],['부쿠레슈티',26.1,44.43],['소피아',23.32,42.7],['아테네',23.73,37.98],['벨그라드',20.46,44.82],['뉴델리',77.2,28.6],['카이로',31.24,30.04],['뉴욕',-74,40.71],['워싱턴',-77.03,38.9],['멕시코시티',-99.13,19.43],['상파울루',-46.63,-23.55],['시드니',151.21,-33.87]];
const ko={Germany:'독일',France:'프랑스',Poland:'폴란드',Russia:'러시아',China:'중국','South Korea':'대한민국','North Korea':'북한',Japan:'일본',Lithuania:'리투아니아',Italy:'이탈리아','United Kingdom':'영국',Austria:'오스트리아',Czechia:'체코',Slovakia:'슬로바키아',Ukraine:'우크라이나',Belarus:'벨라루스',Belgium:'벨기에',Netherlands:'네덜란드',Spain:'스페인',Hungary:'헝가리',Romania:'루마니아'};
const P={prussia:[{name:'동프로이센 (개략)',ring:[[19,54],[19.5,55.6],[22.9,55.3],[22.8,53.7],[20.4,53.4]]},{name:'포젠 (개략)',ring:[[15.3,53.4],[18.5,53.2],[18.9,51.7],[16.3,51.4]]},{name:'슐레지엔 (개략)',ring:[[14.5,51.5],[17.5,51.9],[19.2,50.1],[17.2,49.7],[15,50.7]]},{name:'리투아니아 (현대 윤곽)',geo:'Lithuania'},{name:'폴란드 (현대 윤곽)',geo:'Poland'}],vichy:[{name:'비시 프랑스 남부 (개략)',ring:[[-1.5,46.3],[.5,46.7],[2.7,46.4],[4.7,46.8],[6.6,46.1],[7.7,44],[5.4,42.8],[2.9,42.4],[0,42.8],[-1.7,43.4]]},{name:'프랑스 전체 (현대 윤곽)',geo:'France'}],alt:[{name:'발트 지역',geo:'Lithuania'},{name:'폴란드 지역',geo:'Poland'},{name:'우크라이나 지역',geo:'Ukraine'},{name:'대독일 핵심 지역 (현대 윤곽)',geo:'Germany'},{name:'프랑스 지역',geo:'France'}]};
const country=id=>S.countries.find(c=>c.id===id),color=id=>country(id)?.color||'#9ca7a0',name=id=>country(id)?.name||'미지정',date=()=>new Date(S.time).toISOString().slice(0,10),log=(title,detail,type='사건')=>{S.logs.unshift({date:date(),title,detail,type});if(S.logs.length>400)S.logs.pop()};
const ringRayCache=new WeakMap();function ringContains(p,r){let hit=false,x=p[0],y=p[1];if(r.length<80){for(let i=0,j=r.length-1;i<r.length;j=i++){let a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
let idx=ringRayCache.get(r);if(!idx){let min=Infinity,max=-Infinity;for(const a of r){min=Math.min(min,a[1]);max=Math.max(max,a[1])}const n=Math.min(128,Math.max(8,Math.ceil(Math.sqrt(r.length)))),scale=n/(max-min||1),bins=Array.from({length:n},()=>[]);for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if(a[1]===b[1])continue;const lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1]),v=[a[0],a[1],b[0],b[1]];for(let k=clamp(Math.floor((lo-min)*scale),0,n-1);k<=clamp(Math.floor((hi-min)*scale),0,n-1);k++)bins[k].push(v)}idx={min,max,scale,n,bins};ringRayCache.set(r,idx)}if(y<idx.min||y>idx.max)return false;for(const a of idx.bins[clamp(Math.floor((y-idx.min)*idx.scale),0,idx.n-1)])if((a[1]>y)!==(a[3]>y)&&x<(a[2]-a[0])*(y-a[1])/(a[3]-a[1])+a[0])hit=!hit;return hit}function contains(p,polys){return polys.some(r=>ringContains(p,r[0])&&!r.slice(1).some(h=>ringContains(p,h)))}
function legal(p){for(let i=S.claims.length-1;i>=0;i--)if(contains(p,S.claims[i].polys))return S.claims[i].owner;for(let g of G.countries)if(S.base[g.id]&&contains(p,g.polys))return S.base[g.id];return null}function control(p){for(let i=S.occ.length-1;i>=0;i--)if(contains(p,S.occ[i].polys))return S.occ[i].owner||legal(p);return legal(p)}function allied(a,b){return !!a&&!!b&&(a===b||country(a)?.alliance&&country(a).alliance===country(b)?.alliance)}
function newCountry(n,c=palette[S.countries.length%palette.length],alliance='',mode='수동',parent=null){let id='n'+uid();S.countries.push({id,name:n,color:c,alliance,mode,parent});return id}
function makeWorld(mode){S={time:Date.UTC(1939,8,1),countries:[],base:{},claims:[],occ:[],fronts:[],units:[],cities:cityData.map((a,i)=>({id:'city'+i,name:a[0],p:[a[1],a[2]]})),logs:[],battles:[],mode};history=[];points=[];chosen=null;speed=0;tool='select';if(mode!=='blank'){G.countries.forEach((g,i)=>{let id='n'+g.id;S.countries.push({id,name:ko[g.name]||g.name,color:palette[i%palette.length],alliance:'',mode:'수동',parent:null});S.base[g.id]=id})}if(mode==='modern')S.time=Date.UTC(2026,0,1);if(mode==='demo'){let a=newCountry('청색 연방','#7296b5','청색'),b=newCountry('적색 연맹','#b87d70','적색');S.claims.push({owner:a,polys:[[[[7,53.7],[17,53.7],[17,47.4],[7,47.4]]]]},{owner:b,polys:[[[[17,53.7],[27,53.7],[27,47.4],[17,47.4]]]]});actor=a;let f=makeFront(a,b,[[17,53.3],[17,48.1]],[20,50.7],'공세');f.terrain='자동';f.count=24;f.enemy=20;S.fronts.push(f);for(let i=0;i<4;i++)S.units.push({id:uid(),owner:a,name:`제${i+1}사단`,p:[15.9,49+i*1.2],battalions:6,size:700,front:f.id});log('가상 전황 시작','청색 연방과 적색 연맹은 실제 국가가 아닌 예시 세력.','시나리오')}else{actor=S.countries[0]?.id||newCountry('새 국가');if(['1795','1914','1939','1940'].includes(mode)){S.time=Date.UTC(+mode,mode==='1940'?5:0,1);const ger=S.countries.find(c=>c.name==='독일')?.id,pol=S.countries.find(c=>c.name==='폴란드')?.id;if(mode==='1795'||mode==='1914'){let p=P.prussia;for(let r of p.slice(0,3))S.claims.push({owner:ger,polys:[[r.ring]]});if(mode==='1795'&&pol){let rus=S.countries.find(c=>c.name==='러시아')?.id;let g=G.countries.find(x=>x.name==='Poland');if(g&&rus)S.base[g.id]=rus}}if(mode==='1940'){let v=newCountry('비시 프랑스','#b6a585');S.claims.push({owner:v,polys:[[P.vichy[0].ring]]});actor=v}log('개략 역사 프리셋','현대 윤곽에 일부 개략 역사 경계를 덧붙인 편집 시작점. 역사적 정확성 미검증.','시나리오')}}log('세계 초기화','모든 국가를 자유롭게 편집할 수 있습니다.');view={lon:16,lat:49,z:19};refresh()}
function makeFront(a,b,line,target,kind){let lengths=line.slice(1).map((p,i)=>dist(line[i],p)),total=lengths.reduce((a,b)=>a+b,0),left=total/2,mid=line[0];for(let i=0;i<lengths.length;i++){if(left<=lengths[i]){mid=lerp(line[i],line[i+1],left/(lengths[i]||1));break}left-=lengths[i]}return{id:uid(),name:kind+' '+(S.fronts.length+1),owner:a,enemyOwner:b,line,target,delta:[target[0]-mid[0],target[1]-mid[1]],kind,count:12,enemy:12,size:700,progress:0,loss:0,enemyLoss:0,terrain:'자동',state:'대기',auto:true,hold:false,encircled:false,age:0}}
function frontLine(f,p=f.progress){return f.line.map(x=>[x[0]+f.delta[0]*p,x[1]+f.delta[1]*p])}function strip(f,a,b){return [[...frontLine(f,a),...frontLine(f,b).reverse()]]}
function snapshot(){const {claims,occ,...rest}=S;const saved=copy(rest);saved.claims=claims.slice();saved.occ=occ.slice();history.push(saved);if(history.length>(atlasLowMemory()?3:12))history.shift()}
function commit(title,detail){log(title,detail);refresh()}
function applyRegion(polys,owner,kind){snapshot();if(kind==='claim'&&country(owner)?.parent){S.occ.push({owner,polys:copy(polys)});commit('임시 통치 구역 지정',name(owner)+' 행정 통제 / 법적 국경 유지')}else if(kind==='claim'){S.claims.push({owner,polys:copy(polys)});S.occ.push({owner:null,polys:copy(polys)});commit('영토 변경',name(owner)+'에 영토 배정')}else{S.occ.push({owner:kind==='liberate'?null:owner,polys:copy(polys)});commit(kind==='liberate'?'해방·반환':'점령 변경',kind==='liberate'?'법적 영유국의 통제 복구':name(owner)+' 실효 지배 지역 변경')}}
function riverNear(p){for(const l of G.rivers){if(Math.abs(l[0][0]-p[0])>5&&Math.abs(l[l.length-1][0]-p[0])>5)continue;for(let i=1;i<l.length;i++){let a=l[i-1],b=l[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);if(dist(p,[a[0]+dx*t,a[1]+dy*t])<.045)return true}}return false}
function tick(){snapshot();S.time+=86400000;for(let f of S.fronts){if(!f.auto||f.progress>=1||f.state==='실패'||country(f.owner)?.mode==='정지')continue;if(f.hold){f.state='교착';continue}f.age++;let a=f.progress,step=.055+Math.random()*.035,mid=lerp(frontLine(f,a)[0],frontLine(f,a)[1],.5),next=[mid[0]+f.delta[0]*step,mid[1]+f.delta[1]*step];let terrain=f.terrain==='자동'?(riverNear(next)?'강':'평지'):f.terrain;let ratio=(f.count+.5)/(f.enemy+.5),chance=clamp(.48+(ratio-1)*.19, .16,.85);if(terrain==='강'||terrain==='산악')chance*=.55;let won=f.kind==='후퇴'||Math.random()<chance;let loss=f.kind==='후퇴'?0:Math.min(f.count*f.size-f.loss,Math.round(f.count*f.size*(.001+Math.random()*.002)));f.loss+=Math.max(0,loss);f.enemyLoss+=Math.round(f.enemy*f.size*.001);if(won){let b=clamp(a+step*(terrain==='산악'?.4:1),0,1);let poly=[strip(f,a,b)];let p=lerp(frontLine(f,b)[0],frontLine(f,b)[1],.5),orig=legal(p),lib=allied(orig,f.owner)&&orig!==f.owner;S.occ.push({owner:f.kind==='후퇴'?f.enemyOwner:(lib?null:f.owner),polys:poly});f.progress=b;f.state=b===1?'목표 도달':'진행';if(lib)log('동맹 영토 해방',name(orig)+'의 법적 영토 반환','해방');if(b===1)log(f.name+' 목표 도달',name(f.owner)+' 명령 종료','전투')}else{f.state='교착';if(terrain==='강'||terrain==='산악'){f.hold=true;log(f.name+' 지형 교착',terrain+' 게임 판정으로 자동 정지','전투')}else if(f.age>7&&ratio<.75&&Math.random()<.2){f.state='실패';log(f.name+' 실패','게임 판정으로 공세 종료','전투')}}let battle={id:uid(),date:date(),front:f.id,name:f.name+' · '+(won?'진행':'교착'),terrain,won,loss:Math.max(0,loss),p:mid};S.battles.unshift(battle);if(S.battles.length>300)S.battles.pop();if(!won||f.age%4===0)log(battle.name,terrain+' / 모의 손실 '+num(loss)+'명','전투');for(let u of S.units.filter(u=>u.front===f.id)){let j=S.units.filter(x=>x.front===f.id).indexOf(u),n=S.units.filter(x=>x.front===f.id).length;let l=frontLine(f);u.p=lerp(l[0],l[1],(j+.5)/n)}}refresh()}
const atlasCoarsePointer=matchMedia('(pointer:coarse)');function atlasLowMemory(){return atlasCoarsePointer.matches||W<950||(navigator.deviceMemory||8)<=4}function resize(){const r=C.getBoundingClientRect();if(r.width<1||r.height<1)return;W=r.width;H=r.height;const profile=window.atlasQuality||'auto',cap=profile==='sharp'?2.5:profile==='fast'?1:atlasLowMemory()?1.25:2.0,pixels=profile==='sharp'?3600000:profile==='fast'?650000:atlasLowMemory()?1000000:2100000;const d=Math.min(devicePixelRatio||1,cap,Math.sqrt(pixels/(W*H))),w=Math.max(1,Math.round(W*d)),h=Math.max(1,Math.round(H*d));if(C.width!==w||C.height!==h){C.width=w;C.height=h}ctx.setTransform(C.width/W,0,0,C.height/H,0,0);draw()}
const project=p=>[(p[0]-view.lon)*view.z+W/2,(view.lat-p[1])*view.z+H/2],unproject=p=>[(p[0]-W/2)/view.z+view.lon,view.lat-(p[1]-H/2)/view.z];function pathRing(r){r.forEach((p,i)=>{let q=project(p);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath()}function polyPath(polys){ctx.beginPath();for(let r of polys)for(let ring of r)pathRing(ring)}function linePath(r){ctx.beginPath();r.forEach((p,i)=>{let q=project(p);i?ctx.lineTo(...q):ctx.moveTo(...q)})}function strokeLine(r,c,w=1,d=[]){linePath(r);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(d);ctx.stroke();ctx.setLineDash([])}function textAt(s,p,size=12,c=atlasLook().label,outline=true){if(!layers.labels)return;let q=project(p);if(q[0]<0||q[0]>W||q[1]<0||q[1]>H)return;const w=String(s).length*size*.77+9,h=size+8,r=[q[0]-w/2,q[1]-h/2,q[0]+w/2,q[1]+h/2];if(labelRects.some(b=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]))return;labelRects.push(r);ctx.font=`600 ${size}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';if(outline){ctx.lineWidth=3;ctx.strokeStyle=atlasLook().outline;ctx.strokeText(s,...q)}ctx.fillStyle=c;ctx.fillText(s,...q)}
const atlasRenderBounds=new WeakMap();let atlasPaths=new WeakMap(),atlasPathLevel=null;
const atlasExactPaths=new WeakMap();function atlasExactWorldPath(polys){let path=atlasExactPaths.get(polys);if(path)return path;path=new Path2D();for(const poly of polys)for(const ring of poly){if(ring.length<3)continue;path.moveTo(...ring[0]);for(let i=1;i<ring.length;i++)path.lineTo(...ring[i]);path.closePath()}atlasExactPaths.set(polys,path);return path}
function atlasWorldPath(polys){
 const level=Math.floor(Math.log2(Math.max(1,view.z))),tol=(atlasLowMemory()?.12:.07)/Math.pow(2,level);
 if(atlasPathLevel!==level){atlasPathLevel=level;atlasPaths=new WeakMap()}
 let path=atlasPaths.get(polys);if(path)return path;path=new Path2D();
 for(const poly of polys)for(const ring of poly){
  if(ring.length<3)continue;
  const selected=[ring[0]];let prev=ring[0];for(let i=1;i<ring.length-1;i++){const p=ring[i];if(Math.abs(p[0]-prev[0])+Math.abs(p[1]-prev[1])>=tol){selected.push(p);prev=p}}
  const use=selected.length>=3?selected:ring;path.moveTo(use[0][0],use[0][1]);for(let i=1;i<use.length;i++)path.lineTo(use[i][0],use[i][1]);path.closePath()
 }
 atlasPaths.set(polys,path);return path
}
function atlasBounds(polys){let b=atlasRenderBounds.get(polys);if(b)return b;b=[Infinity,Infinity,-Infinity,-Infinity];for(const poly of polys)for(const p of poly[0]||[]){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}atlasRenderBounds.set(polys,b);return b}
function atlasVisible(polys){const b=atlasBounds(polys);return b[2]>=view.lon-W/(2*view.z)&&b[0]<=view.lon+W/(2*view.z)&&b[3]>=view.lat-H/(2*view.z)&&b[1]<=view.lat+H/(2*view.z)}
function atlasWorldTransform(){const dx=C.width/W,dy=C.height/H;ctx.setTransform(dx*view.z,0,0,-dy*view.z,dx*(W/2-view.lon*view.z),dy*(H/2+view.lat*view.z))}
function atlasScreenTransform(){ctx.setTransform(C.width/W,0,0,C.height/H,0,0)}
let atlasLandGeo=null,atlasLandPath=null,atlasLandView='';const atlasSinglePoly=new WeakMap();function landPath(){const key=[view.lon,view.lat,view.z,W,H].join('/');if(atlasLandGeo!==G.countries||atlasLandView!==key){atlasLandGeo=G.countries;atlasLandView=key;atlasLandPath=new Path2D();for(const g of G.countries){if(!g.polys.length||!atlasVisible(g.polys))continue;for(const poly of g.polys){let arr=atlasSinglePoly.get(poly);if(!arr){arr=[poly];atlasSinglePoly.set(poly,arr)}if(atlasVisible(arr))atlasLandPath.addPath(atlasExactWorldPath(arr))}}}return atlasLandPath}
function clipLand(){if(typeof Path2D==='function'){atlasWorldTransform();ctx.clip(landPath(),'evenodd');atlasScreenTransform()}else{ctx.beginPath();for(const g of G.countries)for(const poly of g.polys)for(const ring of poly)pathRing(ring);ctx.clip('evenodd')}}
// Color styles operate on the render cache only; control and political geometry remain unchanged.
const atlasMapLooks={
 cinema:{cinema:true,sea:'#07090c',land:'#45464a',paper:'#cdd0cc',border:'#101217',label:'#e4e4de',outline:'#15171b',front:'#c9cdcb',pocket:'#ad8d8c',halo:'#0b0d11',grid:'#a6a9ae14',base:0,occ:.24,temp:.43},
 mapping:{sea:'#a5bccb',land:'#e2dfd2',paper:'#f2eee1',border:'#39494c',label:'#f9f7ef',outline:'#26383b',front:'#fff2d6',pocket:'#ffd19a',halo:'#473b36',grid:'#34566a22',base:.06,occ:.34,temp:.62},
 paper:{sea:'#c3d1d0',land:'#e9e1ca',paper:'#fbf1d3',border:'#62574b',label:'#312e27',outline:'#f6efd9',front:'#fff7dc',pocket:'#ffc380',halo:'#6d4535',grid:'#6f7b7725',base:.15,occ:.41,temp:.68},
 night:{sea:'#1f303d',land:'#67716d',paper:'#c7d5d4',border:'#202e35',label:'#f3f4ed',outline:'#14242d',front:'#fff3db',pocket:'#ffd38f',halo:'#151d26',grid:'#d0e9ef15',base:.02,occ:.32,temp:.60}
};
const atlasLook=()=>atlasMapLooks[window.atlasMapLook]||atlasMapLooks.cinema;
function atlasMixColor(a,b,t){const parse=v=>{v=String(v||'').replace('#','');if(v.length===3)v=v.split('').map(c=>c+c).join('');return /^[0-9a-f]{6}$/i.test(v)?[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)):[135,150,146]};const x=parse(a),y=parse(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function atlasTerritoryColor(id,kind='base'){const look=atlasLook();return atlasMixColor(look.cinema?atlasColorGrade(color(id),id):color(id),look.paper,look[kind]??look.base)}
function atlasGraticule(){if(!window.atlasMapGrid)return;const step=view.z<5?30:view.z<18?10:view.z<60?5:1;ctx.save();ctx.strokeStyle=atlasLook().grid;ctx.lineWidth=.65;ctx.beginPath();for(let lon=Math.ceil((view.lon-W/2/view.z)/step)*step;lon<=view.lon+W/2/view.z;lon+=step){const x=project([lon,0])[0];ctx.moveTo(x,0);ctx.lineTo(x,H)}for(let lat=Math.ceil((view.lat-H/2/view.z)/step)*step;lat<=view.lat+H/2/view.z;lat+=step){const y=project([0,lat])[1];ctx.moveTo(0,y);ctx.lineTo(W,y)}ctx.stroke();ctx.restore()}
// Cinematic presentation is independent of simulation ownership and path geometry.
function atlasCinematic(){return !!atlasLook().cinema}
const atlasGradeCache=new Map();
function atlasColorGrade(hex,id){
 const key=String(hex)+"/"+id;if(atlasGradeCache.has(key))return atlasGradeCache.get(key);
 let v=String(hex).replace('#','');if(v.length===3)v=v.split('').map(c=>c+c).join('');
 if(!/^[0-9a-f]{6}$/i.test(v))return '#80918d';
 const rgb=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255),hi=Math.max(...rgb),lo=Math.min(...rgb),d=hi-lo,l=(hi+lo)/2;
 let h=0,s=d?d/(1-Math.abs(2*l-1)):0;
 if(d){if(hi===rgb[0])h=(rgb[1]-rgb[2])/d;else if(hi===rgb[1])h=(rgb[2]-rgb[0])/d+2;else h=(rgb[0]-rgb[1])/d+4;h=(h+6)%6}
 // Keep chosen hues recognizable, enrich washed-out colors, and retain deliberate gray/white nations.
 const raw=country(id)?.name||'',fixed={'독일':'#26333d','프랑스':'#31404c','영국':'#65555b','폴란드':'#5e555f','러시아':'#42383c','우크라이나':'#39475a','이탈리아':'#4d4d44','스페인':'#8b8276','Sweden':'#293d50','Norway':'#7d8792','Finland':'#92929a','Turkey':'#454a40','Belarus':'#555958','벨라루스':'#555958','오스트리아':'#92908e','Hungary':'#746763','헝가리':'#746763','루마니아':'#68665c','Lithuania':'#424c56','리투아니아':'#424c56'};
 if(palette.includes(hex)&&fixed[raw]){atlasGradeCache.set(key,fixed[raw]);return fixed[raw]}
 let hash=0;for(const c of String(id))hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;
 const jitter=palette.includes(hex)?((hash>>>0)%97)/97-.5:0;
 const light=d<.035?clamp(l*.91,.095,.84):clamp(l*.61-.04+jitter*.24,.17,.62);
 s=d<.035?s:clamp(s*.48,.08,.36);
 const chroma=(1-Math.abs(2*light-1))*s,x=chroma*(1-Math.abs(h%2-1)),m=light-chroma/2;
 const q=h<1?[chroma,x,0]:h<2?[x,chroma,0]:h<3?[0,chroma,x]:h<4?[0,x,chroma]:h<5?[x,0,chroma]:[chroma,0,x];
 const result='#'+q.map(c=>Math.round(clamp(c+m,0,1)*255).toString(16).padStart(2,'0')).join('');
 if(atlasGradeCache.size>500)atlasGradeCache.clear();atlasGradeCache.set(key,result);return result
}
let atlasGrainTile=null,atlasGrainPatterns=new WeakMap();
function atlasGrainPattern(){
 if(!atlasGrainTile){atlasGrainTile=document.createElement('canvas');atlasGrainTile.width=128;atlasGrainTile.height=128;const x=atlasGrainTile.getContext('2d'),p=x.createImageData(128,128);let n=0x85efab;for(let i=0;i<p.data.length;i+=4){n=(Math.imul(n,1664525)+1013904223)>>>0;const v=n>>>24;p.data[i]=p.data[i+1]=p.data[i+2]=v;p.data[i+3]=v<128?24:16}x.putImageData(p,0,0)}
 let pattern=atlasGrainPatterns.get(ctx);if(!pattern){pattern=ctx.createPattern(atlasGrainTile,'repeat');if(pattern)atlasGrainPatterns.set(ctx,pattern)}return pattern
}
function atlasSeaAndCoast(){
 if(!atlasCinematic()){ctx.fillStyle=atlasLook().sea;ctx.fillRect(0,0,W,H);atlasGraticule();return}
 // Gradients and coastline strokes are painted only when the existing basemap cache changes.
 if(typeof ctx.createLinearGradient!=='function'){ctx.fillStyle=atlasLook().sea;ctx.fillRect(0,0,W,H);return}
 const g=ctx.createLinearGradient(0,0,W*.65,H);g.addColorStop(0,'#0e1116');g.addColorStop(.47,'#07090d');g.addColorStop(1,'#050608');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 atlasGraticule();
 if(typeof Path2D==='function'){
  ctx.save();atlasWorldTransform();
  // Draw each polygon separately: no connecting segments between islands or disconnected countries.
  const visible=[];for(const g of G.countries)if(atlasVisible(g.polys))for(const poly of g.polys){let arr=atlasSinglePoly.get(poly);if(!arr){arr=[poly];atlasSinglePoly.set(poly,arr)}if(atlasVisible(arr))visible.push(atlasWorldPath(arr))}
  if(window.atlasQuality!=='fast'){ctx.strokeStyle='#66717c22';ctx.lineWidth=(atlasLowMemory()?2:3.2)/view.z;for(const path of visible)ctx.stroke(path)}
  ctx.strokeStyle='#090b10';ctx.lineWidth=1.8/view.z;for(const path of visible)ctx.stroke(path);
  ctx.fillStyle=atlasLook().land;for(const path of visible)ctx.fill(path,'evenodd');ctx.restore()
 }
}
function atlasCameraFinish(){
 if(!atlasCinematic()||window.atlasQuality==='fast')return;
 ctx.save();atlasScreenTransform();
 if(window.atlasTexture!==false&&typeof ctx.createPattern==='function'){const p=atlasGrainPattern();if(p){ctx.fillStyle=p;ctx.globalAlpha=.22;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}}
 if(typeof ctx.createRadialGradient==='function'){const r=Math.hypot(W,H)*.54,g=ctx.createRadialGradient(W*.48,H*.47,r*.28,W*.48,H*.47,r);g.addColorStop(0,'#0a182900');g.addColorStop(.72,'#0a182908');g.addColorStop(1,'#0a18293c');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 ctx.restore()
}
// Actual relief is opt-in and uses the existing raster source, clipped to real land.
// No invented terrain or simulation changes are introduced by the texture.
function atlasOverlayRelief(){
 if(!atlasCinematic()||!layers.relief||!(reliefBitmap||(img.complete&&img.naturalWidth)))return;
 ctx.save();clipLand();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.68;paintRelief();ctx.restore()
}
const atlasNationLayout={key:'',occ:null,world:null,geo:null,rows:[]};
function atlasNationLabelText(id,geo){const raw=name(id);if(window.atlasLabelLanguage==='english'){const source=geo&&(raw===geo.name||raw===ko[geo.name])?geo:G.countries.find(g=>S.base[g.id]===id&&(raw===g.name||raw===ko[g.name]));if(source)return source.name.toLocaleUpperCase('en-US')}return /[A-Za-z]/.test(raw)?raw.toUpperCase():raw}
function atlasNationFont(size){return '600 '+size+'px Georgia, Times New Roman, serif'}
function atlasNationLabelMeasure(s,size){ctx.font=atlasNationFont(size);const tracking=Math.max(.6,size*.13);return {width:Array.from(s).reduce((n,c)=>n+ctx.measureText(c).width,0)+Math.max(0,Array.from(s).length-1)*tracking,tracking}}
function atlasTrackedText(s,x,y,size,tracking,angle=0,bend=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.font=atlasNationFont(size);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineCap='round';
 ctx.lineWidth=Math.max(.8,size*.065);ctx.strokeStyle='#090b10bb';ctx.fillStyle='#e4e4de';
 const glyphs=Array.from(s),widths=glyphs.map(c=>ctx.measureText(c).width),width=widths.reduce((n,v)=>n+v,0)+tracking*Math.max(0,glyphs.length-1);
 let a=-width/2;
 for(let i=0;i<glyphs.length;i++){const u=a+widths[i]/2,t=u/Math.max(1,width/2),py=bend*(1-t*t);
  ctx.save();ctx.translate(u,py);ctx.rotate(Math.atan(-4*bend*t/Math.max(1,width)));ctx.strokeText(glyphs[i],0,0);ctx.fillText(glyphs[i],0,0);ctx.restore();a+=widths[i]+tracking}
 ctx.restore()
}
function atlasPaintNationLabels(){
 if(!layers.labels||!layers.politics||view.z<2.3||view.z>105)return;
 const key=[mapBaseKey,Math.floor((S.time||0)/604800000),layers.occupation,window.atlasLabelLanguage,window.atlasQuality].join('/');
 const cache=atlasNationLayout;
 if(cache.key!==key||cache.world!==S||cache.geo!==G.countries){
  const group=new Map(),minX=view.lon-W/2/view.z,maxX=view.lon+W/2/view.z,minY=view.lat-H/2/view.z,maxY=view.lat+H/2/view.z;
  function collect(id,polys,geo){if(!id||!country(id)||!polys?.length||!atlasVisible(polys))return;let list=group.get(id);if(!list)group.set(id,list=[]);for(const poly of polys){if(!poly[0]?.length)continue;let one=atlasSinglePoly.get(poly);if(!one){one=[poly];atlasSinglePoly.set(poly,one)}const b=atlasBounds(one),x0=Math.max(b[0],minX+9/view.z),x1=Math.min(b[2],maxX-9/view.z),y0=Math.max(b[1],minY+9/view.z),y1=Math.min(b[3],maxY-9/view.z),w=(x1-x0)*view.z,h=(y1-y0)*view.z;if(w<11||h<8||w*h<180)continue;const score=w*h;list.push({one,geo,x0,x1,y0,y1,w,h,score});list.sort((a,b)=>b.score-a.score);if(list.length>3)list.pop()}}
  for(const g of G.countries)collect(S.base[g.id],g.polys,g);
  for(const claim of S.claims)collect(claim.owner,claim.polys,null);
  const rows=[];
  for(const [id,choices] of group){let best=null;
   for(const c of choices){const test=p=>contains(p,c.one)&&(layers.occupation?control(p):legal(p))===id;
    const xm=(c.x0+c.x1)/2,ym=(c.y0+c.y1)/2,dx=c.x1-c.x0,dy=c.y1-c.y0;
    // Geometry center first; then visible-window candidates, which cover large countries partly offscreen.
    const candidates=[[xm,ym],...([.26,.50,.74].flatMap(u=>[.24,.50,.76].map(v=>[c.x0+dx*u,c.y0+dy*v])))];
    if(c.geo?.center&&c.geo.center[0]>=c.x0&&c.geo.center[0]<=c.x1&&c.geo.center[1]>=c.y0&&c.geo.center[1]<=c.y1)candidates.splice(1,0,c.geo.center);
    let local=null;
    const angles=[0,-Math.PI/6,Math.PI/6,-Math.PI/3,Math.PI/3,-Math.PI/2+.045,Math.PI/2-.045];
    for(const p of candidates){if(!test(p))continue;
     for(const angle of angles){let spanL=0,spanR=0;
      const step=Math.min(22,Math.max(2,Math.max(c.w,c.h)/15))/view.z,ux=Math.cos(angle),uy=-Math.sin(angle);
      for(let k=1;k<=15;k++){const q=[p[0]-step*k*ux,p[1]-step*k*uy];if(q[0]<c.x0||q[0]>c.x1||q[1]<c.y0||q[1]>c.y1||!test(q))break;spanL=step*k}
      for(let k=1;k<=15;k++){const q=[p[0]+step*k*ux,p[1]+step*k*uy];if(q[0]<c.x0||q[0]>c.x1||q[1]<c.y0||q[1]>c.y1||!test(q))break;spanR=step*k}
      const delta=(spanR-spanL)*.5,middle=[p[0]+delta*ux,p[1]+delta*uy],available=(spanL+spanR)*view.z+Math.min(8,Math.min(c.h,c.w)*.25);
      if(available<14)continue;
      const score=available*(1-Math.abs(angle)*.075)-Math.hypot((p[0]-xm)*view.z,(p[1]-ym)*view.z)*.12;
      if(!local||score>local.score)local={p:test(middle)?middle:p,available,score,angle}
     }
    }
    if(!local)continue;
    const label=atlasNationLabelText(id,c.geo),cap=Math.min(W<700?24:37,Math.max(10,Math.sqrt(c.score)*.135),Math.max(11,Math.min(c.h,c.w)*.36));
    let size=clamp(Math.round(cap),8,39),measure=atlasNationLabelMeasure(label,size);
    if(measure.width>local.available*.88){size=Math.floor(size*local.available*.88/measure.width);if(size<8)continue;measure=atlasNationLabelMeasure(label,size)}
    const q=project(local.p),priority=c.score*.25+measure.width*size;
    if(!best||priority>best.priority)best={id,label,x:q[0],y:q[1],size,width:measure.width,tracking:measure.tracking,priority,angle:local.angle,bend:Math.min(size*.22,measure.width*.023)};
   }
   if(best)rows.push(best)
  }
  cache.key=key;cache.world=S;cache.geo=G.countries;cache.occ=S.occ;cache.rows=rows.sort((a,b)=>b.priority-a.priority)
 }
 ctx.save();let count=0;
 for(const r of cache.rows){const pad=3,co=Math.abs(Math.cos(r.angle)),si=Math.abs(Math.sin(r.angle)),rx=r.width*.5*co+(r.size*.58+r.bend)*si+pad,ry=r.width*.5*si+(r.size*.58+r.bend)*co+pad,rect=[r.x-rx,r.y-ry,r.x+rx,r.y+ry];if(rect[0]<2||rect[2]>W-2||rect[1]<2||rect[3]>H-2||labelRects.some(b=>rect[0]<b[2]&&rect[2]>b[0]&&rect[1]<b[3]&&rect[3]>b[1]))continue;labelRects.push(rect);atlasTrackedText(r.label,r.x,r.y,r.size,r.tracking,r.angle,r.bend);if(++count>(W<700?42:85))break}
 ctx.restore()
}
const atlasMapCapitals=new Set(['서울','평양','베이징','도쿄','타이베이','베를린','파리','런던','바르샤바','프라하','빈','로마','모스크바','키이우','민스크','빌뉴스','리가','탈린','부다페스트','마드리드','리스본','헬싱키','스톡홀름','오슬로','코펜하겐','암스테르담','브뤼셀','베오그라드','부쿠레슈티','소피아','아테네','앙카라','워싱턴','오타와','멕시코시티','뉴델리','카이로','캔버라']);
function atlasPaintCity(c){
 const q=project(c.p);if(q[0]<-15||q[0]>W+15||q[1]<-15||q[1]>H+15)return;
 const cap=atlasMapCapitals.has(c.name);if(view.z<34&&!cap||view.z<16)return;
 ctx.save();ctx.fillStyle=cap?'#fff0cb':'#e4d1b0';ctx.strokeStyle='#1a2932';ctx.lineWidth=cap?1.25:.8;
 ctx.beginPath();if(cap){const r=view.z>38?3.7:2.9;ctx.moveTo(q[0],q[1]-r);ctx.lineTo(q[0]+r,q[1]);ctx.lineTo(q[0],q[1]+r);ctx.lineTo(q[0]-r,q[1]);ctx.closePath()}else ctx.arc(...q,view.z>45?2.2:1.35,0,Math.PI*2);
 ctx.fill();ctx.stroke();ctx.restore();
 if((cap&&view.z>=31)||view.z>65)textAt(c.name,[c.p[0],c.p[1]-8/view.z],cap?10:9,'#f9e9cf')
}

function drawPoly(polys,c,alpha=.35,border=true){if(!atlasVisible(polys))return;if(typeof Path2D==='function'){ctx.save();atlasWorldTransform();ctx.globalAlpha=alpha;ctx.fillStyle=c;const paths=[];for(const poly of polys){let arr=atlasSinglePoly.get(poly);if(!arr){arr=[poly];atlasSinglePoly.set(poly,arr)}if(atlasVisible(arr))paths.push(atlasWorldPath(arr))}for(const p of paths)ctx.fill(p,'evenodd');ctx.globalAlpha=1;if(border){ctx.strokeStyle=atlasLook().border;ctx.lineWidth=(atlasCinematic()?(view.z>45?1.35:1.1):(view.z>45?1.05:.85))/view.z;for(const p of paths)ctx.stroke(p)}ctx.restore();return}polyPath(polys);ctx.globalAlpha=alpha;ctx.fillStyle=c;ctx.fill('evenodd');ctx.globalAlpha=1;if(border){ctx.strokeStyle=atlasLook().border;ctx.lineWidth=view.z>45?1.05:.85;ctx.stroke()}}
function arrow(a,b,c){let p=project(a),q=project(b),ang=Math.atan2(q[1]-p[1],q[0]-p[0]);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(...q);ctx.lineTo(q[0]-11*Math.cos(ang-.5),q[1]-11*Math.sin(ang-.5));ctx.lineTo(q[0]-11*Math.cos(ang+.5),q[1]-11*Math.sin(ang+.5));ctx.closePath();ctx.fillStyle=c;ctx.fill()}
function presetRegions(){return pres==='imported'?imported:(P[pres]||[])}function regionPolys(r){return r.polys||(r.geo?G.countries.find(g=>g.name===r.geo)?.polys: r.ring?[[r.ring]]:[])||[]}

 // The original 7200 x 3600 relief consumes ~99 MiB decoded. Do not load it by default.
 let reliefRequest=0,reliefLoading=false,reliefBitmap=null,reliefURL=null;
 function releaseRelief(){reliefRequest++;reliefLoading=false;reliefBitmap?.close?.();reliefBitmap=null;if(reliefURL){URL.revokeObjectURL(reliefURL);reliefURL=null}img.removeAttribute('src');mapBaseKey=''}
 async function loadRelief(){
  if(reliefLoading||reliefBitmap||reliefURL)return;reliefLoading=true;const token=++reliefRequest;
  try{
   const pieces=[];
   for(let i=0;i<12;i++){
    if(token!==reliefRequest)return;const path='assets/relief-'+String(i).padStart(2,'0')+'.js',res=await fetch(path,{cache:'force-cache'});
    if(!res.ok)throw Error('HTTP '+res.status);const part=(await res.text()).match(/push\("([A-Za-z0-9+/=]+)"\)/);
    if(!part)throw Error('지형 데이터 형식');pieces.push(part[1]);
   }
   if(token!==reliefRequest)return;
   const binary=atob(pieces.join('')),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
   const blob=new Blob([bytes],{type:'image/jpeg'});pieces.length=0;
   if(typeof createImageBitmap==='function'){
    const width=atlasLowMemory()?1800:3600,bitmap=await createImageBitmap(blob,{resizeWidth:width,resizeHeight:width/2,resizeQuality:'medium'});
    if(token!==reliefRequest){bitmap.close();return}reliefBitmap=bitmap
   }else if(!atlasLowMemory()){reliefURL=URL.createObjectURL(blob);img.src=reliefURL}
   else throw Error('이 브라우저는 저메모리 지형 표시를 지원하지 않습니다.');
   if(token===reliefRequest){mapBaseKey='';draw()}
  }catch(e){if(token===reliefRequest){layers.relief=false;const input=document.querySelector('[data-layer="relief"]');if(input)input.checked=false;toast('지형 로딩 실패 · 일반 지도 유지');console.warn(e);draw()}}
  finally{if(token===reliefRequest)reliefLoading=false}
 }
 function paintRelief(){
  const source=reliefBitmap||(img.complete&&img.naturalWidth?img:null);if(!source)return false;
  const sw=source.width||source.naturalWidth,sh=source.height||source.naturalHeight;
  const left=Math.max(-180,view.lon-W/(2*view.z)),right=Math.min(180,view.lon+W/(2*view.z)),top=Math.min(90,view.lat+H/(2*view.z)),bottom=Math.max(-90,view.lat-H/(2*view.z));if(right<=left||top<=bottom)return true;
  const p=project([left,top]);ctx.drawImage(source,(left+180)*sw/360,(90-top)*sh/180,(right-left)*sw/360,(top-bottom)*sh/180,p[0],p[1],(right-left)*view.z,(top-bottom)*view.z);return true
 }

const mapBaseCache=document.createElement('canvas');let mapBaseKey='',mapBaseState=null,mapBaseGeo=null,mapBaseClaims=null,mapOccKey='',mapOccRef=null,mapOccState=null,mapOccGeo=null,mapOccCount=0,mapOccPrefix=[];let labelRects=[];function draw(){if(!S||!W||!H)return;labelRects=[];ctx.lineJoin='round';ctx.lineCap='round';const colorKey=S.countries.map(c=>c.id+':'+c.color).join('|'),viewKey=[C.width,C.height,W,H,view.lon,view.lat,view.z].join('/'),baseKey=viewKey+'/'+(window.atlasMapLook||'cinema')+'/'+!!window.atlasMapGrid+'/'+layers.relief+'/'+layers.politics+'/'+layers.river+'/'+(reliefBitmap?.width||img.naturalWidth)+'/'+S.claims.length+'/'+JSON.stringify(S.base)+'/'+colorKey;const mainCtx=ctx;if(mapBaseKey!==baseKey||mapBaseState!==S||mapBaseGeo!==G.countries||mapBaseClaims!==S.claims){if(mapBaseCache.width!==C.width||mapBaseCache.height!==C.height){mapBaseCache.width=C.width;mapBaseCache.height=C.height}ctx=mapBaseCache.getContext('2d');ctx.setTransform(C.width/W,0,0,C.height/H,0,0);ctx.lineJoin='round';ctx.lineCap='round';ctx.clearRect(0,0,W,H);atlasSeaAndCoast();if(!atlasCinematic()&&!(layers.relief&&paintRelief())||atlasCinematic()&&typeof Path2D!=='function')for(let g of G.countries)drawPoly(g.polys,atlasLook().land,1,false);if(layers.politics){for(let g of G.countries){let id=S.base[g.id];if(id)drawPoly(g.polys,atlasTerritoryColor(id),.99)}const visibleClaims=S.claims.filter(c=>atlasVisible(c.polys));if(visibleClaims.length){ctx.save();clipLand();for(const c of visibleClaims)drawPoly(c.polys,atlasTerritoryColor(c.owner),.99);ctx.restore()}}atlasOverlayRelief();if(layers.river){let left=unproject([0,H]),right=unproject([W,0]);for(let ri=0;ri<G.rivers.length;ri++){let r=G.rivers[ri],b=riverBoxes[ri];if(b[2]<left[0]||b[0]>right[0]||b[3]<left[1]||b[1]>right[1])continue;if(view.z<10&&r.length<30)continue;strokeLine(r,atlasCinematic()?'#17222a99':'#558aafaa',view.z>60?1.25:.65)}}mapBaseKey=baseKey;mapBaseState=S;mapBaseGeo=G.countries;mapBaseClaims=S.claims;ctx=mainCtx}if(!window.atlasCaptureLayers){ctx.clearRect(0,0,W,H);ctx.drawImage(mapBaseCache,0,0,W,H)}if(layers.occupation&&S.occ.length){let main=ctx;const activeWarIds=new Set((S.wars||[]).filter(w=>w.active).map(w=>w.id));const ok=viewKey+'/'+colorKey+'/'+(window.atlasMapLook||'cinema')+'/'+[...activeWarIds].join(',')+'/'+S.claims.length+'/'+JSON.stringify(S.base);if(mapOccKey!==ok||mapOccState!==S||mapOccGeo!==G.countries||mapOccRef!==S.occ||mapOccCount!==S.occ.length){const resized=occCanvas.width!==C.width||occCanvas.height!==C.height;if(resized){occCanvas.width=C.width;occCanvas.height=C.height}const canAppend=!resized&&mapOccKey===ok&&mapOccState===S&&mapOccGeo===G.countries&&mapOccRef&&mapOccCount<=S.occ.length&&mapOccPrefix.every((o,j)=>S.occ[j]===o)&&S.occ.slice(mapOccCount).every(o=>o.warVector&&o.owner);ctx=occCanvas.getContext('2d');ctx.setTransform(C.width/W,0,0,C.height/H,0,0);ctx.lineJoin='round';ctx.lineCap='round';if(!canAppend)ctx.clearRect(0,0,W,H);ctx.save();clipLand();for(let oi=canAppend?mapOccCount:0;oi<S.occ.length;oi++){let o=S.occ[oi];let ring=o.polys[0]?.[0];if(!ring?.length||!atlasVisible(o.polys))continue;ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';if(typeof Path2D==='function'){atlasWorldTransform();ctx.fill(o.warVector?atlasExactWorldPath(o.polys):atlasWorldPath(o.polys),'evenodd');atlasScreenTransform()}else{polyPath(o.polys);ctx.fill('evenodd')}ctx.globalCompositeOperation='source-over';if(!o.owner)continue;let own=o.owner,kind=o.warVector&&activeWarIds.has(o.warId)?'temp':'occ',shade=atlasTerritoryColor(own,kind);
if(typeof Path2D==='function'){
 ctx.save();atlasWorldTransform();const patch=o.warVector?atlasExactWorldPath(o.polys):atlasWorldPath(o.polys);ctx.clip(patch,'evenodd');ctx.fillStyle=shade;ctx.fill(patch,'evenodd');
 const ob=atlasBounds(o.polys),overlap=p=>{const b=atlasBounds(p);return b[0]<=ob[2]&&b[2]>=ob[0]&&b[1]<=ob[3]&&b[3]>=ob[1]};
 // Recaptured sovereign territory must return to its homeland shade, not look occupied.
 for(const g of G.countries)if(S.base[g.id]===own&&overlap(g.polys)){ctx.globalCompositeOperation='destination-out';ctx.fill(atlasExactWorldPath(g.polys),'evenodd')}
 for(const claim of S.claims)if(overlap(claim.polys)){ctx.globalCompositeOperation=claim.owner===own?'destination-out':'source-over';ctx.fill(atlasExactWorldPath(claim.polys),'evenodd')}
 ctx.restore();
}else drawPoly(o.polys,shade,1,false);}ctx.restore();mapOccKey=ok;mapOccState=S;mapOccGeo=G.countries;mapOccRef=S.occ;mapOccCount=S.occ.length;mapOccPrefix=S.occ.slice();ctx=main}if(!window.atlasCaptureLayers)ctx.drawImage(occCanvas,0,0,W,H)}if(window.atlasCaptureLayers)window.atlasCaptureLayers();atlasCameraFinish();if(window.atlasWarDraw)window.atlasWarDraw();else if(atlasCinematic())atlasPaintNationLabels();if(layers.preset)for(let r of presetRegions()){let p=regionPolys(r);polyPath(p);ctx.strokeStyle='#f1e1a1';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([])}if(!atlasCinematic()&&layers.labels&&layers.politics&&view.z>4&&view.z<65)for(let g of G.countries){if(!S.base[g.id]||g.center[0]<-180||!g.polys.length)continue;let q=project(g.center);if(q[0]<0||q[0]>W||q[1]<0||q[1]>H||control(g.center)!==S.base[g.id])continue;textAt(name(S.base[g.id]),g.center,clamp(Math.round(Math.min(atlasBounds(g.polys)[2]-atlasBounds(g.polys)[0],atlasBounds(g.polys)[3]-atlasBounds(g.polys)[1])*view.z*.12),11,22),atlasLook().label)}if(layers.city&&view.z>13)for(let c of S.cities){if(atlasCinematic()){atlasPaintCity(c);continue}let q=project(c.p);if(q[0]<-20||q[0]>W+20||q[1]<-20||q[1]>H+20)continue;ctx.beginPath();ctx.arc(...q,view.z>45?3:2,0,Math.PI*2);ctx.fillStyle=atlasLook().outline;ctx.fill();ctx.strokeStyle=atlasLook().paper;ctx.lineWidth=.75;ctx.stroke();if(view.z>28)textAt(c.name,[c.p[0],c.p[1]+9/view.z],10,atlasLook().label)}if(layers.front)for(let f of S.fronts){let l=frontLine(f),goal=frontLine(f,1);strokeLine(f.line,'#eee4cbaa',1,[3,4]);strokeLine(goal,'#eee1b4',1.5,[6,4]);strokeLine(l,color(f.owner),chosen?.id===f.id?5:3);strokeLine(l,'#263c43',.8);let m=window.atlasLineMid?window.atlasLineMid(l):lerp(l[0],l[1],.5);arrow(m,window.atlasLineMid?window.atlasLineMid(goal):lerp(goal[0],goal[1],.5),f.kind==='후퇴'?'#dfc59b':'#dce6ee');if(f.encircled&&chosen?.id===f.id){textAt('포위',[m[0],m[1]-12/view.z],12,'#ffcb96')}let label=$('labels').value;if(chosen?.id===f.id||view.z>55)textAt(label==='loss'?'−'+num(f.loss):label==='battalions'?f.count+'개 대대':num(Math.max(0,f.count*f.size-f.loss))+'명',[m[0],m[1]+15/view.z],13)}if(layers.units)for(let u of S.units){let q=project(u.p);if(q[0]<-40||q[0]>W+40||q[1]<-40||q[1]>H+40)continue;let count=view.z>=100?Math.min(u.battalions,32):1;for(let i=0;i<count;i++){let dx=count===1?0:((i%4)-1.5)*17,dy=count===1?0:(Math.floor(i/4)-1)*14,x=q[0]+dx,y=q[1]+dy,w=count===1?28:15,h=count===1?17:10;ctx.fillStyle=color(u.owner);ctx.fillRect(x-w/2,y-h/2,w,h);ctx.strokeStyle='#25343b';ctx.lineWidth=1;ctx.strokeRect(x-w/2,y-h/2,w,h);ctx.beginPath();ctx.moveTo(x-w/2,y-h/2);ctx.lineTo(x+w/2,y+h/2);ctx.moveTo(x+w/2,y-h/2);ctx.lineTo(x-w/2,y+h/2);ctx.stroke();if(count>1){ctx.fillStyle='#e9eee2';ctx.font='8px monospace';ctx.fillText('II',x,y-h/2-2)}}if(count===1&&(view.z>40||chosen?.id===u.id))textAt(u.name,[u.p[0],u.p[1]-15/view.z],10)}if(window.atlasTreatyDraw)window.atlasTreatyDraw();if(points.length){strokeLine(hover?[...points,hover]:points,'#fff4b9',2,[5,3]);for(let p of points){let q=project(p);ctx.beginPath();ctx.arc(...q,4,0,7);ctx.fillStyle='#f8e8a4';ctx.fill()}}}
function toast(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').style.display='none',2600)}function setTool(t){tool=t;points=[];document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===t));$('hint').textContent=({select:'드래그 이동 · 휠/핀치 확대 · 국가/부대/전선 클릭',front:'공세: 시작 전선 양 끝 → 목표 중앙 클릭 (3점)',retreat:'후퇴: 시작 전선 양 끝 → 후퇴 목표 중앙 (3점)',claim:'영토: 다각형 꼭짓점 클릭 → 그리기 확정',occupy:'점령: 다각형 꼭짓점 클릭 → 확정',liberate:'해방: 반환할 다각형 꼭짓점 클릭 → 확정',unit:'사단 배치 위치를 클릭',city:'도시 위치를 클릭'})[t];$('finish').disabled=true;draw()}
function selectTab(t){tab=t;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));renderInfo()}
function clickMap(p){if(tool==='front'||tool==='retreat'){points.push(p);if(points.length===3){snapshot();let en=control(points[2]);if(en===actor||!en)en=S.countries.find(c=>c.id!==actor)?.id||null;let f=makeFront(actor,en,points.slice(0,2),points[2],tool==='front'?'공세':'후퇴');S.fronts.push(f);chosen={type:'front',id:f.id};setTool('select');selectTab('front');commit('명령 생성',f.name+' / '+name(actor));}draw();return}if(['claim','occupy','liberate'].includes(tool)){points.push(p);$('finish').disabled=points.length<3;draw();return}if(tool==='unit'){snapshot();let u={id:uid(),owner:actor,name:`제${S.units.length+1}사단`,p,battalions:9,size:700,front:null};S.units.push(u);chosen={type:'unit',id:u.id};setTool('select');selectTab('unit');commit('사단 생성',u.name);return}if(tool==='city'){modal('도시 생성','<div class="field"><label>도시명</label><input id="dname" value="신도시"></div>',()=>{snapshot();S.cities.push({id:uid(),name:$('dname').value,p});commit('도시 생성',$('dname').value)});return}let q=project(p);let u=layers.units&&S.units.find(x=>dist(project(x.p),q)<19);if(u){chosen={type:'unit',id:u.id};selectTab('unit');draw();return}let f=layers.front&&S.fronts.find(x=>{let l=frontLine(x);return l.some(y=>dist(project(y),q)<13)||l.slice(1).some((y,i)=>Array.from({length:5},(_,j)=>lerp(l[i],y,j/5)).some(z=>dist(project(z),q)<13))});if(f){chosen={type:'front',id:f.id};selectTab('front');draw();return}let c=control(p)||legal(p);if(c){actor=c;chosen={type:'nation',id:c};selectTab('nation');refresh()}}
function modal(title,html,ok){speed=0;updateClock();$('dlgbody').innerHTML='<h2>'+esc(title)+'</h2>'+html;$('dlg').showModal();$('dlg').onclose=()=>{if($('dlg').returnValue==='ok')ok()}}
const options=(xs,val)=>xs.map(x=>`<option value="${esc(x.id??x)}" ${(x.id??x)===val?'selected':''}>${esc(x.name??x)}</option>`).join('');const field=(label,id,val,type='number')=>`<div class="field"><label>${label}</label><input id="${id}" type="${type}" value="${esc(val)}" ${type==='number'?'min="0"':''}></div>`;const stat=(label,val)=>`<div class="stat"><small>${label}</small><b>${val}</b></div>`;const button=(id,label,cls='')=>`<button id="${id}" class="${cls}">${label}</button>`;function bind(id,fn){let e=$(id);if(e)e.onclick=fn}function change(id,fn){let e=$(id);if(e)e.onchange=()=>fn(e.value)}
function renderInfo(){let html='',c=country(actor),fs=S.fronts.filter(f=>f.owner===actor),us=S.units.filter(u=>u.owner===actor),f=S.fronts.find(f=>f.id===chosen?.id)||fs[0],u=S.units.find(u=>u.id===chosen?.id)||us[0];if(tab==='nation'){if(!c){$('info').innerHTML='<div class="section">국가를 선택하세요.</div>';return}let active=fs.reduce((a,x)=>a+Math.max(0,x.count*x.size-x.loss),0),free=us.filter(x=>!x.front).reduce((a,x)=>a+x.battalions*x.size,0);html=`<div class="section"><small>NATIONAL CONTROL</small><h2><span class="dot" style="background:${color(actor)}"></span>${esc(c.name)}</h2><div class="statgrid">${stat('총 모의 병력',num(active+free))}${stat('활성 전선',fs.length)}${stat('개별 사단',us.length)}${stat('동맹',esc(c.alliance||'없음'))}</div>${field('국가명','nname',c.name,'text')}${field('동맹 ID (같은 문자열 = 우군)','alliance',c.alliance,'text')}<div class="row"><label>색상</label><input type="color" id="ncolor" value="${c.color}"><select class="fill" id="nmode">${options(['수동','자동','정지'],c.mode)}</select></div><div class="grid">${button('puppet','괴뢰국 생성')}${button('treaty','영토 양도')}${button('lib','점령지 해방')}${button('war','전선 지정')}</div><small>자동은 기존 전선 진행을 활성화합니다. 독자적인 외교·전략 AI는 미구현.</small></div><div class="section"><h3>소속 전선</h3>${fs.map(x=>`<div class="item" data-front="${x.id}"><b>${esc(x.name)}</b> <span class="tag">${x.state}</span><div class="bar"><i style="width:${x.progress*100}%"></i></div><small>${num(Math.max(0,x.count*x.size-x.loss))}명 · ${x.count}대대</small></div>`).join('')||'<small>전선 없음</small>'}</div>`}else if(tab==='front'){html=`<div class="section"><h3>FRONT DIRECTORY</h3><select id="fselect" style="width:100%">${options(S.fronts.map(x=>({id:x.id,name:name(x.owner)+' / '+x.name})),f?.id)}</select></div>`;if(f)html+=`<div class="section"><h2>${esc(f.name)}</h2><small>${esc(name(f.owner))} / ${esc(name(f.enemyOwner))}</small><div class="statgrid">${stat('현재 병력',num(Math.max(0,f.count*f.size-f.loss)))}${stat('상태',f.encircled?'포위 표시':f.state)}${stat('모의 손실',num(f.loss))}${stat('목표 진행',Math.round(f.progress*100)+'%')}</div><div class="bar"><i style="width:${f.progress*100}%"></i></div>${field('아군 대대 수','fcount',f.count)}<div class="row"><button id="fminus">−</button><input type="range" id="frange" min="0" max="200" value="${Math.min(f.count,200)}" class="fill"><button id="fplus">＋</button></div>${field('상대 대대 수','fenemy',f.enemy)}${field('대대당 인원 (게임 값)','fsize',f.size)}<div class="field"><label>지형 판정</label><select id="fterrain">${options(['자동','평지','강','산악'],f.terrain)}</select></div><div class="grid">${button('fgo',f.hold?'교착 해제':'진행 허용','primary')}${button('fstop','정지')}${button('fjump','지도 위치')}${button('fdelete','명령 삭제')}${button('fencircle',f.encircled?'포위 해제':'포위 표시')}</div><small>전선 구간별 게임 판정 · 하천은 지도 데이터, 산악은 수동 지형 설정. 실제 군사 예측 모델이 아닙니다.</small></div>`;else html+='<div class="section">공세선 도구로 첫 전선을 만드세요.</div>'}else if(tab==='unit'){html=`<div class="section"><h3>ORDER OF BATTLE</h3><select id="uselect" style="width:100%">${options(S.units.map(x=>({id:x.id,name:name(x.owner)+' / '+x.name})),u?.id)}</select></div>`;if(u)html+=`<div class="section"><h2>${esc(u.name)}</h2><small>${esc(name(u.owner))} / 사단</small><div class="statgrid">${stat('대대',u.battalions)}${stat('인원',num(u.battalions*u.size))}</div>${field('부대명','uname',u.name,'text')}${field('대대 수','ub',u.battalions)}${field('대대당 인원','us',u.size)}<div class="field"><label>배속 전선</label><select id="ufront"><option value="">없음</option>${options(S.fronts.filter(x=>x.owner===u.owner).map(x=>({id:x.id,name:x.name})),u.front)}</select></div><div class="row">${button('ujump','부대 확대','fill')}${button('udelete','해체')}</div><h3>대대 편제</h3>${Array.from({length:Math.min(u.battalions,50)},(_,i)=>`<div class="item"><b>II 제${i+1}대대</b><small> · ${num(u.size)}명</small></div>`).join('')}<small>대대 기호는 확대 시 표시되는 사단 구성 단위입니다. 독립 대대 이동은 미구현.</small></div>`;else html+='<div class="section">지도에서 사단을 배치하세요.</div>'}else if(tab==='battle'){html=`<div class="section"><h3>COMBAT ARCHIVE</h3><div class="statgrid">${stat('기록 전투',S.battles.length)}${stat('주요 전투',S.battles.filter((b,i)=>!b.won||i%4===0).length)}</div><div class="row"><button id="major" class="fill">주요 전투</button><button id="allbattle" class="fill">전체 전투</button></div><div id="battles">${battleHTML(S.battles)}</div></div>`}else html=`<div class="section"><h3>WORLD CHRONICLE</h3><div class="row"><button id="eventnew" class="fill">사건 작성</button></div>${S.logs.map(x=>`<div class="event"><small>${x.date} · ${esc(x.type)}</small><br><strong>${esc(x.title)}</strong><p>${esc(x.detail)}</p></div>`).join('')}</div>`;$('info').innerHTML=html;
if(tab==='nation'&&c){change('nname',v=>{snapshot();c.name=v||c.name;refresh()});change('alliance',v=>{snapshot();c.alliance=v;refresh()});change('ncolor',v=>{snapshot();c.color=v;refresh()});change('nmode',v=>{snapshot();c.mode=v;if(v==='자동')fs.forEach(f=>f.auto=true);refresh()});bind('puppet',()=>createNation(true));bind('treaty',()=>{setTool('claim');toast('수취국을 선택하고 양도할 영토를 그리세요.')});bind('lib',()=>setTool('liberate'));bind('war',()=>setTool('front'))}if(tab==='front'&&f){change('fselect',v=>{chosen={type:'front',id:v};renderInfo();draw()});for(let [id,k] of [['fcount','count'],['fenemy','enemy'],['fsize','size'],['frange','count']])change(id,v=>{snapshot();f[k]=clamp(Math.floor(+v||0),0,1000000);refresh()});bind('fminus',()=>{snapshot();f.count=Math.max(0,f.count-1);refresh()});bind('fplus',()=>{snapshot();f.count++;refresh()});change('fterrain',v=>{snapshot();f.terrain=v;refresh()});bind('fgo',()=>{snapshot();f.hold=false;f.auto=true;if(f.state==='실패')f.state='대기';refresh()});bind('fstop',()=>{snapshot();f.hold=true;f.state='교착';refresh()});bind('fjump',()=>{let l=frontLine(f),p=l[Math.floor(l.length/2)];view={lon:p[0],lat:p[1],z:Math.max(view.z,35)};draw()});bind('fencircle',()=>{snapshot();f.encircled=!f.encircled;log(f.encircled?'포위 상태 지정':'포위 해제',f.name,'전투');refresh()});bind('fdelete',()=>{snapshot();S.fronts=S.fronts.filter(x=>x!==f);S.units.filter(x=>x.front===f.id).forEach(x=>x.front=null);chosen=null;refresh()})}if(tab==='unit'&&u){change('uselect',v=>{chosen={type:'unit',id:v};renderInfo();draw()});for(let [id,k] of [['uname','name'],['ub','battalions'],['us','size'],['ufront','front']])change(id,v=>{snapshot();u[k]=['battalions','size'].includes(k)?clamp(Math.floor(+v||0),0,100000):v||null;refresh()});bind('ujump',()=>{view={lon:u.p[0],lat:u.p[1],z:150};draw()});bind('udelete',()=>{snapshot();S.units=S.units.filter(x=>x!==u);chosen=null;refresh()})}bind('eventnew',()=>modal('새 역사 사건',field('제목','dtitle','','text')+field('내용','ddetail','','text'),()=>{snapshot();commit($('dtitle').value,$('ddetail').value)}));bind('major',()=>{$('battles').innerHTML=battleHTML(S.battles.filter((b,i)=>!b.won||i%4===0));wireItems()});bind('allbattle',()=>{$('battles').innerHTML=battleHTML(S.battles);wireItems()});wireItems()}
function battleHTML(bs){return bs.map(b=>`<div class="item" data-battle="${b.id}"><small>${b.date} · ${esc(b.terrain)}</small><br><b>${esc(b.name)}</b><p class="muted">모의 손실 ${num(b.loss)}명 · ${b.won?'진행':'교착'}</p></div>`).join('')||'<small>시간을 진행하면 기록이 생성됩니다.</small>'}function wireItems(){document.querySelectorAll('[data-front]').forEach(e=>e.onclick=()=>{chosen={type:'front',id:e.dataset.front};selectTab('front');draw()});document.querySelectorAll('[data-battle]').forEach(e=>e.onclick=()=>{let b=S.battles.find(x=>x.id===e.dataset.battle);view={lon:b.p[0],lat:b.p[1],z:Math.max(50,view.z)};draw();toast(b.name+' · '+b.date)})}
function createNation(puppet){modal(puppet?'점령지 통치체 생성':'국가 생성',field('국가명','dname',puppet?'프로이센 임시정부':'새 국가','text')+'<div class="field"><label>국가 프리셋 (명칭만)</label><select id="dpre"><option>사용자 지정</option><option>프로이센</option><option>리투아니아</option><option>폴란드</option><option>비시 프랑스</option><option>우크라이나</option></select></div><div class="field"><label>지도 색상</label><input id="dcolor" type="color" value="#a3a88a"></div><small>생성 후 보조 분할을 적용하거나 직접 영토를 그리세요.</small>',()=>{snapshot();let parent=puppet?actor:null,n=$('dpre').value;actor=newCountry(n==='사용자 지정'?$('dname').value:n,$('dcolor').value,puppet?country(parent)?.alliance||'':'','수동',parent);commit(puppet?'괴뢰국 수립':'국가 창설',name(actor));setTool('claim');selectTab('nation')})}
function presetUI(){let rs=presetRegions();$('presetlist').innerHTML=rs.map((r,i)=>`<div class="item"><b>${esc(r.name)}</b><div class="row"><button class="mini fill" data-apply="${i}">선택 국가에 양도</button><button class="mini" data-goto="${i}">보기</button></div></div>`).join('');document.querySelectorAll('[data-apply]').forEach(e=>e.onclick=()=>{let r=rs[+e.dataset.apply];if(actor)applyRegion(regionPolys(r),actor,'claim')});document.querySelectorAll('[data-goto]').forEach(e=>e.onclick=()=>{let r=regionPolys(rs[+e.dataset.goto])[0]?.[0];if(!r?.length)return;let p=r.reduce((a,b)=>[a[0]+b[0]/r.length,a[1]+b[1]/r.length],[0,0]);view={lon:p[0],lat:p[1],z:42};draw()})}
let atlasClockHour=-Infinity;function atlasPaintGameClock(time=S.time){const hour=Math.floor(time/3600000);if(hour===atlasClockHour)return;const d=new Date(time),label=d.toISOString().slice(0,10)+' / '+String(d.getUTCHours()).padStart(2,'0')+':00';const el=$('date');if(el.textContent!==label)el.textContent=label;atlasClockHour=hour}
function updateClock(){atlasPaintGameClock(window.atlasVisualTime??S.time);$('runstatus').textContent=speed?'시간 진행 '+speed+'×':'일시정지';document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('active',+b.dataset.speed===speed))}function refresh(){if(!S)return;if(!country(actor))actor=S.countries[0]?.id||'';$('actor').innerHTML=options([...S.countries].sort((a,b)=>a.name.localeCompare(b.name,'ko')),actor);updateClock();renderInfo();presetUI();draw()}
function atlasReadSave(raw){
 if(!raw)return null;try{const x=JSON.parse(raw),w=x?.S;
 if(!w||!Number.isFinite(w.time)||!Array.isArray(w.countries)||!w.base||typeof w.base!=='object'||Array.isArray(w.base)||!Array.isArray(w.fronts)||!Array.isArray(w.claims)||!Array.isArray(w.occ)||!Array.isArray(w.units)||!Array.isArray(w.cities))return null;
 if(w.countries.some(n=>!n||typeof n.id!=='string')||!w.countries.every(n=>typeof n.name==='string'))return null;
 for(const k of ['wars','companyGroups','logs','battles'])if(w[k]!==undefined&&!Array.isArray(w[k]))return null;
 if(x.view&&![x.view.lon,x.view.lat,x.view.z].every(Number.isFinite))x.view=null;
 if(x.view)x.view={lon:clamp(x.view.lon,-180,180),lat:clamp(x.view.lat,-85,85),z:clamp(x.view.z,1,550)};
 x.imported=Array.isArray(x.imported)?x.imported:[];return x
 }catch(e){return null}
}
function atlasSavePayload(){return {format:1,build:window.atlasBuild||'6.20.2',savedAt:new Date().toISOString(),S,actor,view,imported}}
function saveLocal(){try{const old=localStorage.getItem('atlas-v1'),payload=JSON.stringify(atlasSavePayload());if(!atlasReadSave(payload))throw Error('invalid state');
 // Keep the last valid save if available; quota failures must not erase the current slot.
 let backup=false;if(old&&atlasReadSave(old)){try{localStorage.setItem('atlas-backup-v1',old);backup=true}catch(e){}}
 try{localStorage.setItem('atlas-v1',payload)}catch(e){if(!backup)throw e;localStorage.removeItem('atlas-backup-v1');localStorage.setItem('atlas-v1',payload);backup=false}
 window.atlasLastSave=Date.now();toast(backup?'저장 완료 · 이전 저장 백업 보관':'저장 완료');window.atlasRefreshHUD?.()
 }catch(e){toast('브라우저 저장 불가: JSON 내보내기를 이용하세요.')}}
function atlasRestoreBackup(){try{const x=atlasReadSave(localStorage.getItem('atlas-backup-v1'));if(!x){toast('사용 가능한 이전 저장 없음');return}if(!confirm('이전 저장을 현재 화면에 불러올까요? 저장하지 않은 변경은 사라질 수 있습니다.'))return;
 speed=0;window.atlasAnimation?.finish(false);S=x.S;actor=x.actor;view=x.view||view;imported=x.imported;history=[];mapBaseKey='';mapOccKey='';refresh();toast('이전 저장 복구 완료')
 }catch(e){toast('이전 저장 복구 실패')}}
function download(obj,n){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('layers').innerHTML=Object.keys(layers).map(k=>`<label class="check"><input type="checkbox" data-layer="${k}" ${layers[k]?'checked':''}>${layerNames[k]}</label>`).join('');document.querySelectorAll('[data-layer]').forEach(e=>e.onchange=()=>{layers[e.dataset.layer]=e.checked;if(e.dataset.layer==='relief'){if(e.checked)loadRelief();else releaseRelief()}draw()});document.querySelectorAll('[data-tool]').forEach(e=>e.onclick=()=>setTool(e.dataset.tool));document.querySelectorAll('[data-tab]').forEach(e=>e.onclick=()=>selectTab(e.dataset.tab));document.querySelectorAll('[data-speed]').forEach(e=>e.onclick=()=>{speed=+e.dataset.speed;updateClock()});$('step').onclick=tick;$('finish').onclick=()=>{if(points.length>=3){applyRegion([[copy(points)]],actor,tool);setTool('select')}};$('cancel').onclick=()=>setTool('select');$('actor').onchange=()=>{actor=$('actor').value;selectTab('nation');draw()};$('labels').onchange=draw;$('countrynew').onclick=()=>createNation(false);$('allauto').onclick=()=>{snapshot();S.countries.forEach(c=>c.mode='자동');S.fronts.forEach(f=>f.auto=true);refresh();toast('모든 국가 기존 명령 자동 진행 활성화')};$('preset').onchange=()=>{pres=$('preset').value;presetUI();draw()};$('newworld').onclick=()=>{if(confirm('현재 세계를 초기화할까요?'))makeWorld($('scenario').value)};$('save').onclick=saveLocal;$('export').onclick=()=>download(atlasSavePayload(),'atlas-world-'+date()+'.json');$('undo').onclick=()=>{if(history.length){S=history.pop();speed=0;refresh();toast('이전 상태로 복구')}else toast('되돌릴 기록 없음')};$('import').onclick=()=>{importMode='save';$('file').click()};$('geoimport').onclick=()=>{importMode='geo';$('file').click()};$('file').onchange=async()=>{let f=$('file').files[0];if(!f)return;try{let x=JSON.parse(await f.text());if(importMode==='save'){x=atlasReadSave(JSON.stringify(x));if(!x)throw Error('저장 파일 형식 아님');S=x.S;actor=x.actor;view=x.view||view;imported=x.imported;history=[];speed=0;refresh()}else{let features=x.type==='FeatureCollection'?x.features:[x];imported=features.filter(f=>['Polygon','MultiPolygon'].includes(f.geometry?.type)).map((f,i)=>({name:f.properties?.name||f.properties?.NAME||'영토 '+(i+1),polys:f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates}));if(!imported.length)throw Error('Polygon/MultiPolygon GeoJSON 필요');pres='imported';$('preset').value=pres;refresh();toast(imported.length+'개 영역 로드')}}catch(e){toast('불러오기 실패: '+e.message)}$('file').value=''};
const jumps={eu:[16,49,19],ea:[119,36,15],kr:[127,38,65],world:[0,15,2.3]};$('jump').onchange=()=>{let v=jumps[$('jump').value];if(v)view={lon:v[0],lat:v[1],z:v[2]};draw()};$('home').onclick=()=>{view={lon:16,lat:49,z:19};draw()};function zoom(f,p=[W/2,H/2]){let a=unproject(p);view.z=clamp(view.z*f,1,550);let b=unproject(p);view.lon+=a[0]-b[0];view.lat=clamp(view.lat+a[1]-b[1],-85,85);draw()}$('plus').onclick=()=>zoom(1.5);$('minus').onclick=()=>zoom(1/1.5);$('toggleleft').onclick=()=>{$('left').classList.toggle('open');$('right').classList.remove('open')};$('toggleright').onclick=()=>{$('right').classList.toggle('open');$('left').classList.remove('open')};
let fingers=new Map(),drag=null,pinch=0,pinchMid=null;function mouse(e){let r=C.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}C.addEventListener('pointerdown',e=>{if(e.cancelable)e.preventDefault();C.setPointerCapture(e.pointerId);let p=mouse(e);fingers.set(e.pointerId,p);if(fingers.size===2){let a=[...fingers.values()];pinch=dist(a[0],a[1]);pinchMid=lerp(a[0],a[1],.5);drag=null}else drag={p,last:p,moved:false};});C.addEventListener('pointermove',e=>{let p=mouse(e);hover=unproject(p);$('coords').textContent=`${hover[1].toFixed(3)}° / ${hover[0].toFixed(3)}° · ${view.z.toFixed(1)} px/°`;if(fingers.has(e.pointerId))fingers.set(e.pointerId,p);if(fingers.size===2){let a=[...fingers.values()],d=dist(a[0],a[1]);const mid=lerp(a[0],a[1],.5);if(pinch>0&&pinchMid){const anchor=unproject(pinchMid);view.z=clamp(view.z*d/pinch,1,550);view.lon=anchor[0]-(mid[0]-W/2)/view.z;view.lat=clamp(anchor[1]+(mid[1]-H/2)/view.z,-85,85);draw()}pinch=d;pinchMid=mid;return}if(drag&&fingers.has(e.pointerId)){if(dist(p,drag.p)>4)drag.moved=true;if(drag.moved){view.lon=clamp(view.lon-(p[0]-drag.last[0])/view.z,-180,180);view.lat=clamp(view.lat+(p[1]-drag.last[1])/view.z,-85,85);drag.last=p;draw()}}else if(points.length)draw()});C.addEventListener('pointerup',e=>{let p=mouse(e);if(drag&&!drag.moved&&fingers.size===1)clickMap(unproject(p));fingers.delete(e.pointerId);drag=null;pinch=0;pinchMid=null});C.addEventListener('pointercancel',()=>{fingers.clear();drag=null;pinch=0;pinchMid=null});C.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),mouse(e))},{passive:false});window.addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea')||$('dlg').open)return;if(e.code==='Space'){e.preventDefault();speed=speed?0:1;updateClock()}if(e.key==='Escape')setTool('select');if(e.key==='Enter'&&!$('finish').disabled)$('finish').click()});// Real-time clock: one simulated day per 1000/rate milliseconds.
const atlasClock={rate:0,next:0};
function clockAllowed(){return !!speed&&tool==='select'&&!document.hidden&&!document.activeElement?.matches('input,select,textarea')&&!$('dlg').open}
function clockSync(now){const rate=clockAllowed()?speed:0;if(rate!==atlasClock.rate){atlasClock.rate=rate;atlasClock.next=rate?now+1000/rate:0}return rate}
function clockCommit(now){const period=1000/atlasClock.rate;atlasClock.next=Math.max(atlasClock.next+period,now+period)}
function clockPulse(now){if(window.atlasNavigating)return;const rate=clockSync(now);if(!rate||window.atlasWorkerBusy)return;if(window.atlasWorkerEnabled){tick(true)}else if(now>=atlasClock.next){clockCommit(now);tick()}}
setInterval(()=>clockPulse(performance.now()),10);new ResizeObserver(resize).observe(C);try{let raw=localStorage.getItem('atlas-v1'),x=atlasReadSave(raw),recovered=false;if(!x){x=atlasReadSave(localStorage.getItem('atlas-backup-v1'));recovered=!!x}if(x){S=x.S;actor=x.actor;view=x.view||view;imported=x.imported;refresh();if(recovered)toast('저장 오류 · 이전 저장을 복구했습니다.')}else{makeWorld('modern');if(raw)toast('저장 파일 오류 · 기존 파일은 덮어쓰지 않았습니다.')}}catch(e){makeWorld('modern')}setTool('select');resize();

;(function upgrade(){
  // ATLAS 2 / SECTOR ENGINE. Geographic geometry and fictional game rules are separate.
  const bboxCache=new WeakMap(), geoBins=new Map();
  let occIndex={source:null,len:0,bins:new Map()}, claimIndex={source:null,len:0,bins:new Map()};
  const boxOf=r=>{let b=bboxCache.get(r);if(b)return b;b=[Infinity,Infinity,-Infinity,-Infinity];for(const p of r){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}bboxCache.set(r,b);return b};
  const insideBox=(p,b)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
  const intersects=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
  const key=(x,y)=>`${x}:${y}`, bin=p=>key(Math.floor(p[0]/4),Math.floor(p[1]/4));
  function addBin(map,b,o){for(let x=Math.floor(b[0]/4);x<=Math.floor(b[2]/4);x++)for(let y=Math.floor(b[1]/4);y<=Math.floor(b[3]/4);y++){const k=key(x,y);if(!map.has(k))map.set(k,[]);map.get(k).push(o)}}
  function reindex(){geoBins.clear();geoPointCache.clear();for(const g of G.countries)for(const poly of g.polys){if(!poly[0]?.length)continue;let b=boxOf(poly[0]);addBin(geoBins,b,{g,poly,b})}}
  function isIn(p,poly){return poly[0]?.length&&insideBox(p,boxOf(poly[0]))&&ringContains(p,poly[0])&&!poly.slice(1).some(r=>insideBox(p,boxOf(r))&&ringContains(p,r))}
  const geoPointCache=new Map();let geoPointSource=null;
  function geography(p){if(geoPointSource!==G.countries){geoPointSource=G.countries;geoPointCache.clear()}const k=p[0]+','+p[1];if(geoPointCache.has(k))return geoPointCache.get(k);let g=null;for(const o of geoBins.get(bin(p))||[])if(insideBox(p,o.b)&&isIn(p,o.poly)){g=o.g;break}if(geoPointCache.size>=24000)geoPointCache.clear();geoPointCache.set(k,g);return g}
  function indexAt(p,arr,index){if(index.source!==arr||index.len>arr.length){index.source=arr;index.len=0;index.bins=new Map()}for(let i=index.len;i<arr.length;i++)for(const poly of arr[i].polys||[]){if(poly[0]?.length)addBin(index.bins,boxOf(poly[0]),{i,poly})}index.len=arr.length;const list=index.bins.get(bin(p))||[];for(let i=list.length-1;i>=0;i--)if(isIn(p,list[i].poly))return arr[list[i].i];return null}
  reindex();
  contains=(p,polys)=>polys.some(poly=>isIn(p,poly));
  legal=function(p){let g=geography(p);if(!g)return null;return indexAt(p,S.claims,claimIndex)?.owner??S.base[g.id]??null};
  control=function(p){const g=geography(p);if(!g)return null;const o=indexAt(p,S.occ,occIndex);return o?.owner||(indexAt(p,S.claims,claimIndex)?.owner??S.base[g.id]??null)};
  // Cull whole rings outside the viewport before building the canvas path.
  pathRing=function(r){if(!r.length)return;const b=boxOf(r),v=[view.lon-W/(2*view.z)-.05,view.lat-H/(2*view.z)-.05,view.lon+W/(2*view.z)+.05,view.lat+H/(2*view.z)+.05];if(!intersects(b,v))return;for(let i=0;i<r.length;i++){let q=project(r[i]);i?ctx.lineTo(...q):ctx.moveTo(...q)}ctx.closePath()};
  function maskLand(){ctx.globalCompositeOperation='destination-in';ctx.fillStyle='#fff';if(typeof Path2D==='function'){atlasWorldTransform();ctx.fill(landPath(),'evenodd');atlasScreenTransform()}else{ctx.beginPath();for(const g of G.countries)for(const poly of g.polys)for(const ring of poly)pathRing(ring);ctx.fill('evenodd')}ctx.globalCompositeOperation='source-over'}
  window.atlasMaskLand=maskLand;
  // Country IDs already present in a saved world remain stable.
  const normalize=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const aliases={'unitedstatesofamerica':'unitedstates','czechrepublic':'czechia','democraticrepublicofthecongo':'demrepcongo','republicofthecongo':'congo','eswatini':'swaziland','northmacedonia':'macedonia','easttimor':'timorleste','unitedrepublicoftanzania':'tanzania','republicofserbia':'serbia','southkorea':'southkorea','northkorea':'northkorea'};
  const norm=x=>aliases[normalize(x)]||normalize(x);
  const baseGeo=G.countries.slice();
  const detailBadge=document.createElement('span');
  detailBadge.id='atlas-detail';detailBadge.textContent='지도 2.0 · 상세 국경 연결 중';detailBadge.style.cssText='font-size:11px;color:#d5e6c1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  document.querySelector('.footer')?.prepend(detailBadge);
  async function detailed(){
    try{
      const url='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson';
      let response=await fetch(url,{cache:'force-cache'});if(!response.ok)throw Error('HTTP '+response.status);
      const data=await response.json();if(!Array.isArray(data.features)||data.features.length<170)throw Error('invalid dataset');
      const byCode=new Map(baseGeo.filter(g=>g.code&&g.code!=='-99').map(g=>[g.code,g])),byName=new Map(baseGeo.map(g=>[norm(g.name),g])),matched=new Set(),fine=[];
      for(const f of data.features){const p=f.properties||{},geom=f.geometry;if(!geom||!['Polygon','MultiPolygon'].includes(geom.type))continue;
        const polys=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;if(!polys.length)continue;
        const codes=[p.ADM0_A3,p.ISO_A3,p.SOV_A3,p.GU_A3].filter(x=>x&&x!=='-99');
        let old=[p.ADMIN,p.NAME,p.NAME_LONG,p.SOVEREIGNT].slice(0,3).map(x=>byName.get(norm(x))).find(x=>x&&!matched.has(x.id));
        if(!old)old=codes.slice(0,2).map(x=>byCode.get(x)).find(x=>x&&!matched.has(x.id));
        const label=p.ADMIN||p.NAME||'Territory',code=codes[0]||norm(label),id=old?.id||'hd_'+code+'_'+norm(label);
        const center=old?.center||[Number(p.LABEL_X),Number(p.LABEL_Y)];
        const safeCenter=center.every(Number.isFinite)?center:polys[0][0][0];
        if(old)matched.add(old.id);
        fine.push({id,name:old?.name||label,code:old?.code||code,polys,center:safeCenter});
      }
      if(fine.length<170||matched.size<140)throw Error('country mapping incomplete');
      // Keep unmatched legacy IDs selectable without painting duplicate old outlines.
      for(const g of baseGeo)if(!matched.has(g.id))fine.push({...g,polys:[]});
      G.countries=fine;reindex();
      if(S.mode!=='blank'&&Object.keys(S.base).length>100){
        for(const g of fine)if(g.polys.length&&!S.base[g.id]){const id='n'+g.id;S.base[g.id]=id;if(!country(id))S.countries.push({id,name:ko[g.name]||g.name,color:palette[S.countries.length%palette.length],alliance:'',mode:'수동',parent:null})}
      }
      detailBadge.textContent='국경 1:10m · Natural Earth 5.1.2';
      detailBadge.title='현대 일반화 지도. 역사 경계 및 분쟁 지역의 법적 확정 자료가 아닙니다.';
      refresh();
    }catch(e){detailBadge.textContent='기본 국경 · 상세 데이터 연결 실패';detailBadge.title=String(e.message||e)}
  }
  const oldWorld=makeWorld;
  makeWorld=function(mode){oldWorld(mode);if(mode==='demo'){const a=S.countries.find(c=>c.name==='청색 연방'),b=S.countries.find(c=>c.name==='적색 연맹'),de=G.countries.find(g=>g.name==='Germany'),pl=G.countries.find(g=>g.name==='Poland');if(a&&b&&de&&pl){S.claims=[];S.base[de.id]=a.id;S.base[pl.id]=b.id;S.fronts=[];S.units=[];log('데모 경계 초기화','실제 지도 윤곽에 가상 세력을 배정. 공세 도구로 명령을 작성하세요.','시나리오');refresh()}}};
  // River crossings are computed against actual river polylines, not a single front midpoint.
  const riverIndex=new Map();
  for(let ri=0;ri<G.rivers.length;ri++){const l=G.rivers[ri];for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],bounds=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];addBin(riverIndex,bounds,{a,b,bounds})}}
  function crossTime(a,b,c,d){const u=[b[0]-a[0],b[1]-a[1]],v=[d[0]-c[0],d[1]-c[1]],w=[c[0]-a[0],c[1]-a[1]],cross=(x,y)=>x[0]*y[1]-x[1]*y[0],den=cross(u,v);if(Math.abs(den)<1e-10)return null;const t=cross(w,v)/den,z=cross(w,u)/den;return t>=0&&t<=1&&z>=0&&z<=1?t:null}
  function riverCross(a,b){let best=null,bb=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];for(let x=Math.floor(bb[0]/4);x<=Math.floor(bb[2]/4);x++)for(let y=Math.floor(bb[1]/4);y<=Math.floor(bb[3]/4);y++)for(const r of riverIndex.get(key(x,y))||[]){if(!intersects(bb,r.bounds))continue;const t=crossTime(a,b,r.a,r.b);if(t!==null&&(best===null||t<best))best=t}return best}
  function nodes(f){if(Array.isArray(f.sectors)&&f.sectors.length>=2)return f.sectors;const lengths=f.line.slice(1).map((p,i)=>dist(f.line[i],p)),length=lengths.reduce((a,b)=>a+b,0),n=clamp(Math.ceil(length/.075),8,120);function sample(t){let d=t*length;for(let j=0;j<lengths.length;j++){if(d<=lengths[j])return lerp(f.line[j],f.line[j+1],d/(lengths[j]||1));d-=lengths[j]}return f.line[f.line.length-1]}f.sectors=Array.from({length:n+1},(_,i)=>({p:sample(i/n),v:clamp(f.progress||0,0,1),state:'대기',wait:0}));return f.sectors}
  const pos=(f,n,v=n.v)=>[n.p[0]+f.delta[0]*v,n.p[1]+f.delta[1]*v];
  frontLine=function(f,p){return nodes(f).map(n=>pos(f,n,p===undefined?n.v:p))};
  function lineMid(l){return l[Math.floor(l.length/2)]||[0,0]}
  window.atlasLineMid=lineMid;
  function seeded(f,i,day){let h=2166136261;for(const c of `${f.id}/${i}/${day}`){h=Math.imul(h^c.charCodeAt(0),16777619)}return ((h^(h>>>16))>>>0)/4294967296}
  function permitted(f,p){if(!geography(p))return false;const c=control(p);return !c||c===f.owner||allied(c,f.owner)||c===f.enemyOwner||allied(c,f.enemyOwner)}
  function permittedStep(f,a,b){return [.2,.4,.6,.8,1].every(t=>permitted(f,lerp(a,b,t)))}
  function paint(f,a,b){
    if((S.wars||[]).some(w=>w.active&&((w.a===f.owner&&w.b===f.enemyOwner)||(w.b===f.owner&&w.a===f.enemyOwner))))return false;
    const target=f.kind==='후퇴'?f.owner:f.enemyOwner,owner=f.kind==='후퇴'?f.enemyOwner:f.owner;
    if(!target||!owner||target===owner||dist(a,b)<1e-8)return false;
    const r=.044,depth=.022,ring=atlasBrushRing(a,b,r,depth);
    try{const area=atlasLegacyBrushArea(target,ring);if(!area.length)return false;
    S.occ.push({owner,polys:area,front:f.id});return true}catch(e){return false}
  }
  tick=function(){
    snapshot();S.time+=86400000;const day=Math.floor(S.time/86400000);
    for(const f of S.fronts){
      if(!f.auto||f.hold||f.progress>=.99999||f.state==='실패'||country(f.owner)?.mode==='정지')continue;
      const ns=nodes(f),distance=Math.hypot(f.delta[0],f.delta[1]);if(distance<1e-5){f.progress=1;f.state='목표 도달';continue}
      f.age=(f.age||0)+1;
      const a=ns.map(n=>n.v),next=a.slice(),ratio=Math.max(0,f.count*f.size-f.loss+1)/Math.max(1,f.enemy*f.size-f.enemyLoss+1),chance=clamp(.50+.20*Math.log(Math.max(.05,ratio)),.12,.88);
      let halted=0,river=0,advanced=0,painted=0;
      for(let i=0;i<ns.length;i++){let n=ns[i];if(n.v>=1){n.state='완료';continue}
        if(!f.count&&f.kind!=='후퇴'){n.state='병력 부족';halted++;continue}
        const draw=seeded(f,i,day),step=clamp((.038+.045*draw)/distance,.001,.14)*(f.terrain==='산악'?.42:1),candidate=Math.min(1,n.v+step),p=pos(f,n),q=pos(f,n,candidate);
        if(!permittedStep(f,p,q)){n.state='해안/중립 경계';halted++;continue}
        const rt=f.terrain==='자동'||f.terrain==='강'?riverCross(p,q):null;
        const wet=rt!==null||f.terrain==='강';
        if(wet&&f.kind!=='후퇴'&&n.wait<2){n.wait++;n.state='하천 교착';river++;if(rt!==null&&rt>.06)next[i]=n.v+(candidate-n.v)*Math.max(0,rt-.035);continue}
        const probability=f.terrain==='산악'?chance*.62:wet?chance*.53:chance;
        if(f.kind==='후퇴'||draw<probability){next[i]=candidate;n.state='진행';n.wait=0}else{n.state=wet?'하천 교착':f.terrain==='산악'?'산악 교착':'교전';if(wet)river++;halted++}
      }
      // Neighboring sectors remain connected, but never force stalled sectors to move.
      for(let i=0;i<ns.length;i++)next[i]=Math.max(a[i],Math.min(next[i],(next[i-1]??1)+.16,(next[i+1]??1)+.16));
      for(let i=0;i<ns.length-1;i++){const p=pos(f,ns[i],a[i]),q=pos(f,ns[i+1],a[i+1]),r=pos(f,ns[i],next[i]),t=pos(f,ns[i+1],next[i+1]);if(next[i]===a[i]&&next[i+1]===a[i+1])continue;if(!permittedStep(f,lerp(p,q,.5),lerp(r,t,.5))){next[i]=a[i];next[i+1]=a[i+1]}}
      for(let i=0;i<ns.length;i++){if(next[i]<=a[i]+1e-8)continue;const p=pos(f,ns[i],a[i]),q=pos(f,ns[i],next[i]);if(paint(f,p,q))painted++}
      for(let i=0;i<ns.length;i++){if(next[i]>a[i]+1e-7)advanced++;ns[i].v=next[i]}
      f.progress=ns.reduce((sum,n)=>sum+n.v,0)/ns.length;
      f.sectorStats={total:ns.length,advanced,halted,river,painted};
      const loss=f.kind==='후퇴'?0:Math.min(Math.max(0,f.count*f.size-f.loss),Math.round(f.count*f.size*(.0006+.0012*halted/ns.length)));
      f.loss+=loss;f.enemyLoss+=Math.min(Math.max(0,f.enemy*f.size-f.enemyLoss),Math.round(f.enemy*f.size*.001));
      const prev=f.state;f.state=f.progress>=.99999?'목표 도달':advanced?'부분 진행':river?'하천 교착':'교착';
      if(!advanced&&ratio<.55&&f.age>12&&f.kind!=='후퇴')f.state='실패';
      if(f.state!==prev||f.age%5===0)log(f.name+' · '+f.state,`${advanced}/${ns.length} 구간 진행 · 하천 ${river} · 점령 변화 ${painted}`,'전투');
      if(advanced||halted||river){S.battles.unshift({id:uid(),date:date(),front:f.id,name:f.name+' · '+f.state,terrain:f.terrain==='자동'?(river?'하천 포함':'혼합'):f.terrain,won:!!advanced,loss,p:lineMid(frontLine(f)),sectors:f.sectorStats});if(S.battles.length>300)S.battles.pop()}
      const units=S.units.filter(u=>u.front===f.id);for(let i=0;i<units.length;i++){let l=frontLine(f);units[i].p=l[Math.round((i+.5)/units.length*(l.length-1))]}
    }
    refresh();
  };
  $('step').onclick=tick;
  const oldRender=renderInfo;
  renderInfo=function(){oldRender();if(tab==='front'){let f=S.fronts.find(x=>x.id===chosen?.id)||S.fronts.find(x=>x.owner===actor);if(!f)return;let ns=nodes(f),s=f.sectorStats||{total:ns.length,advanced:0,halted:0,river:0};const e=document.createElement('div');e.className='section';e.innerHTML='<h3>SECTOR CONTROL / 전선 구간</h3><div class="statgrid">'+stat('독립 구간',s.total)+stat('최근 진행',s.advanced)+stat('정체',s.halted)+stat('하천 교착',s.river)+'</div><div style="display:flex;gap:2px;height:14px;margin:12px 0">'+ns.map(n=>`<span title="${esc(n.state)} · ${Math.round(n.v*100)}%" style="flex:1;min-width:1px;background:${n.state==='하천 교착'?'#6fabc2':n.state==='진행'?'#a7c997':n.state==='완료'?'#c3dfb8':n.state==='해안/중립 경계'?'#c9a26d':'#6d777a'}"></span>`).join('')+'</div><small>초록 진행 · 파랑 하천 · 황색 경계 · 회색 대기/교전. 개별 구간은 서로 다른 속도로 움직입니다.</small>';$('info').append(e);const row=document.createElement('div');row.className='section';row.innerHTML='<h3>전선 지휘 설정</h3>'+field('전선명','atlas-frontname',f.name,'text')+'<div class="field"><label>상대 국가</label><select id="atlas-enemy">'+options(S.countries.filter(c=>c.id!==f.owner),f.enemyOwner)+'</select></div>'; $('info').append(row);change('atlas-frontname',v=>{snapshot();f.name=v||f.name;refresh()});change('atlas-enemy',v=>{snapshot();f.enemyOwner=v;refresh()})}};
  // Existing demo saves are not rewritten. New installs start with a modern map.
  if(typeof fetch==='function')detailed();
})();

;(function enhancements(){
 const oldSet=setTool, oldClick=clickMap, oldFinish=$('finish').onclick, oldDraw=draw, oldMake=makeWorld;
 let curveReady=false,curveKind='공세',loadingHistorical=false;
 const curveButton=document.createElement('button');
 curveButton.textContent='⌁ 자유 곡선 공세';curveButton.dataset.tool='frontcurve';$('tools').append(curveButton);
 const retreatButton=document.createElement('button');retreatButton.textContent='↩ 자유 곡선 후퇴';retreatButton.dataset.tool='retreatcurve';$('tools').append(retreatButton);
 curveButton.onclick=()=>setTool('frontcurve');retreatButton.onclick=()=>setTool('retreatcurve');
 const curveTool=()=>tool==='frontcurve'||tool==='retreatcurve';
 setTool=function(t){oldSet(t);curveReady=false;if(curveTool()){curveKind=t==='frontcurve'?'공세':'후퇴';$('hint').textContent='전선이 따라갈 지점을 여러 개 클릭하고 [그리기 확정] → 목표 위치 클릭';$('finish').disabled=true}};
 $('finish').onclick=()=>{if(curveTool()){if(points.length<2)return;curveReady=true;$('finish').disabled=true;$('hint').textContent='전선 확정됨. 이제 목표 위치를 클릭하세요.';draw()}else oldFinish()};
 clickMap=function(p){if(!curveTool()){oldClick(p);return}if(!curveReady){if(points.length&&dist(points[points.length-1],p)<.0005)return;points.push(p);$('finish').disabled=points.length<2;draw();return}
  const line=copy(points),en=control(p);if(!en||en===actor){toast('목표는 상대 국가 또는 현재 통제 지역을 선택하세요. 상대 국가는 전선 탭에서 변경할 수 있습니다.');if(!geographySafe(p))return}
  snapshot();let enemy=en&&en!==actor?en:S.countries.find(c=>c.id!==actor&&!allied(c.id,actor))?.id||null;const f=makeFront(actor,enemy,line,p,curveKind);S.fronts.push(f);chosen={type:'front',id:f.id};setTool('select');selectTab('front');commit('곡선 전선 생성',f.name+' / '+line.length+'개 지점');
 };
 function geographySafe(p){return G.countries.some(g=>g.polys.length&&contains(p,g.polys))}
 draw=function(){oldDraw();if(!S||!W||!H||!layers.front)return;for(const f of S.fronts){if(!f.sectors)continue;const line=frontLine(f);if(view.z<12)continue;for(let i=1;i<line.length;i++){const n=f.sectors[i],prev=f.sectors[i-1],state=n.state==='하천 교착'||prev.state==='하천 교착'?'하천 교착':n.state;let c=state==='하천 교착'?'#89d5f0':state==='해안/중립 경계'?'#e3b36b':state==='진행'?'#e2ecd5':state==='완료'?'#c9eab8':'#8e9c9b';strokeLine([line[i-1],line[i]],c,chosen?.id===f.id?2.3:1.4)}}};
 // Actual year-specific historical basemaps. The source is credited; no modern outline substitutions.
 const histYears=[1783,1800,1815,1878,1880,1900,1914,1920,1930,1938,1945,1960,1994,2000,2010],select=$('scenario');
 for(const year of histYears){let o=document.createElement('option');o.value='historic'+year;o.textContent=year+' 역사 지도 (외부 원자료)';select.append(o)}
 makeWorld=function(mode){if(!String(mode).startsWith('historic')){oldMake(mode);return}if(loadingHistorical)return;const year=Number(mode.slice(8));if(!histYears.includes(year))return;const before=S,oldTime=S.time;loadingHistorical=true;speed=0;updateClock();toast(year+'년 지도 데이터 로딩');
  (async()=>{try{const url='https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_'+year+'.geojson',response=await fetch(url,{cache:'force-cache'});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();
   const rows=(data.features||[]).filter(f=>['Polygon','MultiPolygon'].includes(f.geometry?.type));if(rows.length<30)throw Error('역사 지도 데이터 부족');
   if(S!==before||S.time!==oldTime)throw Error('세계가 변경되어 적용 취소');
   oldMake('blank');S.mode=mode;S.time=Date.UTC(year,0,1);S.countries=[];S.base={};S.claims=[];S.occ=[];S.logs=[];const ids=new Map();
   for(const f of rows){const p=f.properties||{},label=p.NAME||p.name||p.ABBREVN||'미지정 지역';if(!ids.has(label))ids.set(label,newCountry(ko[label]||label));const id=ids.get(label);const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;S.claims.push({owner:id,polys,source:'Historical Basemaps',precision:p.BORDERPRECISION??null})}
   actor=S.countries[0].id;chosen=null;log(year+' 역사 지도','Historical Basemaps — André Ourednik 및 기여자, GPL-3.0. 세계·대륙 규모의 역사적 추정 경계이며 일자별 경계는 아님.','시나리오');refresh();toast(year+'년 역사 지도 적용 완료');
  }catch(e){toast('역사 지도 로드 실패: '+e.message)}finally{loadingHistorical=false}})();
 };
 const credit=document.createElement('a');credit.href='https://github.com/aourednik/historical-basemaps';credit.target='_blank';credit.rel='noopener noreferrer';credit.textContent='역사 지도 출처 / GPL-3.0';credit.style.cssText='color:#b7c9c4;font-size:10px';select.parentElement?.append(credit);
})();

 

/* Clipper 6.4.2, Boost Software License 1.0; original attribution retained. */
const vectorClip=(()=>{const module={exports:{}};const exports=module.exports;
/*******************************************************************************
 *                                                                              *
 * Author    :  Angus Johnson                                                   *
 * Version   :  6.4.2                                                           *
 * Date      :  27 February 2017                                                *
 * Website   :  http://www.angusj.com                                           *
 * Copyright :  Angus Johnson 2010-2017                                         *
 *                                                                              *
 * License:                                                                     *
 * Use, modification & distribution is subject to Boost Software License Ver 1. *
 * http://www.boost.org/LICENSE_1_0.txt                                         *
 *                                                                              *
 * Attributions:                                                                *
 * The code in this library is an extension of Bala Vatti's clipping algorithm: *
 * "A generic solution to polygon clipping"                                     *
 * Communications of the ACM, Vol 35, Issue 7 (July 1992) pp 56-63.             *
 * http://portal.acm.org/citation.cfm?id=129906                                 *
 *                                                                              *
 * Computer graphics and geometric modeling: implementation and algorithms      *
 * By Max K. Agoston                                                            *
 * Springer; 1 edition (January 4, 2005)                                        *
 * http://books.google.com/books?q=vatti+clipping+agoston                       *
 *                                                                              *
 * See also:                                                                    *
 * "Polygon Offsetting by Computing Winding Numbers"                            *
 * Paper no. DETC2005-85513 pp. 565-575                                         *
 * ASME 2005 International Design Engineering Technical Conferences             *
 * and Computers and Information in Engineering Conference (IDETC/CIE2005)      *
 * September 24-28, 2005 , Long Beach, California, USA                          *
 * http://www.me.berkeley.edu/~mcmains/pubs/DAC05OffsetPolygon.pdf              *
 *                                                                              *
 *******************************************************************************/
/*******************************************************************************
 *                                                                              *
 * Author    :  Timo                                                            *
 * Version   :  6.4.2.2                                                         *
 * Date      :  8 September 2017                                                 *
 *                                                                              *
 * This is a translation of the C# Clipper library to Javascript.               *
 * Int128 struct of C# is implemented using JSBN of Tom Wu.                     *
 * Because Javascript lacks support for 64-bit integers, the space              *
 * is a little more restricted than in C# version.                              *
 *                                                                              *
 * C# version has support for coordinate space:                                 *
 * +-4611686018427387903 ( sqrt(2^127 -1)/2 )                                   *
 * while Javascript version has support for space:                              *
 * +-4503599627370495 ( sqrt(2^106 -1)/2 )                                      *
 *                                                                              *
 * Tom Wu's JSBN proved to be the fastest big integer library:                  *
 * http://jsperf.com/big-integer-library-test                                   *
 *                                                                              *
 * This class can be made simpler when (if ever) 64-bit integer support comes   *
 * or floating point Clipper is released.                                       *
 *                                                                              *
 *******************************************************************************/
/*******************************************************************************
 *                                                                              *
 * Basic JavaScript BN library - subset useful for RSA encryption.              *
 * http://www-cs-students.stanford.edu/~tjw/jsbn/                               *
 * Copyright (c) 2005  Tom Wu                                                   *
 * All Rights Reserved.                                                         *
 * See "LICENSE" for details:                                                   *
 * http://www-cs-students.stanford.edu/~tjw/jsbn/LICENSE                        *
 *                                                                              *
 *******************************************************************************/
(function ()
{
	"use strict";
	var ClipperLib = {};
	ClipperLib.version = '6.4.2.2';

	//UseLines: Enables open path clipping. Adds a very minor cost to performance.
	ClipperLib.use_lines = true;

	//ClipperLib.use_xyz: adds a Z member to IntPoint. Adds a minor cost to performance.
	ClipperLib.use_xyz = false;

	var isNode = false;
	if (typeof module !== 'undefined' && module.exports)
	{
		module.exports = ClipperLib;
		isNode = true;
	}
	else
	{
		if (typeof define === 'function' && define.amd) {
			define(ClipperLib);
		}
		if (typeof (document) !== "undefined") window.ClipperLib = ClipperLib;
		else self['ClipperLib'] = ClipperLib;
	}
	var navigator_appName;
	if (!isNode)
	{
		var nav = navigator.userAgent.toString().toLowerCase();
		navigator_appName = navigator.appName;
	}
	else
	{
		var nav = "chrome"; // Node.js uses Chrome's V8 engine
		navigator_appName = "Netscape"; // Firefox, Chrome and Safari returns "Netscape", so Node.js should also
	}
	// Browser test to speedup performance critical functions
	var browser = {};

	if (nav.indexOf("chrome") != -1 && nav.indexOf("chromium") == -1) browser.chrome = 1;
	else browser.chrome = 0;
	if (nav.indexOf("chromium") != -1) browser.chromium = 1;
	else browser.chromium = 0;
	if (nav.indexOf("safari") != -1 && nav.indexOf("chrome") == -1 && nav.indexOf("chromium") == -1) browser.safari = 1;
	else browser.safari = 0;
	if (nav.indexOf("firefox") != -1) browser.firefox = 1;
	else browser.firefox = 0;
	if (nav.indexOf("firefox/17") != -1) browser.firefox17 = 1;
	else browser.firefox17 = 0;
	if (nav.indexOf("firefox/15") != -1) browser.firefox15 = 1;
	else browser.firefox15 = 0;
	if (nav.indexOf("firefox/3") != -1) browser.firefox3 = 1;
	else browser.firefox3 = 0;
	if (nav.indexOf("opera") != -1) browser.opera = 1;
	else browser.opera = 0;
	if (nav.indexOf("msie 10") != -1) browser.msie10 = 1;
	else browser.msie10 = 0;
	if (nav.indexOf("msie 9") != -1) browser.msie9 = 1;
	else browser.msie9 = 0;
	if (nav.indexOf("msie 8") != -1) browser.msie8 = 1;
	else browser.msie8 = 0;
	if (nav.indexOf("msie 7") != -1) browser.msie7 = 1;
	else browser.msie7 = 0;
	if (nav.indexOf("msie ") != -1) browser.msie = 1;
	else browser.msie = 0;
	ClipperLib.biginteger_used = null;

	// Copyright (c) 2005  Tom Wu
	// All Rights Reserved.
	// See "LICENSE" for details.
	// Basic JavaScript BN library - subset useful for RSA encryption.
	// Bits per digit
	var dbits;
	// JavaScript engine analysis
	var canary = 0xdeadbeefcafe;
	var j_lm = ((canary & 0xffffff) == 0xefcafe);
	// (public) Constructor
	/**
	* @constructor
	*/
	function BigInteger(a, b, c)
	{
		// This test variable can be removed,
		// but at least for performance tests it is useful piece of knowledge
		// This is the only ClipperLib related variable in BigInteger library
		ClipperLib.biginteger_used = 1;
		if (a != null)
			if ("number" == typeof a && "undefined" == typeof (b)) this.fromInt(a); // faster conversion
			else if ("number" == typeof a) this.fromNumber(a, b, c);
		else if (b == null && "string" != typeof a) this.fromString(a, 256);
		else this.fromString(a, b);
	}
	// return new, unset BigInteger
	function nbi()
	{
		return new BigInteger(null, undefined, undefined);
	}
	// am: Compute w_j += (x*this_i), propagate carries,
	// c is initial carry, returns final carry.
	// c < 3*dvalue, x < 2*dvalue, this_i < dvalue
	// We need to select the fastest one that works in this environment.
	// am1: use a single mult and divide to get the high bits,
	// max digit bits should be 26 because
	// max internal value = 2*dvalue^2-2*dvalue (< 2^53)
	function am1(i, x, w, j, c, n)
	{
		while (--n >= 0)
		{
			var v = x * this[i++] + w[j] + c;
			c = Math.floor(v / 0x4000000);
			w[j++] = v & 0x3ffffff;
		}
		return c;
	}
	// am2 avoids a big mult-and-extract completely.
	// Max digit bits should be <= 30 because we do bitwise ops
	// on values up to 2*hdvalue^2-hdvalue-1 (< 2^31)
	function am2(i, x, w, j, c, n)
	{
		var xl = x & 0x7fff,
			xh = x >> 15;
		while (--n >= 0)
		{
			var l = this[i] & 0x7fff;
			var h = this[i++] >> 15;
			var m = xh * l + h * xl;
			l = xl * l + ((m & 0x7fff) << 15) + w[j] + (c & 0x3fffffff);
			c = (l >>> 30) + (m >>> 15) + xh * h + (c >>> 30);
			w[j++] = l & 0x3fffffff;
		}
		return c;
	}
	// Alternately, set max digit bits to 28 since some
	// browsers slow down when dealing with 32-bit numbers.
	function am3(i, x, w, j, c, n)
	{
		var xl = x & 0x3fff,
			xh = x >> 14;
		while (--n >= 0)
		{
			var l = this[i] & 0x3fff;
			var h = this[i++] >> 14;
			var m = xh * l + h * xl;
			l = xl * l + ((m & 0x3fff) << 14) + w[j] + c;
			c = (l >> 28) + (m >> 14) + xh * h;
			w[j++] = l & 0xfffffff;
		}
		return c;
	}
	if (j_lm && (navigator_appName == "Microsoft Internet Explorer"))
	{
		BigInteger.prototype.am = am2;
		dbits = 30;
	}
	else if (j_lm && (navigator_appName != "Netscape"))
	{
		BigInteger.prototype.am = am1;
		dbits = 26;
	}
	else
	{ // Mozilla/Netscape seems to prefer am3
		BigInteger.prototype.am = am3;
		dbits = 28;
	}
	BigInteger.prototype.DB = dbits;
	BigInteger.prototype.DM = ((1 << dbits) - 1);
	BigInteger.prototype.DV = (1 << dbits);
	var BI_FP = 52;
	BigInteger.prototype.FV = Math.pow(2, BI_FP);
	BigInteger.prototype.F1 = BI_FP - dbits;
	BigInteger.prototype.F2 = 2 * dbits - BI_FP;
	// Digit conversions
	var BI_RM = "0123456789abcdefghijklmnopqrstuvwxyz";
	var BI_RC = new Array();
	var rr, vv;
	rr = "0".charCodeAt(0);
	for (vv = 0; vv <= 9; ++vv) BI_RC[rr++] = vv;
	rr = "a".charCodeAt(0);
	for (vv = 10; vv < 36; ++vv) BI_RC[rr++] = vv;
	rr = "A".charCodeAt(0);
	for (vv = 10; vv < 36; ++vv) BI_RC[rr++] = vv;

	function int2char(n)
	{
		return BI_RM.charAt(n);
	}

	function intAt(s, i)
	{
		var c = BI_RC[s.charCodeAt(i)];
		return (c == null) ? -1 : c;
	}
	// (protected) copy this to r
	function bnpCopyTo(r)
	{
		for (var i = this.t - 1; i >= 0; --i) r[i] = this[i];
		r.t = this.t;
		r.s = this.s;
	}
	// (protected) set from integer value x, -DV <= x < DV
	function bnpFromInt(x)
	{
		this.t = 1;
		this.s = (x < 0) ? -1 : 0;
		if (x > 0) this[0] = x;
		else if (x < -1) this[0] = x + this.DV;
		else this.t = 0;
	}
	// return bigint initialized to value
	function nbv(i)
	{
		var r = nbi();
		r.fromInt(i);
		return r;
	}
	// (protected) set from string and radix
	function bnpFromString(s, b)
	{
		var k;
		if (b == 16) k = 4;
		else if (b == 8) k = 3;
		else if (b == 256) k = 8; // byte array
		else if (b == 2) k = 1;
		else if (b == 32) k = 5;
		else if (b == 4) k = 2;
		else
		{
			this.fromRadix(s, b);
			return;
		}
		this.t = 0;
		this.s = 0;
		var i = s.length,
			mi = false,
			sh = 0;
		while (--i >= 0)
		{
			var x = (k == 8) ? s[i] & 0xff : intAt(s, i);
			if (x < 0)
			{
				if (s.charAt(i) == "-") mi = true;
				continue;
			}
			mi = false;
			if (sh == 0)
				this[this.t++] = x;
			else if (sh + k > this.DB)
			{
				this[this.t - 1] |= (x & ((1 << (this.DB - sh)) - 1)) << sh;
				this[this.t++] = (x >> (this.DB - sh));
			}
			else
				this[this.t - 1] |= x << sh;
			sh += k;
			if (sh >= this.DB) sh -= this.DB;
		}
		if (k == 8 && (s[0] & 0x80) != 0)
		{
			this.s = -1;
			if (sh > 0) this[this.t - 1] |= ((1 << (this.DB - sh)) - 1) << sh;
		}
		this.clamp();
		if (mi) BigInteger.ZERO.subTo(this, this);
	}
	// (protected) clamp off excess high words
	function bnpClamp()
	{
		var c = this.s & this.DM;
		while (this.t > 0 && this[this.t - 1] == c) --this.t;
	}
	// (public) return string representation in given radix
	function bnToString(b)
	{
		if (this.s < 0) return "-" + this.negate().toString(b);
		var k;
		if (b == 16) k = 4;
		else if (b == 8) k = 3;
		else if (b == 2) k = 1;
		else if (b == 32) k = 5;
		else if (b == 4) k = 2;
		else return this.toRadix(b);
		var km = (1 << k) - 1,
			d, m = false,
			r = "",
			i = this.t;
		var p = this.DB - (i * this.DB) % k;
		if (i-- > 0)
		{
			if (p < this.DB && (d = this[i] >> p) > 0)
			{
				m = true;
				r = int2char(d);
			}
			while (i >= 0)
			{
				if (p < k)
				{
					d = (this[i] & ((1 << p) - 1)) << (k - p);
					d |= this[--i] >> (p += this.DB - k);
				}
				else
				{
					d = (this[i] >> (p -= k)) & km;
					if (p <= 0)
					{
						p += this.DB;
						--i;
					}
				}
				if (d > 0) m = true;
				if (m) r += int2char(d);
			}
		}
		return m ? r : "0";
	}
	// (public) -this
	function bnNegate()
	{
		var r = nbi();
		BigInteger.ZERO.subTo(this, r);
		return r;
	}
	// (public) |this|
	function bnAbs()
	{
		return (this.s < 0) ? this.negate() : this;
	}
	// (public) return + if this > a, - if this < a, 0 if equal
	function bnCompareTo(a)
	{
		var r = this.s - a.s;
		if (r != 0) return r;
		var i = this.t;
		r = i - a.t;
		if (r != 0) return (this.s < 0) ? -r : r;
		while (--i >= 0)
			if ((r = this[i] - a[i]) != 0) return r;
		return 0;
	}
	// returns bit length of the integer x
	function nbits(x)
	{
		var r = 1,
			t;
		if ((t = x >>> 16) != 0)
		{
			x = t;
			r += 16;
		}
		if ((t = x >> 8) != 0)
		{
			x = t;
			r += 8;
		}
		if ((t = x >> 4) != 0)
		{
			x = t;
			r += 4;
		}
		if ((t = x >> 2) != 0)
		{
			x = t;
			r += 2;
		}
		if ((t = x >> 1) != 0)
		{
			x = t;
			r += 1;
		}
		return r;
	}
	// (public) return the number of bits in "this"
	function bnBitLength()
	{
		if (this.t <= 0) return 0;
		return this.DB * (this.t - 1) + nbits(this[this.t - 1] ^ (this.s & this.DM));
	}
	// (protected) r = this << n*DB
	function bnpDLShiftTo(n, r)
	{
		var i;
		for (i = this.t - 1; i >= 0; --i) r[i + n] = this[i];
		for (i = n - 1; i >= 0; --i) r[i] = 0;
		r.t = this.t + n;
		r.s = this.s;
	}
	// (protected) r = this >> n*DB
	function bnpDRShiftTo(n, r)
	{
		for (var i = n; i < this.t; ++i) r[i - n] = this[i];
		r.t = Math.max(this.t - n, 0);
		r.s = this.s;
	}
	// (protected) r = this << n
	function bnpLShiftTo(n, r)
	{
		var bs = n % this.DB;
		var cbs = this.DB - bs;
		var bm = (1 << cbs) - 1;
		var ds = Math.floor(n / this.DB),
			c = (this.s << bs) & this.DM,
			i;
		for (i = this.t - 1; i >= 0; --i)
		{
			r[i + ds + 1] = (this[i] >> cbs) | c;
			c = (this[i] & bm) << bs;
		}
		for (i = ds - 1; i >= 0; --i) r[i] = 0;
		r[ds] = c;
		r.t = this.t + ds + 1;
		r.s = this.s;
		r.clamp();
	}
	// (protected) r = this >> n
	function bnpRShiftTo(n, r)
	{
		r.s = this.s;
		var ds = Math.floor(n / this.DB);
		if (ds >= this.t)
		{
			r.t = 0;
			return;
		}
		var bs = n % this.DB;
		var cbs = this.DB - bs;
		var bm = (1 << bs) - 1;
		r[0] = this[ds] >> bs;
		for (var i = ds + 1; i < this.t; ++i)
		{
			r[i - ds - 1] |= (this[i] & bm) << cbs;
			r[i - ds] = this[i] >> bs;
		}
		if (bs > 0) r[this.t - ds - 1] |= (this.s & bm) << cbs;
		r.t = this.t - ds;
		r.clamp();
	}
	// (protected) r = this - a
	function bnpSubTo(a, r)
	{
		var i = 0,
			c = 0,
			m = Math.min(a.t, this.t);
		while (i < m)
		{
			c += this[i] - a[i];
			r[i++] = c & this.DM;
			c >>= this.DB;
		}
		if (a.t < this.t)
		{
			c -= a.s;
			while (i < this.t)
			{
				c += this[i];
				r[i++] = c & this.DM;
				c >>= this.DB;
			}
			c += this.s;
		}
		else
		{
			c += this.s;
			while (i < a.t)
			{
				c -= a[i];
				r[i++] = c & this.DM;
				c >>= this.DB;
			}
			c -= a.s;
		}
		r.s = (c < 0) ? -1 : 0;
		if (c < -1) r[i++] = this.DV + c;
		else if (c > 0) r[i++] = c;
		r.t = i;
		r.clamp();
	}
	// (protected) r = this * a, r != this,a (HAC 14.12)
	// "this" should be the larger one if appropriate.
	function bnpMultiplyTo(a, r)
	{
		var x = this.abs(),
			y = a.abs();
		var i = x.t;
		r.t = i + y.t;
		while (--i >= 0) r[i] = 0;
		for (i = 0; i < y.t; ++i) r[i + x.t] = x.am(0, y[i], r, i, 0, x.t);
		r.s = 0;
		r.clamp();
		if (this.s != a.s) BigInteger.ZERO.subTo(r, r);
	}
	// (protected) r = this^2, r != this (HAC 14.16)
	function bnpSquareTo(r)
	{
		var x = this.abs();
		var i = r.t = 2 * x.t;
		while (--i >= 0) r[i] = 0;
		for (i = 0; i < x.t - 1; ++i)
		{
			var c = x.am(i, x[i], r, 2 * i, 0, 1);
			if ((r[i + x.t] += x.am(i + 1, 2 * x[i], r, 2 * i + 1, c, x.t - i - 1)) >= x.DV)
			{
				r[i + x.t] -= x.DV;
				r[i + x.t + 1] = 1;
			}
		}
		if (r.t > 0) r[r.t - 1] += x.am(i, x[i], r, 2 * i, 0, 1);
		r.s = 0;
		r.clamp();
	}
	// (protected) divide this by m, quotient and remainder to q, r (HAC 14.20)
	// r != q, this != m.  q or r may be null.
	function bnpDivRemTo(m, q, r)
	{
		var pm = m.abs();
		if (pm.t <= 0) return;
		var pt = this.abs();
		if (pt.t < pm.t)
		{
			if (q != null) q.fromInt(0);
			if (r != null) this.copyTo(r);
			return;
		}
		if (r == null) r = nbi();
		var y = nbi(),
			ts = this.s,
			ms = m.s;
		var nsh = this.DB - nbits(pm[pm.t - 1]); // normalize modulus
		if (nsh > 0)
		{
			pm.lShiftTo(nsh, y);
			pt.lShiftTo(nsh, r);
		}
		else
		{
			pm.copyTo(y);
			pt.copyTo(r);
		}
		var ys = y.t;
		var y0 = y[ys - 1];
		if (y0 == 0) return;
		var yt = y0 * (1 << this.F1) + ((ys > 1) ? y[ys - 2] >> this.F2 : 0);
		var d1 = this.FV / yt,
			d2 = (1 << this.F1) / yt,
			e = 1 << this.F2;
		var i = r.t,
			j = i - ys,
			t = (q == null) ? nbi() : q;
		y.dlShiftTo(j, t);
		if (r.compareTo(t) >= 0)
		{
			r[r.t++] = 1;
			r.subTo(t, r);
		}
		BigInteger.ONE.dlShiftTo(ys, t);
		t.subTo(y, y); // "negative" y so we can replace sub with am later
		while (y.t < ys) y[y.t++] = 0;
		while (--j >= 0)
		{
			// Estimate quotient digit
			var qd = (r[--i] == y0) ? this.DM : Math.floor(r[i] * d1 + (r[i - 1] + e) * d2);
			if ((r[i] += y.am(0, qd, r, j, 0, ys)) < qd)
			{ // Try it out
				y.dlShiftTo(j, t);
				r.subTo(t, r);
				while (r[i] < --qd) r.subTo(t, r);
			}
		}
		if (q != null)
		{
			r.drShiftTo(ys, q);
			if (ts != ms) BigInteger.ZERO.subTo(q, q);
		}
		r.t = ys;
		r.clamp();
		if (nsh > 0) r.rShiftTo(nsh, r); // Denormalize remainder
		if (ts < 0) BigInteger.ZERO.subTo(r, r);
	}
	// (public) this mod a
	function bnMod(a)
	{
		var r = nbi();
		this.abs().divRemTo(a, null, r);
		if (this.s < 0 && r.compareTo(BigInteger.ZERO) > 0) a.subTo(r, r);
		return r;
	}
	// Modular reduction using "classic" algorithm
	/**
	* @constructor
	*/
	function Classic(m)
	{
		this.m = m;
	}

	function cConvert(x)
	{
		if (x.s < 0 || x.compareTo(this.m) >= 0) return x.mod(this.m);
		else return x;
	}

	function cRevert(x)
	{
		return x;
	}

	function cReduce(x)
	{
		x.divRemTo(this.m, null, x);
	}

	function cMulTo(x, y, r)
	{
		x.multiplyTo(y, r);
		this.reduce(r);
	}

	function cSqrTo(x, r)
	{
		x.squareTo(r);
		this.reduce(r);
	}
	Classic.prototype.convert = cConvert;
	Classic.prototype.revert = cRevert;
	Classic.prototype.reduce = cReduce;
	Classic.prototype.mulTo = cMulTo;
	Classic.prototype.sqrTo = cSqrTo;
	// (protected) return "-1/this % 2^DB"; useful for Mont. reduction
	// justification:
	//         xy == 1 (mod m)
	//         xy =  1+km
	//   xy(2-xy) = (1+km)(1-km)
	// x[y(2-xy)] = 1-k^2m^2
	// x[y(2-xy)] == 1 (mod m^2)
	// if y is 1/x mod m, then y(2-xy) is 1/x mod m^2
	// should reduce x and y(2-xy) by m^2 at each step to keep size bounded.
	// JS multiply "overflows" differently from C/C++, so care is needed here.
	function bnpInvDigit()
	{
		if (this.t < 1) return 0;
		var x = this[0];
		if ((x & 1) == 0) return 0;
		var y = x & 3; // y == 1/x mod 2^2
		y = (y * (2 - (x & 0xf) * y)) & 0xf; // y == 1/x mod 2^4
		y = (y * (2 - (x & 0xff) * y)) & 0xff; // y == 1/x mod 2^8
		y = (y * (2 - (((x & 0xffff) * y) & 0xffff))) & 0xffff; // y == 1/x mod 2^16
		// last step - calculate inverse mod DV directly;
		// assumes 16 < DB <= 32 and assumes ability to handle 48-bit ints
		y = (y * (2 - x * y % this.DV)) % this.DV; // y == 1/x mod 2^dbits
		// we really want the negative inverse, and -DV < y < DV
		return (y > 0) ? this.DV - y : -y;
	}
	// Montgomery reduction
	/**
	* @constructor
	*/
	function Montgomery(m)
	{
		this.m = m;
		this.mp = m.invDigit();
		this.mpl = this.mp & 0x7fff;
		this.mph = this.mp >> 15;
		this.um = (1 << (m.DB - 15)) - 1;
		this.mt2 = 2 * m.t;
	}
	// xR mod m
	function montConvert(x)
	{
		var r = nbi();
		x.abs().dlShiftTo(this.m.t, r);
		r.divRemTo(this.m, null, r);
		if (x.s < 0 && r.compareTo(BigInteger.ZERO) > 0) this.m.subTo(r, r);
		return r;
	}
	// x/R mod m
	function montRevert(x)
	{
		var r = nbi();
		x.copyTo(r);
		this.reduce(r);
		return r;
	}
	// x = x/R mod m (HAC 14.32)
	function montReduce(x)
	{
		while (x.t <= this.mt2) // pad x so am has enough room later
			x[x.t++] = 0;
		for (var i = 0; i < this.m.t; ++i)
		{
			// faster way of calculating u0 = x[i]*mp mod DV
			var j = x[i] & 0x7fff;
			var u0 = (j * this.mpl + (((j * this.mph + (x[i] >> 15) * this.mpl) & this.um) << 15)) & x.DM;
			// use am to combine the multiply-shift-add into one call
			j = i + this.m.t;
			x[j] += this.m.am(0, u0, x, i, 0, this.m.t);
			// propagate carry
			while (x[j] >= x.DV)
			{
				x[j] -= x.DV;
				x[++j]++;
			}
		}
		x.clamp();
		x.drShiftTo(this.m.t, x);
		if (x.compareTo(this.m) >= 0) x.subTo(this.m, x);
	}
	// r = "x^2/R mod m"; x != r
	function montSqrTo(x, r)
	{
		x.squareTo(r);
		this.reduce(r);
	}
	// r = "xy/R mod m"; x,y != r
	function montMulTo(x, y, r)
	{
		x.multiplyTo(y, r);
		this.reduce(r);
	}
	Montgomery.prototype.convert = montConvert;
	Montgomery.prototype.revert = montRevert;
	Montgomery.prototype.reduce = montReduce;
	Montgomery.prototype.mulTo = montMulTo;
	Montgomery.prototype.sqrTo = montSqrTo;
	// (protected) true iff this is even
	function bnpIsEven()
	{
		return ((this.t > 0) ? (this[0] & 1) : this.s) == 0;
	}
	// (protected) this^e, e < 2^32, doing sqr and mul with "r" (HAC 14.79)
	function bnpExp(e, z)
	{
		if (e > 0xffffffff || e < 1) return BigInteger.ONE;
		var r = nbi(),
			r2 = nbi(),
			g = z.convert(this),
			i = nbits(e) - 1;
		g.copyTo(r);
		while (--i >= 0)
		{
			z.sqrTo(r, r2);
			if ((e & (1 << i)) > 0) z.mulTo(r2, g, r);
			else
			{
				var t = r;
				r = r2;
				r2 = t;
			}
		}
		return z.revert(r);
	}
	// (public) this^e % m, 0 <= e < 2^32
	function bnModPowInt(e, m)
	{
		var z;
		if (e < 256 || m.isEven()) z = new Classic(m);
		else z = new Montgomery(m);
		return this.exp(e, z);
	}
	// protected
	BigInteger.prototype.copyTo = bnpCopyTo;
	BigInteger.prototype.fromInt = bnpFromInt;
	BigInteger.prototype.fromString = bnpFromString;
	BigInteger.prototype.clamp = bnpClamp;
	BigInteger.prototype.dlShiftTo = bnpDLShiftTo;
	BigInteger.prototype.drShiftTo = bnpDRShiftTo;
	BigInteger.prototype.lShiftTo = bnpLShiftTo;
	BigInteger.prototype.rShiftTo = bnpRShiftTo;
	BigInteger.prototype.subTo = bnpSubTo;
	BigInteger.prototype.multiplyTo = bnpMultiplyTo;
	BigInteger.prototype.squareTo = bnpSquareTo;
	BigInteger.prototype.divRemTo = bnpDivRemTo;
	BigInteger.prototype.invDigit = bnpInvDigit;
	BigInteger.prototype.isEven = bnpIsEven;
	BigInteger.prototype.exp = bnpExp;
	// public
	BigInteger.prototype.toString = bnToString;
	BigInteger.prototype.negate = bnNegate;
	BigInteger.prototype.abs = bnAbs;
	BigInteger.prototype.compareTo = bnCompareTo;
	BigInteger.prototype.bitLength = bnBitLength;
	BigInteger.prototype.mod = bnMod;
	BigInteger.prototype.modPowInt = bnModPowInt;
	// "constants"
	BigInteger.ZERO = nbv(0);
	BigInteger.ONE = nbv(1);
	// Copyright (c) 2005-2009  Tom Wu
	// All Rights Reserved.
	// See "LICENSE" for details.
	// Extended JavaScript BN functions, required for RSA private ops.
	// Version 1.1: new BigInteger("0", 10) returns "proper" zero
	// Version 1.2: square() API, isProbablePrime fix
	// (public)
	function bnClone()
	{
		var r = nbi();
		this.copyTo(r);
		return r;
	}
	// (public) return value as integer
	function bnIntValue()
	{
		if (this.s < 0)
		{
			if (this.t == 1) return this[0] - this.DV;
			else if (this.t == 0) return -1;
		}
		else if (this.t == 1) return this[0];
		else if (this.t == 0) return 0;
		// assumes 16 < DB < 32
		return ((this[1] & ((1 << (32 - this.DB)) - 1)) << this.DB) | this[0];
	}
	// (public) return value as byte
	function bnByteValue()
	{
		return (this.t == 0) ? this.s : (this[0] << 24) >> 24;
	}
	// (public) return value as short (assumes DB>=16)
	function bnShortValue()
	{
		return (this.t == 0) ? this.s : (this[0] << 16) >> 16;
	}
	// (protected) return x s.t. r^x < DV
	function bnpChunkSize(r)
	{
		return Math.floor(Math.LN2 * this.DB / Math.log(r));
	}
	// (public) 0 if this == 0, 1 if this > 0
	function bnSigNum()
	{
		if (this.s < 0) return -1;
		else if (this.t <= 0 || (this.t == 1 && this[0] <= 0)) return 0;
		else return 1;
	}
	// (protected) convert to radix string
	function bnpToRadix(b)
	{
		if (b == null) b = 10;
		if (this.signum() == 0 || b < 2 || b > 36) return "0";
		var cs = this.chunkSize(b);
		var a = Math.pow(b, cs);
		var d = nbv(a),
			y = nbi(),
			z = nbi(),
			r = "";
		this.divRemTo(d, y, z);
		while (y.signum() > 0)
		{
			r = (a + z.intValue()).toString(b).substr(1) + r;
			y.divRemTo(d, y, z);
		}
		return z.intValue().toString(b) + r;
	}
	// (protected) convert from radix string
	function bnpFromRadix(s, b)
	{
		this.fromInt(0);
		if (b == null) b = 10;
		var cs = this.chunkSize(b);
		var d = Math.pow(b, cs),
			mi = false,
			j = 0,
			w = 0;
		for (var i = 0; i < s.length; ++i)
		{
			var x = intAt(s, i);
			if (x < 0)
			{
				if (s.charAt(i) == "-" && this.signum() == 0) mi = true;
				continue;
			}
			w = b * w + x;
			if (++j >= cs)
			{
				this.dMultiply(d);
				this.dAddOffset(w, 0);
				j = 0;
				w = 0;
			}
		}
		if (j > 0)
		{
			this.dMultiply(Math.pow(b, j));
			this.dAddOffset(w, 0);
		}
		if (mi) BigInteger.ZERO.subTo(this, this);
	}
	// (protected) alternate constructor
	function bnpFromNumber(a, b, c)
	{
		if ("number" == typeof b)
		{
			// new BigInteger(int,int,RNG)
			if (a < 2) this.fromInt(1);
			else
			{
				this.fromNumber(a, c);
				if (!this.testBit(a - 1)) // force MSB set
					this.bitwiseTo(BigInteger.ONE.shiftLeft(a - 1), op_or, this);
				if (this.isEven()) this.dAddOffset(1, 0); // force odd
				while (!this.isProbablePrime(b))
				{
					this.dAddOffset(2, 0);
					if (this.bitLength() > a) this.subTo(BigInteger.ONE.shiftLeft(a - 1), this);
				}
			}
		}
		else
		{
			// new BigInteger(int,RNG)
			var x = new Array(),
				t = a & 7;
			x.length = (a >> 3) + 1;
			b.nextBytes(x);
			if (t > 0) x[0] &= ((1 << t) - 1);
			else x[0] = 0;
			this.fromString(x, 256);
		}
	}
	// (public) convert to bigendian byte array
	function bnToByteArray()
	{
		var i = this.t,
			r = new Array();
		r[0] = this.s;
		var p = this.DB - (i * this.DB) % 8,
			d, k = 0;
		if (i-- > 0)
		{
			if (p < this.DB && (d = this[i] >> p) != (this.s & this.DM) >> p)
				r[k++] = d | (this.s << (this.DB - p));
			while (i >= 0)
			{
				if (p < 8)
				{
					d = (this[i] & ((1 << p) - 1)) << (8 - p);
					d |= this[--i] >> (p += this.DB - 8);
				}
				else
				{
					d = (this[i] >> (p -= 8)) & 0xff;
					if (p <= 0)
					{
						p += this.DB;
						--i;
					}
				}
				if ((d & 0x80) != 0) d |= -256;
				if (k == 0 && (this.s & 0x80) != (d & 0x80)) ++k;
				if (k > 0 || d != this.s) r[k++] = d;
			}
		}
		return r;
	}

	function bnEquals(a)
	{
		return (this.compareTo(a) == 0);
	}

	function bnMin(a)
	{
		return (this.compareTo(a) < 0) ? this : a;
	}

	function bnMax(a)
	{
		return (this.compareTo(a) > 0) ? this : a;
	}
	// (protected) r = this op a (bitwise)
	function bnpBitwiseTo(a, op, r)
	{
		var i, f, m = Math.min(a.t, this.t);
		for (i = 0; i < m; ++i) r[i] = op(this[i], a[i]);
		if (a.t < this.t)
		{
			f = a.s & this.DM;
			for (i = m; i < this.t; ++i) r[i] = op(this[i], f);
			r.t = this.t;
		}
		else
		{
			f = this.s & this.DM;
			for (i = m; i < a.t; ++i) r[i] = op(f, a[i]);
			r.t = a.t;
		}
		r.s = op(this.s, a.s);
		r.clamp();
	}
	// (public) this & a
	function op_and(x, y)
	{
		return x & y;
	}

	function bnAnd(a)
	{
		var r = nbi();
		this.bitwiseTo(a, op_and, r);
		return r;
	}
	// (public) this | a
	function op_or(x, y)
	{
		return x | y;
	}

	function bnOr(a)
	{
		var r = nbi();
		this.bitwiseTo(a, op_or, r);
		return r;
	}
	// (public) this ^ a
	function op_xor(x, y)
	{
		return x ^ y;
	}

	function bnXor(a)
	{
		var r = nbi();
		this.bitwiseTo(a, op_xor, r);
		return r;
	}
	// (public) this & ~a
	function op_andnot(x, y)
	{
		return x & ~y;
	}

	function bnAndNot(a)
	{
		var r = nbi();
		this.bitwiseTo(a, op_andnot, r);
		return r;
	}
	// (public) ~this
	function bnNot()
	{
		var r = nbi();
		for (var i = 0; i < this.t; ++i) r[i] = this.DM & ~this[i];
		r.t = this.t;
		r.s = ~this.s;
		return r;
	}
	// (public) this << n
	function bnShiftLeft(n)
	{
		var r = nbi();
		if (n < 0) this.rShiftTo(-n, r);
		else this.lShiftTo(n, r);
		return r;
	}
	// (public) this >> n
	function bnShiftRight(n)
	{
		var r = nbi();
		if (n < 0) this.lShiftTo(-n, r);
		else this.rShiftTo(n, r);
		return r;
	}
	// return index of lowest 1-bit in x, x < 2^31
	function lbit(x)
	{
		if (x == 0) return -1;
		var r = 0;
		if ((x & 0xffff) == 0)
		{
			x >>= 16;
			r += 16;
		}
		if ((x & 0xff) == 0)
		{
			x >>= 8;
			r += 8;
		}
		if ((x & 0xf) == 0)
		{
			x >>= 4;
			r += 4;
		}
		if ((x & 3) == 0)
		{
			x >>= 2;
			r += 2;
		}
		if ((x & 1) == 0) ++r;
		return r;
	}
	// (public) returns index of lowest 1-bit (or -1 if none)
	function bnGetLowestSetBit()
	{
		for (var i = 0; i < this.t; ++i)
			if (this[i] != 0) return i * this.DB + lbit(this[i]);
		if (this.s < 0) return this.t * this.DB;
		return -1;
	}
	// return number of 1 bits in x
	function cbit(x)
	{
		var r = 0;
		while (x != 0)
		{
			x &= x - 1;
			++r;
		}
		return r;
	}
	// (public) return number of set bits
	function bnBitCount()
	{
		var r = 0,
			x = this.s & this.DM;
		for (var i = 0; i < this.t; ++i) r += cbit(this[i] ^ x);
		return r;
	}
	// (public) true iff nth bit is set
	function bnTestBit(n)
	{
		var j = Math.floor(n / this.DB);
		if (j >= this.t) return (this.s != 0);
		return ((this[j] & (1 << (n % this.DB))) != 0);
	}
	// (protected) this op (1<<n)
	function bnpChangeBit(n, op)
	{
		var r = BigInteger.ONE.shiftLeft(n);
		this.bitwiseTo(r, op, r);
		return r;
	}
	// (public) this | (1<<n)
	function bnSetBit(n)
	{
		return this.changeBit(n, op_or);
	}
	// (public) this & ~(1<<n)
	function bnClearBit(n)
	{
		return this.changeBit(n, op_andnot);
	}
	// (public) this ^ (1<<n)
	function bnFlipBit(n)
	{
		return this.changeBit(n, op_xor);
	}
	// (protected) r = this + a
	function bnpAddTo(a, r)
	{
		var i = 0,
			c = 0,
			m = Math.min(a.t, this.t);
		while (i < m)
		{
			c += this[i] + a[i];
			r[i++] = c & this.DM;
			c >>= this.DB;
		}
		if (a.t < this.t)
		{
			c += a.s;
			while (i < this.t)
			{
				c += this[i];
				r[i++] = c & this.DM;
				c >>= this.DB;
			}
			c += this.s;
		}
		else
		{
			c += this.s;
			while (i < a.t)
			{
				c += a[i];
				r[i++] = c & this.DM;
				c >>= this.DB;
			}
			c += a.s;
		}
		r.s = (c < 0) ? -1 : 0;
		if (c > 0) r[i++] = c;
		else if (c < -1) r[i++] = this.DV + c;
		r.t = i;
		r.clamp();
	}
	// (public) this + a
	function bnAdd(a)
	{
		var r = nbi();
		this.addTo(a, r);
		return r;
	}
	// (public) this - a
	function bnSubtract(a)
	{
		var r = nbi();
		this.subTo(a, r);
		return r;
	}
	// (public) this * a
	function bnMultiply(a)
	{
		var r = nbi();
		this.multiplyTo(a, r);
		return r;
	}
	// (public) this^2
	function bnSquare()
	{
		var r = nbi();
		this.squareTo(r);
		return r;
	}
	// (public) this / a
	function bnDivide(a)
	{
		var r = nbi();
		this.divRemTo(a, r, null);
		return r;
	}
	// (public) this % a
	function bnRemainder(a)
	{
		var r = nbi();
		this.divRemTo(a, null, r);
		return r;
	}
	// (public) [this/a,this%a]
	function bnDivideAndRemainder(a)
	{
		var q = nbi(),
			r = nbi();
		this.divRemTo(a, q, r);
		return new Array(q, r);
	}
	// (protected) this *= n, this >= 0, 1 < n < DV
	function bnpDMultiply(n)
	{
		this[this.t] = this.am(0, n - 1, this, 0, 0, this.t);
		++this.t;
		this.clamp();
	}
	// (protected) this += n << w words, this >= 0
	function bnpDAddOffset(n, w)
	{
		if (n == 0) return;
		while (this.t <= w) this[this.t++] = 0;
		this[w] += n;
		while (this[w] >= this.DV)
		{
			this[w] -= this.DV;
			if (++w >= this.t) this[this.t++] = 0;
			++this[w];
		}
	}
	// A "null" reducer
	/**
	* @constructor
	*/
	function NullExp()
	{}

	function nNop(x)
	{
		return x;
	}

	function nMulTo(x, y, r)
	{
		x.multiplyTo(y, r);
	}

	function nSqrTo(x, r)
	{
		x.squareTo(r);
	}
	NullExp.prototype.convert = nNop;
	NullExp.prototype.revert = nNop;
	NullExp.prototype.mulTo = nMulTo;
	NullExp.prototype.sqrTo = nSqrTo;
	// (public) this^e
	function bnPow(e)
	{
		return this.exp(e, new NullExp());
	}
	// (protected) r = lower n words of "this * a", a.t <= n
	// "this" should be the larger one if appropriate.
	function bnpMultiplyLowerTo(a, n, r)
	{
		var i = Math.min(this.t + a.t, n);
		r.s = 0; // assumes a,this >= 0
		r.t = i;
		while (i > 0) r[--i] = 0;
		var j;
		for (j = r.t - this.t; i < j; ++i) r[i + this.t] = this.am(0, a[i], r, i, 0, this.t);
		for (j = Math.min(a.t, n); i < j; ++i) this.am(0, a[i], r, i, 0, n - i);
		r.clamp();
	}
	// (protected) r = "this * a" without lower n words, n > 0
	// "this" should be the larger one if appropriate.
	function bnpMultiplyUpperTo(a, n, r)
	{
		--n;
		var i = r.t = this.t + a.t - n;
		r.s = 0; // assumes a,this >= 0
		while (--i >= 0) r[i] = 0;
		for (i = Math.max(n - this.t, 0); i < a.t; ++i)
			r[this.t + i - n] = this.am(n - i, a[i], r, 0, 0, this.t + i - n);
		r.clamp();
		r.drShiftTo(1, r);
	}
	// Barrett modular reduction
	/**
	* @constructor
	*/
	function Barrett(m)
	{
		// setup Barrett
		this.r2 = nbi();
		this.q3 = nbi();
		BigInteger.ONE.dlShiftTo(2 * m.t, this.r2);
		this.mu = this.r2.divide(m);
		this.m = m;
	}

	function barrettConvert(x)
	{
		if (x.s < 0 || x.t > 2 * this.m.t) return x.mod(this.m);
		else if (x.compareTo(this.m) < 0) return x;
		else
		{
			var r = nbi();
			x.copyTo(r);
			this.reduce(r);
			return r;
		}
	}

	function barrettRevert(x)
	{
		return x;
	}
	// x = x mod m (HAC 14.42)
	function barrettReduce(x)
	{
		x.drShiftTo(this.m.t - 1, this.r2);
		if (x.t > this.m.t + 1)
		{
			x.t = this.m.t + 1;
			x.clamp();
		}
		this.mu.multiplyUpperTo(this.r2, this.m.t + 1, this.q3);
		this.m.multiplyLowerTo(this.q3, this.m.t + 1, this.r2);
		while (x.compareTo(this.r2) < 0) x.dAddOffset(1, this.m.t + 1);
		x.subTo(this.r2, x);
		while (x.compareTo(this.m) >= 0) x.subTo(this.m, x);
	}
	// r = x^2 mod m; x != r
	function barrettSqrTo(x, r)
	{
		x.squareTo(r);
		this.reduce(r);
	}
	// r = x*y mod m; x,y != r
	function barrettMulTo(x, y, r)
	{
		x.multiplyTo(y, r);
		this.reduce(r);
	}
	Barrett.prototype.convert = barrettConvert;
	Barrett.prototype.revert = barrettRevert;
	Barrett.prototype.reduce = barrettReduce;
	Barrett.prototype.mulTo = barrettMulTo;
	Barrett.prototype.sqrTo = barrettSqrTo;
	// (public) this^e % m (HAC 14.85)
	function bnModPow(e, m)
	{
		var i = e.bitLength(),
			k, r = nbv(1),
			z;
		if (i <= 0) return r;
		else if (i < 18) k = 1;
		else if (i < 48) k = 3;
		else if (i < 144) k = 4;
		else if (i < 768) k = 5;
		else k = 6;
		if (i < 8)
			z = new Classic(m);
		else if (m.isEven())
			z = new Barrett(m);
		else
			z = new Montgomery(m);
		// precomputation
		var g = new Array(),
			n = 3,
			k1 = k - 1,
			km = (1 << k) - 1;
		g[1] = z.convert(this);
		if (k > 1)
		{
			var g2 = nbi();
			z.sqrTo(g[1], g2);
			while (n <= km)
			{
				g[n] = nbi();
				z.mulTo(g2, g[n - 2], g[n]);
				n += 2;
			}
		}
		var j = e.t - 1,
			w, is1 = true,
			r2 = nbi(),
			t;
		i = nbits(e[j]) - 1;
		while (j >= 0)
		{
			if (i >= k1) w = (e[j] >> (i - k1)) & km;
			else
			{
				w = (e[j] & ((1 << (i + 1)) - 1)) << (k1 - i);
				if (j > 0) w |= e[j - 1] >> (this.DB + i - k1);
			}
			n = k;
			while ((w & 1) == 0)
			{
				w >>= 1;
				--n;
			}
			if ((i -= n) < 0)
			{
				i += this.DB;
				--j;
			}
			if (is1)
			{ // ret == 1, don't bother squaring or multiplying it
				g[w].copyTo(r);
				is1 = false;
			}
			else
			{
				while (n > 1)
				{
					z.sqrTo(r, r2);
					z.sqrTo(r2, r);
					n -= 2;
				}
				if (n > 0) z.sqrTo(r, r2);
				else
				{
					t = r;
					r = r2;
					r2 = t;
				}
				z.mulTo(r2, g[w], r);
			}
			while (j >= 0 && (e[j] & (1 << i)) == 0)
			{
				z.sqrTo(r, r2);
				t = r;
				r = r2;
				r2 = t;
				if (--i < 0)
				{
					i = this.DB - 1;
					--j;
				}
			}
		}
		return z.revert(r);
	}
	// (public) gcd(this,a) (HAC 14.54)
	function bnGCD(a)
	{
		var x = (this.s < 0) ? this.negate() : this.clone();
		var y = (a.s < 0) ? a.negate() : a.clone();
		if (x.compareTo(y) < 0)
		{
			var t = x;
			x = y;
			y = t;
		}
		var i = x.getLowestSetBit(),
			g = y.getLowestSetBit();
		if (g < 0) return x;
		if (i < g) g = i;
		if (g > 0)
		{
			x.rShiftTo(g, x);
			y.rShiftTo(g, y);
		}
		while (x.signum() > 0)
		{
			if ((i = x.getLowestSetBit()) > 0) x.rShiftTo(i, x);
			if ((i = y.getLowestSetBit()) > 0) y.rShiftTo(i, y);
			if (x.compareTo(y) >= 0)
			{
				x.subTo(y, x);
				x.rShiftTo(1, x);
			}
			else
			{
				y.subTo(x, y);
				y.rShiftTo(1, y);
			}
		}
		if (g > 0) y.lShiftTo(g, y);
		return y;
	}
	// (protected) this % n, n < 2^26
	function bnpModInt(n)
	{
		if (n <= 0) return 0;
		var d = this.DV % n,
			r = (this.s < 0) ? n - 1 : 0;
		if (this.t > 0)
			if (d == 0) r = this[0] % n;
			else
				for (var i = this.t - 1; i >= 0; --i) r = (d * r + this[i]) % n;
		return r;
	}
	// (public) 1/this % m (HAC 14.61)
	function bnModInverse(m)
	{
		var ac = m.isEven();
		if ((this.isEven() && ac) || m.signum() == 0) return BigInteger.ZERO;
		var u = m.clone(),
			v = this.clone();
		var a = nbv(1),
			b = nbv(0),
			c = nbv(0),
			d = nbv(1);
		while (u.signum() != 0)
		{
			while (u.isEven())
			{
				u.rShiftTo(1, u);
				if (ac)
				{
					if (!a.isEven() || !b.isEven())
					{
						a.addTo(this, a);
						b.subTo(m, b);
					}
					a.rShiftTo(1, a);
				}
				else if (!b.isEven()) b.subTo(m, b);
				b.rShiftTo(1, b);
			}
			while (v.isEven())
			{
				v.rShiftTo(1, v);
				if (ac)
				{
					if (!c.isEven() || !d.isEven())
					{
						c.addTo(this, c);
						d.subTo(m, d);
					}
					c.rShiftTo(1, c);
				}
				else if (!d.isEven()) d.subTo(m, d);
				d.rShiftTo(1, d);
			}
			if (u.compareTo(v) >= 0)
			{
				u.subTo(v, u);
				if (ac) a.subTo(c, a);
				b.subTo(d, b);
			}
			else
			{
				v.subTo(u, v);
				if (ac) c.subTo(a, c);
				d.subTo(b, d);
			}
		}
		if (v.compareTo(BigInteger.ONE) != 0) return BigInteger.ZERO;
		if (d.compareTo(m) >= 0) return d.subtract(m);
		if (d.signum() < 0) d.addTo(m, d);
		else return d;
		if (d.signum() < 0) return d.add(m);
		else return d;
	}
	var lowprimes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179, 181, 191, 193, 197, 199, 211, 223, 227, 229, 233, 239, 241, 251, 257, 263, 269, 271, 277, 281, 283, 293, 307, 311, 313, 317, 331, 337, 347, 349, 353, 359, 367, 373, 379, 383, 389, 397, 401, 409, 419, 421, 431, 433, 439, 443, 449, 457, 461, 463, 467, 479, 487, 491, 499, 503, 509, 521, 523, 541, 547, 557, 563, 569, 571, 577, 587, 593, 599, 601, 607, 613, 617, 619, 631, 641, 643, 647, 653, 659, 661, 673, 677, 683, 691, 701, 709, 719, 727, 733, 739, 743, 751, 757, 761, 769, 773, 787, 797, 809, 811, 821, 823, 827, 829, 839, 853, 857, 859, 863, 877, 881, 883, 887, 907, 911, 919, 929, 937, 941, 947, 953, 967, 971, 977, 983, 991, 997];
	var lplim = (1 << 26) / lowprimes[lowprimes.length - 1];
	// (public) test primality with certainty >= 1-.5^t
	function bnIsProbablePrime(t)
	{
		var i, x = this.abs();
		if (x.t == 1 && x[0] <= lowprimes[lowprimes.length - 1])
		{
			for (i = 0; i < lowprimes.length; ++i)
				if (x[0] == lowprimes[i]) return true;
			return false;
		}
		if (x.isEven()) return false;
		i = 1;
		while (i < lowprimes.length)
		{
			var m = lowprimes[i],
				j = i + 1;
			while (j < lowprimes.length && m < lplim) m *= lowprimes[j++];
			m = x.modInt(m);
			while (i < j)
				if (m % lowprimes[i++] == 0) return false;
		}
		return x.millerRabin(t);
	}
	// (protected) true if probably prime (HAC 4.24, Miller-Rabin)
	function bnpMillerRabin(t)
	{
		var n1 = this.subtract(BigInteger.ONE);
		var k = n1.getLowestSetBit();
		if (k <= 0) return false;
		var r = n1.shiftRight(k);
		t = (t + 1) >> 1;
		if (t > lowprimes.length) t = lowprimes.length;
		var a = nbi();
		for (var i = 0; i < t; ++i)
		{
			//Pick bases at random, instead of starting at 2
			a.fromInt(lowprimes[Math.floor(Math.random() * lowprimes.length)]);
			var y = a.modPow(r, this);
			if (y.compareTo(BigInteger.ONE) != 0 && y.compareTo(n1) != 0)
			{
				var j = 1;
				while (j++ < k && y.compareTo(n1) != 0)
				{
					y = y.modPowInt(2, this);
					if (y.compareTo(BigInteger.ONE) == 0) return false;
				}
				if (y.compareTo(n1) != 0) return false;
			}
		}
		return true;
	}
	// protected
	BigInteger.prototype.chunkSize = bnpChunkSize;
	BigInteger.prototype.toRadix = bnpToRadix;
	BigInteger.prototype.fromRadix = bnpFromRadix;
	BigInteger.prototype.fromNumber = bnpFromNumber;
	BigInteger.prototype.bitwiseTo = bnpBitwiseTo;
	BigInteger.prototype.changeBit = bnpChangeBit;
	BigInteger.prototype.addTo = bnpAddTo;
	BigInteger.prototype.dMultiply = bnpDMultiply;
	BigInteger.prototype.dAddOffset = bnpDAddOffset;
	BigInteger.prototype.multiplyLowerTo = bnpMultiplyLowerTo;
	BigInteger.prototype.multiplyUpperTo = bnpMultiplyUpperTo;
	BigInteger.prototype.modInt = bnpModInt;
	BigInteger.prototype.millerRabin = bnpMillerRabin;
	// public
	BigInteger.prototype.clone = bnClone;
	BigInteger.prototype.intValue = bnIntValue;
	BigInteger.prototype.byteValue = bnByteValue;
	BigInteger.prototype.shortValue = bnShortValue;
	BigInteger.prototype.signum = bnSigNum;
	BigInteger.prototype.toByteArray = bnToByteArray;
	BigInteger.prototype.equals = bnEquals;
	BigInteger.prototype.min = bnMin;
	BigInteger.prototype.max = bnMax;
	BigInteger.prototype.and = bnAnd;
	BigInteger.prototype.or = bnOr;
	BigInteger.prototype.xor = bnXor;
	BigInteger.prototype.andNot = bnAndNot;
	BigInteger.prototype.not = bnNot;
	BigInteger.prototype.shiftLeft = bnShiftLeft;
	BigInteger.prototype.shiftRight = bnShiftRight;
	BigInteger.prototype.getLowestSetBit = bnGetLowestSetBit;
	BigInteger.prototype.bitCount = bnBitCount;
	BigInteger.prototype.testBit = bnTestBit;
	BigInteger.prototype.setBit = bnSetBit;
	BigInteger.prototype.clearBit = bnClearBit;
	BigInteger.prototype.flipBit = bnFlipBit;
	BigInteger.prototype.add = bnAdd;
	BigInteger.prototype.subtract = bnSubtract;
	BigInteger.prototype.multiply = bnMultiply;
	BigInteger.prototype.divide = bnDivide;
	BigInteger.prototype.remainder = bnRemainder;
	BigInteger.prototype.divideAndRemainder = bnDivideAndRemainder;
	BigInteger.prototype.modPow = bnModPow;
	BigInteger.prototype.modInverse = bnModInverse;
	BigInteger.prototype.pow = bnPow;
	BigInteger.prototype.gcd = bnGCD;
	BigInteger.prototype.isProbablePrime = bnIsProbablePrime;
	// JSBN-specific extension
	BigInteger.prototype.square = bnSquare;
	var Int128 = BigInteger;
	// BigInteger interfaces not implemented in jsbn:
	// BigInteger(int signum, byte[] magnitude)
	// double doubleValue()
	// float floatValue()
	// int hashCode()
	// long longValue()
	// static BigInteger valueOf(long val)
	// Helper functions to make BigInteger functions callable with two parameters
	// as in original C# Clipper
	Int128.prototype.IsNegative = function ()
	{
		if (this.compareTo(Int128.ZERO) == -1) return true;
		else return false;
	};

	Int128.op_Equality = function (val1, val2)
	{
		if (val1.compareTo(val2) == 0) return true;
		else return false;
	};

	Int128.op_Inequality = function (val1, val2)
	{
		if (val1.compareTo(val2) != 0) return true;
		else return false;
	};

	Int128.op_GreaterThan = function (val1, val2)
	{
		if (val1.compareTo(val2) > 0) return true;
		else return false;
	};

	Int128.op_LessThan = function (val1, val2)
	{
		if (val1.compareTo(val2) < 0) return true;
		else return false;
	};

	Int128.op_Addition = function (lhs, rhs)
	{
		return new Int128(lhs, undefined, undefined).add(new Int128(rhs, undefined, undefined));
	};

	Int128.op_Subtraction = function (lhs, rhs)
	{
		return new Int128(lhs, undefined, undefined).subtract(new Int128(rhs, undefined, undefined));
	};

	Int128.Int128Mul = function (lhs, rhs)
	{
		return new Int128(lhs, undefined, undefined).multiply(new Int128(rhs, undefined, undefined));
	};

	Int128.op_Division = function (lhs, rhs)
	{
		return lhs.divide(rhs);
	};

	Int128.prototype.ToDouble = function ()
	{
		return parseFloat(this.toString()); // This could be something faster
	};

	// end of Int128 section
	/*
	// Uncomment the following two lines if you want to use Int128 outside ClipperLib
	if (typeof(document) !== "undefined") window.Int128 = Int128;
	else self.Int128 = Int128;
	*/

	// ---------------------------------------------

	// Here starts the actual Clipper library:
	// Helper function to support Inheritance in Javascript
	var Inherit = function (ce, ce2)
	{
		var p;
		if (typeof (Object.getOwnPropertyNames) === 'undefined')
		{
			for (p in ce2.prototype)
				if (typeof (ce.prototype[p]) === 'undefined' || ce.prototype[p] === Object.prototype[p]) ce.prototype[p] = ce2.prototype[p];
			for (p in ce2)
				if (typeof (ce[p]) === 'undefined') ce[p] = ce2[p];
			ce.$baseCtor = ce2;
		}
		else
		{
			var props = Object.getOwnPropertyNames(ce2.prototype);
			for (var i = 0; i < props.length; i++)
				if (typeof (Object.getOwnPropertyDescriptor(ce.prototype, props[i])) === 'undefined') Object.defineProperty(ce.prototype, props[i], Object.getOwnPropertyDescriptor(ce2.prototype, props[i]));
			for (p in ce2)
				if (typeof (ce[p]) === 'undefined') ce[p] = ce2[p];
			ce.$baseCtor = ce2;
		}
	};

	/**
	* @constructor
	*/
	ClipperLib.Path = function ()
	{
		return [];
	};

	ClipperLib.Path.prototype.push = Array.prototype.push;

	/**
	* @constructor
	*/
	ClipperLib.Paths = function ()
	{
		return []; // Was previously [[]], but caused problems when pushed
	};

	ClipperLib.Paths.prototype.push = Array.prototype.push;

	// Preserves the calling way of original C# Clipper
	// Is essential due to compatibility, because DoublePoint is public class in original C# version
	/**
	* @constructor
	*/
	ClipperLib.DoublePoint = function ()
	{
		var a = arguments;
		this.X = 0;
		this.Y = 0;
		// public DoublePoint(DoublePoint dp)
		// public DoublePoint(IntPoint ip)
		if (a.length === 1)
		{
			this.X = a[0].X;
			this.Y = a[0].Y;
		}
		else if (a.length === 2)
		{
			this.X = a[0];
			this.Y = a[1];
		}
	}; // This is internal faster function when called without arguments
	/**
	* @constructor
	*/
	ClipperLib.DoublePoint0 = function ()
	{
		this.X = 0;
		this.Y = 0;
	};

	ClipperLib.DoublePoint0.prototype = ClipperLib.DoublePoint.prototype;

	// This is internal faster function when called with 1 argument (dp or ip)
	/**
	* @constructor
	*/
	ClipperLib.DoublePoint1 = function (dp)
	{
		this.X = dp.X;
		this.Y = dp.Y;
	};

	ClipperLib.DoublePoint1.prototype = ClipperLib.DoublePoint.prototype;

	// This is internal faster function when called with 2 arguments (x and y)
	/**
	* @constructor
	*/
	ClipperLib.DoublePoint2 = function (x, y)
	{
		this.X = x;
		this.Y = y;
	};

	ClipperLib.DoublePoint2.prototype = ClipperLib.DoublePoint.prototype;

	// PolyTree & PolyNode start
	/**
	* @suppress {missingProperties}
	*/
	ClipperLib.PolyNode = function ()
	{
		this.m_Parent = null;
		this.m_polygon = new ClipperLib.Path();
		this.m_Index = 0;
		this.m_jointype = 0;
		this.m_endtype = 0;
		this.m_Childs = [];
		this.IsOpen = false;
	};

	ClipperLib.PolyNode.prototype.IsHoleNode = function ()
	{
		var result = true;
		var node = this.m_Parent;
		while (node !== null)
		{
			result = !result;
			node = node.m_Parent;
		}
		return result;
	};

	ClipperLib.PolyNode.prototype.ChildCount = function ()
	{
		return this.m_Childs.length;
	};

	ClipperLib.PolyNode.prototype.Contour = function ()
	{
		return this.m_polygon;
	};

	ClipperLib.PolyNode.prototype.AddChild = function (Child)
	{
		var cnt = this.m_Childs.length;
		this.m_Childs.push(Child);
		Child.m_Parent = this;
		Child.m_Index = cnt;
	};

	ClipperLib.PolyNode.prototype.GetNext = function ()
	{
		if (this.m_Childs.length > 0)
			return this.m_Childs[0];
		else
			return this.GetNextSiblingUp();
	};

	ClipperLib.PolyNode.prototype.GetNextSiblingUp = function ()
	{
		if (this.m_Parent === null)
			return null;
		else if (this.m_Index === this.m_Parent.m_Childs.length - 1)
			return this.m_Parent.GetNextSiblingUp();
		else
			return this.m_Parent.m_Childs[this.m_Index + 1];
	};

	ClipperLib.PolyNode.prototype.Childs = function ()
	{
		return this.m_Childs;
	};

	ClipperLib.PolyNode.prototype.Parent = function ()
	{
		return this.m_Parent;
	};

	ClipperLib.PolyNode.prototype.IsHole = function ()
	{
		return this.IsHoleNode();
	};

	// PolyTree : PolyNode
	/**
	 * @suppress {missingProperties}
	 * @constructor
	 */
	ClipperLib.PolyTree = function ()
	{
		this.m_AllPolys = [];
		ClipperLib.PolyNode.call(this);
	};

	ClipperLib.PolyTree.prototype.Clear = function ()
	{
		for (var i = 0, ilen = this.m_AllPolys.length; i < ilen; i++)
			this.m_AllPolys[i] = null;
		this.m_AllPolys.length = 0;
		this.m_Childs.length = 0;
	};

	ClipperLib.PolyTree.prototype.GetFirst = function ()
	{
		if (this.m_Childs.length > 0)
			return this.m_Childs[0];
		else
			return null;
	};

	ClipperLib.PolyTree.prototype.Total = function ()
	{
		var result = this.m_AllPolys.length;
		//with negative offsets, ignore the hidden outer polygon ...
		if (result > 0 && this.m_Childs[0] !== this.m_AllPolys[0]) result--;
		return result;
	};

	Inherit(ClipperLib.PolyTree, ClipperLib.PolyNode);

	// PolyTree & PolyNode end

	ClipperLib.Math_Abs_Int64 = ClipperLib.Math_Abs_Int32 = ClipperLib.Math_Abs_Double = function (a)
	{
		return Math.abs(a);
	};

	ClipperLib.Math_Max_Int32_Int32 = function (a, b)
	{
		return Math.max(a, b);
	};

	/*
	-----------------------------------
	cast_32 speedtest: http://jsperf.com/truncate-float-to-integer/2
	-----------------------------------
	*/
	if (browser.msie || browser.opera || browser.safari) ClipperLib.Cast_Int32 = function (a)
	{
		return a | 0;
	};

	else ClipperLib.Cast_Int32 = function (a)
	{ // eg. browser.chrome || browser.chromium || browser.firefox
		return ~~a;
	};

	/*
	--------------------------
	cast_64 speedtests: http://jsperf.com/truncate-float-to-integer
	Chrome: bitwise_not_floor
	Firefox17: toInteger (typeof test)
	IE9: bitwise_or_floor
	IE7 and IE8: to_parseint
	Chromium: to_floor_or_ceil
	Firefox3: to_floor_or_ceil
	Firefox15: to_floor_or_ceil
	Opera: to_floor_or_ceil
	Safari: to_floor_or_ceil
	--------------------------
	*/
	if (typeof Number.toInteger === "undefined")
		Number.toInteger = null;

	if (browser.chrome) ClipperLib.Cast_Int64 = function (a)
	{
		if (a < -2147483648 || a > 2147483647)
			return a < 0 ? Math.ceil(a) : Math.floor(a);
		else return ~~a;
	};

	else if (browser.firefox && typeof (Number.toInteger) === "function") ClipperLib.Cast_Int64 = function (a)
	{
		return Number.toInteger(a);
	};

	else if (browser.msie7 || browser.msie8) ClipperLib.Cast_Int64 = function (a)
	{
		return parseInt(a, 10);
	};

	else if (browser.msie) ClipperLib.Cast_Int64 = function (a)
	{
		if (a < -2147483648 || a > 2147483647)
			return a < 0 ? Math.ceil(a) : Math.floor(a);
		return a | 0;
	};

	// eg. browser.chromium || browser.firefox || browser.opera || browser.safari
	else ClipperLib.Cast_Int64 = function (a)
	{
		return a < 0 ? Math.ceil(a) : Math.floor(a);
	};

	ClipperLib.Clear = function (a)
	{
		a.length = 0;
	};

	//ClipperLib.MaxSteps = 64; // How many steps at maximum in arc in BuildArc() function
	ClipperLib.PI = 3.141592653589793;
	ClipperLib.PI2 = 2 * 3.141592653589793;
	/**
	* @constructor
	*/
	ClipperLib.IntPoint = function ()
	{
		var a = arguments,
			alen = a.length;
		this.X = 0;
		this.Y = 0;
		if (ClipperLib.use_xyz)
		{
			this.Z = 0;
			if (alen === 3) // public IntPoint(cInt x, cInt y, cInt z = 0)
			{
				this.X = a[0];
				this.Y = a[1];
				this.Z = a[2];
			}
			else if (alen === 2) // public IntPoint(cInt x, cInt y)
			{
				this.X = a[0];
				this.Y = a[1];
				this.Z = 0;
			}
			else if (alen === 1)
			{
				if (a[0] instanceof ClipperLib.DoublePoint) // public IntPoint(DoublePoint dp)
				{
					var dp = a[0];
					this.X = ClipperLib.Clipper.Round(dp.X);
					this.Y = ClipperLib.Clipper.Round(dp.Y);
					this.Z = 0;
				}
				else // public IntPoint(IntPoint pt)
				{
					var pt = a[0];
					if (typeof (pt.Z) === "undefined") pt.Z = 0;
					this.X = pt.X;
					this.Y = pt.Y;
					this.Z = pt.Z;
				}
			}
			else // public IntPoint()
			{
				this.X = 0;
				this.Y = 0;
				this.Z = 0;
			}
		}
		else // if (!ClipperLib.use_xyz)
		{
			if (alen === 2) // public IntPoint(cInt X, cInt Y)
			{
				this.X = a[0];
				this.Y = a[1];
			}
			else if (alen === 1)
			{
				if (a[0] instanceof ClipperLib.DoublePoint) // public IntPoint(DoublePoint dp)
				{
					var dp = a[0];
					this.X = ClipperLib.Clipper.Round(dp.X);
					this.Y = ClipperLib.Clipper.Round(dp.Y);
				}
				else // public IntPoint(IntPoint pt)
				{
					var pt = a[0];
					this.X = pt.X;
					this.Y = pt.Y;
				}
			}
			else // public IntPoint(IntPoint pt)
			{
				this.X = 0;
				this.Y = 0;
			}
		}
	};

	ClipperLib.IntPoint.op_Equality = function (a, b)
	{
		//return a == b;
		return a.X === b.X && a.Y === b.Y;
	};

	ClipperLib.IntPoint.op_Inequality = function (a, b)
	{
		//return a !== b;
		return a.X !== b.X || a.Y !== b.Y;
	};

	/*
  ClipperLib.IntPoint.prototype.Equals = function (obj)
  {
	if (obj === null)
		return false;
	if (obj instanceof ClipperLib.IntPoint)
	{
		var a = Cast(obj, ClipperLib.IntPoint);
		return (this.X == a.X) && (this.Y == a.Y);
	}
	else
		return false;
  };

	*/

	/**
	* @constructor
	*/
	ClipperLib.IntPoint0 = function ()
	{
		this.X = 0;
		this.Y = 0;
		if (ClipperLib.use_xyz)
			this.Z = 0;
	};

	ClipperLib.IntPoint0.prototype = ClipperLib.IntPoint.prototype;

	/**
	* @constructor
	*/
	ClipperLib.IntPoint1 = function (pt)
	{
		this.X = pt.X;
		this.Y = pt.Y;
		if (ClipperLib.use_xyz)
		{
			if (typeof pt.Z === "undefined") this.Z = 0;
			else this.Z = pt.Z;
		}
	};

	ClipperLib.IntPoint1.prototype = ClipperLib.IntPoint.prototype;

	/**
	* @constructor
	*/
	ClipperLib.IntPoint1dp = function (dp)
	{
		this.X = ClipperLib.Clipper.Round(dp.X);
		this.Y = ClipperLib.Clipper.Round(dp.Y);
		if (ClipperLib.use_xyz)
			this.Z = 0;
	};

	ClipperLib.IntPoint1dp.prototype = ClipperLib.IntPoint.prototype;

	/**
	* @constructor
	*/
	ClipperLib.IntPoint2 = function (x, y, z)
	{
		this.X = x;
		this.Y = y;
		if (ClipperLib.use_xyz)
		{
			if (typeof z === "undefined") this.Z = 0;
			else this.Z = z;
		}
	};

	ClipperLib.IntPoint2.prototype = ClipperLib.IntPoint.prototype;

	/**
	* @constructor
	*/
	ClipperLib.IntRect = function ()
	{
		var a = arguments,
			alen = a.length;
		if (alen === 4) // function (l, t, r, b)
		{
			this.left = a[0];
			this.top = a[1];
			this.right = a[2];
			this.bottom = a[3];
		}
		else if (alen === 1) // function (ir)
		{
			var ir = a[0];
			this.left = ir.left;
			this.top = ir.top;
			this.right = ir.right;
			this.bottom = ir.bottom;
		}
		else // function ()
		{
			this.left = 0;
			this.top = 0;
			this.right = 0;
			this.bottom = 0;
		}
	};

	/**
	* @constructor
	*/
	ClipperLib.IntRect0 = function ()
	{
		this.left = 0;
		this.top = 0;
		this.right = 0;
		this.bottom = 0;
	};

	ClipperLib.IntRect0.prototype = ClipperLib.IntRect.prototype;

	/**
	* @constructor
	*/
	ClipperLib.IntRect1 = function (ir)
	{
		this.left = ir.left;
		this.top = ir.top;
		this.right = ir.right;
		this.bottom = ir.bottom;
	};

	ClipperLib.IntRect1.prototype = ClipperLib.IntRect.prototype;

	/**
	* @constructor
	*/
	ClipperLib.IntRect4 = function (l, t, r, b)
	{
		this.left = l;
		this.top = t;
		this.right = r;
		this.bottom = b;
	};

	ClipperLib.IntRect4.prototype = ClipperLib.IntRect.prototype;

	ClipperLib.ClipType = {
		ctIntersection: 0,
		ctUnion: 1,
		ctDifference: 2,
		ctXor: 3
	};

	ClipperLib.PolyType = {
		ptSubject: 0,
		ptClip: 1
	};

	ClipperLib.PolyFillType = {
		pftEvenOdd: 0,
		pftNonZero: 1,
		pftPositive: 2,
		pftNegative: 3
	};

	ClipperLib.JoinType = {
		jtSquare: 0,
		jtRound: 1,
		jtMiter: 2
	};

	ClipperLib.EndType = {
		etOpenSquare: 0,
		etOpenRound: 1,
		etOpenButt: 2,
		etClosedLine: 3,
		etClosedPolygon: 4
	};

	ClipperLib.EdgeSide = {
		esLeft: 0,
		esRight: 1
	};

	ClipperLib.Direction = {
		dRightToLeft: 0,
		dLeftToRight: 1
	};

	/**
	* @constructor
	*/
	ClipperLib.TEdge = function ()
	{
		this.Bot = new ClipperLib.IntPoint0();
		this.Curr = new ClipperLib.IntPoint0(); //current (updated for every new scanbeam)
		this.Top = new ClipperLib.IntPoint0();
		this.Delta = new ClipperLib.IntPoint0();
		this.Dx = 0;
		this.PolyTyp = ClipperLib.PolyType.ptSubject;
		this.Side = ClipperLib.EdgeSide.esLeft; //side only refers to current side of solution poly
		this.WindDelta = 0; //1 or -1 depending on winding direction
		this.WindCnt = 0;
		this.WindCnt2 = 0; //winding count of the opposite polytype
		this.OutIdx = 0;
		this.Next = null;
		this.Prev = null;
		this.NextInLML = null;
		this.NextInAEL = null;
		this.PrevInAEL = null;
		this.NextInSEL = null;
		this.PrevInSEL = null;
	};

	/**
	* @constructor
	*/
	ClipperLib.IntersectNode = function ()
	{
		this.Edge1 = null;
		this.Edge2 = null;
		this.Pt = new ClipperLib.IntPoint0();
	};

	ClipperLib.MyIntersectNodeSort = function () {};

	ClipperLib.MyIntersectNodeSort.Compare = function (node1, node2)
	{
		var i = node2.Pt.Y - node1.Pt.Y;
		if (i > 0) return 1;
		else if (i < 0) return -1;
		else return 0;
	};

	/**
	* @constructor
	*/
	ClipperLib.LocalMinima = function ()
	{
		this.Y = 0;
		this.LeftBound = null;
		this.RightBound = null;
		this.Next = null;
	};

	/**
	* @constructor
	*/
	ClipperLib.Scanbeam = function ()
	{
		this.Y = 0;
		this.Next = null;
	};

	/**
	* @constructor
	*/
	ClipperLib.Maxima = function ()
	{
		this.X = 0;
		this.Next = null;
		this.Prev = null;
	};

	//OutRec: contains a path in the clipping solution. Edges in the AEL will
	//carry a pointer to an OutRec when they are part of the clipping solution.
	/**
	* @constructor
	*/
	ClipperLib.OutRec = function ()
	{
		this.Idx = 0;
		this.IsHole = false;
		this.IsOpen = false;
		this.FirstLeft = null; //see comments in clipper.pas
		this.Pts = null;
		this.BottomPt = null;
		this.PolyNode = null;
	};

	/**
	* @constructor
	*/
	ClipperLib.OutPt = function ()
	{
		this.Idx = 0;
		this.Pt = new ClipperLib.IntPoint0();
		this.Next = null;
		this.Prev = null;
	};

	/**
	* @constructor
	*/
	ClipperLib.Join = function ()
	{
		this.OutPt1 = null;
		this.OutPt2 = null;
		this.OffPt = new ClipperLib.IntPoint0();
	};

	ClipperLib.ClipperBase = function ()
	{
		this.m_MinimaList = null;
		this.m_CurrentLM = null;
		this.m_edges = new Array();
		this.m_UseFullRange = false;
		this.m_HasOpenPaths = false;
		this.PreserveCollinear = false;
		this.m_Scanbeam = null;
		this.m_PolyOuts = null;
		this.m_ActiveEdges = null;
	};

	// Ranges are in original C# too high for Javascript (in current state 2013 september):
	// protected const double horizontal = -3.4E+38;
	// internal const cInt loRange = 0x3FFFFFFF; // = 1073741823 = sqrt(2^63 -1)/2
	// internal const cInt hiRange = 0x3FFFFFFFFFFFFFFFL; // = 4611686018427387903 = sqrt(2^127 -1)/2
	// So had to adjust them to more suitable for Javascript.
	// If JS some day supports truly 64-bit integers, then these ranges can be as in C#
	// and biginteger library can be more simpler (as then 128bit can be represented as two 64bit numbers)
	ClipperLib.ClipperBase.horizontal = -9007199254740992; //-2^53
	ClipperLib.ClipperBase.Skip = -2;
	ClipperLib.ClipperBase.Unassigned = -1;
	ClipperLib.ClipperBase.tolerance = 1E-20;
	ClipperLib.ClipperBase.loRange = 47453132; // sqrt(2^53 -1)/2
	ClipperLib.ClipperBase.hiRange = 4503599627370495; // sqrt(2^106 -1)/2

	ClipperLib.ClipperBase.near_zero = function (val)
	{
		return (val > -ClipperLib.ClipperBase.tolerance) && (val < ClipperLib.ClipperBase.tolerance);
	};

	ClipperLib.ClipperBase.IsHorizontal = function (e)
	{
		return e.Delta.Y === 0;
	};

	ClipperLib.ClipperBase.prototype.PointIsVertex = function (pt, pp)
	{
		var pp2 = pp;
		do {
			if (ClipperLib.IntPoint.op_Equality(pp2.Pt, pt))
				return true;
			pp2 = pp2.Next;
		}
		while (pp2 !== pp)
		return false;
	};

	ClipperLib.ClipperBase.prototype.PointOnLineSegment = function (pt, linePt1, linePt2, UseFullRange)
	{
		if (UseFullRange)
			return ((pt.X === linePt1.X) && (pt.Y === linePt1.Y)) ||
				((pt.X === linePt2.X) && (pt.Y === linePt2.Y)) ||
				(((pt.X > linePt1.X) === (pt.X < linePt2.X)) &&
					((pt.Y > linePt1.Y) === (pt.Y < linePt2.Y)) &&
					(Int128.op_Equality(Int128.Int128Mul((pt.X - linePt1.X), (linePt2.Y - linePt1.Y)),
						Int128.Int128Mul((linePt2.X - linePt1.X), (pt.Y - linePt1.Y)))));
		else
			return ((pt.X === linePt1.X) && (pt.Y === linePt1.Y)) || ((pt.X === linePt2.X) && (pt.Y === linePt2.Y)) || (((pt.X > linePt1.X) === (pt.X < linePt2.X)) && ((pt.Y > linePt1.Y) === (pt.Y < linePt2.Y)) && ((pt.X - linePt1.X) * (linePt2.Y - linePt1.Y) === (linePt2.X - linePt1.X) * (pt.Y - linePt1.Y)));
	};

	ClipperLib.ClipperBase.prototype.PointOnPolygon = function (pt, pp, UseFullRange)
	{
		var pp2 = pp;
		while (true)
		{
			if (this.PointOnLineSegment(pt, pp2.Pt, pp2.Next.Pt, UseFullRange))
				return true;
			pp2 = pp2.Next;
			if (pp2 === pp)
				break;
		}
		return false;
	};

	ClipperLib.ClipperBase.prototype.SlopesEqual = ClipperLib.ClipperBase.SlopesEqual = function ()
	{
		var a = arguments,
			alen = a.length;
		var e1, e2, pt1, pt2, pt3, pt4, UseFullRange;
		if (alen === 3) // function (e1, e2, UseFullRange)
		{
			e1 = a[0];
			e2 = a[1];
			UseFullRange = a[2];
			if (UseFullRange)
				return Int128.op_Equality(Int128.Int128Mul(e1.Delta.Y, e2.Delta.X), Int128.Int128Mul(e1.Delta.X, e2.Delta.Y));
			else
				return ClipperLib.Cast_Int64((e1.Delta.Y) * (e2.Delta.X)) === ClipperLib.Cast_Int64((e1.Delta.X) * (e2.Delta.Y));
		}
		else if (alen === 4) // function (pt1, pt2, pt3, UseFullRange)
		{
			pt1 = a[0];
			pt2 = a[1];
			pt3 = a[2];
			UseFullRange = a[3];
			if (UseFullRange)
				return Int128.op_Equality(Int128.Int128Mul(pt1.Y - pt2.Y, pt2.X - pt3.X), Int128.Int128Mul(pt1.X - pt2.X, pt2.Y - pt3.Y));
			else
				return ClipperLib.Cast_Int64((pt1.Y - pt2.Y) * (pt2.X - pt3.X)) - ClipperLib.Cast_Int64((pt1.X - pt2.X) * (pt2.Y - pt3.Y)) === 0;
		}
		else // function (pt1, pt2, pt3, pt4, UseFullRange)
		{
			pt1 = a[0];
			pt2 = a[1];
			pt3 = a[2];
			pt4 = a[3];
			UseFullRange = a[4];
			if (UseFullRange)
				return Int128.op_Equality(Int128.Int128Mul(pt1.Y - pt2.Y, pt3.X - pt4.X), Int128.Int128Mul(pt1.X - pt2.X, pt3.Y - pt4.Y));
			else
				return ClipperLib.Cast_Int64((pt1.Y - pt2.Y) * (pt3.X - pt4.X)) - ClipperLib.Cast_Int64((pt1.X - pt2.X) * (pt3.Y - pt4.Y)) === 0;
		}
	};

	ClipperLib.ClipperBase.SlopesEqual3 = function (e1, e2, UseFullRange)
	{
		if (UseFullRange)
			return Int128.op_Equality(Int128.Int128Mul(e1.Delta.Y, e2.Delta.X), Int128.Int128Mul(e1.Delta.X, e2.Delta.Y));
		else
			return ClipperLib.Cast_Int64((e1.Delta.Y) * (e2.Delta.X)) === ClipperLib.Cast_Int64((e1.Delta.X) * (e2.Delta.Y));
	};

	ClipperLib.ClipperBase.SlopesEqual4 = function (pt1, pt2, pt3, UseFullRange)
	{
		if (UseFullRange)
			return Int128.op_Equality(Int128.Int128Mul(pt1.Y - pt2.Y, pt2.X - pt3.X), Int128.Int128Mul(pt1.X - pt2.X, pt2.Y - pt3.Y));
		else
			return ClipperLib.Cast_Int64((pt1.Y - pt2.Y) * (pt2.X - pt3.X)) - ClipperLib.Cast_Int64((pt1.X - pt2.X) * (pt2.Y - pt3.Y)) === 0;
	};

	ClipperLib.ClipperBase.SlopesEqual5 = function (pt1, pt2, pt3, pt4, UseFullRange)
	{
		if (UseFullRange)
			return Int128.op_Equality(Int128.Int128Mul(pt1.Y - pt2.Y, pt3.X - pt4.X), Int128.Int128Mul(pt1.X - pt2.X, pt3.Y - pt4.Y));
		else
			return ClipperLib.Cast_Int64((pt1.Y - pt2.Y) * (pt3.X - pt4.X)) - ClipperLib.Cast_Int64((pt1.X - pt2.X) * (pt3.Y - pt4.Y)) === 0;
	};

	ClipperLib.ClipperBase.prototype.Clear = function ()
	{
		this.DisposeLocalMinimaList();
		for (var i = 0, ilen = this.m_edges.length; i < ilen; ++i)
		{
			for (var j = 0, jlen = this.m_edges[i].length; j < jlen; ++j)
				this.m_edges[i][j] = null;
			ClipperLib.Clear(this.m_edges[i]);
		}
		ClipperLib.Clear(this.m_edges);
		this.m_UseFullRange = false;
		this.m_HasOpenPaths = false;
	};

	ClipperLib.ClipperBase.prototype.DisposeLocalMinimaList = function ()
	{
		while (this.m_MinimaList !== null)
		{
			var tmpLm = this.m_MinimaList.Next;
			this.m_MinimaList = null;
			this.m_MinimaList = tmpLm;
		}
		this.m_CurrentLM = null;
	};

	ClipperLib.ClipperBase.prototype.RangeTest = function (Pt, useFullRange)
	{
		if (useFullRange.Value)
		{
			if (Pt.X > ClipperLib.ClipperBase.hiRange || Pt.Y > ClipperLib.ClipperBase.hiRange || -Pt.X > ClipperLib.ClipperBase.hiRange || -Pt.Y > ClipperLib.ClipperBase.hiRange)
				ClipperLib.Error("Coordinate outside allowed range in RangeTest().");
		}
		else if (Pt.X > ClipperLib.ClipperBase.loRange || Pt.Y > ClipperLib.ClipperBase.loRange || -Pt.X > ClipperLib.ClipperBase.loRange || -Pt.Y > ClipperLib.ClipperBase.loRange)
		{
			useFullRange.Value = true;
			this.RangeTest(Pt, useFullRange);
		}
	};

	ClipperLib.ClipperBase.prototype.InitEdge = function (e, eNext, ePrev, pt)
	{
		e.Next = eNext;
		e.Prev = ePrev;
		//e.Curr = pt;
		e.Curr.X = pt.X;
		e.Curr.Y = pt.Y;
		if (ClipperLib.use_xyz) e.Curr.Z = pt.Z;
		e.OutIdx = -1;
	};

	ClipperLib.ClipperBase.prototype.InitEdge2 = function (e, polyType)
	{
		if (e.Curr.Y >= e.Next.Curr.Y)
		{
			//e.Bot = e.Curr;
			e.Bot.X = e.Curr.X;
			e.Bot.Y = e.Curr.Y;
			if (ClipperLib.use_xyz) e.Bot.Z = e.Curr.Z;
			//e.Top = e.Next.Curr;
			e.Top.X = e.Next.Curr.X;
			e.Top.Y = e.Next.Curr.Y;
			if (ClipperLib.use_xyz) e.Top.Z = e.Next.Curr.Z;
		}
		else
		{
			//e.Top = e.Curr;
			e.Top.X = e.Curr.X;
			e.Top.Y = e.Curr.Y;
			if (ClipperLib.use_xyz) e.Top.Z = e.Curr.Z;
			//e.Bot = e.Next.Curr;
			e.Bot.X = e.Next.Curr.X;
			e.Bot.Y = e.Next.Curr.Y;
			if (ClipperLib.use_xyz) e.Bot.Z = e.Next.Curr.Z;
		}
		this.SetDx(e);
		e.PolyTyp = polyType;
	};

	ClipperLib.ClipperBase.prototype.FindNextLocMin = function (E)
	{
		var E2;
		for (;;)
		{
			while (ClipperLib.IntPoint.op_Inequality(E.Bot, E.Prev.Bot) || ClipperLib.IntPoint.op_Equality(E.Curr, E.Top))
				E = E.Next;
			if (E.Dx !== ClipperLib.ClipperBase.horizontal && E.Prev.Dx !== ClipperLib.ClipperBase.horizontal)
				break;
			while (E.Prev.Dx === ClipperLib.ClipperBase.horizontal)
				E = E.Prev;
			E2 = E;
			while (E.Dx === ClipperLib.ClipperBase.horizontal)
				E = E.Next;
			if (E.Top.Y === E.Prev.Bot.Y)
				continue;
			//ie just an intermediate horz.
			if (E2.Prev.Bot.X < E.Bot.X)
				E = E2;
			break;
		}
		return E;
	};

	ClipperLib.ClipperBase.prototype.ProcessBound = function (E, LeftBoundIsForward)
	{
		var EStart;
		var Result = E;
		var Horz;

		if (Result.OutIdx === ClipperLib.ClipperBase.Skip)
		{
			//check if there are edges beyond the skip edge in the bound and if so
			//create another LocMin and calling ProcessBound once more ...
			E = Result;
			if (LeftBoundIsForward)
			{
				while (E.Top.Y === E.Next.Bot.Y) E = E.Next;
				while (E !== Result && E.Dx === ClipperLib.ClipperBase.horizontal) E = E.Prev;
			}
			else
			{
				while (E.Top.Y === E.Prev.Bot.Y) E = E.Prev;
				while (E !== Result && E.Dx === ClipperLib.ClipperBase.horizontal) E = E.Next;
			}
			if (E === Result)
			{
				if (LeftBoundIsForward) Result = E.Next;
				else Result = E.Prev;
			}
			else
			{
				//there are more edges in the bound beyond result starting with E
				if (LeftBoundIsForward)
					E = Result.Next;
				else
					E = Result.Prev;
				var locMin = new ClipperLib.LocalMinima();
				locMin.Next = null;
				locMin.Y = E.Bot.Y;
				locMin.LeftBound = null;
				locMin.RightBound = E;
				E.WindDelta = 0;
				Result = this.ProcessBound(E, LeftBoundIsForward);
				this.InsertLocalMinima(locMin);
			}
			return Result;
		}

		if (E.Dx === ClipperLib.ClipperBase.horizontal)
		{
			//We need to be careful with open paths because this may not be a
			//true local minima (ie E may be following a skip edge).
			//Also, consecutive horz. edges may start heading left before going right.
			if (LeftBoundIsForward) EStart = E.Prev;
			else EStart = E.Next;

			if (EStart.Dx === ClipperLib.ClipperBase.horizontal) //ie an adjoining horizontal skip edge
			{
				if (EStart.Bot.X !== E.Bot.X && EStart.Top.X !== E.Bot.X)
					this.ReverseHorizontal(E);
			}
			else if (EStart.Bot.X !== E.Bot.X)
				this.ReverseHorizontal(E);
		}

		EStart = E;
		if (LeftBoundIsForward)
		{
			while (Result.Top.Y === Result.Next.Bot.Y && Result.Next.OutIdx !== ClipperLib.ClipperBase.Skip)
				Result = Result.Next;
			if (Result.Dx === ClipperLib.ClipperBase.horizontal && Result.Next.OutIdx !== ClipperLib.ClipperBase.Skip)
			{
				//nb: at the top of a bound, horizontals are added to the bound
				//only when the preceding edge attaches to the horizontal's left vertex
				//unless a Skip edge is encountered when that becomes the top divide
				Horz = Result;
				while (Horz.Prev.Dx === ClipperLib.ClipperBase.horizontal)
					Horz = Horz.Prev;
				if (Horz.Prev.Top.X > Result.Next.Top.X)
					Result = Horz.Prev;
			}
			while (E !== Result)
			{
				E.NextInLML = E.Next;
				if (E.Dx === ClipperLib.ClipperBase.horizontal && E !== EStart && E.Bot.X !== E.Prev.Top.X)
					this.ReverseHorizontal(E);
				E = E.Next;
			}
			if (E.Dx === ClipperLib.ClipperBase.horizontal && E !== EStart && E.Bot.X !== E.Prev.Top.X)
				this.ReverseHorizontal(E);
			Result = Result.Next;
			//move to the edge just beyond current bound
		}
		else
		{
			while (Result.Top.Y === Result.Prev.Bot.Y && Result.Prev.OutIdx !== ClipperLib.ClipperBase.Skip)
				Result = Result.Prev;
			if (Result.Dx === ClipperLib.ClipperBase.horizontal && Result.Prev.OutIdx !== ClipperLib.ClipperBase.Skip)
			{
				Horz = Result;
				while (Horz.Next.Dx === ClipperLib.ClipperBase.horizontal)
					Horz = Horz.Next;
				if (Horz.Next.Top.X === Result.Prev.Top.X || Horz.Next.Top.X > Result.Prev.Top.X)
				{
					Result = Horz.Next;
				}
			}
			while (E !== Result)
			{
				E.NextInLML = E.Prev;
				if (E.Dx === ClipperLib.ClipperBase.horizontal && E !== EStart && E.Bot.X !== E.Next.Top.X)
					this.ReverseHorizontal(E);
				E = E.Prev;
			}
			if (E.Dx === ClipperLib.ClipperBase.horizontal && E !== EStart && E.Bot.X !== E.Next.Top.X)
				this.ReverseHorizontal(E);
			Result = Result.Prev;
			//move to the edge just beyond current bound
		}

		return Result;
	};

	ClipperLib.ClipperBase.prototype.AddPath = function (pg, polyType, Closed)
	{
		if (ClipperLib.use_lines)
		{
			if (!Closed && polyType === ClipperLib.PolyType.ptClip)
				ClipperLib.Error("AddPath: Open paths must be subject.");
		}
		else
		{
			if (!Closed)
				ClipperLib.Error("AddPath: Open paths have been disabled.");
		}
		var highI = pg.length - 1;
		if (Closed)
			while (highI > 0 && (ClipperLib.IntPoint.op_Equality(pg[highI], pg[0])))
				--highI;
		while (highI > 0 && (ClipperLib.IntPoint.op_Equality(pg[highI], pg[highI - 1])))
			--highI;
		if ((Closed && highI < 2) || (!Closed && highI < 1))
			return false;
		//create a new edge array ...
		var edges = new Array();
		for (var i = 0; i <= highI; i++)
			edges.push(new ClipperLib.TEdge());
		var IsFlat = true;
		//1. Basic (first) edge initialization ...

		//edges[1].Curr = pg[1];
		edges[1].Curr.X = pg[1].X;
		edges[1].Curr.Y = pg[1].Y;
		if (ClipperLib.use_xyz) edges[1].Curr.Z = pg[1].Z;

		var $1 = {
			Value: this.m_UseFullRange
		};

		this.RangeTest(pg[0], $1);
		this.m_UseFullRange = $1.Value;

		$1.Value = this.m_UseFullRange;
		this.RangeTest(pg[highI], $1);
		this.m_UseFullRange = $1.Value;

		this.InitEdge(edges[0], edges[1], edges[highI], pg[0]);
		this.InitEdge(edges[highI], edges[0], edges[highI - 1], pg[highI]);
		for (var i = highI - 1; i >= 1; --i)
		{
			$1.Value = this.m_UseFullRange;
			this.RangeTest(pg[i], $1);
			this.m_UseFullRange = $1.Value;

			this.InitEdge(edges[i], edges[i + 1], edges[i - 1], pg[i]);
		}

		var eStart = edges[0];
		//2. Remove duplicate vertices, and (when closed) collinear edges ...
		var E = eStart,
			eLoopStop = eStart;
		for (;;)
		{
			//console.log(E.Next, eStart);
			//nb: allows matching start and end points when not Closed ...
			if (E.Curr === E.Next.Curr && (Closed || E.Next !== eStart))
			{
				if (E === E.Next)
					break;
				if (E === eStart)
					eStart = E.Next;
				E = this.RemoveEdge(E);
				eLoopStop = E;
				continue;
			}
			if (E.Prev === E.Next)
				break;
			else if (Closed && ClipperLib.ClipperBase.SlopesEqual4(E.Prev.Curr, E.Curr, E.Next.Curr, this.m_UseFullRange) && (!this.PreserveCollinear || !this.Pt2IsBetweenPt1AndPt3(E.Prev.Curr, E.Curr, E.Next.Curr)))
			{
				//Collinear edges are allowed for open paths but in closed paths
				//the default is to merge adjacent collinear edges into a single edge.
				//However, if the PreserveCollinear property is enabled, only overlapping
				//collinear edges (ie spikes) will be removed from closed paths.
				if (E === eStart)
					eStart = E.Next;
				E = this.RemoveEdge(E);
				E = E.Prev;
				eLoopStop = E;
				continue;
			}
			E = E.Next;
			if ((E === eLoopStop) || (!Closed && E.Next === eStart)) break;
		}
		if ((!Closed && (E === E.Next)) || (Closed && (E.Prev === E.Next)))
			return false;
		if (!Closed)
		{
			this.m_HasOpenPaths = true;
			eStart.Prev.OutIdx = ClipperLib.ClipperBase.Skip;
		}
		//3. Do second stage of edge initialization ...
		E = eStart;
		do {
			this.InitEdge2(E, polyType);
			E = E.Next;
			if (IsFlat && E.Curr.Y !== eStart.Curr.Y)
				IsFlat = false;
		}
		while (E !== eStart)
		//4. Finally, add edge bounds to LocalMinima list ...
		//Totally flat paths must be handled differently when adding them
		//to LocalMinima list to avoid endless loops etc ...
		if (IsFlat)
		{
			if (Closed)
				return false;

			E.Prev.OutIdx = ClipperLib.ClipperBase.Skip;

			var locMin = new ClipperLib.LocalMinima();
			locMin.Next = null;
			locMin.Y = E.Bot.Y;
			locMin.LeftBound = null;
			locMin.RightBound = E;
			locMin.RightBound.Side = ClipperLib.EdgeSide.esRight;
			locMin.RightBound.WindDelta = 0;

			for (;;)
			{
				if (E.Bot.X !== E.Prev.Top.X) this.ReverseHorizontal(E);
				if (E.Next.OutIdx === ClipperLib.ClipperBase.Skip) break;
				E.NextInLML = E.Next;
				E = E.Next;
			}
			this.InsertLocalMinima(locMin);
			this.m_edges.push(edges);
			return true;
		}
		this.m_edges.push(edges);
		var leftBoundIsForward;
		var EMin = null;

		//workaround to avoid an endless loop in the while loop below when
		//open paths have matching start and end points ...
		if (ClipperLib.IntPoint.op_Equality(E.Prev.Bot, E.Prev.Top))
			E = E.Next;

		for (;;)
		{
			E = this.FindNextLocMin(E);
			if (E === EMin)
				break;
			else if (EMin === null)
				EMin = E;
			//E and E.Prev now share a local minima (left aligned if horizontal).
			//Compare their slopes to find which starts which bound ...
			var locMin = new ClipperLib.LocalMinima();
			locMin.Next = null;
			locMin.Y = E.Bot.Y;
			if (E.Dx < E.Prev.Dx)
			{
				locMin.LeftBound = E.Prev;
				locMin.RightBound = E;
				leftBoundIsForward = false;
				//Q.nextInLML = Q.prev
			}
			else
			{
				locMin.LeftBound = E;
				locMin.RightBound = E.Prev;
				leftBoundIsForward = true;
				//Q.nextInLML = Q.next
			}
			locMin.LeftBound.Side = ClipperLib.EdgeSide.esLeft;
			locMin.RightBound.Side = ClipperLib.EdgeSide.esRight;
			if (!Closed)
				locMin.LeftBound.WindDelta = 0;
			else if (locMin.LeftBound.Next === locMin.RightBound)
				locMin.LeftBound.WindDelta = -1;
			else
				locMin.LeftBound.WindDelta = 1;
			locMin.RightBound.WindDelta = -locMin.LeftBound.WindDelta;
			E = this.ProcessBound(locMin.LeftBound, leftBoundIsForward);
			if (E.OutIdx === ClipperLib.ClipperBase.Skip)
				E = this.ProcessBound(E, leftBoundIsForward);
			var E2 = this.ProcessBound(locMin.RightBound, !leftBoundIsForward);
			if (E2.OutIdx === ClipperLib.ClipperBase.Skip) E2 = this.ProcessBound(E2, !leftBoundIsForward);
			if (locMin.LeftBound.OutIdx === ClipperLib.ClipperBase.Skip)
				locMin.LeftBound = null;
			else if (locMin.RightBound.OutIdx === ClipperLib.ClipperBase.Skip)
				locMin.RightBound = null;
			this.InsertLocalMinima(locMin);
			if (!leftBoundIsForward)
				E = E2;
		}
		return true;
	};

	ClipperLib.ClipperBase.prototype.AddPaths = function (ppg, polyType, closed)
	{
		//  console.log("-------------------------------------------");
		//  console.log(JSON.stringify(ppg));
		var result = false;
		for (var i = 0, ilen = ppg.length; i < ilen; ++i)
			if (this.AddPath(ppg[i], polyType, closed))
				result = true;
		return result;
	};

	ClipperLib.ClipperBase.prototype.Pt2IsBetweenPt1AndPt3 = function (pt1, pt2, pt3)
	{
		if ((ClipperLib.IntPoint.op_Equality(pt1, pt3)) || (ClipperLib.IntPoint.op_Equality(pt1, pt2)) || (ClipperLib.IntPoint.op_Equality(pt3, pt2)))

			//if ((pt1 == pt3) || (pt1 == pt2) || (pt3 == pt2))
			return false;

		else if (pt1.X !== pt3.X)
			return (pt2.X > pt1.X) === (pt2.X < pt3.X);
		else
			return (pt2.Y > pt1.Y) === (pt2.Y < pt3.Y);
	};

	ClipperLib.ClipperBase.prototype.RemoveEdge = function (e)
	{
		//removes e from double_linked_list (but without removing from memory)
		e.Prev.Next = e.Next;
		e.Next.Prev = e.Prev;
		var result = e.Next;
		e.Prev = null; //flag as removed (see ClipperBase.Clear)
		return result;
	};

	ClipperLib.ClipperBase.prototype.SetDx = function (e)
	{
		e.Delta.X = (e.Top.X - e.Bot.X);
		e.Delta.Y = (e.Top.Y - e.Bot.Y);
		if (e.Delta.Y === 0) e.Dx = ClipperLib.ClipperBase.horizontal;
		else e.Dx = (e.Delta.X) / (e.Delta.Y);
	};

	ClipperLib.ClipperBase.prototype.InsertLocalMinima = function (newLm)
	{
		if (this.m_MinimaList === null)
		{
			this.m_MinimaList = newLm;
		}
		else if (newLm.Y >= this.m_MinimaList.Y)
		{
			newLm.Next = this.m_MinimaList;
			this.m_MinimaList = newLm;
		}
		else
		{
			var tmpLm = this.m_MinimaList;
			while (tmpLm.Next !== null && (newLm.Y < tmpLm.Next.Y))
				tmpLm = tmpLm.Next;
			newLm.Next = tmpLm.Next;
			tmpLm.Next = newLm;
		}
	};

	ClipperLib.ClipperBase.prototype.PopLocalMinima = function (Y, current)
	{
		current.v = this.m_CurrentLM;
		if (this.m_CurrentLM !== null && this.m_CurrentLM.Y === Y)
		{
			this.m_CurrentLM = this.m_CurrentLM.Next;
			return true;
		}
		return false;
	};

	ClipperLib.ClipperBase.prototype.ReverseHorizontal = function (e)
	{
		//swap horizontal edges' top and bottom x's so they follow the natural
		//progression of the bounds - ie so their xbots will align with the
		//adjoining lower edge. [Helpful in the ProcessHorizontal() method.]
		var tmp = e.Top.X;
		e.Top.X = e.Bot.X;
		e.Bot.X = tmp;
		if (ClipperLib.use_xyz)
		{
			tmp = e.Top.Z;
			e.Top.Z = e.Bot.Z;
			e.Bot.Z = tmp;
		}
	};

	ClipperLib.ClipperBase.prototype.Reset = function ()
	{
		this.m_CurrentLM = this.m_MinimaList;
		if (this.m_CurrentLM === null) //ie nothing to process
			return;
		//reset all edges ...
		this.m_Scanbeam = null;
		var lm = this.m_MinimaList;
		while (lm !== null)
		{
			this.InsertScanbeam(lm.Y);
			var e = lm.LeftBound;
			if (e !== null)
			{
				//e.Curr = e.Bot;
				e.Curr.X = e.Bot.X;
				e.Curr.Y = e.Bot.Y;
				if (ClipperLib.use_xyz) e.Curr.Z = e.Bot.Z;
				e.OutIdx = ClipperLib.ClipperBase.Unassigned;
			}
			e = lm.RightBound;
			if (e !== null)
			{
				//e.Curr = e.Bot;
				e.Curr.X = e.Bot.X;
				e.Curr.Y = e.Bot.Y;
				if (ClipperLib.use_xyz) e.Curr.Z = e.Bot.Z;
				e.OutIdx = ClipperLib.ClipperBase.Unassigned;
			}
			lm = lm.Next;
		}
		this.m_ActiveEdges = null;
	};

	ClipperLib.ClipperBase.prototype.InsertScanbeam = function (Y)
	{
		//single-linked list: sorted descending, ignoring dups.
		if (this.m_Scanbeam === null)
		{
			this.m_Scanbeam = new ClipperLib.Scanbeam();
			this.m_Scanbeam.Next = null;
			this.m_Scanbeam.Y = Y;
		}
		else if (Y > this.m_Scanbeam.Y)
		{
			var newSb = new ClipperLib.Scanbeam();
			newSb.Y = Y;
			newSb.Next = this.m_Scanbeam;
			this.m_Scanbeam = newSb;
		}
		else
		{
			var sb2 = this.m_Scanbeam;
			while (sb2.Next !== null && Y <= sb2.Next.Y)
			{
				sb2 = sb2.Next;
			}
			if (Y === sb2.Y)
			{
				return;
			} //ie ignores duplicates
			var newSb1 = new ClipperLib.Scanbeam();
			newSb1.Y = Y;
			newSb1.Next = sb2.Next;
			sb2.Next = newSb1;
		}
	};

	ClipperLib.ClipperBase.prototype.PopScanbeam = function (Y)
	{
		if (this.m_Scanbeam === null)
		{
			Y.v = 0;
			return false;
		}
		Y.v = this.m_Scanbeam.Y;
		this.m_Scanbeam = this.m_Scanbeam.Next;
		return true;
	};

	ClipperLib.ClipperBase.prototype.LocalMinimaPending = function ()
	{
		return (this.m_CurrentLM !== null);
	};

	ClipperLib.ClipperBase.prototype.CreateOutRec = function ()
	{
		var result = new ClipperLib.OutRec();
		result.Idx = ClipperLib.ClipperBase.Unassigned;
		result.IsHole = false;
		result.IsOpen = false;
		result.FirstLeft = null;
		result.Pts = null;
		result.BottomPt = null;
		result.PolyNode = null;
		this.m_PolyOuts.push(result);
		result.Idx = this.m_PolyOuts.length - 1;
		return result;
	};

	ClipperLib.ClipperBase.prototype.DisposeOutRec = function (index)
	{
		var outRec = this.m_PolyOuts[index];
		outRec.Pts = null;
		outRec = null;
		this.m_PolyOuts[index] = null;
	};

	ClipperLib.ClipperBase.prototype.UpdateEdgeIntoAEL = function (e)
	{
		if (e.NextInLML === null)
		{
			ClipperLib.Error("UpdateEdgeIntoAEL: invalid call");
		}
		var AelPrev = e.PrevInAEL;
		var AelNext = e.NextInAEL;
		e.NextInLML.OutIdx = e.OutIdx;
		if (AelPrev !== null)
		{
			AelPrev.NextInAEL = e.NextInLML;
		}
		else
		{
			this.m_ActiveEdges = e.NextInLML;
		}
		if (AelNext !== null)
		{
			AelNext.PrevInAEL = e.NextInLML;
		}
		e.NextInLML.Side = e.Side;
		e.NextInLML.WindDelta = e.WindDelta;
		e.NextInLML.WindCnt = e.WindCnt;
		e.NextInLML.WindCnt2 = e.WindCnt2;
		e = e.NextInLML;
		e.Curr.X = e.Bot.X;
		e.Curr.Y = e.Bot.Y;
		e.PrevInAEL = AelPrev;
		e.NextInAEL = AelNext;
		if (!ClipperLib.ClipperBase.IsHorizontal(e))
		{
			this.InsertScanbeam(e.Top.Y);
		}
		return e;
	};

	ClipperLib.ClipperBase.prototype.SwapPositionsInAEL = function (edge1, edge2)
	{
		//check that one or other edge hasn't already been removed from AEL ...
		if (edge1.NextInAEL === edge1.PrevInAEL || edge2.NextInAEL === edge2.PrevInAEL)
		{
			return;
		}

		if (edge1.NextInAEL === edge2)
		{
			var next = edge2.NextInAEL;
			if (next !== null)
			{
				next.PrevInAEL = edge1;
			}
			var prev = edge1.PrevInAEL;
			if (prev !== null)
			{
				prev.NextInAEL = edge2;
			}
			edge2.PrevInAEL = prev;
			edge2.NextInAEL = edge1;
			edge1.PrevInAEL = edge2;
			edge1.NextInAEL = next;
		}
		else if (edge2.NextInAEL === edge1)
		{
			var next1 = edge1.NextInAEL;
			if (next1 !== null)
			{
				next1.PrevInAEL = edge2;
			}
			var prev1 = edge2.PrevInAEL;
			if (prev1 !== null)
			{
				prev1.NextInAEL = edge1;
			}
			edge1.PrevInAEL = prev1;
			edge1.NextInAEL = edge2;
			edge2.PrevInAEL = edge1;
			edge2.NextInAEL = next1;
		}
		else
		{
			var next2 = edge1.NextInAEL;
			var prev2 = edge1.PrevInAEL;
			edge1.NextInAEL = edge2.NextInAEL;
			if (edge1.NextInAEL !== null)
			{
				edge1.NextInAEL.PrevInAEL = edge1;
			}
			edge1.PrevInAEL = edge2.PrevInAEL;
			if (edge1.PrevInAEL !== null)
			{
				edge1.PrevInAEL.NextInAEL = edge1;
			}
			edge2.NextInAEL = next2;
			if (edge2.NextInAEL !== null)
			{
				edge2.NextInAEL.PrevInAEL = edge2;
			}
			edge2.PrevInAEL = prev2;
			if (edge2.PrevInAEL !== null)
			{
				edge2.PrevInAEL.NextInAEL = edge2;
			}
		}

		if (edge1.PrevInAEL === null)
		{
			this.m_ActiveEdges = edge1;
		}
		else
		{
			if (edge2.PrevInAEL === null)
			{
				this.m_ActiveEdges = edge2;
			}
		}
	};

	ClipperLib.ClipperBase.prototype.DeleteFromAEL = function (e)
	{
		var AelPrev = e.PrevInAEL;
		var AelNext = e.NextInAEL;
		if (AelPrev === null && AelNext === null && e !== this.m_ActiveEdges)
		{
			return;
		} //already deleted
		if (AelPrev !== null)
		{
			AelPrev.NextInAEL = AelNext;
		}
		else
		{
			this.m_ActiveEdges = AelNext;
		}
		if (AelNext !== null)
		{
			AelNext.PrevInAEL = AelPrev;
		}
		e.NextInAEL = null;
		e.PrevInAEL = null;
	}

	// public Clipper(int InitOptions = 0)
	/**
	 * @suppress {missingProperties}
	 */
	ClipperLib.Clipper = function (InitOptions)
	{
		if (typeof (InitOptions) === "undefined") InitOptions = 0;
		this.m_PolyOuts = null;
		this.m_ClipType = ClipperLib.ClipType.ctIntersection;
		this.m_Scanbeam = null;
		this.m_Maxima = null;
		this.m_ActiveEdges = null;
		this.m_SortedEdges = null;
		this.m_IntersectList = null;
		this.m_IntersectNodeComparer = null;
		this.m_ExecuteLocked = false;
		this.m_ClipFillType = ClipperLib.PolyFillType.pftEvenOdd;
		this.m_SubjFillType = ClipperLib.PolyFillType.pftEvenOdd;
		this.m_Joins = null;
		this.m_GhostJoins = null;
		this.m_UsingPolyTree = false;
		this.ReverseSolution = false;
		this.StrictlySimple = false;

		ClipperLib.ClipperBase.call(this);

		this.m_Scanbeam = null;
		this.m_Maxima = null;
		this.m_ActiveEdges = null;
		this.m_SortedEdges = null;
		this.m_IntersectList = new Array();
		this.m_IntersectNodeComparer = ClipperLib.MyIntersectNodeSort.Compare;
		this.m_ExecuteLocked = false;
		this.m_UsingPolyTree = false;
		this.m_PolyOuts = new Array();
		this.m_Joins = new Array();
		this.m_GhostJoins = new Array();
		this.ReverseSolution = (1 & InitOptions) !== 0;
		this.StrictlySimple = (2 & InitOptions) !== 0;
		this.PreserveCollinear = (4 & InitOptions) !== 0;
		if (ClipperLib.use_xyz)
		{
			this.ZFillFunction = null; // function (IntPoint vert1, IntPoint vert2, ref IntPoint intersectPt);
		}
	};

	ClipperLib.Clipper.ioReverseSolution = 1;
	ClipperLib.Clipper.ioStrictlySimple = 2;
	ClipperLib.Clipper.ioPreserveCollinear = 4;

	ClipperLib.Clipper.prototype.Clear = function ()
	{
		if (this.m_edges.length === 0)
			return;
		//avoids problems with ClipperBase destructor
		this.DisposeAllPolyPts();
		ClipperLib.ClipperBase.prototype.Clear.call(this);
	};

	ClipperLib.Clipper.prototype.InsertMaxima = function (X)
	{
		//double-linked list: sorted ascending, ignoring dups.
		var newMax = new ClipperLib.Maxima();
		newMax.X = X;
		if (this.m_Maxima === null)
		{
			this.m_Maxima = newMax;
			this.m_Maxima.Next = null;
			this.m_Maxima.Prev = null;
		}
		else if (X < this.m_Maxima.X)
		{
			newMax.Next = this.m_Maxima;
			newMax.Prev = null;
			this.m_Maxima = newMax;
		}
		else
		{
			var m = this.m_Maxima;
			while (m.Next !== null && X >= m.Next.X)
			{
				m = m.Next;
			}
			if (X === m.X)
			{
				return;
			} //ie ignores duplicates (& CG to clean up newMax)
			//insert newMax between m and m.Next ...
			newMax.Next = m.Next;
			newMax.Prev = m;
			if (m.Next !== null)
			{
				m.Next.Prev = newMax;
			}
			m.Next = newMax;
		}
	};

	// ************************************
	ClipperLib.Clipper.prototype.Execute = function ()
	{
		var a = arguments,
			alen = a.length,
			ispolytree = a[1] instanceof ClipperLib.PolyTree;
		if (alen === 4 && !ispolytree) // function (clipType, solution, subjFillType, clipFillType)
		{
			var clipType = a[0],
				solution = a[1],
				subjFillType = a[2],
				clipFillType = a[3];
			if (this.m_ExecuteLocked)
				return false;
			if (this.m_HasOpenPaths)
				ClipperLib.Error("Error: PolyTree struct is needed for open path clipping.");
			this.m_ExecuteLocked = true;
			ClipperLib.Clear(solution);
			this.m_SubjFillType = subjFillType;
			this.m_ClipFillType = clipFillType;
			this.m_ClipType = clipType;
			this.m_UsingPolyTree = false;
			try
			{
				var succeeded = this.ExecuteInternal();
				//build the return polygons ...
				if (succeeded) this.BuildResult(solution);
			}
			finally
			{
				this.DisposeAllPolyPts();
				this.m_ExecuteLocked = false;
			}
			return succeeded;
		}
		else if (alen === 4 && ispolytree) // function (clipType, polytree, subjFillType, clipFillType)
		{
			var clipType = a[0],
				polytree = a[1],
				subjFillType = a[2],
				clipFillType = a[3];
			if (this.m_ExecuteLocked)
				return false;
			this.m_ExecuteLocked = true;
			this.m_SubjFillType = subjFillType;
			this.m_ClipFillType = clipFillType;
			this.m_ClipType = clipType;
			this.m_UsingPolyTree = true;
			try
			{
				var succeeded = this.ExecuteInternal();
				//build the return polygons ...
				if (succeeded) this.BuildResult2(polytree);
			}
			finally
			{
				this.DisposeAllPolyPts();
				this.m_ExecuteLocked = false;
			}
			return succeeded;
		}
		else if (alen === 2 && !ispolytree) // function (clipType, solution)
		{
			var clipType = a[0],
				solution = a[1];
			return this.Execute(clipType, solution, ClipperLib.PolyFillType.pftEvenOdd, ClipperLib.PolyFillType.pftEvenOdd);
		}
		else if (alen === 2 && ispolytree) // function (clipType, polytree)
		{
			var clipType = a[0],
				polytree = a[1];
			return this.Execute(clipType, polytree, ClipperLib.PolyFillType.pftEvenOdd, ClipperLib.PolyFillType.pftEvenOdd);
		}
	};

	ClipperLib.Clipper.prototype.FixHoleLinkage = function (outRec)
	{
		//skip if an outermost polygon or
		//already already points to the correct FirstLeft ...
		if (outRec.FirstLeft === null || (outRec.IsHole !== outRec.FirstLeft.IsHole && outRec.FirstLeft.Pts !== null))
			return;
		var orfl = outRec.FirstLeft;
		while (orfl !== null && ((orfl.IsHole === outRec.IsHole) || orfl.Pts === null))
			orfl = orfl.FirstLeft;
		outRec.FirstLeft = orfl;
	};

	ClipperLib.Clipper.prototype.ExecuteInternal = function ()
	{
		try
		{
			this.Reset();
			this.m_SortedEdges = null;
			this.m_Maxima = null;

			var botY = {},
				topY = {};

			if (!this.PopScanbeam(botY))
			{
				return false;
			}
			this.InsertLocalMinimaIntoAEL(botY.v);
			while (this.PopScanbeam(topY) || this.LocalMinimaPending())
			{
				this.ProcessHorizontals();
				this.m_GhostJoins.length = 0;
				if (!this.ProcessIntersections(topY.v))
				{
					return false;
				}
				this.ProcessEdgesAtTopOfScanbeam(topY.v);
				botY.v = topY.v;
				this.InsertLocalMinimaIntoAEL(botY.v);
			}

			//fix orientations ...
			var outRec, i, ilen;
			//fix orientations ...
			for (i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
			{
				outRec = this.m_PolyOuts[i];
				if (outRec.Pts === null || outRec.IsOpen) continue;
				if ((outRec.IsHole ^ this.ReverseSolution) == (this.Area$1(outRec) > 0))
					this.ReversePolyPtLinks(outRec.Pts);
			}

			this.JoinCommonEdges();

			for (i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
			{
				outRec = this.m_PolyOuts[i];
				if (outRec.Pts === null)
					continue;
				else if (outRec.IsOpen)
					this.FixupOutPolyline(outRec);
				else
					this.FixupOutPolygon(outRec);
			}

			if (this.StrictlySimple) this.DoSimplePolygons();
			return true;
		}
		//catch { return false; }
		finally
		{
			this.m_Joins.length = 0;
			this.m_GhostJoins.length = 0;
		}
	};

	ClipperLib.Clipper.prototype.DisposeAllPolyPts = function ()
	{
		for (var i = 0, ilen = this.m_PolyOuts.length; i < ilen; ++i)
			this.DisposeOutRec(i);
		ClipperLib.Clear(this.m_PolyOuts);
	};

	ClipperLib.Clipper.prototype.AddJoin = function (Op1, Op2, OffPt)
	{
		var j = new ClipperLib.Join();
		j.OutPt1 = Op1;
		j.OutPt2 = Op2;
		//j.OffPt = OffPt;
		j.OffPt.X = OffPt.X;
		j.OffPt.Y = OffPt.Y;
		if (ClipperLib.use_xyz) j.OffPt.Z = OffPt.Z;
		this.m_Joins.push(j);
	};

	ClipperLib.Clipper.prototype.AddGhostJoin = function (Op, OffPt)
	{
		var j = new ClipperLib.Join();
		j.OutPt1 = Op;
		//j.OffPt = OffPt;
		j.OffPt.X = OffPt.X;
		j.OffPt.Y = OffPt.Y;
		if (ClipperLib.use_xyz) j.OffPt.Z = OffPt.Z;
		this.m_GhostJoins.push(j);
	};

	//if (ClipperLib.use_xyz)
	//{
	ClipperLib.Clipper.prototype.SetZ = function (pt, e1, e2)
	{
		if (this.ZFillFunction !== null)
		{
			if (pt.Z !== 0 || this.ZFillFunction === null) return;
			else if (ClipperLib.IntPoint.op_Equality(pt, e1.Bot)) pt.Z = e1.Bot.Z;
			else if (ClipperLib.IntPoint.op_Equality(pt, e1.Top)) pt.Z = e1.Top.Z;
			else if (ClipperLib.IntPoint.op_Equality(pt, e2.Bot)) pt.Z = e2.Bot.Z;
			else if (ClipperLib.IntPoint.op_Equality(pt, e2.Top)) pt.Z = e2.Top.Z;
			else this.ZFillFunction(e1.Bot, e1.Top, e2.Bot, e2.Top, pt);
		}
	};
	//}

	ClipperLib.Clipper.prototype.InsertLocalMinimaIntoAEL = function (botY)
	{
		var lm = {};

		var lb;
		var rb;
		while (this.PopLocalMinima(botY, lm))
		{
			lb = lm.v.LeftBound;
			rb = lm.v.RightBound;

			var Op1 = null;
			if (lb === null)
			{
				this.InsertEdgeIntoAEL(rb, null);
				this.SetWindingCount(rb);
				if (this.IsContributing(rb))
					Op1 = this.AddOutPt(rb, rb.Bot);
			}
			else if (rb === null)
			{
				this.InsertEdgeIntoAEL(lb, null);
				this.SetWindingCount(lb);
				if (this.IsContributing(lb))
					Op1 = this.AddOutPt(lb, lb.Bot);
				this.InsertScanbeam(lb.Top.Y);
			}
			else
			{
				this.InsertEdgeIntoAEL(lb, null);
				this.InsertEdgeIntoAEL(rb, lb);
				this.SetWindingCount(lb);
				rb.WindCnt = lb.WindCnt;
				rb.WindCnt2 = lb.WindCnt2;
				if (this.IsContributing(lb))
					Op1 = this.AddLocalMinPoly(lb, rb, lb.Bot);
				this.InsertScanbeam(lb.Top.Y);
			}
			if (rb !== null)
			{
				if (ClipperLib.ClipperBase.IsHorizontal(rb))
				{
					if (rb.NextInLML !== null)
					{
						this.InsertScanbeam(rb.NextInLML.Top.Y);
					}
					this.AddEdgeToSEL(rb);
				}
				else
				{
					this.InsertScanbeam(rb.Top.Y);
				}
			}
			if (lb === null || rb === null) continue;
			//if output polygons share an Edge with a horizontal rb, they'll need joining later ...
			if (Op1 !== null && ClipperLib.ClipperBase.IsHorizontal(rb) && this.m_GhostJoins.length > 0 && rb.WindDelta !== 0)
			{
				for (var i = 0, ilen = this.m_GhostJoins.length; i < ilen; i++)
				{
					//if the horizontal Rb and a 'ghost' horizontal overlap, then convert
					//the 'ghost' join to a real join ready for later ...
					var j = this.m_GhostJoins[i];

					if (this.HorzSegmentsOverlap(j.OutPt1.Pt.X, j.OffPt.X, rb.Bot.X, rb.Top.X))
						this.AddJoin(j.OutPt1, Op1, j.OffPt);
				}
			}

			if (lb.OutIdx >= 0 && lb.PrevInAEL !== null &&
				lb.PrevInAEL.Curr.X === lb.Bot.X &&
				lb.PrevInAEL.OutIdx >= 0 &&
				ClipperLib.ClipperBase.SlopesEqual5(lb.PrevInAEL.Curr, lb.PrevInAEL.Top, lb.Curr, lb.Top, this.m_UseFullRange) &&
				lb.WindDelta !== 0 && lb.PrevInAEL.WindDelta !== 0)
			{
				var Op2 = this.AddOutPt(lb.PrevInAEL, lb.Bot);
				this.AddJoin(Op1, Op2, lb.Top);
			}
			if (lb.NextInAEL !== rb)
			{
				if (rb.OutIdx >= 0 && rb.PrevInAEL.OutIdx >= 0 &&
					ClipperLib.ClipperBase.SlopesEqual5(rb.PrevInAEL.Curr, rb.PrevInAEL.Top, rb.Curr, rb.Top, this.m_UseFullRange) &&
					rb.WindDelta !== 0 && rb.PrevInAEL.WindDelta !== 0)
				{
					var Op2 = this.AddOutPt(rb.PrevInAEL, rb.Bot);
					this.AddJoin(Op1, Op2, rb.Top);
				}
				var e = lb.NextInAEL;
				if (e !== null)
					while (e !== rb)
					{
						//nb: For calculating winding counts etc, IntersectEdges() assumes
						//that param1 will be to the right of param2 ABOVE the intersection ...
						this.IntersectEdges(rb, e, lb.Curr);
						//order important here
						e = e.NextInAEL;
					}
			}
		}
	};

	ClipperLib.Clipper.prototype.InsertEdgeIntoAEL = function (edge, startEdge)
	{
		if (this.m_ActiveEdges === null)
		{
			edge.PrevInAEL = null;
			edge.NextInAEL = null;
			this.m_ActiveEdges = edge;
		}
		else if (startEdge === null && this.E2InsertsBeforeE1(this.m_ActiveEdges, edge))
		{
			edge.PrevInAEL = null;
			edge.NextInAEL = this.m_ActiveEdges;
			this.m_ActiveEdges.PrevInAEL = edge;
			this.m_ActiveEdges = edge;
		}
		else
		{
			if (startEdge === null)
				startEdge = this.m_ActiveEdges;
			while (startEdge.NextInAEL !== null && !this.E2InsertsBeforeE1(startEdge.NextInAEL, edge))
				startEdge = startEdge.NextInAEL;
			edge.NextInAEL = startEdge.NextInAEL;
			if (startEdge.NextInAEL !== null)
				startEdge.NextInAEL.PrevInAEL = edge;
			edge.PrevInAEL = startEdge;
			startEdge.NextInAEL = edge;
		}
	};

	ClipperLib.Clipper.prototype.E2InsertsBeforeE1 = function (e1, e2)
	{
		if (e2.Curr.X === e1.Curr.X)
		{
			if (e2.Top.Y > e1.Top.Y)
				return e2.Top.X < ClipperLib.Clipper.TopX(e1, e2.Top.Y);
			else
				return e1.Top.X > ClipperLib.Clipper.TopX(e2, e1.Top.Y);
		}
		else
			return e2.Curr.X < e1.Curr.X;
	};

	ClipperLib.Clipper.prototype.IsEvenOddFillType = function (edge)
	{
		if (edge.PolyTyp === ClipperLib.PolyType.ptSubject)
			return this.m_SubjFillType === ClipperLib.PolyFillType.pftEvenOdd;
		else
			return this.m_ClipFillType === ClipperLib.PolyFillType.pftEvenOdd;
	};

	ClipperLib.Clipper.prototype.IsEvenOddAltFillType = function (edge)
	{
		if (edge.PolyTyp === ClipperLib.PolyType.ptSubject)
			return this.m_ClipFillType === ClipperLib.PolyFillType.pftEvenOdd;
		else
			return this.m_SubjFillType === ClipperLib.PolyFillType.pftEvenOdd;
	};

	ClipperLib.Clipper.prototype.IsContributing = function (edge)
	{
		var pft, pft2;
		if (edge.PolyTyp === ClipperLib.PolyType.ptSubject)
		{
			pft = this.m_SubjFillType;
			pft2 = this.m_ClipFillType;
		}
		else
		{
			pft = this.m_ClipFillType;
			pft2 = this.m_SubjFillType;
		}
		switch (pft)
		{
		case ClipperLib.PolyFillType.pftEvenOdd:
			if (edge.WindDelta === 0 && edge.WindCnt !== 1)
				return false;
			break;
		case ClipperLib.PolyFillType.pftNonZero:
			if (Math.abs(edge.WindCnt) !== 1)
				return false;
			break;
		case ClipperLib.PolyFillType.pftPositive:
			if (edge.WindCnt !== 1)
				return false;
			break;
		default:
			if (edge.WindCnt !== -1)
				return false;
			break;
		}
		switch (this.m_ClipType)
		{
		case ClipperLib.ClipType.ctIntersection:
			switch (pft2)
			{
			case ClipperLib.PolyFillType.pftEvenOdd:
			case ClipperLib.PolyFillType.pftNonZero:
				return (edge.WindCnt2 !== 0);
			case ClipperLib.PolyFillType.pftPositive:
				return (edge.WindCnt2 > 0);
			default:
				return (edge.WindCnt2 < 0);
			}
		case ClipperLib.ClipType.ctUnion:
			switch (pft2)
			{
			case ClipperLib.PolyFillType.pftEvenOdd:
			case ClipperLib.PolyFillType.pftNonZero:
				return (edge.WindCnt2 === 0);
			case ClipperLib.PolyFillType.pftPositive:
				return (edge.WindCnt2 <= 0);
			default:
				return (edge.WindCnt2 >= 0);
			}
		case ClipperLib.ClipType.ctDifference:
			if (edge.PolyTyp === ClipperLib.PolyType.ptSubject)
				switch (pft2)
				{
				case ClipperLib.PolyFillType.pftEvenOdd:
				case ClipperLib.PolyFillType.pftNonZero:
					return (edge.WindCnt2 === 0);
				case ClipperLib.PolyFillType.pftPositive:
					return (edge.WindCnt2 <= 0);
				default:
					return (edge.WindCnt2 >= 0);
				}
			else
				switch (pft2)
				{
				case ClipperLib.PolyFillType.pftEvenOdd:
				case ClipperLib.PolyFillType.pftNonZero:
					return (edge.WindCnt2 !== 0);
				case ClipperLib.PolyFillType.pftPositive:
					return (edge.WindCnt2 > 0);
				default:
					return (edge.WindCnt2 < 0);
				}
		case ClipperLib.ClipType.ctXor:
			if (edge.WindDelta === 0)
				switch (pft2)
				{
				case ClipperLib.PolyFillType.pftEvenOdd:
				case ClipperLib.PolyFillType.pftNonZero:
					return (edge.WindCnt2 === 0);
				case ClipperLib.PolyFillType.pftPositive:
					return (edge.WindCnt2 <= 0);
				default:
					return (edge.WindCnt2 >= 0);
				}
			else
				return true;
		}
		return true;
	};

	ClipperLib.Clipper.prototype.SetWindingCount = function (edge)
	{
		var e = edge.PrevInAEL;
		//find the edge of the same polytype that immediately preceeds 'edge' in AEL
		while (e !== null && ((e.PolyTyp !== edge.PolyTyp) || (e.WindDelta === 0)))
			e = e.PrevInAEL;
		if (e === null)
		{
			var pft = (edge.PolyTyp === ClipperLib.PolyType.ptSubject ? this.m_SubjFillType : this.m_ClipFillType);
			if (edge.WindDelta === 0)
			{
				edge.WindCnt = (pft === ClipperLib.PolyFillType.pftNegative ? -1 : 1);
			}
			else
			{
				edge.WindCnt = edge.WindDelta;
			}
			edge.WindCnt2 = 0;
			e = this.m_ActiveEdges;
			//ie get ready to calc WindCnt2
		}
		else if (edge.WindDelta === 0 && this.m_ClipType !== ClipperLib.ClipType.ctUnion)
		{
			edge.WindCnt = 1;
			edge.WindCnt2 = e.WindCnt2;
			e = e.NextInAEL;
			//ie get ready to calc WindCnt2
		}
		else if (this.IsEvenOddFillType(edge))
		{
			//EvenOdd filling ...
			if (edge.WindDelta === 0)
			{
				//are we inside a subj polygon ...
				var Inside = true;
				var e2 = e.PrevInAEL;
				while (e2 !== null)
				{
					if (e2.PolyTyp === e.PolyTyp && e2.WindDelta !== 0)
						Inside = !Inside;
					e2 = e2.PrevInAEL;
				}
				edge.WindCnt = (Inside ? 0 : 1);
			}
			else
			{
				edge.WindCnt = edge.WindDelta;
			}
			edge.WindCnt2 = e.WindCnt2;
			e = e.NextInAEL;
			//ie get ready to calc WindCnt2
		}
		else
		{
			//nonZero, Positive or Negative filling ...
			if (e.WindCnt * e.WindDelta < 0)
			{
				//prev edge is 'decreasing' WindCount (WC) toward zero
				//so we're outside the previous polygon ...
				if (Math.abs(e.WindCnt) > 1)
				{
					//outside prev poly but still inside another.
					//when reversing direction of prev poly use the same WC
					if (e.WindDelta * edge.WindDelta < 0)
						edge.WindCnt = e.WindCnt;
					else
						edge.WindCnt = e.WindCnt + edge.WindDelta;
				}
				else
					edge.WindCnt = (edge.WindDelta === 0 ? 1 : edge.WindDelta);
			}
			else
			{
				//prev edge is 'increasing' WindCount (WC) away from zero
				//so we're inside the previous polygon ...
				if (edge.WindDelta === 0)
					edge.WindCnt = (e.WindCnt < 0 ? e.WindCnt - 1 : e.WindCnt + 1);
				else if (e.WindDelta * edge.WindDelta < 0)
					edge.WindCnt = e.WindCnt;
				else
					edge.WindCnt = e.WindCnt + edge.WindDelta;
			}
			edge.WindCnt2 = e.WindCnt2;
			e = e.NextInAEL;
			//ie get ready to calc WindCnt2
		}
		//update WindCnt2 ...
		if (this.IsEvenOddAltFillType(edge))
		{
			//EvenOdd filling ...
			while (e !== edge)
			{
				if (e.WindDelta !== 0)
					edge.WindCnt2 = (edge.WindCnt2 === 0 ? 1 : 0);
				e = e.NextInAEL;
			}
		}
		else
		{
			//nonZero, Positive or Negative filling ...
			while (e !== edge)
			{
				edge.WindCnt2 += e.WindDelta;
				e = e.NextInAEL;
			}
		}
	};

	ClipperLib.Clipper.prototype.AddEdgeToSEL = function (edge)
	{
		//SEL pointers in PEdge are use to build transient lists of horizontal edges.
		//However, since we don't need to worry about processing order, all additions
		//are made to the front of the list ...
		if (this.m_SortedEdges === null)
		{
			this.m_SortedEdges = edge;
			edge.PrevInSEL = null;
			edge.NextInSEL = null;
		}
		else
		{
			edge.NextInSEL = this.m_SortedEdges;
			edge.PrevInSEL = null;
			this.m_SortedEdges.PrevInSEL = edge;
			this.m_SortedEdges = edge;
		}
	};

	ClipperLib.Clipper.prototype.PopEdgeFromSEL = function (e)
	{
		//Pop edge from front of SEL (ie SEL is a FILO list)
		e.v = this.m_SortedEdges;
		if (e.v === null)
		{
			return false;
		}
		var oldE = e.v;
		this.m_SortedEdges = e.v.NextInSEL;
		if (this.m_SortedEdges !== null)
		{
			this.m_SortedEdges.PrevInSEL = null;
		}
		oldE.NextInSEL = null;
		oldE.PrevInSEL = null;
		return true;
	};

	ClipperLib.Clipper.prototype.CopyAELToSEL = function ()
	{
		var e = this.m_ActiveEdges;
		this.m_SortedEdges = e;
		while (e !== null)
		{
			e.PrevInSEL = e.PrevInAEL;
			e.NextInSEL = e.NextInAEL;
			e = e.NextInAEL;
		}
	};

	ClipperLib.Clipper.prototype.SwapPositionsInSEL = function (edge1, edge2)
	{
		if (edge1.NextInSEL === null && edge1.PrevInSEL === null)
			return;
		if (edge2.NextInSEL === null && edge2.PrevInSEL === null)
			return;
		if (edge1.NextInSEL === edge2)
		{
			var next = edge2.NextInSEL;
			if (next !== null)
				next.PrevInSEL = edge1;
			var prev = edge1.PrevInSEL;
			if (prev !== null)
				prev.NextInSEL = edge2;
			edge2.PrevInSEL = prev;
			edge2.NextInSEL = edge1;
			edge1.PrevInSEL = edge2;
			edge1.NextInSEL = next;
		}
		else if (edge2.NextInSEL === edge1)
		{
			var next = edge1.NextInSEL;
			if (next !== null)
				next.PrevInSEL = edge2;
			var prev = edge2.PrevInSEL;
			if (prev !== null)
				prev.NextInSEL = edge1;
			edge1.PrevInSEL = prev;
			edge1.NextInSEL = edge2;
			edge2.PrevInSEL = edge1;
			edge2.NextInSEL = next;
		}
		else
		{
			var next = edge1.NextInSEL;
			var prev = edge1.PrevInSEL;
			edge1.NextInSEL = edge2.NextInSEL;
			if (edge1.NextInSEL !== null)
				edge1.NextInSEL.PrevInSEL = edge1;
			edge1.PrevInSEL = edge2.PrevInSEL;
			if (edge1.PrevInSEL !== null)
				edge1.PrevInSEL.NextInSEL = edge1;
			edge2.NextInSEL = next;
			if (edge2.NextInSEL !== null)
				edge2.NextInSEL.PrevInSEL = edge2;
			edge2.PrevInSEL = prev;
			if (edge2.PrevInSEL !== null)
				edge2.PrevInSEL.NextInSEL = edge2;
		}
		if (edge1.PrevInSEL === null)
			this.m_SortedEdges = edge1;
		else if (edge2.PrevInSEL === null)
			this.m_SortedEdges = edge2;
	};

	ClipperLib.Clipper.prototype.AddLocalMaxPoly = function (e1, e2, pt)
	{
		this.AddOutPt(e1, pt);
		if (e2.WindDelta === 0) this.AddOutPt(e2, pt);
		if (e1.OutIdx === e2.OutIdx)
		{
			e1.OutIdx = -1;
			e2.OutIdx = -1;
		}
		else if (e1.OutIdx < e2.OutIdx)
			this.AppendPolygon(e1, e2);
		else
			this.AppendPolygon(e2, e1);
	};

	ClipperLib.Clipper.prototype.AddLocalMinPoly = function (e1, e2, pt)
	{
		var result;
		var e, prevE;
		if (ClipperLib.ClipperBase.IsHorizontal(e2) || (e1.Dx > e2.Dx))
		{
			result = this.AddOutPt(e1, pt);
			e2.OutIdx = e1.OutIdx;
			e1.Side = ClipperLib.EdgeSide.esLeft;
			e2.Side = ClipperLib.EdgeSide.esRight;
			e = e1;
			if (e.PrevInAEL === e2)
				prevE = e2.PrevInAEL;
			else
				prevE = e.PrevInAEL;
		}
		else
		{
			result = this.AddOutPt(e2, pt);
			e1.OutIdx = e2.OutIdx;
			e1.Side = ClipperLib.EdgeSide.esRight;
			e2.Side = ClipperLib.EdgeSide.esLeft;
			e = e2;
			if (e.PrevInAEL === e1)
				prevE = e1.PrevInAEL;
			else
				prevE = e.PrevInAEL;
		}

		if (prevE !== null && prevE.OutIdx >= 0 && prevE.Top.Y < pt.Y && e.Top.Y < pt.Y)
		{
			var xPrev = ClipperLib.Clipper.TopX(prevE, pt.Y);
			var xE = ClipperLib.Clipper.TopX(e, pt.Y);
			if ((xPrev === xE) && (e.WindDelta !== 0) && (prevE.WindDelta !== 0) && ClipperLib.ClipperBase.SlopesEqual5(new ClipperLib.IntPoint2(xPrev, pt.Y), prevE.Top, new ClipperLib.IntPoint2(xE, pt.Y), e.Top, this.m_UseFullRange))
			{
				var outPt = this.AddOutPt(prevE, pt);
				this.AddJoin(result, outPt, e.Top);
			}
		}
		return result;
	};

	ClipperLib.Clipper.prototype.AddOutPt = function (e, pt)
	{
		if (e.OutIdx < 0)
		{
			var outRec = this.CreateOutRec();
			outRec.IsOpen = (e.WindDelta === 0);
			var newOp = new ClipperLib.OutPt();
			outRec.Pts = newOp;
			newOp.Idx = outRec.Idx;
			//newOp.Pt = pt;
			newOp.Pt.X = pt.X;
			newOp.Pt.Y = pt.Y;
			if (ClipperLib.use_xyz) newOp.Pt.Z = pt.Z;
			newOp.Next = newOp;
			newOp.Prev = newOp;
			if (!outRec.IsOpen)
				this.SetHoleState(e, outRec);
			e.OutIdx = outRec.Idx;
			//nb: do this after SetZ !
			return newOp;
		}
		else
		{
			var outRec = this.m_PolyOuts[e.OutIdx];
			//OutRec.Pts is the 'Left-most' point & OutRec.Pts.Prev is the 'Right-most'
			var op = outRec.Pts;
			var ToFront = (e.Side === ClipperLib.EdgeSide.esLeft);
			if (ToFront && ClipperLib.IntPoint.op_Equality(pt, op.Pt))
				return op;
			else if (!ToFront && ClipperLib.IntPoint.op_Equality(pt, op.Prev.Pt))
				return op.Prev;
			var newOp = new ClipperLib.OutPt();
			newOp.Idx = outRec.Idx;
			//newOp.Pt = pt;
			newOp.Pt.X = pt.X;
			newOp.Pt.Y = pt.Y;
			if (ClipperLib.use_xyz) newOp.Pt.Z = pt.Z;
			newOp.Next = op;
			newOp.Prev = op.Prev;
			newOp.Prev.Next = newOp;
			op.Prev = newOp;
			if (ToFront)
				outRec.Pts = newOp;
			return newOp;
		}
	};

	ClipperLib.Clipper.prototype.GetLastOutPt = function (e)
	{
		var outRec = this.m_PolyOuts[e.OutIdx];
		if (e.Side === ClipperLib.EdgeSide.esLeft)
		{
			return outRec.Pts;
		}
		else
		{
			return outRec.Pts.Prev;
		}
	};

	ClipperLib.Clipper.prototype.SwapPoints = function (pt1, pt2)
	{
		var tmp = new ClipperLib.IntPoint1(pt1.Value);
		//pt1.Value = pt2.Value;
		pt1.Value.X = pt2.Value.X;
		pt1.Value.Y = pt2.Value.Y;
		if (ClipperLib.use_xyz) pt1.Value.Z = pt2.Value.Z;
		//pt2.Value = tmp;
		pt2.Value.X = tmp.X;
		pt2.Value.Y = tmp.Y;
		if (ClipperLib.use_xyz) pt2.Value.Z = tmp.Z;
	};

	ClipperLib.Clipper.prototype.HorzSegmentsOverlap = function (seg1a, seg1b, seg2a, seg2b)
	{
		var tmp;
		if (seg1a > seg1b)
		{
			tmp = seg1a;
			seg1a = seg1b;
			seg1b = tmp;
		}
		if (seg2a > seg2b)
		{
			tmp = seg2a;
			seg2a = seg2b;
			seg2b = tmp;
		}
		return (seg1a < seg2b) && (seg2a < seg1b);
	}

	ClipperLib.Clipper.prototype.SetHoleState = function (e, outRec)
	{
		var e2 = e.PrevInAEL;
		var eTmp = null;
		while (e2 !== null)
		{
			if (e2.OutIdx >= 0 && e2.WindDelta !== 0)
			{
				if (eTmp === null)
					eTmp = e2;
				else if (eTmp.OutIdx === e2.OutIdx)
					eTmp = null; //paired
			}
			e2 = e2.PrevInAEL;
		}

		if (eTmp === null)
		{
			outRec.FirstLeft = null;
			outRec.IsHole = false;
		}
		else
		{
			outRec.FirstLeft = this.m_PolyOuts[eTmp.OutIdx];
			outRec.IsHole = !outRec.FirstLeft.IsHole;
		}
	};

	ClipperLib.Clipper.prototype.GetDx = function (pt1, pt2)
	{
		if (pt1.Y === pt2.Y)
			return ClipperLib.ClipperBase.horizontal;
		else
			return (pt2.X - pt1.X) / (pt2.Y - pt1.Y);
	};

	ClipperLib.Clipper.prototype.FirstIsBottomPt = function (btmPt1, btmPt2)
	{
		var p = btmPt1.Prev;
		while ((ClipperLib.IntPoint.op_Equality(p.Pt, btmPt1.Pt)) && (p !== btmPt1))
			p = p.Prev;
		var dx1p = Math.abs(this.GetDx(btmPt1.Pt, p.Pt));
		p = btmPt1.Next;
		while ((ClipperLib.IntPoint.op_Equality(p.Pt, btmPt1.Pt)) && (p !== btmPt1))
			p = p.Next;
		var dx1n = Math.abs(this.GetDx(btmPt1.Pt, p.Pt));
		p = btmPt2.Prev;
		while ((ClipperLib.IntPoint.op_Equality(p.Pt, btmPt2.Pt)) && (p !== btmPt2))
			p = p.Prev;
		var dx2p = Math.abs(this.GetDx(btmPt2.Pt, p.Pt));
		p = btmPt2.Next;
		while ((ClipperLib.IntPoint.op_Equality(p.Pt, btmPt2.Pt)) && (p !== btmPt2))
			p = p.Next;
		var dx2n = Math.abs(this.GetDx(btmPt2.Pt, p.Pt));

		if (Math.max(dx1p, dx1n) === Math.max(dx2p, dx2n) && Math.min(dx1p, dx1n) === Math.min(dx2p, dx2n))
		{
			return this.Area(btmPt1) > 0; //if otherwise identical use orientation
		}
		else
		{
			return (dx1p >= dx2p && dx1p >= dx2n) || (dx1n >= dx2p && dx1n >= dx2n);
		}
	};

	ClipperLib.Clipper.prototype.GetBottomPt = function (pp)
	{
		var dups = null;
		var p = pp.Next;
		while (p !== pp)
		{
			if (p.Pt.Y > pp.Pt.Y)
			{
				pp = p;
				dups = null;
			}
			else if (p.Pt.Y === pp.Pt.Y && p.Pt.X <= pp.Pt.X)
			{
				if (p.Pt.X < pp.Pt.X)
				{
					dups = null;
					pp = p;
				}
				else
				{
					if (p.Next !== pp && p.Prev !== pp)
						dups = p;
				}
			}
			p = p.Next;
		}
		if (dups !== null)
		{
			//there appears to be at least 2 vertices at bottomPt so ...
			while (dups !== p)
			{
				if (!this.FirstIsBottomPt(p, dups))
					pp = dups;
				dups = dups.Next;
				while (ClipperLib.IntPoint.op_Inequality(dups.Pt, pp.Pt))
					dups = dups.Next;
			}
		}
		return pp;
	};

	ClipperLib.Clipper.prototype.GetLowermostRec = function (outRec1, outRec2)
	{
		//work out which polygon fragment has the correct hole state ...
		if (outRec1.BottomPt === null)
			outRec1.BottomPt = this.GetBottomPt(outRec1.Pts);
		if (outRec2.BottomPt === null)
			outRec2.BottomPt = this.GetBottomPt(outRec2.Pts);
		var bPt1 = outRec1.BottomPt;
		var bPt2 = outRec2.BottomPt;
		if (bPt1.Pt.Y > bPt2.Pt.Y)
			return outRec1;
		else if (bPt1.Pt.Y < bPt2.Pt.Y)
			return outRec2;
		else if (bPt1.Pt.X < bPt2.Pt.X)
			return outRec1;
		else if (bPt1.Pt.X > bPt2.Pt.X)
			return outRec2;
		else if (bPt1.Next === bPt1)
			return outRec2;
		else if (bPt2.Next === bPt2)
			return outRec1;
		else if (this.FirstIsBottomPt(bPt1, bPt2))
			return outRec1;
		else
			return outRec2;
	};

	ClipperLib.Clipper.prototype.OutRec1RightOfOutRec2 = function (outRec1, outRec2)
	{
		do {
			outRec1 = outRec1.FirstLeft;
			if (outRec1 === outRec2)
				return true;
		}
		while (outRec1 !== null)
		return false;
	};

	ClipperLib.Clipper.prototype.GetOutRec = function (idx)
	{
		var outrec = this.m_PolyOuts[idx];
		while (outrec !== this.m_PolyOuts[outrec.Idx])
			outrec = this.m_PolyOuts[outrec.Idx];
		return outrec;
	};

	ClipperLib.Clipper.prototype.AppendPolygon = function (e1, e2)
	{
		//get the start and ends of both output polygons ...
		var outRec1 = this.m_PolyOuts[e1.OutIdx];
		var outRec2 = this.m_PolyOuts[e2.OutIdx];
		var holeStateRec;
		if (this.OutRec1RightOfOutRec2(outRec1, outRec2))
			holeStateRec = outRec2;
		else if (this.OutRec1RightOfOutRec2(outRec2, outRec1))
			holeStateRec = outRec1;
		else
			holeStateRec = this.GetLowermostRec(outRec1, outRec2);

		//get the start and ends of both output polygons and
		//join E2 poly onto E1 poly and delete pointers to E2 ...

		var p1_lft = outRec1.Pts;
		var p1_rt = p1_lft.Prev;
		var p2_lft = outRec2.Pts;
		var p2_rt = p2_lft.Prev;
		//join e2 poly onto e1 poly and delete pointers to e2 ...
		if (e1.Side === ClipperLib.EdgeSide.esLeft)
		{
			if (e2.Side === ClipperLib.EdgeSide.esLeft)
			{
				//z y x a b c
				this.ReversePolyPtLinks(p2_lft);
				p2_lft.Next = p1_lft;
				p1_lft.Prev = p2_lft;
				p1_rt.Next = p2_rt;
				p2_rt.Prev = p1_rt;
				outRec1.Pts = p2_rt;
			}
			else
			{
				//x y z a b c
				p2_rt.Next = p1_lft;
				p1_lft.Prev = p2_rt;
				p2_lft.Prev = p1_rt;
				p1_rt.Next = p2_lft;
				outRec1.Pts = p2_lft;
			}
		}
		else
		{
			if (e2.Side === ClipperLib.EdgeSide.esRight)
			{
				//a b c z y x
				this.ReversePolyPtLinks(p2_lft);
				p1_rt.Next = p2_rt;
				p2_rt.Prev = p1_rt;
				p2_lft.Next = p1_lft;
				p1_lft.Prev = p2_lft;
			}
			else
			{
				//a b c x y z
				p1_rt.Next = p2_lft;
				p2_lft.Prev = p1_rt;
				p1_lft.Prev = p2_rt;
				p2_rt.Next = p1_lft;
			}
		}
		outRec1.BottomPt = null;
		if (holeStateRec === outRec2)
		{
			if (outRec2.FirstLeft !== outRec1)
				outRec1.FirstLeft = outRec2.FirstLeft;
			outRec1.IsHole = outRec2.IsHole;
		}
		outRec2.Pts = null;
		outRec2.BottomPt = null;
		outRec2.FirstLeft = outRec1;
		var OKIdx = e1.OutIdx;
		var ObsoleteIdx = e2.OutIdx;
		e1.OutIdx = -1;
		//nb: safe because we only get here via AddLocalMaxPoly
		e2.OutIdx = -1;
		var e = this.m_ActiveEdges;
		while (e !== null)
		{
			if (e.OutIdx === ObsoleteIdx)
			{
				e.OutIdx = OKIdx;
				e.Side = e1.Side;
				break;
			}
			e = e.NextInAEL;
		}
		outRec2.Idx = outRec1.Idx;
	};

	ClipperLib.Clipper.prototype.ReversePolyPtLinks = function (pp)
	{
		if (pp === null)
			return;
		var pp1;
		var pp2;
		pp1 = pp;
		do {
			pp2 = pp1.Next;
			pp1.Next = pp1.Prev;
			pp1.Prev = pp2;
			pp1 = pp2;
		}
		while (pp1 !== pp)
	};

	ClipperLib.Clipper.SwapSides = function (edge1, edge2)
	{
		var side = edge1.Side;
		edge1.Side = edge2.Side;
		edge2.Side = side;
	};

	ClipperLib.Clipper.SwapPolyIndexes = function (edge1, edge2)
	{
		var outIdx = edge1.OutIdx;
		edge1.OutIdx = edge2.OutIdx;
		edge2.OutIdx = outIdx;
	};

	ClipperLib.Clipper.prototype.IntersectEdges = function (e1, e2, pt)
	{
		//e1 will be to the left of e2 BELOW the intersection. Therefore e1 is before
		//e2 in AEL except when e1 is being inserted at the intersection point ...
		var e1Contributing = (e1.OutIdx >= 0);
		var e2Contributing = (e2.OutIdx >= 0);

		if (ClipperLib.use_xyz)
			this.SetZ(pt, e1, e2);

		if (ClipperLib.use_lines)
		{
			//if either edge is on an OPEN path ...
			if (e1.WindDelta === 0 || e2.WindDelta === 0)
			{
				//ignore subject-subject open path intersections UNLESS they
				//are both open paths, AND they are both 'contributing maximas' ...
				if (e1.WindDelta === 0 && e2.WindDelta === 0) return;
				//if intersecting a subj line with a subj poly ...
				else if (e1.PolyTyp === e2.PolyTyp &&
					e1.WindDelta !== e2.WindDelta && this.m_ClipType === ClipperLib.ClipType.ctUnion)
				{
					if (e1.WindDelta === 0)
					{
						if (e2Contributing)
						{
							this.AddOutPt(e1, pt);
							if (e1Contributing)
								e1.OutIdx = -1;
						}
					}
					else
					{
						if (e1Contributing)
						{
							this.AddOutPt(e2, pt);
							if (e2Contributing)
								e2.OutIdx = -1;
						}
					}
				}
				else if (e1.PolyTyp !== e2.PolyTyp)
				{
					if ((e1.WindDelta === 0) && Math.abs(e2.WindCnt) === 1 &&
						(this.m_ClipType !== ClipperLib.ClipType.ctUnion || e2.WindCnt2 === 0))
					{
						this.AddOutPt(e1, pt);
						if (e1Contributing)
							e1.OutIdx = -1;
					}
					else if ((e2.WindDelta === 0) && (Math.abs(e1.WindCnt) === 1) &&
						(this.m_ClipType !== ClipperLib.ClipType.ctUnion || e1.WindCnt2 === 0))
					{
						this.AddOutPt(e2, pt);
						if (e2Contributing)
							e2.OutIdx = -1;
					}
				}
				return;
			}
		}
		//update winding counts...
		//assumes that e1 will be to the Right of e2 ABOVE the intersection
		if (e1.PolyTyp === e2.PolyTyp)
		{
			if (this.IsEvenOddFillType(e1))
			{
				var oldE1WindCnt = e1.WindCnt;
				e1.WindCnt = e2.WindCnt;
				e2.WindCnt = oldE1WindCnt;
			}
			else
			{
				if (e1.WindCnt + e2.WindDelta === 0)
					e1.WindCnt = -e1.WindCnt;
				else
					e1.WindCnt += e2.WindDelta;
				if (e2.WindCnt - e1.WindDelta === 0)
					e2.WindCnt = -e2.WindCnt;
				else
					e2.WindCnt -= e1.WindDelta;
			}
		}
		else
		{
			if (!this.IsEvenOddFillType(e2))
				e1.WindCnt2 += e2.WindDelta;
			else
				e1.WindCnt2 = (e1.WindCnt2 === 0) ? 1 : 0;
			if (!this.IsEvenOddFillType(e1))
				e2.WindCnt2 -= e1.WindDelta;
			else
				e2.WindCnt2 = (e2.WindCnt2 === 0) ? 1 : 0;
		}
		var e1FillType, e2FillType, e1FillType2, e2FillType2;
		if (e1.PolyTyp === ClipperLib.PolyType.ptSubject)
		{
			e1FillType = this.m_SubjFillType;
			e1FillType2 = this.m_ClipFillType;
		}
		else
		{
			e1FillType = this.m_ClipFillType;
			e1FillType2 = this.m_SubjFillType;
		}
		if (e2.PolyTyp === ClipperLib.PolyType.ptSubject)
		{
			e2FillType = this.m_SubjFillType;
			e2FillType2 = this.m_ClipFillType;
		}
		else
		{
			e2FillType = this.m_ClipFillType;
			e2FillType2 = this.m_SubjFillType;
		}
		var e1Wc, e2Wc;
		switch (e1FillType)
		{
		case ClipperLib.PolyFillType.pftPositive:
			e1Wc = e1.WindCnt;
			break;
		case ClipperLib.PolyFillType.pftNegative:
			e1Wc = -e1.WindCnt;
			break;
		default:
			e1Wc = Math.abs(e1.WindCnt);
			break;
		}
		switch (e2FillType)
		{
		case ClipperLib.PolyFillType.pftPositive:
			e2Wc = e2.WindCnt;
			break;
		case ClipperLib.PolyFillType.pftNegative:
			e2Wc = -e2.WindCnt;
			break;
		default:
			e2Wc = Math.abs(e2.WindCnt);
			break;
		}
		if (e1Contributing && e2Contributing)
		{
			if ((e1Wc !== 0 && e1Wc !== 1) || (e2Wc !== 0 && e2Wc !== 1) ||
				(e1.PolyTyp !== e2.PolyTyp && this.m_ClipType !== ClipperLib.ClipType.ctXor))
			{
				this.AddLocalMaxPoly(e1, e2, pt);
			}
			else
			{
				this.AddOutPt(e1, pt);
				this.AddOutPt(e2, pt);
				ClipperLib.Clipper.SwapSides(e1, e2);
				ClipperLib.Clipper.SwapPolyIndexes(e1, e2);
			}
		}
		else if (e1Contributing)
		{
			if (e2Wc === 0 || e2Wc === 1)
			{
				this.AddOutPt(e1, pt);
				ClipperLib.Clipper.SwapSides(e1, e2);
				ClipperLib.Clipper.SwapPolyIndexes(e1, e2);
			}
		}
		else if (e2Contributing)
		{
			if (e1Wc === 0 || e1Wc === 1)
			{
				this.AddOutPt(e2, pt);
				ClipperLib.Clipper.SwapSides(e1, e2);
				ClipperLib.Clipper.SwapPolyIndexes(e1, e2);
			}
		}
		else if ((e1Wc === 0 || e1Wc === 1) && (e2Wc === 0 || e2Wc === 1))
		{
			//neither edge is currently contributing ...
			var e1Wc2, e2Wc2;
			switch (e1FillType2)
			{
			case ClipperLib.PolyFillType.pftPositive:
				e1Wc2 = e1.WindCnt2;
				break;
			case ClipperLib.PolyFillType.pftNegative:
				e1Wc2 = -e1.WindCnt2;
				break;
			default:
				e1Wc2 = Math.abs(e1.WindCnt2);
				break;
			}
			switch (e2FillType2)
			{
			case ClipperLib.PolyFillType.pftPositive:
				e2Wc2 = e2.WindCnt2;
				break;
			case ClipperLib.PolyFillType.pftNegative:
				e2Wc2 = -e2.WindCnt2;
				break;
			default:
				e2Wc2 = Math.abs(e2.WindCnt2);
				break;
			}
			if (e1.PolyTyp !== e2.PolyTyp)
			{
				this.AddLocalMinPoly(e1, e2, pt);
			}
			else if (e1Wc === 1 && e2Wc === 1)
				switch (this.m_ClipType)
				{
				case ClipperLib.ClipType.ctIntersection:
					if (e1Wc2 > 0 && e2Wc2 > 0)
						this.AddLocalMinPoly(e1, e2, pt);
					break;
				case ClipperLib.ClipType.ctUnion:
					if (e1Wc2 <= 0 && e2Wc2 <= 0)
						this.AddLocalMinPoly(e1, e2, pt);
					break;
				case ClipperLib.ClipType.ctDifference:
					if (((e1.PolyTyp === ClipperLib.PolyType.ptClip) && (e1Wc2 > 0) && (e2Wc2 > 0)) ||
						((e1.PolyTyp === ClipperLib.PolyType.ptSubject) && (e1Wc2 <= 0) && (e2Wc2 <= 0)))
						this.AddLocalMinPoly(e1, e2, pt);
					break;
				case ClipperLib.ClipType.ctXor:
					this.AddLocalMinPoly(e1, e2, pt);
					break;
				}
			else
				ClipperLib.Clipper.SwapSides(e1, e2);
		}
	};

	ClipperLib.Clipper.prototype.DeleteFromSEL = function (e)
	{
		var SelPrev = e.PrevInSEL;
		var SelNext = e.NextInSEL;
		if (SelPrev === null && SelNext === null && (e !== this.m_SortedEdges))
			return;
		//already deleted
		if (SelPrev !== null)
			SelPrev.NextInSEL = SelNext;
		else
			this.m_SortedEdges = SelNext;
		if (SelNext !== null)
			SelNext.PrevInSEL = SelPrev;
		e.NextInSEL = null;
		e.PrevInSEL = null;
	};

	ClipperLib.Clipper.prototype.ProcessHorizontals = function ()
	{
		var horzEdge = {}; //m_SortedEdges;
		while (this.PopEdgeFromSEL(horzEdge))
		{
			this.ProcessHorizontal(horzEdge.v);
		}
	};

	ClipperLib.Clipper.prototype.GetHorzDirection = function (HorzEdge, $var)
	{
		if (HorzEdge.Bot.X < HorzEdge.Top.X)
		{
			$var.Left = HorzEdge.Bot.X;
			$var.Right = HorzEdge.Top.X;
			$var.Dir = ClipperLib.Direction.dLeftToRight;
		}
		else
		{
			$var.Left = HorzEdge.Top.X;
			$var.Right = HorzEdge.Bot.X;
			$var.Dir = ClipperLib.Direction.dRightToLeft;
		}
	};

	ClipperLib.Clipper.prototype.ProcessHorizontal = function (horzEdge)
	{
		var $var = {
			Dir: null,
			Left: null,
			Right: null
		};

		this.GetHorzDirection(horzEdge, $var);
		var dir = $var.Dir;
		var horzLeft = $var.Left;
		var horzRight = $var.Right;

		var IsOpen = horzEdge.WindDelta === 0;

		var eLastHorz = horzEdge,
			eMaxPair = null;
		while (eLastHorz.NextInLML !== null && ClipperLib.ClipperBase.IsHorizontal(eLastHorz.NextInLML))
			eLastHorz = eLastHorz.NextInLML;
		if (eLastHorz.NextInLML === null)
			eMaxPair = this.GetMaximaPair(eLastHorz);

		var currMax = this.m_Maxima;
		if (currMax !== null)
		{
			//get the first maxima in range (X) ...
			if (dir === ClipperLib.Direction.dLeftToRight)
			{
				while (currMax !== null && currMax.X <= horzEdge.Bot.X)
				{
					currMax = currMax.Next;
				}
				if (currMax !== null && currMax.X >= eLastHorz.Top.X)
				{
					currMax = null;
				}
			}
			else
			{
				while (currMax.Next !== null && currMax.Next.X < horzEdge.Bot.X)
				{
					currMax = currMax.Next;
				}
				if (currMax.X <= eLastHorz.Top.X)
				{
					currMax = null;
				}
			}
		}
		var op1 = null;
		for (;;) //loop through consec. horizontal edges
		{
			var IsLastHorz = (horzEdge === eLastHorz);
			var e = this.GetNextInAEL(horzEdge, dir);
			while (e !== null)
			{
				//this code block inserts extra coords into horizontal edges (in output
				//polygons) whereever maxima touch these horizontal edges. This helps
				//'simplifying' polygons (ie if the Simplify property is set).
				if (currMax !== null)
				{
					if (dir === ClipperLib.Direction.dLeftToRight)
					{
						while (currMax !== null && currMax.X < e.Curr.X)
						{
							if (horzEdge.OutIdx >= 0 && !IsOpen)
							{
								this.AddOutPt(horzEdge, new ClipperLib.IntPoint2(currMax.X, horzEdge.Bot.Y));
							}
							currMax = currMax.Next;
						}
					}
					else
					{
						while (currMax !== null && currMax.X > e.Curr.X)
						{
							if (horzEdge.OutIdx >= 0 && !IsOpen)
							{
								this.AddOutPt(horzEdge, new ClipperLib.IntPoint2(currMax.X, horzEdge.Bot.Y));
							}
							currMax = currMax.Prev;
						}
					}
				}

				if ((dir === ClipperLib.Direction.dLeftToRight && e.Curr.X > horzRight) || (dir === ClipperLib.Direction.dRightToLeft && e.Curr.X < horzLeft))
				{
					break;
				}

				//Also break if we've got to the end of an intermediate horizontal edge ...
				//nb: Smaller Dx's are to the right of larger Dx's ABOVE the horizontal.
				if (e.Curr.X === horzEdge.Top.X && horzEdge.NextInLML !== null && e.Dx < horzEdge.NextInLML.Dx)
					break;

				if (horzEdge.OutIdx >= 0 && !IsOpen) //note: may be done multiple times
				{
					if (ClipperLib.use_xyz)
					{
						if (dir === ClipperLib.Direction.dLeftToRight)
							this.SetZ(e.Curr, horzEdge, e);
						else this.SetZ(e.Curr, e, horzEdge);
					}

					op1 = this.AddOutPt(horzEdge, e.Curr);
					var eNextHorz = this.m_SortedEdges;
					while (eNextHorz !== null)
					{
						if (eNextHorz.OutIdx >= 0 && this.HorzSegmentsOverlap(horzEdge.Bot.X, horzEdge.Top.X, eNextHorz.Bot.X, eNextHorz.Top.X))
						{
							var op2 = this.GetLastOutPt(eNextHorz);
							this.AddJoin(op2, op1, eNextHorz.Top);
						}
						eNextHorz = eNextHorz.NextInSEL;
					}
					this.AddGhostJoin(op1, horzEdge.Bot);
				}

				//OK, so far we're still in range of the horizontal Edge  but make sure
				//we're at the last of consec. horizontals when matching with eMaxPair
				if (e === eMaxPair && IsLastHorz)
				{
					if (horzEdge.OutIdx >= 0)
					{
						this.AddLocalMaxPoly(horzEdge, eMaxPair, horzEdge.Top);
					}
					this.DeleteFromAEL(horzEdge);
					this.DeleteFromAEL(eMaxPair);
					return;
				}

				if (dir === ClipperLib.Direction.dLeftToRight)
				{
					var Pt = new ClipperLib.IntPoint2(e.Curr.X, horzEdge.Curr.Y);
					this.IntersectEdges(horzEdge, e, Pt);
				}
				else
				{
					var Pt = new ClipperLib.IntPoint2(e.Curr.X, horzEdge.Curr.Y);
					this.IntersectEdges(e, horzEdge, Pt);
				}
				var eNext = this.GetNextInAEL(e, dir);
				this.SwapPositionsInAEL(horzEdge, e);
				e = eNext;
			} //end while(e !== null)

			//Break out of loop if HorzEdge.NextInLML is not also horizontal ...
			if (horzEdge.NextInLML === null || !ClipperLib.ClipperBase.IsHorizontal(horzEdge.NextInLML))
			{
				break;
			}

			horzEdge = this.UpdateEdgeIntoAEL(horzEdge);
			if (horzEdge.OutIdx >= 0)
			{
				this.AddOutPt(horzEdge, horzEdge.Bot);
			}

			$var = {
				Dir: dir,
				Left: horzLeft,
				Right: horzRight
			};

			this.GetHorzDirection(horzEdge, $var);
			dir = $var.Dir;
			horzLeft = $var.Left;
			horzRight = $var.Right;

		} //end for (;;)

		if (horzEdge.OutIdx >= 0 && op1 === null)
		{
			op1 = this.GetLastOutPt(horzEdge);
			var eNextHorz = this.m_SortedEdges;
			while (eNextHorz !== null)
			{
				if (eNextHorz.OutIdx >= 0 && this.HorzSegmentsOverlap(horzEdge.Bot.X, horzEdge.Top.X, eNextHorz.Bot.X, eNextHorz.Top.X))
				{
					var op2 = this.GetLastOutPt(eNextHorz);
					this.AddJoin(op2, op1, eNextHorz.Top);
				}
				eNextHorz = eNextHorz.NextInSEL;
			}
			this.AddGhostJoin(op1, horzEdge.Top);
		}

		if (horzEdge.NextInLML !== null)
		{
			if (horzEdge.OutIdx >= 0)
			{
				op1 = this.AddOutPt(horzEdge, horzEdge.Top);

				horzEdge = this.UpdateEdgeIntoAEL(horzEdge);
				if (horzEdge.WindDelta === 0)
				{
					return;
				}
				//nb: HorzEdge is no longer horizontal here
				var ePrev = horzEdge.PrevInAEL;
				var eNext = horzEdge.NextInAEL;
				if (ePrev !== null && ePrev.Curr.X === horzEdge.Bot.X && ePrev.Curr.Y === horzEdge.Bot.Y && ePrev.WindDelta === 0 && (ePrev.OutIdx >= 0 && ePrev.Curr.Y > ePrev.Top.Y && ClipperLib.ClipperBase.SlopesEqual3(horzEdge, ePrev, this.m_UseFullRange)))
				{
					var op2 = this.AddOutPt(ePrev, horzEdge.Bot);
					this.AddJoin(op1, op2, horzEdge.Top);
				}
				else if (eNext !== null && eNext.Curr.X === horzEdge.Bot.X && eNext.Curr.Y === horzEdge.Bot.Y && eNext.WindDelta !== 0 && eNext.OutIdx >= 0 && eNext.Curr.Y > eNext.Top.Y && ClipperLib.ClipperBase.SlopesEqual3(horzEdge, eNext, this.m_UseFullRange))
				{
					var op2 = this.AddOutPt(eNext, horzEdge.Bot);
					this.AddJoin(op1, op2, horzEdge.Top);
				}
			}
			else
			{
				horzEdge = this.UpdateEdgeIntoAEL(horzEdge);
			}
		}
		else
		{
			if (horzEdge.OutIdx >= 0)
			{
				this.AddOutPt(horzEdge, horzEdge.Top);
			}
			this.DeleteFromAEL(horzEdge);
		}
	};

	ClipperLib.Clipper.prototype.GetNextInAEL = function (e, Direction)
	{
		return Direction === ClipperLib.Direction.dLeftToRight ? e.NextInAEL : e.PrevInAEL;
	};

	ClipperLib.Clipper.prototype.IsMinima = function (e)
	{
		return e !== null && (e.Prev.NextInLML !== e) && (e.Next.NextInLML !== e);
	};

	ClipperLib.Clipper.prototype.IsMaxima = function (e, Y)
	{
		return (e !== null && e.Top.Y === Y && e.NextInLML === null);
	};

	ClipperLib.Clipper.prototype.IsIntermediate = function (e, Y)
	{
		return (e.Top.Y === Y && e.NextInLML !== null);
	};

	ClipperLib.Clipper.prototype.GetMaximaPair = function (e)
	{
		if ((ClipperLib.IntPoint.op_Equality(e.Next.Top, e.Top)) && e.Next.NextInLML === null)
		{
			return e.Next;
		}
		else
		{
			if ((ClipperLib.IntPoint.op_Equality(e.Prev.Top, e.Top)) && e.Prev.NextInLML === null)
			{
				return e.Prev;
			}
			else
			{
				return null;
			}
		}
	};

	ClipperLib.Clipper.prototype.GetMaximaPairEx = function (e)
	{
		//as above but returns null if MaxPair isn't in AEL (unless it's horizontal)
		var result = this.GetMaximaPair(e);
		if (result === null || result.OutIdx === ClipperLib.ClipperBase.Skip ||
			((result.NextInAEL === result.PrevInAEL) && !ClipperLib.ClipperBase.IsHorizontal(result)))
		{
			return null;
		}
		return result;
	};

	ClipperLib.Clipper.prototype.ProcessIntersections = function (topY)
	{
		if (this.m_ActiveEdges === null)
			return true;
		try
		{
			this.BuildIntersectList(topY);
			if (this.m_IntersectList.length === 0)
				return true;
			if (this.m_IntersectList.length === 1 || this.FixupIntersectionOrder())
				this.ProcessIntersectList();
			else
				return false;
		}
		catch ($$e2)
		{
			this.m_SortedEdges = null;
			this.m_IntersectList.length = 0;
			ClipperLib.Error("ProcessIntersections error");
		}
		this.m_SortedEdges = null;
		return true;
	};

	ClipperLib.Clipper.prototype.BuildIntersectList = function (topY)
	{
		if (this.m_ActiveEdges === null)
			return;
		//prepare for sorting ...
		var e = this.m_ActiveEdges;
		//console.log(JSON.stringify(JSON.decycle( e )));
		this.m_SortedEdges = e;
		while (e !== null)
		{
			e.PrevInSEL = e.PrevInAEL;
			e.NextInSEL = e.NextInAEL;
			e.Curr.X = ClipperLib.Clipper.TopX(e, topY);
			e = e.NextInAEL;
		}
		//bubblesort ...
		var isModified = true;
		while (isModified && this.m_SortedEdges !== null)
		{
			isModified = false;
			e = this.m_SortedEdges;
			while (e.NextInSEL !== null)
			{
				var eNext = e.NextInSEL;
				var pt = new ClipperLib.IntPoint0();
				//console.log("e.Curr.X: " + e.Curr.X + " eNext.Curr.X" + eNext.Curr.X);
				if (e.Curr.X > eNext.Curr.X)
				{
					this.IntersectPoint(e, eNext, pt);
					if (pt.Y < topY)
					{
						pt = new ClipperLib.IntPoint2(ClipperLib.Clipper.TopX(e, topY), topY);
					}
					var newNode = new ClipperLib.IntersectNode();
					newNode.Edge1 = e;
					newNode.Edge2 = eNext;
					//newNode.Pt = pt;
					newNode.Pt.X = pt.X;
					newNode.Pt.Y = pt.Y;
					if (ClipperLib.use_xyz) newNode.Pt.Z = pt.Z;
					this.m_IntersectList.push(newNode);
					this.SwapPositionsInSEL(e, eNext);
					isModified = true;
				}
				else
					e = eNext;
			}
			if (e.PrevInSEL !== null)
				e.PrevInSEL.NextInSEL = null;
			else
				break;
		}
		this.m_SortedEdges = null;
	};

	ClipperLib.Clipper.prototype.EdgesAdjacent = function (inode)
	{
		return (inode.Edge1.NextInSEL === inode.Edge2) || (inode.Edge1.PrevInSEL === inode.Edge2);
	};

	ClipperLib.Clipper.IntersectNodeSort = function (node1, node2)
	{
		//the following typecast is safe because the differences in Pt.Y will
		//be limited to the height of the scanbeam.
		return (node2.Pt.Y - node1.Pt.Y);
	};

	ClipperLib.Clipper.prototype.FixupIntersectionOrder = function ()
	{
		//pre-condition: intersections are sorted bottom-most first.
		//Now it's crucial that intersections are made only between adjacent edges,
		//so to ensure this the order of intersections may need adjusting ...
		this.m_IntersectList.sort(this.m_IntersectNodeComparer);
		this.CopyAELToSEL();
		var cnt = this.m_IntersectList.length;
		for (var i = 0; i < cnt; i++)
		{
			if (!this.EdgesAdjacent(this.m_IntersectList[i]))
			{
				var j = i + 1;
				while (j < cnt && !this.EdgesAdjacent(this.m_IntersectList[j]))
					j++;
				if (j === cnt)
					return false;
				var tmp = this.m_IntersectList[i];
				this.m_IntersectList[i] = this.m_IntersectList[j];
				this.m_IntersectList[j] = tmp;
			}
			this.SwapPositionsInSEL(this.m_IntersectList[i].Edge1, this.m_IntersectList[i].Edge2);
		}
		return true;
	};

	ClipperLib.Clipper.prototype.ProcessIntersectList = function ()
	{
		for (var i = 0, ilen = this.m_IntersectList.length; i < ilen; i++)
		{
			var iNode = this.m_IntersectList[i];
			this.IntersectEdges(iNode.Edge1, iNode.Edge2, iNode.Pt);
			this.SwapPositionsInAEL(iNode.Edge1, iNode.Edge2);
		}
		this.m_IntersectList.length = 0;
	};

	/*
	--------------------------------
	Round speedtest: http://jsperf.com/fastest-round
	--------------------------------
	*/
	var R1 = function (a)
	{
		return a < 0 ? Math.ceil(a - 0.5) : Math.round(a)
	};

	var R2 = function (a)
	{
		return a < 0 ? Math.ceil(a - 0.5) : Math.floor(a + 0.5)
	};

	var R3 = function (a)
	{
		return a < 0 ? -Math.round(Math.abs(a)) : Math.round(a)
	};

	var R4 = function (a)
	{
		if (a < 0)
		{
			a -= 0.5;
			return a < -2147483648 ? Math.ceil(a) : a | 0;
		}
		else
		{
			a += 0.5;
			return a > 2147483647 ? Math.floor(a) : a | 0;
		}
	};

	if (browser.msie) ClipperLib.Clipper.Round = R1;
	else if (browser.chromium) ClipperLib.Clipper.Round = R3;
	else if (browser.safari) ClipperLib.Clipper.Round = R4;
	else ClipperLib.Clipper.Round = R2; // eg. browser.chrome || browser.firefox || browser.opera
	ClipperLib.Clipper.TopX = function (edge, currentY)
	{
		//if (edge.Bot == edge.Curr) alert ("edge.Bot = edge.Curr");
		//if (edge.Bot == edge.Top) alert ("edge.Bot = edge.Top");
		if (currentY === edge.Top.Y)
			return edge.Top.X;
		return edge.Bot.X + ClipperLib.Clipper.Round(edge.Dx * (currentY - edge.Bot.Y));
	};

	ClipperLib.Clipper.prototype.IntersectPoint = function (edge1, edge2, ip)
	{
		ip.X = 0;
		ip.Y = 0;
		var b1, b2;
		//nb: with very large coordinate values, it's possible for SlopesEqual() to
		//return false but for the edge.Dx value be equal due to double precision rounding.
		if (edge1.Dx === edge2.Dx)
		{
			ip.Y = edge1.Curr.Y;
			ip.X = ClipperLib.Clipper.TopX(edge1, ip.Y);
			return;
		}
		if (edge1.Delta.X === 0)
		{
			ip.X = edge1.Bot.X;
			if (ClipperLib.ClipperBase.IsHorizontal(edge2))
			{
				ip.Y = edge2.Bot.Y;
			}
			else
			{
				b2 = edge2.Bot.Y - (edge2.Bot.X / edge2.Dx);
				ip.Y = ClipperLib.Clipper.Round(ip.X / edge2.Dx + b2);
			}
		}
		else if (edge2.Delta.X === 0)
		{
			ip.X = edge2.Bot.X;
			if (ClipperLib.ClipperBase.IsHorizontal(edge1))
			{
				ip.Y = edge1.Bot.Y;
			}
			else
			{
				b1 = edge1.Bot.Y - (edge1.Bot.X / edge1.Dx);
				ip.Y = ClipperLib.Clipper.Round(ip.X / edge1.Dx + b1);
			}
		}
		else
		{
			b1 = edge1.Bot.X - edge1.Bot.Y * edge1.Dx;
			b2 = edge2.Bot.X - edge2.Bot.Y * edge2.Dx;
			var q = (b2 - b1) / (edge1.Dx - edge2.Dx);
			ip.Y = ClipperLib.Clipper.Round(q);
			if (Math.abs(edge1.Dx) < Math.abs(edge2.Dx))
				ip.X = ClipperLib.Clipper.Round(edge1.Dx * q + b1);
			else
				ip.X = ClipperLib.Clipper.Round(edge2.Dx * q + b2);
		}
		if (ip.Y < edge1.Top.Y || ip.Y < edge2.Top.Y)
		{
			if (edge1.Top.Y > edge2.Top.Y)
			{
				ip.Y = edge1.Top.Y;
				ip.X = ClipperLib.Clipper.TopX(edge2, edge1.Top.Y);
				return ip.X < edge1.Top.X;
			}
			else
				ip.Y = edge2.Top.Y;
			if (Math.abs(edge1.Dx) < Math.abs(edge2.Dx))
				ip.X = ClipperLib.Clipper.TopX(edge1, ip.Y);
			else
				ip.X = ClipperLib.Clipper.TopX(edge2, ip.Y);
		}
		//finally, don't allow 'ip' to be BELOW curr.Y (ie bottom of scanbeam) ...
		if (ip.Y > edge1.Curr.Y)
		{
			ip.Y = edge1.Curr.Y;
			//better to use the more vertical edge to derive X ...
			if (Math.abs(edge1.Dx) > Math.abs(edge2.Dx))
				ip.X = ClipperLib.Clipper.TopX(edge2, ip.Y);
			else
				ip.X = ClipperLib.Clipper.TopX(edge1, ip.Y);
		}
	};

	ClipperLib.Clipper.prototype.ProcessEdgesAtTopOfScanbeam = function (topY)
	{
		var e = this.m_ActiveEdges;

		while (e !== null)
		{
			//1. process maxima, treating them as if they're 'bent' horizontal edges,
			//   but exclude maxima with horizontal edges. nb: e can't be a horizontal.
			var IsMaximaEdge = this.IsMaxima(e, topY);
			if (IsMaximaEdge)
			{
				var eMaxPair = this.GetMaximaPairEx(e);
				IsMaximaEdge = (eMaxPair === null || !ClipperLib.ClipperBase.IsHorizontal(eMaxPair));
			}
			if (IsMaximaEdge)
			{
				if (this.StrictlySimple)
				{
					this.InsertMaxima(e.Top.X);
				}
				var ePrev = e.PrevInAEL;
				this.DoMaxima(e);
				if (ePrev === null)
					e = this.m_ActiveEdges;
				else
					e = ePrev.NextInAEL;
			}
			else
			{
				//2. promote horizontal edges, otherwise update Curr.X and Curr.Y ...
				if (this.IsIntermediate(e, topY) && ClipperLib.ClipperBase.IsHorizontal(e.NextInLML))
				{
					e = this.UpdateEdgeIntoAEL(e);
					if (e.OutIdx >= 0)
						this.AddOutPt(e, e.Bot);
					this.AddEdgeToSEL(e);
				}
				else
				{
					e.Curr.X = ClipperLib.Clipper.TopX(e, topY);
					e.Curr.Y = topY;
				}

				if (ClipperLib.use_xyz)
				{
					if (e.Top.Y === topY) e.Curr.Z = e.Top.Z;
					else if (e.Bot.Y === topY) e.Curr.Z = e.Bot.Z;
					else e.Curr.Z = 0;
				}

				//When StrictlySimple and 'e' is being touched by another edge, then
				//make sure both edges have a vertex here ...
				if (this.StrictlySimple)
				{
					var ePrev = e.PrevInAEL;
					if ((e.OutIdx >= 0) && (e.WindDelta !== 0) && ePrev !== null &&
						(ePrev.OutIdx >= 0) && (ePrev.Curr.X === e.Curr.X) &&
						(ePrev.WindDelta !== 0))
					{
						var ip = new ClipperLib.IntPoint1(e.Curr);

						if (ClipperLib.use_xyz)
						{
							this.SetZ(ip, ePrev, e);
						}

						var op = this.AddOutPt(ePrev, ip);
						var op2 = this.AddOutPt(e, ip);
						this.AddJoin(op, op2, ip); //StrictlySimple (type-3) join
					}
				}
				e = e.NextInAEL;
			}
		}
		//3. Process horizontals at the Top of the scanbeam ...
		this.ProcessHorizontals();
		this.m_Maxima = null;
		//4. Promote intermediate vertices ...
		e = this.m_ActiveEdges;
		while (e !== null)
		{
			if (this.IsIntermediate(e, topY))
			{
				var op = null;
				if (e.OutIdx >= 0)
					op = this.AddOutPt(e, e.Top);
				e = this.UpdateEdgeIntoAEL(e);
				//if output polygons share an edge, they'll need joining later ...
				var ePrev = e.PrevInAEL;
				var eNext = e.NextInAEL;

				if (ePrev !== null && ePrev.Curr.X === e.Bot.X && ePrev.Curr.Y === e.Bot.Y && op !== null && ePrev.OutIdx >= 0 && ePrev.Curr.Y === ePrev.Top.Y && ClipperLib.ClipperBase.SlopesEqual5(e.Curr, e.Top, ePrev.Curr, ePrev.Top, this.m_UseFullRange) && (e.WindDelta !== 0) && (ePrev.WindDelta !== 0))
				{
					var op2 = this.AddOutPt(ePrev2, e.Bot);
					this.AddJoin(op, op2, e.Top);
				}
				else if (eNext !== null && eNext.Curr.X === e.Bot.X && eNext.Curr.Y === e.Bot.Y && op !== null && eNext.OutIdx >= 0 && eNext.Curr.Y === eNext.Top.Y && ClipperLib.ClipperBase.SlopesEqual5(e.Curr, e.Top, eNext.Curr, eNext.Top, this.m_UseFullRange) && (e.WindDelta !== 0) && (eNext.WindDelta !== 0))
				{
					var op2 = this.AddOutPt(eNext, e.Bot);
					this.AddJoin(op, op2, e.Top);
				}
			}
			e = e.NextInAEL;
		}
	};

	ClipperLib.Clipper.prototype.DoMaxima = function (e)
	{
		var eMaxPair = this.GetMaximaPairEx(e);
		if (eMaxPair === null)
		{
			if (e.OutIdx >= 0)
				this.AddOutPt(e, e.Top);
			this.DeleteFromAEL(e);
			return;
		}
		var eNext = e.NextInAEL;
		while (eNext !== null && eNext !== eMaxPair)
		{
			this.IntersectEdges(e, eNext, e.Top);
			this.SwapPositionsInAEL(e, eNext);
			eNext = e.NextInAEL;
		}
		if (e.OutIdx === -1 && eMaxPair.OutIdx === -1)
		{
			this.DeleteFromAEL(e);
			this.DeleteFromAEL(eMaxPair);
		}
		else if (e.OutIdx >= 0 && eMaxPair.OutIdx >= 0)
		{
			if (e.OutIdx >= 0) this.AddLocalMaxPoly(e, eMaxPair, e.Top);
			this.DeleteFromAEL(e);
			this.DeleteFromAEL(eMaxPair);
		}
		else if (ClipperLib.use_lines && e.WindDelta === 0)
		{
			if (e.OutIdx >= 0)
			{
				this.AddOutPt(e, e.Top);
				e.OutIdx = ClipperLib.ClipperBase.Unassigned;
			}
			this.DeleteFromAEL(e);
			if (eMaxPair.OutIdx >= 0)
			{
				this.AddOutPt(eMaxPair, e.Top);
				eMaxPair.OutIdx = ClipperLib.ClipperBase.Unassigned;
			}
			this.DeleteFromAEL(eMaxPair);
		}
		else
			ClipperLib.Error("DoMaxima error");
	};

	ClipperLib.Clipper.ReversePaths = function (polys)
	{
		for (var i = 0, len = polys.length; i < len; i++)
			polys[i].reverse();
	};

	ClipperLib.Clipper.Orientation = function (poly)
	{
		return ClipperLib.Clipper.Area(poly) >= 0;
	};

	ClipperLib.Clipper.prototype.PointCount = function (pts)
	{
		if (pts === null)
			return 0;
		var result = 0;
		var p = pts;
		do {
			result++;
			p = p.Next;
		}
		while (p !== pts)
		return result;
	};

	ClipperLib.Clipper.prototype.BuildResult = function (polyg)
	{
		ClipperLib.Clear(polyg);
		for (var i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
		{
			var outRec = this.m_PolyOuts[i];
			if (outRec.Pts === null)
				continue;
			var p = outRec.Pts.Prev;
			var cnt = this.PointCount(p);
			if (cnt < 2)
				continue;
			var pg = new Array(cnt);
			for (var j = 0; j < cnt; j++)
			{
				pg[j] = p.Pt;
				p = p.Prev;
			}
			polyg.push(pg);
		}
	};

	ClipperLib.Clipper.prototype.BuildResult2 = function (polytree)
	{
		polytree.Clear();
		//add each output polygon/contour to polytree ...
		//polytree.m_AllPolys.set_Capacity(this.m_PolyOuts.length);
		for (var i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
		{
			var outRec = this.m_PolyOuts[i];
			var cnt = this.PointCount(outRec.Pts);
			if ((outRec.IsOpen && cnt < 2) || (!outRec.IsOpen && cnt < 3))
				continue;
			this.FixHoleLinkage(outRec);
			var pn = new ClipperLib.PolyNode();
			polytree.m_AllPolys.push(pn);
			outRec.PolyNode = pn;
			pn.m_polygon.length = cnt;
			var op = outRec.Pts.Prev;
			for (var j = 0; j < cnt; j++)
			{
				pn.m_polygon[j] = op.Pt;
				op = op.Prev;
			}
		}
		//fixup PolyNode links etc ...
		//polytree.m_Childs.set_Capacity(this.m_PolyOuts.length);
		for (var i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
		{
			var outRec = this.m_PolyOuts[i];
			if (outRec.PolyNode === null)
				continue;
			else if (outRec.IsOpen)
			{
				outRec.PolyNode.IsOpen = true;
				polytree.AddChild(outRec.PolyNode);
			}
			else if (outRec.FirstLeft !== null && outRec.FirstLeft.PolyNode !== null)
				outRec.FirstLeft.PolyNode.AddChild(outRec.PolyNode);
			else
				polytree.AddChild(outRec.PolyNode);
		}
	};

	ClipperLib.Clipper.prototype.FixupOutPolyline = function (outRec)
	{
		var pp = outRec.Pts;
		var lastPP = pp.Prev;
		while (pp !== lastPP)
		{
			pp = pp.Next;
			if (ClipperLib.IntPoint.op_Equality(pp.Pt, pp.Prev.Pt))
			{
				if (pp === lastPP)
				{
					lastPP = pp.Prev;
				}
				var tmpPP = pp.Prev;
				tmpPP.Next = pp.Next;
				pp.Next.Prev = tmpPP;
				pp = tmpPP;
			}
		}
		if (pp === pp.Prev)
		{
			outRec.Pts = null;
		}
	};

	ClipperLib.Clipper.prototype.FixupOutPolygon = function (outRec)
	{
		//FixupOutPolygon() - removes duplicate points and simplifies consecutive
		//parallel edges by removing the middle vertex.
		var lastOK = null;
		outRec.BottomPt = null;
		var pp = outRec.Pts;
		var preserveCol = this.PreserveCollinear || this.StrictlySimple;
		for (;;)
		{
			if (pp.Prev === pp || pp.Prev === pp.Next)
			{
				outRec.Pts = null;
				return;
			}

			//test for duplicate points and collinear edges ...
			if ((ClipperLib.IntPoint.op_Equality(pp.Pt, pp.Next.Pt)) || (ClipperLib.IntPoint.op_Equality(pp.Pt, pp.Prev.Pt)) || (ClipperLib.ClipperBase.SlopesEqual4(pp.Prev.Pt, pp.Pt, pp.Next.Pt, this.m_UseFullRange) && (!preserveCol || !this.Pt2IsBetweenPt1AndPt3(pp.Prev.Pt, pp.Pt, pp.Next.Pt))))
			{
				lastOK = null;
				pp.Prev.Next = pp.Next;
				pp.Next.Prev = pp.Prev;
				pp = pp.Prev;
			}
			else if (pp === lastOK)
				break;
			else
			{
				if (lastOK === null)
					lastOK = pp;
				pp = pp.Next;
			}
		}
		outRec.Pts = pp;
	};

	ClipperLib.Clipper.prototype.DupOutPt = function (outPt, InsertAfter)
	{
		var result = new ClipperLib.OutPt();
		//result.Pt = outPt.Pt;
		result.Pt.X = outPt.Pt.X;
		result.Pt.Y = outPt.Pt.Y;
		if (ClipperLib.use_xyz) result.Pt.Z = outPt.Pt.Z;
		result.Idx = outPt.Idx;
		if (InsertAfter)
		{
			result.Next = outPt.Next;
			result.Prev = outPt;
			outPt.Next.Prev = result;
			outPt.Next = result;
		}
		else
		{
			result.Prev = outPt.Prev;
			result.Next = outPt;
			outPt.Prev.Next = result;
			outPt.Prev = result;
		}
		return result;
	};

	ClipperLib.Clipper.prototype.GetOverlap = function (a1, a2, b1, b2, $val)
	{
		if (a1 < a2)
		{
			if (b1 < b2)
			{
				$val.Left = Math.max(a1, b1);
				$val.Right = Math.min(a2, b2);
			}
			else
			{
				$val.Left = Math.max(a1, b2);
				$val.Right = Math.min(a2, b1);
			}
		}
		else
		{
			if (b1 < b2)
			{
				$val.Left = Math.max(a2, b1);
				$val.Right = Math.min(a1, b2);
			}
			else
			{
				$val.Left = Math.max(a2, b2);
				$val.Right = Math.min(a1, b1);
			}
		}
		return $val.Left < $val.Right;
	};

	ClipperLib.Clipper.prototype.JoinHorz = function (op1, op1b, op2, op2b, Pt, DiscardLeft)
	{
		var Dir1 = (op1.Pt.X > op1b.Pt.X ? ClipperLib.Direction.dRightToLeft : ClipperLib.Direction.dLeftToRight);
		var Dir2 = (op2.Pt.X > op2b.Pt.X ? ClipperLib.Direction.dRightToLeft : ClipperLib.Direction.dLeftToRight);
		if (Dir1 === Dir2)
			return false;
		//When DiscardLeft, we want Op1b to be on the Left of Op1, otherwise we
		//want Op1b to be on the Right. (And likewise with Op2 and Op2b.)
		//So, to facilitate this while inserting Op1b and Op2b ...
		//when DiscardLeft, make sure we're AT or RIGHT of Pt before adding Op1b,
		//otherwise make sure we're AT or LEFT of Pt. (Likewise with Op2b.)
		if (Dir1 === ClipperLib.Direction.dLeftToRight)
		{
			while (op1.Next.Pt.X <= Pt.X &&
				op1.Next.Pt.X >= op1.Pt.X && op1.Next.Pt.Y === Pt.Y)
				op1 = op1.Next;
			if (DiscardLeft && (op1.Pt.X !== Pt.X))
				op1 = op1.Next;
			op1b = this.DupOutPt(op1, !DiscardLeft);
			if (ClipperLib.IntPoint.op_Inequality(op1b.Pt, Pt))
			{
				op1 = op1b;
				//op1.Pt = Pt;
				op1.Pt.X = Pt.X;
				op1.Pt.Y = Pt.Y;
				if (ClipperLib.use_xyz) op1.Pt.Z = Pt.Z;
				op1b = this.DupOutPt(op1, !DiscardLeft);
			}
		}
		else
		{
			while (op1.Next.Pt.X >= Pt.X &&
				op1.Next.Pt.X <= op1.Pt.X && op1.Next.Pt.Y === Pt.Y)
				op1 = op1.Next;
			if (!DiscardLeft && (op1.Pt.X !== Pt.X))
				op1 = op1.Next;
			op1b = this.DupOutPt(op1, DiscardLeft);
			if (ClipperLib.IntPoint.op_Inequality(op1b.Pt, Pt))
			{
				op1 = op1b;
				//op1.Pt = Pt;
				op1.Pt.X = Pt.X;
				op1.Pt.Y = Pt.Y;
				if (ClipperLib.use_xyz) op1.Pt.Z = Pt.Z;
				op1b = this.DupOutPt(op1, DiscardLeft);
			}
		}
		if (Dir2 === ClipperLib.Direction.dLeftToRight)
		{
			while (op2.Next.Pt.X <= Pt.X &&
				op2.Next.Pt.X >= op2.Pt.X && op2.Next.Pt.Y === Pt.Y)
				op2 = op2.Next;
			if (DiscardLeft && (op2.Pt.X !== Pt.X))
				op2 = op2.Next;
			op2b = this.DupOutPt(op2, !DiscardLeft);
			if (ClipperLib.IntPoint.op_Inequality(op2b.Pt, Pt))
			{
				op2 = op2b;
				//op2.Pt = Pt;
				op2.Pt.X = Pt.X;
				op2.Pt.Y = Pt.Y;
				if (ClipperLib.use_xyz) op2.Pt.Z = Pt.Z;
				op2b = this.DupOutPt(op2, !DiscardLeft);
			}
		}
		else
		{
			while (op2.Next.Pt.X >= Pt.X &&
				op2.Next.Pt.X <= op2.Pt.X && op2.Next.Pt.Y === Pt.Y)
				op2 = op2.Next;
			if (!DiscardLeft && (op2.Pt.X !== Pt.X))
				op2 = op2.Next;
			op2b = this.DupOutPt(op2, DiscardLeft);
			if (ClipperLib.IntPoint.op_Inequality(op2b.Pt, Pt))
			{
				op2 = op2b;
				//op2.Pt = Pt;
				op2.Pt.X = Pt.X;
				op2.Pt.Y = Pt.Y;
				if (ClipperLib.use_xyz) op2.Pt.Z = Pt.Z;
				op2b = this.DupOutPt(op2, DiscardLeft);
			}
		}
		if ((Dir1 === ClipperLib.Direction.dLeftToRight) === DiscardLeft)
		{
			op1.Prev = op2;
			op2.Next = op1;
			op1b.Next = op2b;
			op2b.Prev = op1b;
		}
		else
		{
			op1.Next = op2;
			op2.Prev = op1;
			op1b.Prev = op2b;
			op2b.Next = op1b;
		}
		return true;
	};

	ClipperLib.Clipper.prototype.JoinPoints = function (j, outRec1, outRec2)
	{
		var op1 = j.OutPt1,
			op1b = new ClipperLib.OutPt();
		var op2 = j.OutPt2,
			op2b = new ClipperLib.OutPt();
		//There are 3 kinds of joins for output polygons ...
		//1. Horizontal joins where Join.OutPt1 & Join.OutPt2 are vertices anywhere
		//along (horizontal) collinear edges (& Join.OffPt is on the same horizontal).
		//2. Non-horizontal joins where Join.OutPt1 & Join.OutPt2 are at the same
		//location at the Bottom of the overlapping segment (& Join.OffPt is above).
		//3. StrictlySimple joins where edges touch but are not collinear and where
		//Join.OutPt1, Join.OutPt2 & Join.OffPt all share the same point.
		var isHorizontal = (j.OutPt1.Pt.Y === j.OffPt.Y);
		if (isHorizontal && (ClipperLib.IntPoint.op_Equality(j.OffPt, j.OutPt1.Pt)) && (ClipperLib.IntPoint.op_Equality(j.OffPt, j.OutPt2.Pt)))
		{
			//Strictly Simple join ...
			if (outRec1 !== outRec2) return false;

			op1b = j.OutPt1.Next;
			while (op1b !== op1 && (ClipperLib.IntPoint.op_Equality(op1b.Pt, j.OffPt)))
				op1b = op1b.Next;
			var reverse1 = (op1b.Pt.Y > j.OffPt.Y);
			op2b = j.OutPt2.Next;
			while (op2b !== op2 && (ClipperLib.IntPoint.op_Equality(op2b.Pt, j.OffPt)))
				op2b = op2b.Next;
			var reverse2 = (op2b.Pt.Y > j.OffPt.Y);
			if (reverse1 === reverse2)
				return false;
			if (reverse1)
			{
				op1b = this.DupOutPt(op1, false);
				op2b = this.DupOutPt(op2, true);
				op1.Prev = op2;
				op2.Next = op1;
				op1b.Next = op2b;
				op2b.Prev = op1b;
				j.OutPt1 = op1;
				j.OutPt2 = op1b;
				return true;
			}
			else
			{
				op1b = this.DupOutPt(op1, true);
				op2b = this.DupOutPt(op2, false);
				op1.Next = op2;
				op2.Prev = op1;
				op1b.Prev = op2b;
				op2b.Next = op1b;
				j.OutPt1 = op1;
				j.OutPt2 = op1b;
				return true;
			}
		}
		else if (isHorizontal)
		{
			//treat horizontal joins differently to non-horizontal joins since with
			//them we're not yet sure where the overlapping is. OutPt1.Pt & OutPt2.Pt
			//may be anywhere along the horizontal edge.
			op1b = op1;
			while (op1.Prev.Pt.Y === op1.Pt.Y && op1.Prev !== op1b && op1.Prev !== op2)
				op1 = op1.Prev;
			while (op1b.Next.Pt.Y === op1b.Pt.Y && op1b.Next !== op1 && op1b.Next !== op2)
				op1b = op1b.Next;
			if (op1b.Next === op1 || op1b.Next === op2)
				return false;
			//a flat 'polygon'
			op2b = op2;
			while (op2.Prev.Pt.Y === op2.Pt.Y && op2.Prev !== op2b && op2.Prev !== op1b)
				op2 = op2.Prev;
			while (op2b.Next.Pt.Y === op2b.Pt.Y && op2b.Next !== op2 && op2b.Next !== op1)
				op2b = op2b.Next;
			if (op2b.Next === op2 || op2b.Next === op1)
				return false;
			//a flat 'polygon'
			//Op1 -. Op1b & Op2 -. Op2b are the extremites of the horizontal edges

			var $val = {
				Left: null,
				Right: null
			};

			if (!this.GetOverlap(op1.Pt.X, op1b.Pt.X, op2.Pt.X, op2b.Pt.X, $val))
				return false;
			var Left = $val.Left;
			var Right = $val.Right;

			//DiscardLeftSide: when overlapping edges are joined, a spike will created
			//which needs to be cleaned up. However, we don't want Op1 or Op2 caught up
			//on the discard Side as either may still be needed for other joins ...
			var Pt = new ClipperLib.IntPoint0();
			var DiscardLeftSide;
			if (op1.Pt.X >= Left && op1.Pt.X <= Right)
			{
				//Pt = op1.Pt;
				Pt.X = op1.Pt.X;
				Pt.Y = op1.Pt.Y;
				if (ClipperLib.use_xyz) Pt.Z = op1.Pt.Z;
				DiscardLeftSide = (op1.Pt.X > op1b.Pt.X);
			}
			else if (op2.Pt.X >= Left && op2.Pt.X <= Right)
			{
				//Pt = op2.Pt;
				Pt.X = op2.Pt.X;
				Pt.Y = op2.Pt.Y;
				if (ClipperLib.use_xyz) Pt.Z = op2.Pt.Z;
				DiscardLeftSide = (op2.Pt.X > op2b.Pt.X);
			}
			else if (op1b.Pt.X >= Left && op1b.Pt.X <= Right)
			{
				//Pt = op1b.Pt;
				Pt.X = op1b.Pt.X;
				Pt.Y = op1b.Pt.Y;
				if (ClipperLib.use_xyz) Pt.Z = op1b.Pt.Z;
				DiscardLeftSide = op1b.Pt.X > op1.Pt.X;
			}
			else
			{
				//Pt = op2b.Pt;
				Pt.X = op2b.Pt.X;
				Pt.Y = op2b.Pt.Y;
				if (ClipperLib.use_xyz) Pt.Z = op2b.Pt.Z;
				DiscardLeftSide = (op2b.Pt.X > op2.Pt.X);
			}
			j.OutPt1 = op1;
			j.OutPt2 = op2;
			return this.JoinHorz(op1, op1b, op2, op2b, Pt, DiscardLeftSide);
		}
		else
		{
			//nb: For non-horizontal joins ...
			//    1. Jr.OutPt1.Pt.Y == Jr.OutPt2.Pt.Y
			//    2. Jr.OutPt1.Pt > Jr.OffPt.Y
			//make sure the polygons are correctly oriented ...
			op1b = op1.Next;
			while ((ClipperLib.IntPoint.op_Equality(op1b.Pt, op1.Pt)) && (op1b !== op1))
				op1b = op1b.Next;
			var Reverse1 = ((op1b.Pt.Y > op1.Pt.Y) || !ClipperLib.ClipperBase.SlopesEqual4(op1.Pt, op1b.Pt, j.OffPt, this.m_UseFullRange));
			if (Reverse1)
			{
				op1b = op1.Prev;
				while ((ClipperLib.IntPoint.op_Equality(op1b.Pt, op1.Pt)) && (op1b !== op1))
					op1b = op1b.Prev;

				if ((op1b.Pt.Y > op1.Pt.Y) || !ClipperLib.ClipperBase.SlopesEqual4(op1.Pt, op1b.Pt, j.OffPt, this.m_UseFullRange))
					return false;
			}
			op2b = op2.Next;
			while ((ClipperLib.IntPoint.op_Equality(op2b.Pt, op2.Pt)) && (op2b !== op2))
				op2b = op2b.Next;

			var Reverse2 = ((op2b.Pt.Y > op2.Pt.Y) || !ClipperLib.ClipperBase.SlopesEqual4(op2.Pt, op2b.Pt, j.OffPt, this.m_UseFullRange));
			if (Reverse2)
			{
				op2b = op2.Prev;
				while ((ClipperLib.IntPoint.op_Equality(op2b.Pt, op2.Pt)) && (op2b !== op2))
					op2b = op2b.Prev;

				if ((op2b.Pt.Y > op2.Pt.Y) || !ClipperLib.ClipperBase.SlopesEqual4(op2.Pt, op2b.Pt, j.OffPt, this.m_UseFullRange))
					return false;
			}
			if ((op1b === op1) || (op2b === op2) || (op1b === op2b) ||
				((outRec1 === outRec2) && (Reverse1 === Reverse2)))
				return false;
			if (Reverse1)
			{
				op1b = this.DupOutPt(op1, false);
				op2b = this.DupOutPt(op2, true);
				op1.Prev = op2;
				op2.Next = op1;
				op1b.Next = op2b;
				op2b.Prev = op1b;
				j.OutPt1 = op1;
				j.OutPt2 = op1b;
				return true;
			}
			else
			{
				op1b = this.DupOutPt(op1, true);
				op2b = this.DupOutPt(op2, false);
				op1.Next = op2;
				op2.Prev = op1;
				op1b.Prev = op2b;
				op2b.Next = op1b;
				j.OutPt1 = op1;
				j.OutPt2 = op1b;
				return true;
			}
		}
	};

	ClipperLib.Clipper.GetBounds = function (paths)
	{
		var i = 0,
			cnt = paths.length;
		while (i < cnt && paths[i].length === 0) i++;
		if (i === cnt) return new ClipperLib.IntRect(0, 0, 0, 0);
		var result = new ClipperLib.IntRect();
		result.left = paths[i][0].X;
		result.right = result.left;
		result.top = paths[i][0].Y;
		result.bottom = result.top;
		for (; i < cnt; i++)
			for (var j = 0, jlen = paths[i].length; j < jlen; j++)
			{
				if (paths[i][j].X < result.left) result.left = paths[i][j].X;
				else if (paths[i][j].X > result.right) result.right = paths[i][j].X;
				if (paths[i][j].Y < result.top) result.top = paths[i][j].Y;
				else if (paths[i][j].Y > result.bottom) result.bottom = paths[i][j].Y;
			}
		return result;
	}
	ClipperLib.Clipper.prototype.GetBounds2 = function (ops)
	{
		var opStart = ops;
		var result = new ClipperLib.IntRect();
		result.left = ops.Pt.X;
		result.right = ops.Pt.X;
		result.top = ops.Pt.Y;
		result.bottom = ops.Pt.Y;
		ops = ops.Next;
		while (ops !== opStart)
		{
			if (ops.Pt.X < result.left)
				result.left = ops.Pt.X;
			if (ops.Pt.X > result.right)
				result.right = ops.Pt.X;
			if (ops.Pt.Y < result.top)
				result.top = ops.Pt.Y;
			if (ops.Pt.Y > result.bottom)
				result.bottom = ops.Pt.Y;
			ops = ops.Next;
		}
		return result;
	};

	ClipperLib.Clipper.PointInPolygon = function (pt, path)
	{
		//returns 0 if false, +1 if true, -1 if pt ON polygon boundary
		//See "The Point in Polygon Problem for Arbitrary Polygons" by Hormann & Agathos
		//http://citeseerx.ist.psu.edu/viewdoc/download?doi=10.1.1.88.5498&rep=rep1&type=pdf
		var result = 0,
			cnt = path.length;
		if (cnt < 3)
			return 0;
		var ip = path[0];
		for (var i = 1; i <= cnt; ++i)
		{
			var ipNext = (i === cnt ? path[0] : path[i]);
			if (ipNext.Y === pt.Y)
			{
				if ((ipNext.X === pt.X) || (ip.Y === pt.Y && ((ipNext.X > pt.X) === (ip.X < pt.X))))
					return -1;
			}
			if ((ip.Y < pt.Y) !== (ipNext.Y < pt.Y))
			{
				if (ip.X >= pt.X)
				{
					if (ipNext.X > pt.X)
						result = 1 - result;
					else
					{
						var d = (ip.X - pt.X) * (ipNext.Y - pt.Y) - (ipNext.X - pt.X) * (ip.Y - pt.Y);
						if (d === 0)
							return -1;
						else if ((d > 0) === (ipNext.Y > ip.Y))
							result = 1 - result;
					}
				}
				else
				{
					if (ipNext.X > pt.X)
					{
						var d = (ip.X - pt.X) * (ipNext.Y - pt.Y) - (ipNext.X - pt.X) * (ip.Y - pt.Y);
						if (d === 0)
							return -1;
						else if ((d > 0) === (ipNext.Y > ip.Y))
							result = 1 - result;
					}
				}
			}
			ip = ipNext;
		}
		return result;
	};

	ClipperLib.Clipper.prototype.PointInPolygon = function (pt, op)
	{
		//returns 0 if false, +1 if true, -1 if pt ON polygon boundary
		var result = 0;
		var startOp = op;
		var ptx = pt.X,
			pty = pt.Y;
		var poly0x = op.Pt.X,
			poly0y = op.Pt.Y;
		do {
			op = op.Next;
			var poly1x = op.Pt.X,
				poly1y = op.Pt.Y;
			if (poly1y === pty)
			{
				if ((poly1x === ptx) || (poly0y === pty && ((poly1x > ptx) === (poly0x < ptx))))
					return -1;
			}
			if ((poly0y < pty) !== (poly1y < pty))
			{
				if (poly0x >= ptx)
				{
					if (poly1x > ptx)
						result = 1 - result;
					else
					{
						var d = (poly0x - ptx) * (poly1y - pty) - (poly1x - ptx) * (poly0y - pty);
						if (d === 0)
							return -1;
						if ((d > 0) === (poly1y > poly0y))
							result = 1 - result;
					}
				}
				else
				{
					if (poly1x > ptx)
					{
						var d = (poly0x - ptx) * (poly1y - pty) - (poly1x - ptx) * (poly0y - pty);
						if (d === 0)
							return -1;
						if ((d > 0) === (poly1y > poly0y))
							result = 1 - result;
					}
				}
			}
			poly0x = poly1x;
			poly0y = poly1y;
		} while (startOp !== op);

		return result;
	};

	ClipperLib.Clipper.prototype.Poly2ContainsPoly1 = function (outPt1, outPt2)
	{
		var op = outPt1;
		do {
			//nb: PointInPolygon returns 0 if false, +1 if true, -1 if pt on polygon
			var res = this.PointInPolygon(op.Pt, outPt2);
			if (res >= 0)
				return res > 0;
			op = op.Next;
		}
		while (op !== outPt1)
		return true;
	};

	ClipperLib.Clipper.prototype.FixupFirstLefts1 = function (OldOutRec, NewOutRec)
	{
		var outRec, firstLeft;
		for (var i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
		{
			outRec = this.m_PolyOuts[i];
			firstLeft = ClipperLib.Clipper.ParseFirstLeft(outRec.FirstLeft);
			if (outRec.Pts !== null && firstLeft === OldOutRec)
			{
				if (this.Poly2ContainsPoly1(outRec.Pts, NewOutRec.Pts))
					outRec.FirstLeft = NewOutRec;
			}
		}
	}

	ClipperLib.Clipper.prototype.FixupFirstLefts2 = function (innerOutRec, outerOutRec)
	{
		//A polygon has split into two such that one is now the inner of the other.
		//It's possible that these polygons now wrap around other polygons, so check
		//every polygon that's also contained by OuterOutRec's FirstLeft container
		//(including nil) to see if they've become inner to the new inner polygon ...
		var orfl = outerOutRec.FirstLeft;
		var outRec, firstLeft;
		for (var i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
		{
			outRec = this.m_PolyOuts[i];
			if (outRec.Pts === null || outRec === outerOutRec || outRec === innerOutRec)
				continue;
			firstLeft = ClipperLib.Clipper.ParseFirstLeft(outRec.FirstLeft);
			if (firstLeft !== orfl && firstLeft !== innerOutRec && firstLeft !== outerOutRec)
				continue;
			if (this.Poly2ContainsPoly1(outRec.Pts, innerOutRec.Pts))
				outRec.FirstLeft = innerOutRec;
			else if (this.Poly2ContainsPoly1(outRec.Pts, outerOutRec.Pts))
				outRec.FirstLeft = outerOutRec;
			else if (outRec.FirstLeft === innerOutRec || outRec.FirstLeft === outerOutRec)
				outRec.FirstLeft = orfl;
		}
	}

	ClipperLib.Clipper.prototype.FixupFirstLefts3 = function (OldOutRec, NewOutRec)
	{
		//same as FixupFirstLefts1 but doesn't call Poly2ContainsPoly1()
		var outRec;
		var firstLeft;
		for (var i = 0, ilen = this.m_PolyOuts.length; i < ilen; i++)
		{
			outRec = this.m_PolyOuts[i];
			firstLeft = ClipperLib.Clipper.ParseFirstLeft(outRec.FirstLeft);
			if (outRec.Pts !== null && firstLeft === OldOutRec)
				outRec.FirstLeft = NewOutRec;
		}
	}

	ClipperLib.Clipper.ParseFirstLeft = function (FirstLeft)
	{
		while (FirstLeft !== null && FirstLeft.Pts === null)
			FirstLeft = FirstLeft.FirstLeft;
		return FirstLeft;
	};

	ClipperLib.Clipper.prototype.JoinCommonEdges = function ()
	{
		for (var i = 0, ilen = this.m_Joins.length; i < ilen; i++)
		{
			var join = this.m_Joins[i];
			var outRec1 = this.GetOutRec(join.OutPt1.Idx);
			var outRec2 = this.GetOutRec(join.OutPt2.Idx);
			if (outRec1.Pts === null || outRec2.Pts === null)
				continue;

			if (outRec1.IsOpen || outRec2.IsOpen)
			{
				continue;
			}

			//get the polygon fragment with the correct hole state (FirstLeft)
			//before calling JoinPoints() ...
			var holeStateRec;
			if (outRec1 === outRec2)
				holeStateRec = outRec1;
			else if (this.OutRec1RightOfOutRec2(outRec1, outRec2))
				holeStateRec = outRec2;
			else if (this.OutRec1RightOfOutRec2(outRec2, outRec1))
				holeStateRec = outRec1;
			else
				holeStateRec = this.GetLowermostRec(outRec1, outRec2);

			if (!this.JoinPoints(join, outRec1, outRec2)) continue;

			if (outRec1 === outRec2)
			{
				//instead of joining two polygons, we've just created a new one by
				//splitting one polygon into two.
				outRec1.Pts = join.OutPt1;
				outRec1.BottomPt = null;
				outRec2 = this.CreateOutRec();
				outRec2.Pts = join.OutPt2;
				//update all OutRec2.Pts Idx's ...
				this.UpdateOutPtIdxs(outRec2);

				if (this.Poly2ContainsPoly1(outRec2.Pts, outRec1.Pts))
				{
					//outRec1 contains outRec2 ...
					outRec2.IsHole = !outRec1.IsHole;
					outRec2.FirstLeft = outRec1;
					if (this.m_UsingPolyTree)
						this.FixupFirstLefts2(outRec2, outRec1);
					if ((outRec2.IsHole ^ this.ReverseSolution) == (this.Area$1(outRec2) > 0))
						this.ReversePolyPtLinks(outRec2.Pts);
				}
				else if (this.Poly2ContainsPoly1(outRec1.Pts, outRec2.Pts))
				{
					//outRec2 contains outRec1 ...
					outRec2.IsHole = outRec1.IsHole;
					outRec1.IsHole = !outRec2.IsHole;
					outRec2.FirstLeft = outRec1.FirstLeft;
					outRec1.FirstLeft = outRec2;
					if (this.m_UsingPolyTree)
						this.FixupFirstLefts2(outRec1, outRec2);

					if ((outRec1.IsHole ^ this.ReverseSolution) == (this.Area$1(outRec1) > 0))
						this.ReversePolyPtLinks(outRec1.Pts);
				}
				else
				{
					//the 2 polygons are completely separate ...
					outRec2.IsHole = outRec1.IsHole;
					outRec2.FirstLeft = outRec1.FirstLeft;
					//fixup FirstLeft pointers that may need reassigning to OutRec2
					if (this.m_UsingPolyTree)
						this.FixupFirstLefts1(outRec1, outRec2);
				}
			}
			else
			{
				//joined 2 polygons together ...
				outRec2.Pts = null;
				outRec2.BottomPt = null;
				outRec2.Idx = outRec1.Idx;
				outRec1.IsHole = holeStateRec.IsHole;
				if (holeStateRec === outRec2)
					outRec1.FirstLeft = outRec2.FirstLeft;
				outRec2.FirstLeft = outRec1;
				//fixup FirstLeft pointers that may need reassigning to OutRec1
				if (this.m_UsingPolyTree)
					this.FixupFirstLefts3(outRec2, outRec1);
			}
		}
	};

	ClipperLib.Clipper.prototype.UpdateOutPtIdxs = function (outrec)
	{
		var op = outrec.Pts;
		do {
			op.Idx = outrec.Idx;
			op = op.Prev;
		}
		while (op !== outrec.Pts)
	};

	ClipperLib.Clipper.prototype.DoSimplePolygons = function ()
	{
		var i = 0;
		while (i < this.m_PolyOuts.length)
		{
			var outrec = this.m_PolyOuts[i++];
			var op = outrec.Pts;
			if (op === null || outrec.IsOpen)
				continue;
			do //for each Pt in Polygon until duplicate found do ...
			{
				var op2 = op.Next;
				while (op2 !== outrec.Pts)
				{
					if ((ClipperLib.IntPoint.op_Equality(op.Pt, op2.Pt)) && op2.Next !== op && op2.Prev !== op)
					{
						//split the polygon into two ...
						var op3 = op.Prev;
						var op4 = op2.Prev;
						op.Prev = op4;
						op4.Next = op;
						op2.Prev = op3;
						op3.Next = op2;
						outrec.Pts = op;
						var outrec2 = this.CreateOutRec();
						outrec2.Pts = op2;
						this.UpdateOutPtIdxs(outrec2);
						if (this.Poly2ContainsPoly1(outrec2.Pts, outrec.Pts))
						{
							//OutRec2 is contained by OutRec1 ...
							outrec2.IsHole = !outrec.IsHole;
							outrec2.FirstLeft = outrec;
							if (this.m_UsingPolyTree) this.FixupFirstLefts2(outrec2, outrec);

						}
						else if (this.Poly2ContainsPoly1(outrec.Pts, outrec2.Pts))
						{
							//OutRec1 is contained by OutRec2 ...
							outrec2.IsHole = outrec.IsHole;
							outrec.IsHole = !outrec2.IsHole;
							outrec2.FirstLeft = outrec.FirstLeft;
							outrec.FirstLeft = outrec2;
							if (this.m_UsingPolyTree) this.FixupFirstLefts2(outrec, outrec2);
						}
						else
						{
							//the 2 polygons are separate ...
							outrec2.IsHole = outrec.IsHole;
							outrec2.FirstLeft = outrec.FirstLeft;
							if (this.m_UsingPolyTree) this.FixupFirstLefts1(outrec, outrec2);
						}
						op2 = op;
						//ie get ready for the next iteration
					}
					op2 = op2.Next;
				}
				op = op.Next;
			}
			while (op !== outrec.Pts)
		}
	};

	ClipperLib.Clipper.Area = function (poly)
	{
		if (!Array.isArray(poly))
			return 0;
		var cnt = poly.length;
		if (cnt < 3)
			return 0;
		var a = 0;
		for (var i = 0, j = cnt - 1; i < cnt; ++i)
		{
			a += (poly[j].X + poly[i].X) * (poly[j].Y - poly[i].Y);
			j = i;
		}
		return -a * 0.5;
	};

	ClipperLib.Clipper.prototype.Area = function (op)
	{
		var opFirst = op;
		if (op === null) return 0;
		var a = 0;
		do {
			a = a + (op.Prev.Pt.X + op.Pt.X) * (op.Prev.Pt.Y - op.Pt.Y);
			op = op.Next;
		} while (op !== opFirst); // && typeof op !== 'undefined');
		return a * 0.5;
	}

	ClipperLib.Clipper.prototype.Area$1 = function (outRec)
	{
		return this.Area(outRec.Pts);
	};

	ClipperLib.Clipper.SimplifyPolygon = function (poly, fillType)
	{
		var result = new Array();
		var c = new ClipperLib.Clipper(0);
		c.StrictlySimple = true;
		c.AddPath(poly, ClipperLib.PolyType.ptSubject, true);
		c.Execute(ClipperLib.ClipType.ctUnion, result, fillType, fillType);
		return result;
	};

	ClipperLib.Clipper.SimplifyPolygons = function (polys, fillType)
	{
		if (typeof (fillType) === "undefined") fillType = ClipperLib.PolyFillType.pftEvenOdd;
		var result = new Array();
		var c = new ClipperLib.Clipper(0);
		c.StrictlySimple = true;
		c.AddPaths(polys, ClipperLib.PolyType.ptSubject, true);
		c.Execute(ClipperLib.ClipType.ctUnion, result, fillType, fillType);
		return result;
	};

	ClipperLib.Clipper.DistanceSqrd = function (pt1, pt2)
	{
		var dx = (pt1.X - pt2.X);
		var dy = (pt1.Y - pt2.Y);
		return (dx * dx + dy * dy);
	};

	ClipperLib.Clipper.DistanceFromLineSqrd = function (pt, ln1, ln2)
	{
		//The equation of a line in general form (Ax + By + C = 0)
		//given 2 points (x¹,y¹) & (x²,y²) is ...
		//(y¹ - y²)x + (x² - x¹)y + (y² - y¹)x¹ - (x² - x¹)y¹ = 0
		//A = (y¹ - y²); B = (x² - x¹); C = (y² - y¹)x¹ - (x² - x¹)y¹
		//perpendicular distance of point (x³,y³) = (Ax³ + By³ + C)/Sqrt(A² + B²)
		//see http://en.wikipedia.org/wiki/Perpendicular_distance
		var A = ln1.Y - ln2.Y;
		var B = ln2.X - ln1.X;
		var C = A * ln1.X + B * ln1.Y;
		C = A * pt.X + B * pt.Y - C;
		return (C * C) / (A * A + B * B);
	};

	ClipperLib.Clipper.SlopesNearCollinear = function (pt1, pt2, pt3, distSqrd)
	{
		//this function is more accurate when the point that's GEOMETRICALLY
		//between the other 2 points is the one that's tested for distance.
		//nb: with 'spikes', either pt1 or pt3 is geometrically between the other pts
		if (Math.abs(pt1.X - pt2.X) > Math.abs(pt1.Y - pt2.Y))
		{
			if ((pt1.X > pt2.X) === (pt1.X < pt3.X))
				return ClipperLib.Clipper.DistanceFromLineSqrd(pt1, pt2, pt3) < distSqrd;
			else if ((pt2.X > pt1.X) === (pt2.X < pt3.X))
				return ClipperLib.Clipper.DistanceFromLineSqrd(pt2, pt1, pt3) < distSqrd;
			else
				return ClipperLib.Clipper.DistanceFromLineSqrd(pt3, pt1, pt2) < distSqrd;
		}
		else
		{
			if ((pt1.Y > pt2.Y) === (pt1.Y < pt3.Y))
				return ClipperLib.Clipper.DistanceFromLineSqrd(pt1, pt2, pt3) < distSqrd;
			else if ((pt2.Y > pt1.Y) === (pt2.Y < pt3.Y))
				return ClipperLib.Clipper.DistanceFromLineSqrd(pt2, pt1, pt3) < distSqrd;
			else
				return ClipperLib.Clipper.DistanceFromLineSqrd(pt3, pt1, pt2) < distSqrd;
		}
	}

	ClipperLib.Clipper.PointsAreClose = function (pt1, pt2, distSqrd)
	{
		var dx = pt1.X - pt2.X;
		var dy = pt1.Y - pt2.Y;
		return ((dx * dx) + (dy * dy) <= distSqrd);
	};

	ClipperLib.Clipper.ExcludeOp = function (op)
	{
		var result = op.Prev;
		result.Next = op.Next;
		op.Next.Prev = result;
		result.Idx = 0;
		return result;
	};

	ClipperLib.Clipper.CleanPolygon = function (path, distance)
	{
		if (typeof (distance) === "undefined") distance = 1.415;
		//distance = proximity in units/pixels below which vertices will be stripped.
		//Default ~= sqrt(2) so when adjacent vertices or semi-adjacent vertices have
		//both x & y coords within 1 unit, then the second vertex will be stripped.
		var cnt = path.length;
		if (cnt === 0)
			return new Array();
		var outPts = new Array(cnt);
		for (var i = 0; i < cnt; ++i)
			outPts[i] = new ClipperLib.OutPt();
		for (var i = 0; i < cnt; ++i)
		{
			outPts[i].Pt = path[i];
			outPts[i].Next = outPts[(i + 1) % cnt];
			outPts[i].Next.Prev = outPts[i];
			outPts[i].Idx = 0;
		}
		var distSqrd = distance * distance;
		var op = outPts[0];
		while (op.Idx === 0 && op.Next !== op.Prev)
		{
			if (ClipperLib.Clipper.PointsAreClose(op.Pt, op.Prev.Pt, distSqrd))
			{
				op = ClipperLib.Clipper.ExcludeOp(op);
				cnt--;
			}
			else if (ClipperLib.Clipper.PointsAreClose(op.Prev.Pt, op.Next.Pt, distSqrd))
			{
				ClipperLib.Clipper.ExcludeOp(op.Next);
				op = ClipperLib.Clipper.ExcludeOp(op);
				cnt -= 2;
			}
			else if (ClipperLib.Clipper.SlopesNearCollinear(op.Prev.Pt, op.Pt, op.Next.Pt, distSqrd))
			{
				op = ClipperLib.Clipper.ExcludeOp(op);
				cnt--;
			}
			else
			{
				op.Idx = 1;
				op = op.Next;
			}
		}
		if (cnt < 3)
			cnt = 0;
		var result = new Array(cnt);
		for (var i = 0; i < cnt; ++i)
		{
			result[i] = new ClipperLib.IntPoint1(op.Pt);
			op = op.Next;
		}
		outPts = null;
		return result;
	};

	ClipperLib.Clipper.CleanPolygons = function (polys, distance)
	{
		var result = new Array(polys.length);
		for (var i = 0, ilen = polys.length; i < ilen; i++)
			result[i] = ClipperLib.Clipper.CleanPolygon(polys[i], distance);
		return result;
	};

	ClipperLib.Clipper.Minkowski = function (pattern, path, IsSum, IsClosed)
	{
		var delta = (IsClosed ? 1 : 0);
		var polyCnt = pattern.length;
		var pathCnt = path.length;
		var result = new Array();
		if (IsSum)
			for (var i = 0; i < pathCnt; i++)
			{
				var p = new Array(polyCnt);
				for (var j = 0, jlen = pattern.length, ip = pattern[j]; j < jlen; j++, ip = pattern[j])
					p[j] = new ClipperLib.IntPoint2(path[i].X + ip.X, path[i].Y + ip.Y);
				result.push(p);
			}
		else
			for (var i = 0; i < pathCnt; i++)
			{
				var p = new Array(polyCnt);
				for (var j = 0, jlen = pattern.length, ip = pattern[j]; j < jlen; j++, ip = pattern[j])
					p[j] = new ClipperLib.IntPoint2(path[i].X - ip.X, path[i].Y - ip.Y);
				result.push(p);
			}
		var quads = new Array();
		for (var i = 0; i < pathCnt - 1 + delta; i++)
			for (var j = 0; j < polyCnt; j++)
			{
				var quad = new Array();
				quad.push(result[i % pathCnt][j % polyCnt]);
				quad.push(result[(i + 1) % pathCnt][j % polyCnt]);
				quad.push(result[(i + 1) % pathCnt][(j + 1) % polyCnt]);
				quad.push(result[i % pathCnt][(j + 1) % polyCnt]);
				if (!ClipperLib.Clipper.Orientation(quad))
					quad.reverse();
				quads.push(quad);
			}
		return quads;
	};

	ClipperLib.Clipper.MinkowskiSum = function (pattern, path_or_paths, pathIsClosed)
	{
		if (!(path_or_paths[0] instanceof Array))
		{
			var path = path_or_paths;
			var paths = ClipperLib.Clipper.Minkowski(pattern, path, true, pathIsClosed);
			var c = new ClipperLib.Clipper();
			c.AddPaths(paths, ClipperLib.PolyType.ptSubject, true);
			c.Execute(ClipperLib.ClipType.ctUnion, paths, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
			return paths;
		}
		else
		{
			var paths = path_or_paths;
			var solution = new ClipperLib.Paths();
			var c = new ClipperLib.Clipper();
			for (var i = 0; i < paths.length; ++i)
			{
				var tmp = ClipperLib.Clipper.Minkowski(pattern, paths[i], true, pathIsClosed);
				c.AddPaths(tmp, ClipperLib.PolyType.ptSubject, true);
				if (pathIsClosed)
				{
					var path = ClipperLib.Clipper.TranslatePath(paths[i], pattern[0]);
					c.AddPath(path, ClipperLib.PolyType.ptClip, true);
				}
			}
			c.Execute(ClipperLib.ClipType.ctUnion, solution,
				ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
			return solution;
		}
	}

	ClipperLib.Clipper.TranslatePath = function (path, delta)
	{
		var outPath = new ClipperLib.Path();
		for (var i = 0; i < path.length; i++)
			outPath.push(new ClipperLib.IntPoint2(path[i].X + delta.X, path[i].Y + delta.Y));
		return outPath;
	}

	ClipperLib.Clipper.MinkowskiDiff = function (poly1, poly2)
	{
		var paths = ClipperLib.Clipper.Minkowski(poly1, poly2, false, true);
		var c = new ClipperLib.Clipper();
		c.AddPaths(paths, ClipperLib.PolyType.ptSubject, true);
		c.Execute(ClipperLib.ClipType.ctUnion, paths, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
		return paths;
	}

	ClipperLib.Clipper.PolyTreeToPaths = function (polytree)
	{
		var result = new Array();
		//result.set_Capacity(polytree.get_Total());
		ClipperLib.Clipper.AddPolyNodeToPaths(polytree, ClipperLib.Clipper.NodeType.ntAny, result);
		return result;
	};

	ClipperLib.Clipper.AddPolyNodeToPaths = function (polynode, nt, paths)
	{
		var match = true;
		switch (nt)
		{
		case ClipperLib.Clipper.NodeType.ntOpen:
			return;
		case ClipperLib.Clipper.NodeType.ntClosed:
			match = !polynode.IsOpen;
			break;
		default:
			break;
		}
		if (polynode.m_polygon.length > 0 && match)
			paths.push(polynode.m_polygon);
		for (var $i3 = 0, $t3 = polynode.Childs(), $l3 = $t3.length, pn = $t3[$i3]; $i3 < $l3; $i3++, pn = $t3[$i3])
			ClipperLib.Clipper.AddPolyNodeToPaths(pn, nt, paths);
	};

	ClipperLib.Clipper.OpenPathsFromPolyTree = function (polytree)
	{
		var result = new ClipperLib.Paths();
		//result.set_Capacity(polytree.ChildCount());
		for (var i = 0, ilen = polytree.ChildCount(); i < ilen; i++)
			if (polytree.Childs()[i].IsOpen)
				result.push(polytree.Childs()[i].m_polygon);
		return result;
	};

	ClipperLib.Clipper.ClosedPathsFromPolyTree = function (polytree)
	{
		var result = new ClipperLib.Paths();
		//result.set_Capacity(polytree.Total());
		ClipperLib.Clipper.AddPolyNodeToPaths(polytree, ClipperLib.Clipper.NodeType.ntClosed, result);
		return result;
	};

	Inherit(ClipperLib.Clipper, ClipperLib.ClipperBase);
	ClipperLib.Clipper.NodeType = {
		ntAny: 0,
		ntOpen: 1,
		ntClosed: 2
	};

	/**
	* @constructor
	*/
	ClipperLib.ClipperOffset = function (miterLimit, arcTolerance)
	{
		if (typeof (miterLimit) === "undefined") miterLimit = 2;
		if (typeof (arcTolerance) === "undefined") arcTolerance = ClipperLib.ClipperOffset.def_arc_tolerance;
		this.m_destPolys = new ClipperLib.Paths();
		this.m_srcPoly = new ClipperLib.Path();
		this.m_destPoly = new ClipperLib.Path();
		this.m_normals = new Array();
		this.m_delta = 0;
		this.m_sinA = 0;
		this.m_sin = 0;
		this.m_cos = 0;
		this.m_miterLim = 0;
		this.m_StepsPerRad = 0;
		this.m_lowest = new ClipperLib.IntPoint0();
		this.m_polyNodes = new ClipperLib.PolyNode();
		this.MiterLimit = miterLimit;
		this.ArcTolerance = arcTolerance;
		this.m_lowest.X = -1;
	};

	ClipperLib.ClipperOffset.two_pi = 6.28318530717959;
	ClipperLib.ClipperOffset.def_arc_tolerance = 0.25;
	ClipperLib.ClipperOffset.prototype.Clear = function ()
	{
		ClipperLib.Clear(this.m_polyNodes.Childs());
		this.m_lowest.X = -1;
	};

	ClipperLib.ClipperOffset.Round = ClipperLib.Clipper.Round;
	ClipperLib.ClipperOffset.prototype.AddPath = function (path, joinType, endType)
	{
		var highI = path.length - 1;
		if (highI < 0)
			return;
		var newNode = new ClipperLib.PolyNode();
		newNode.m_jointype = joinType;
		newNode.m_endtype = endType;
		//strip duplicate points from path and also get index to the lowest point ...
		if (endType === ClipperLib.EndType.etClosedLine || endType === ClipperLib.EndType.etClosedPolygon)
			while (highI > 0 && ClipperLib.IntPoint.op_Equality(path[0], path[highI]))
				highI--;
		//newNode.m_polygon.set_Capacity(highI + 1);
		newNode.m_polygon.push(path[0]);
		var j = 0,
			k = 0;
		for (var i = 1; i <= highI; i++)
			if (ClipperLib.IntPoint.op_Inequality(newNode.m_polygon[j], path[i]))
			{
				j++;
				newNode.m_polygon.push(path[i]);
				if (path[i].Y > newNode.m_polygon[k].Y || (path[i].Y === newNode.m_polygon[k].Y && path[i].X < newNode.m_polygon[k].X))
					k = j;
			}
		if (endType === ClipperLib.EndType.etClosedPolygon && j < 2) return;

		this.m_polyNodes.AddChild(newNode);
		//if this path's lowest pt is lower than all the others then update m_lowest
		if (endType !== ClipperLib.EndType.etClosedPolygon)
			return;
		if (this.m_lowest.X < 0)
			this.m_lowest = new ClipperLib.IntPoint2(this.m_polyNodes.ChildCount() - 1, k);
		else
		{
			var ip = this.m_polyNodes.Childs()[this.m_lowest.X].m_polygon[this.m_lowest.Y];
			if (newNode.m_polygon[k].Y > ip.Y || (newNode.m_polygon[k].Y === ip.Y && newNode.m_polygon[k].X < ip.X))
				this.m_lowest = new ClipperLib.IntPoint2(this.m_polyNodes.ChildCount() - 1, k);
		}
	};

	ClipperLib.ClipperOffset.prototype.AddPaths = function (paths, joinType, endType)
	{
		for (var i = 0, ilen = paths.length; i < ilen; i++)
			this.AddPath(paths[i], joinType, endType);
	};

	ClipperLib.ClipperOffset.prototype.FixOrientations = function ()
	{
		//fixup orientations of all closed paths if the orientation of the
		//closed path with the lowermost vertex is wrong ...
		if (this.m_lowest.X >= 0 && !ClipperLib.Clipper.Orientation(this.m_polyNodes.Childs()[this.m_lowest.X].m_polygon))
		{
			for (var i = 0; i < this.m_polyNodes.ChildCount(); i++)
			{
				var node = this.m_polyNodes.Childs()[i];
				if (node.m_endtype === ClipperLib.EndType.etClosedPolygon || (node.m_endtype === ClipperLib.EndType.etClosedLine && ClipperLib.Clipper.Orientation(node.m_polygon)))
					node.m_polygon.reverse();
			}
		}
		else
		{
			for (var i = 0; i < this.m_polyNodes.ChildCount(); i++)
			{
				var node = this.m_polyNodes.Childs()[i];
				if (node.m_endtype === ClipperLib.EndType.etClosedLine && !ClipperLib.Clipper.Orientation(node.m_polygon))
					node.m_polygon.reverse();
			}
		}
	};

	ClipperLib.ClipperOffset.GetUnitNormal = function (pt1, pt2)
	{
		var dx = (pt2.X - pt1.X);
		var dy = (pt2.Y - pt1.Y);
		if ((dx === 0) && (dy === 0))
			return new ClipperLib.DoublePoint2(0, 0);
		var f = 1 / Math.sqrt(dx * dx + dy * dy);
		dx *= f;
		dy *= f;
		return new ClipperLib.DoublePoint2(dy, -dx);
	};

	ClipperLib.ClipperOffset.prototype.DoOffset = function (delta)
	{
		this.m_destPolys = new Array();
		this.m_delta = delta;
		//if Zero offset, just copy any CLOSED polygons to m_p and return ...
		if (ClipperLib.ClipperBase.near_zero(delta))
		{
			//this.m_destPolys.set_Capacity(this.m_polyNodes.ChildCount);
			for (var i = 0; i < this.m_polyNodes.ChildCount(); i++)
			{
				var node = this.m_polyNodes.Childs()[i];
				if (node.m_endtype === ClipperLib.EndType.etClosedPolygon)
					this.m_destPolys.push(node.m_polygon);
			}
			return;
		}
		//see offset_triginometry3.svg in the documentation folder ...
		if (this.MiterLimit > 2)
			this.m_miterLim = 2 / (this.MiterLimit * this.MiterLimit);
		else
			this.m_miterLim = 0.5;
		var y;
		if (this.ArcTolerance <= 0)
			y = ClipperLib.ClipperOffset.def_arc_tolerance;
		else if (this.ArcTolerance > Math.abs(delta) * ClipperLib.ClipperOffset.def_arc_tolerance)
			y = Math.abs(delta) * ClipperLib.ClipperOffset.def_arc_tolerance;
		else
			y = this.ArcTolerance;
		//see offset_triginometry2.svg in the documentation folder ...
		var steps = 3.14159265358979 / Math.acos(1 - y / Math.abs(delta));
		this.m_sin = Math.sin(ClipperLib.ClipperOffset.two_pi / steps);
		this.m_cos = Math.cos(ClipperLib.ClipperOffset.two_pi / steps);
		this.m_StepsPerRad = steps / ClipperLib.ClipperOffset.two_pi;
		if (delta < 0)
			this.m_sin = -this.m_sin;
		//this.m_destPolys.set_Capacity(this.m_polyNodes.ChildCount * 2);
		for (var i = 0; i < this.m_polyNodes.ChildCount(); i++)
		{
			var node = this.m_polyNodes.Childs()[i];
			this.m_srcPoly = node.m_polygon;
			var len = this.m_srcPoly.length;
			if (len === 0 || (delta <= 0 && (len < 3 || node.m_endtype !== ClipperLib.EndType.etClosedPolygon)))
				continue;
			this.m_destPoly = new Array();
			if (len === 1)
			{
				if (node.m_jointype === ClipperLib.JoinType.jtRound)
				{
					var X = 1,
						Y = 0;
					for (var j = 1; j <= steps; j++)
					{
						this.m_destPoly.push(new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].X + X * delta), ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].Y + Y * delta)));
						var X2 = X;
						X = X * this.m_cos - this.m_sin * Y;
						Y = X2 * this.m_sin + Y * this.m_cos;
					}
				}
				else
				{
					var X = -1,
						Y = -1;
					for (var j = 0; j < 4; ++j)
					{
						this.m_destPoly.push(new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].X + X * delta), ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].Y + Y * delta)));
						if (X < 0)
							X = 1;
						else if (Y < 0)
							Y = 1;
						else
							X = -1;
					}
				}
				this.m_destPolys.push(this.m_destPoly);
				continue;
			}
			//build m_normals ...
			this.m_normals.length = 0;
			//this.m_normals.set_Capacity(len);
			for (var j = 0; j < len - 1; j++)
				this.m_normals.push(ClipperLib.ClipperOffset.GetUnitNormal(this.m_srcPoly[j], this.m_srcPoly[j + 1]));
			if (node.m_endtype === ClipperLib.EndType.etClosedLine || node.m_endtype === ClipperLib.EndType.etClosedPolygon)
				this.m_normals.push(ClipperLib.ClipperOffset.GetUnitNormal(this.m_srcPoly[len - 1], this.m_srcPoly[0]));
			else
				this.m_normals.push(new ClipperLib.DoublePoint1(this.m_normals[len - 2]));
			if (node.m_endtype === ClipperLib.EndType.etClosedPolygon)
			{
				var k = len - 1;
				for (var j = 0; j < len; j++)
					k = this.OffsetPoint(j, k, node.m_jointype);
				this.m_destPolys.push(this.m_destPoly);
			}
			else if (node.m_endtype === ClipperLib.EndType.etClosedLine)
			{
				var k = len - 1;
				for (var j = 0; j < len; j++)
					k = this.OffsetPoint(j, k, node.m_jointype);
				this.m_destPolys.push(this.m_destPoly);
				this.m_destPoly = new Array();
				//re-build m_normals ...
				var n = this.m_normals[len - 1];
				for (var j = len - 1; j > 0; j--)
					this.m_normals[j] = new ClipperLib.DoublePoint2(-this.m_normals[j - 1].X, -this.m_normals[j - 1].Y);
				this.m_normals[0] = new ClipperLib.DoublePoint2(-n.X, -n.Y);
				k = 0;
				for (var j = len - 1; j >= 0; j--)
					k = this.OffsetPoint(j, k, node.m_jointype);
				this.m_destPolys.push(this.m_destPoly);
			}
			else
			{
				var k = 0;
				for (var j = 1; j < len - 1; ++j)
					k = this.OffsetPoint(j, k, node.m_jointype);
				var pt1;
				if (node.m_endtype === ClipperLib.EndType.etOpenButt)
				{
					var j = len - 1;
					pt1 = new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + this.m_normals[j].X * delta), ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + this.m_normals[j].Y * delta));
					this.m_destPoly.push(pt1);
					pt1 = new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X - this.m_normals[j].X * delta), ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y - this.m_normals[j].Y * delta));
					this.m_destPoly.push(pt1);
				}
				else
				{
					var j = len - 1;
					k = len - 2;
					this.m_sinA = 0;
					this.m_normals[j] = new ClipperLib.DoublePoint2(-this.m_normals[j].X, -this.m_normals[j].Y);
					if (node.m_endtype === ClipperLib.EndType.etOpenSquare)
						this.DoSquare(j, k);
					else
						this.DoRound(j, k);
				}
				//re-build m_normals ...
				for (var j = len - 1; j > 0; j--)
					this.m_normals[j] = new ClipperLib.DoublePoint2(-this.m_normals[j - 1].X, -this.m_normals[j - 1].Y);
				this.m_normals[0] = new ClipperLib.DoublePoint2(-this.m_normals[1].X, -this.m_normals[1].Y);
				k = len - 1;
				for (var j = k - 1; j > 0; --j)
					k = this.OffsetPoint(j, k, node.m_jointype);
				if (node.m_endtype === ClipperLib.EndType.etOpenButt)
				{
					pt1 = new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].X - this.m_normals[0].X * delta), ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].Y - this.m_normals[0].Y * delta));
					this.m_destPoly.push(pt1);
					pt1 = new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].X + this.m_normals[0].X * delta), ClipperLib.ClipperOffset.Round(this.m_srcPoly[0].Y + this.m_normals[0].Y * delta));
					this.m_destPoly.push(pt1);
				}
				else
				{
					k = 1;
					this.m_sinA = 0;
					if (node.m_endtype === ClipperLib.EndType.etOpenSquare)
						this.DoSquare(0, 1);
					else
						this.DoRound(0, 1);
				}
				this.m_destPolys.push(this.m_destPoly);
			}
		}
	};

	ClipperLib.ClipperOffset.prototype.Execute = function ()
	{
		var a = arguments,
			ispolytree = a[0] instanceof ClipperLib.PolyTree;
		if (!ispolytree) // function (solution, delta)
		{
			var solution = a[0],
				delta = a[1];
			ClipperLib.Clear(solution);
			this.FixOrientations();
			this.DoOffset(delta);
			//now clean up 'corners' ...
			var clpr = new ClipperLib.Clipper(0);
			clpr.AddPaths(this.m_destPolys, ClipperLib.PolyType.ptSubject, true);
			if (delta > 0)
			{
				clpr.Execute(ClipperLib.ClipType.ctUnion, solution, ClipperLib.PolyFillType.pftPositive, ClipperLib.PolyFillType.pftPositive);
			}
			else
			{
				var r = ClipperLib.Clipper.GetBounds(this.m_destPolys);
				var outer = new ClipperLib.Path();
				outer.push(new ClipperLib.IntPoint2(r.left - 10, r.bottom + 10));
				outer.push(new ClipperLib.IntPoint2(r.right + 10, r.bottom + 10));
				outer.push(new ClipperLib.IntPoint2(r.right + 10, r.top - 10));
				outer.push(new ClipperLib.IntPoint2(r.left - 10, r.top - 10));
				clpr.AddPath(outer, ClipperLib.PolyType.ptSubject, true);
				clpr.ReverseSolution = true;
				clpr.Execute(ClipperLib.ClipType.ctUnion, solution, ClipperLib.PolyFillType.pftNegative, ClipperLib.PolyFillType.pftNegative);
				if (solution.length > 0)
					solution.splice(0, 1);
			}
			//console.log(JSON.stringify(solution));
		}
		else // function (polytree, delta)
		{
			var solution = a[0],
				delta = a[1];
			solution.Clear();
			this.FixOrientations();
			this.DoOffset(delta);
			//now clean up 'corners' ...
			var clpr = new ClipperLib.Clipper(0);
			clpr.AddPaths(this.m_destPolys, ClipperLib.PolyType.ptSubject, true);
			if (delta > 0)
			{
				clpr.Execute(ClipperLib.ClipType.ctUnion, solution, ClipperLib.PolyFillType.pftPositive, ClipperLib.PolyFillType.pftPositive);
			}
			else
			{
				var r = ClipperLib.Clipper.GetBounds(this.m_destPolys);
				var outer = new ClipperLib.Path();
				outer.push(new ClipperLib.IntPoint2(r.left - 10, r.bottom + 10));
				outer.push(new ClipperLib.IntPoint2(r.right + 10, r.bottom + 10));
				outer.push(new ClipperLib.IntPoint2(r.right + 10, r.top - 10));
				outer.push(new ClipperLib.IntPoint2(r.left - 10, r.top - 10));
				clpr.AddPath(outer, ClipperLib.PolyType.ptSubject, true);
				clpr.ReverseSolution = true;
				clpr.Execute(ClipperLib.ClipType.ctUnion, solution, ClipperLib.PolyFillType.pftNegative, ClipperLib.PolyFillType.pftNegative);
				//remove the outer PolyNode rectangle ...
				if (solution.ChildCount() === 1 && solution.Childs()[0].ChildCount() > 0)
				{
					var outerNode = solution.Childs()[0];
					//solution.Childs.set_Capacity(outerNode.ChildCount);
					solution.Childs()[0] = outerNode.Childs()[0];
					solution.Childs()[0].m_Parent = solution;
					for (var i = 1; i < outerNode.ChildCount(); i++)
						solution.AddChild(outerNode.Childs()[i]);
				}
				else
					solution.Clear();
			}
		}
	};

	ClipperLib.ClipperOffset.prototype.OffsetPoint = function (j, k, jointype)
	{
		//cross product ...
		this.m_sinA = (this.m_normals[k].X * this.m_normals[j].Y - this.m_normals[j].X * this.m_normals[k].Y);

		if (Math.abs(this.m_sinA * this.m_delta) < 1.0)
		{
			//dot product ...
			var cosA = (this.m_normals[k].X * this.m_normals[j].X + this.m_normals[j].Y * this.m_normals[k].Y);
			if (cosA > 0) // angle ==> 0 degrees
			{
				this.m_destPoly.push(new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + this.m_normals[k].X * this.m_delta),
					ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + this.m_normals[k].Y * this.m_delta)));
				return k;
			}
			//else angle ==> 180 degrees
		}
		else if (this.m_sinA > 1)
			this.m_sinA = 1.0;
		else if (this.m_sinA < -1)
			this.m_sinA = -1.0;
		if (this.m_sinA * this.m_delta < 0)
		{
			this.m_destPoly.push(new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + this.m_normals[k].X * this.m_delta),
				ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + this.m_normals[k].Y * this.m_delta)));
			this.m_destPoly.push(new ClipperLib.IntPoint1(this.m_srcPoly[j]));
			this.m_destPoly.push(new ClipperLib.IntPoint2(ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + this.m_normals[j].X * this.m_delta),
				ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + this.m_normals[j].Y * this.m_delta)));
		}
		else
			switch (jointype)
			{
			case ClipperLib.JoinType.jtMiter:
				{
					var r = 1 + (this.m_normals[j].X * this.m_normals[k].X + this.m_normals[j].Y * this.m_normals[k].Y);
					if (r >= this.m_miterLim)
						this.DoMiter(j, k, r);
					else
						this.DoSquare(j, k);
					break;
				}
			case ClipperLib.JoinType.jtSquare:
				this.DoSquare(j, k);
				break;
			case ClipperLib.JoinType.jtRound:
				this.DoRound(j, k);
				break;
			}
		k = j;
		return k;
	};

	ClipperLib.ClipperOffset.prototype.DoSquare = function (j, k)
	{
		var dx = Math.tan(Math.atan2(this.m_sinA,
			this.m_normals[k].X * this.m_normals[j].X + this.m_normals[k].Y * this.m_normals[j].Y) / 4);
		this.m_destPoly.push(new ClipperLib.IntPoint2(
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + this.m_delta * (this.m_normals[k].X - this.m_normals[k].Y * dx)),
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + this.m_delta * (this.m_normals[k].Y + this.m_normals[k].X * dx))));
		this.m_destPoly.push(new ClipperLib.IntPoint2(
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + this.m_delta * (this.m_normals[j].X + this.m_normals[j].Y * dx)),
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + this.m_delta * (this.m_normals[j].Y - this.m_normals[j].X * dx))));
	};

	ClipperLib.ClipperOffset.prototype.DoMiter = function (j, k, r)
	{
		var q = this.m_delta / r;
		this.m_destPoly.push(new ClipperLib.IntPoint2(
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + (this.m_normals[k].X + this.m_normals[j].X) * q),
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + (this.m_normals[k].Y + this.m_normals[j].Y) * q)));
	};

	ClipperLib.ClipperOffset.prototype.DoRound = function (j, k)
	{
		var a = Math.atan2(this.m_sinA,
			this.m_normals[k].X * this.m_normals[j].X + this.m_normals[k].Y * this.m_normals[j].Y);

		var steps = Math.max(ClipperLib.Cast_Int32(ClipperLib.ClipperOffset.Round(this.m_StepsPerRad * Math.abs(a))), 1);

		var X = this.m_normals[k].X,
			Y = this.m_normals[k].Y,
			X2;
		for (var i = 0; i < steps; ++i)
		{
			this.m_destPoly.push(new ClipperLib.IntPoint2(
				ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + X * this.m_delta),
				ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + Y * this.m_delta)));
			X2 = X;
			X = X * this.m_cos - this.m_sin * Y;
			Y = X2 * this.m_sin + Y * this.m_cos;
		}
		this.m_destPoly.push(new ClipperLib.IntPoint2(
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].X + this.m_normals[j].X * this.m_delta),
			ClipperLib.ClipperOffset.Round(this.m_srcPoly[j].Y + this.m_normals[j].Y * this.m_delta)));
	};

	ClipperLib.Error = function (message)
	{
		try
		{
			throw new Error(message);
		}
		catch (err)
		{
			alert(err.message);
		}
	};

	// ---------------------------------------------

	// JS extension by Timo 2013
	ClipperLib.JS = {};

	ClipperLib.JS.AreaOfPolygon = function (poly, scale)
	{
		if (!scale) scale = 1;
		return ClipperLib.Clipper.Area(poly) / (scale * scale);
	};

	ClipperLib.JS.AreaOfPolygons = function (poly, scale)
	{
		if (!scale) scale = 1;
		var area = 0;
		for (var i = 0; i < poly.length; i++)
		{
			area += ClipperLib.Clipper.Area(poly[i]);
		}
		return area / (scale * scale);
	};

	ClipperLib.JS.BoundsOfPath = function (path, scale)
	{
		return ClipperLib.JS.BoundsOfPaths([path], scale);
	};

	ClipperLib.JS.BoundsOfPaths = function (paths, scale)
	{
		if (!scale) scale = 1;
		var bounds = ClipperLib.Clipper.GetBounds(paths);
		bounds.left /= scale;
		bounds.bottom /= scale;
		bounds.right /= scale;
		bounds.top /= scale;
		return bounds;
	};

	// Clean() joins vertices that are too near each other
	// and causes distortion to offsetted polygons without cleaning
	ClipperLib.JS.Clean = function (polygon, delta)
	{
		if (!(polygon instanceof Array)) return [];
		var isPolygons = polygon[0] instanceof Array;
		var polygon = ClipperLib.JS.Clone(polygon);
		if (typeof delta !== "number" || delta === null)
		{
			ClipperLib.Error("Delta is not a number in Clean().");
			return polygon;
		}
		if (polygon.length === 0 || (polygon.length === 1 && polygon[0].length === 0) || delta < 0) return polygon;
		if (!isPolygons) polygon = [polygon];
		var k_length = polygon.length;
		var len, poly, result, d, p, j, i;
		var results = [];
		for (var k = 0; k < k_length; k++)
		{
			poly = polygon[k];
			len = poly.length;
			if (len === 0) continue;
			else if (len < 3)
			{
				result = poly;
				results.push(result);
				continue;
			}
			result = poly;
			d = delta * delta;
			//d = Math.floor(c_delta * c_delta);
			p = poly[0];
			j = 1;
			for (i = 1; i < len; i++)
			{
				if ((poly[i].X - p.X) * (poly[i].X - p.X) +
					(poly[i].Y - p.Y) * (poly[i].Y - p.Y) <= d)
					continue;
				result[j] = poly[i];
				p = poly[i];
				j++;
			}
			p = poly[j - 1];
			if ((poly[0].X - p.X) * (poly[0].X - p.X) +
				(poly[0].Y - p.Y) * (poly[0].Y - p.Y) <= d)
				j--;
			if (j < len)
				result.splice(j, len - j);
			if (result.length) results.push(result);
		}
		if (!isPolygons && results.length) results = results[0];
		else if (!isPolygons && results.length === 0) results = [];
		else if (isPolygons && results.length === 0) results = [
			[]
		];
		return results;
	}
	// Make deep copy of Polygons or Polygon
	// so that also IntPoint objects are cloned and not only referenced
	// This should be the fastest way
	ClipperLib.JS.Clone = function (polygon)
	{
		if (!(polygon instanceof Array)) return [];
		if (polygon.length === 0) return [];
		else if (polygon.length === 1 && polygon[0].length === 0) return [
			[]
		];
		var isPolygons = polygon[0] instanceof Array;
		if (!isPolygons) polygon = [polygon];
		var len = polygon.length,
			plen, i, j, result;
		var results = new Array(len);
		for (i = 0; i < len; i++)
		{
			plen = polygon[i].length;
			result = new Array(plen);
			for (j = 0; j < plen; j++)
			{
				result[j] = {
					X: polygon[i][j].X,
					Y: polygon[i][j].Y
				};

			}
			results[i] = result;
		}
		if (!isPolygons) results = results[0];
		return results;
	};

	// Removes points that doesn't affect much to the visual appearance.
	// If middle point is at or under certain distance (tolerance) of the line segment between
	// start and end point, the middle point is removed.
	ClipperLib.JS.Lighten = function (polygon, tolerance)
	{
		if (!(polygon instanceof Array)) return [];
		if (typeof tolerance !== "number" || tolerance === null)
		{
			ClipperLib.Error("Tolerance is not a number in Lighten().")
			return ClipperLib.JS.Clone(polygon);
		}
		if (polygon.length === 0 || (polygon.length === 1 && polygon[0].length === 0) || tolerance < 0)
		{
			return ClipperLib.JS.Clone(polygon);
		}
		var isPolygons = polygon[0] instanceof Array;
		if (!isPolygons) polygon = [polygon];
		var i, j, poly, k, poly2, plen, A, B, P, d, rem, addlast;
		var bxax, byay, l, ax, ay;
		var len = polygon.length;
		var toleranceSq = tolerance * tolerance;
		var results = [];
		for (i = 0; i < len; i++)
		{
			poly = polygon[i];
			plen = poly.length;
			if (plen === 0) continue;
			for (k = 0; k < 1000000; k++) // could be forever loop, but wiser to restrict max repeat count
			{
				poly2 = [];
				plen = poly.length;
				// the first have to added to the end, if first and last are not the same
				// this way we ensure that also the actual last point can be removed if needed
				if (poly[plen - 1].X !== poly[0].X || poly[plen - 1].Y !== poly[0].Y)
				{
					addlast = 1;
					poly.push(
					{
						X: poly[0].X,
						Y: poly[0].Y
					});
					plen = poly.length;
				}
				else addlast = 0;
				rem = []; // Indexes of removed points
				for (j = 0; j < plen - 2; j++)
				{
					A = poly[j]; // Start point of line segment
					P = poly[j + 1]; // Middle point. This is the one to be removed.
					B = poly[j + 2]; // End point of line segment
					ax = A.X;
					ay = A.Y;
					bxax = B.X - ax;
					byay = B.Y - ay;
					if (bxax !== 0 || byay !== 0) // To avoid Nan, when A==P && P==B. And to avoid peaks (A==B && A!=P), which have lenght, but not area.
					{
						l = ((P.X - ax) * bxax + (P.Y - ay) * byay) / (bxax * bxax + byay * byay);
						if (l > 1)
						{
							ax = B.X;
							ay = B.Y;
						}
						else if (l > 0)
						{
							ax += bxax * l;
							ay += byay * l;
						}
					}
					bxax = P.X - ax;
					byay = P.Y - ay;
					d = bxax * bxax + byay * byay;
					if (d <= toleranceSq)
					{
						rem[j + 1] = 1;
						j++; // when removed, transfer the pointer to the next one
					}
				}
				// add all unremoved points to poly2
				poly2.push(
				{
					X: poly[0].X,
					Y: poly[0].Y
				});
				for (j = 1; j < plen - 1; j++)
					if (!rem[j]) poly2.push(
					{
						X: poly[j].X,
						Y: poly[j].Y
					});
				poly2.push(
				{
					X: poly[plen - 1].X,
					Y: poly[plen - 1].Y
				});
				// if the first point was added to the end, remove it
				if (addlast) poly.pop();
				// break, if there was not anymore removed points
				if (!rem.length) break;
				// else continue looping using poly2, to check if there are points to remove
				else poly = poly2;
			}
			plen = poly2.length;
			// remove duplicate from end, if needed
			if (poly2[plen - 1].X === poly2[0].X && poly2[plen - 1].Y === poly2[0].Y)
			{
				poly2.pop();
			}
			if (poly2.length > 2) // to avoid two-point-polygons
				results.push(poly2);
		}
		if (!isPolygons)
		{
			results = results[0];
		}
		if (typeof (results) === "undefined")
		{
			results = [];
		}
		return results;
	}

	ClipperLib.JS.PerimeterOfPath = function (path, closed, scale)
	{
		if (typeof (path) === "undefined") return 0;
		var sqrt = Math.sqrt;
		var perimeter = 0.0;
		var p1, p2, p1x = 0.0,
			p1y = 0.0,
			p2x = 0.0,
			p2y = 0.0;
		var j = path.length;
		if (j < 2) return 0;
		if (closed)
		{
			path[j] = path[0];
			j++;
		}
		while (--j)
		{
			p1 = path[j];
			p1x = p1.X;
			p1y = p1.Y;
			p2 = path[j - 1];
			p2x = p2.X;
			p2y = p2.Y;
			perimeter += sqrt((p1x - p2x) * (p1x - p2x) + (p1y - p2y) * (p1y - p2y));
		}
		if (closed) path.pop();
		return perimeter / scale;
	};

	ClipperLib.JS.PerimeterOfPaths = function (paths, closed, scale)
	{
		if (!scale) scale = 1;
		var perimeter = 0;
		for (var i = 0; i < paths.length; i++)
		{
			perimeter += ClipperLib.JS.PerimeterOfPath(paths[i], closed, scale);
		}
		return perimeter;
	};

	ClipperLib.JS.ScaleDownPath = function (path, scale)
	{
		var i, p;
		if (!scale) scale = 1;
		i = path.length;
		while (i--)
		{
			p = path[i];
			p.X = p.X / scale;
			p.Y = p.Y / scale;
		}
	};

	ClipperLib.JS.ScaleDownPaths = function (paths, scale)
	{
		var i, j, p;
		if (!scale) scale = 1;
		i = paths.length;
		while (i--)
		{
			j = paths[i].length;
			while (j--)
			{
				p = paths[i][j];
				p.X = p.X / scale;
				p.Y = p.Y / scale;
			}
		}
	};

	ClipperLib.JS.ScaleUpPath = function (path, scale)
	{
		var i, p, round = Math.round;
		if (!scale) scale = 1;
		i = path.length;
		while (i--)
		{
			p = path[i];
			p.X = round(p.X * scale);
			p.Y = round(p.Y * scale);
		}
	};

	ClipperLib.JS.ScaleUpPaths = function (paths, scale)
	{
		var i, j, p, round = Math.round;
		if (!scale) scale = 1;
		i = paths.length;
		while (i--)
		{
			j = paths[i].length;
			while (j--)
			{
				p = paths[i][j];
				p.X = round(p.X * scale);
				p.Y = round(p.Y * scale);
			}
		}
	};

	/**
	* @constructor
	*/
	ClipperLib.ExPolygons = function ()
	{
		return [];
	}
	/**
	* @constructor
	*/
	ClipperLib.ExPolygon = function ()
	{
		this.outer = null;
		this.holes = null;
	};

	ClipperLib.JS.AddOuterPolyNodeToExPolygons = function (polynode, expolygons)
	{
		var ep = new ClipperLib.ExPolygon();
		ep.outer = polynode.Contour();
		var childs = polynode.Childs();
		var ilen = childs.length;
		ep.holes = new Array(ilen);
		var node, n, i, j, childs2, jlen;
		for (i = 0; i < ilen; i++)
		{
			node = childs[i];
			ep.holes[i] = node.Contour();
			//Add outer polygons contained by (nested within) holes ...
			for (j = 0, childs2 = node.Childs(), jlen = childs2.length; j < jlen; j++)
			{
				n = childs2[j];
				ClipperLib.JS.AddOuterPolyNodeToExPolygons(n, expolygons);
			}
		}
		expolygons.push(ep);
	};

	ClipperLib.JS.ExPolygonsToPaths = function (expolygons)
	{
		var a, i, alen, ilen;
		var paths = new ClipperLib.Paths();
		for (a = 0, alen = expolygons.length; a < alen; a++)
		{
			paths.push(expolygons[a].outer);
			for (i = 0, ilen = expolygons[a].holes.length; i < ilen; i++)
			{
				paths.push(expolygons[a].holes[i]);
			}
		}
		return paths;
	}
	ClipperLib.JS.PolyTreeToExPolygons = function (polytree)
	{
		var expolygons = new ClipperLib.ExPolygons();
		var node, i, childs, ilen;
		for (i = 0, childs = polytree.Childs(), ilen = childs.length; i < ilen; i++)
		{
			node = childs[i];
			ClipperLib.JS.AddOuterPolyNodeToExPolygons(node, expolygons);
		}
		return expolygons;
	};

})();

return (function wrapper(L){
 const SCALE=1e5; // 0.00001 degree vector arithmetic; full source map remains unchanged.
 function paths(multi,ox,oy){const out=[];for(const poly of multi||[])for(let i=0;i<poly.length;i++){const r=poly[i],p=[];for(const v of r){const q={X:Math.round(v[0]*SCALE)-ox,Y:Math.round(v[1]*SCALE)-oy};if(!p.length||q.X!==p[p.length-1].X||q.Y!==p[p.length-1].Y)p.push(q)}if(p.length>1&&p[0].X===p[p.length-1].X&&p[0].Y===p[p.length-1].Y)p.pop();if(p.length<3)continue;if(L.Clipper.Orientation(p)!==(i===0))p.reverse();out.push(p)}return out}
 function execute(op,a,b){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const multi of [a,b])for(const poly of multi||[])for(const v of poly[0]||[]){minX=Math.min(minX,v[0]);maxX=Math.max(maxX,v[0]);minY=Math.min(minY,v[1]);maxY=Math.max(maxY,v[1])}const ox=Number.isFinite(minX)?Math.round((minX+maxX)*SCALE/2):0,oy=Number.isFinite(minY)?Math.round((minY+maxY)*SCALE/2):0;const p=paths(a,ox,oy),q=paths(b,ox,oy);if(!p.length)return op===L.ClipType.ctUnion?(b||[]):[];if(!q.length&&op===L.ClipType.ctIntersection)return[];
 const c=new L.Clipper();c.StrictlySimple=false;c.PreserveCollinear=false;c.AddPaths(p,L.PolyType.ptSubject,true);if(q.length)c.AddPaths(q,L.PolyType.ptClip,true);const tree=new L.PolyTree();if(!c.Execute(op,tree,L.PolyFillType.pftNonZero,L.PolyFillType.pftNonZero))return[];
 const out=[];const ring=n=>{const original=n.Contour(),clean=L.Clipper.CleanPolygon(original,2.0),r=(clean.length>=3?clean:original).map(p=>[(p.X+ox)/SCALE,(p.Y+oy)/SCALE]);if(r.length)r.push(r[0].slice());return r};
 function walk(node){for(const child of node.m_Childs){const r=ring(child);if(!child.IsHoleNode()&&r.length>=4){out.push([r,...child.m_Childs.filter(n=>n.IsHoleNode()).map(ring).filter(r=>r.length>=4)])}walk(child)}}walk(tree);return out;
 }
 const boxes=new WeakMap();function bb(poly){let v=boxes.get(poly);if(v)return v;v=[Infinity,Infinity,-Infinity,-Infinity];for(const p of poly[0]||[]){v[0]=Math.min(v[0],p[0]);v[1]=Math.min(v[1],p[1]);v[2]=Math.max(v[2],p[0]);v[3]=Math.max(v[3],p[1])}boxes.set(poly,v);return v}
 const hit=(a,b)=>a[0]<=b[2]+1e-7&&a[2]>=b[0]-1e-7&&a[1]<=b[3]+1e-7&&a[3]>=b[1]-1e-7;
 function split(a,b){const rows=[...a.map(p=>({p,side:0,b:bb(p)})),...b.map(p=>({p,side:1,b:bb(p)}))].sort((x,y)=>x.b[0]-y.b[0]);const parent=rows.map((_,i)=>i);const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};let active=[];for(let i=0;i<rows.length;i++){const r=rows[i];active=active.filter(j=>rows[j].b[2]+1e-7>=r.b[0]);for(const j of active)if(hit(r.b,rows[j].b))parent[root(j)]=root(i);active.push(i)}const groups=new Map();for(let i=0;i<rows.length;i++){let k=root(i),g=groups.get(k);if(!g){g=[[],[]];groups.set(k,g)}g[rows[i].side].push(rows[i].p)}return groups.values()}
 function run(op,a,b){if(a.length+b.length<5)return execute(op,a,b);const out=[];for(const [p,q] of split(a,b)){if(!p.length){if(op===L.ClipType.ctUnion)out.push(...execute(op,q,[]));continue}if(!q.length&&op===L.ClipType.ctIntersection)continue;if(!q.length&&op===L.ClipType.ctDifference){out.push(...p);continue}out.push(...execute(op,p,q))}return out}
 return{union:(...args)=>run(L.ClipType.ctUnion,args.flat(),[]),difference:(a,b)=>run(L.ClipType.ctDifference,a,b),intersection:(a,b)=>run(L.ClipType.ctIntersection,a,b)}
})(module.exports);})();
;(function linearWar(){
 const rawControl=control,legacyTick=tick,legacyRender=renderInfo,legacySet=setTool,legacyClick=clickMap,legacyWorld=makeWorld,clip=vectorClip;
 let selectedWar=null,orderSettings={duration:20},pending=null,declareFrom=null,declareTargets=new Set(),selectedCompanies=new Set();
 const countriesOf=w=>[w.a,w.b],pair=(w,a,b)=>a&&b&&a!==b&&countriesOf(w).includes(a)&&countriesOf(w).includes(b);
 const day=()=>Math.floor(S.time/86400000), key=p=>p.map(x=>Math.round(x*1e5)).join(',');
 const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return ((h^(h>>>16))>>>0)/4294967296};
 const boxCache=new WeakMap();
 function bounds(r){let b=boxCache.get(r);if(b)return b;b=[Infinity,Infinity,-Infinity,-Infinity];for(const p of r){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}boxCache.set(r,b);return b}
 const overlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
 const rect=b=>[[[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]],[b[0],b[1]]]]];
 const union=(a,b)=>!a.length?b:!b.length?a:clip.union(a,b);
 const subtract=(a,b)=>!a.length||!b.length?a:clip.difference(a,b);
 function localPolys(polys,box,mask){const inside=[],partial=[];for(const r of polys){if(!r[0]?.length)continue;const b=bounds(r[0]);if(!overlap(b,box))continue;if(b[0]>=box[0]&&b[1]>=box[1]&&b[2]<=box[2]&&b[3]<=box[3])inside.push(r);else partial.push(r)}return partial.length?inside.concat(clip.intersection(partial,mask)):inside}
 function region(side,box){
  const mask=rect(box);let legalArea=[];
  for(const g of G.countries){if(S.base[g.id]===side)legalArea=union(legalArea,localPolys(g.polys,box,mask))}
  for(const o of S.claims){const p=localPolys(o.polys,box,mask);legalArea=o.owner===side?union(legalArea,p):subtract(legalArea,p)}
  let area=legalArea;
  for(const o of S.occ){const p=localPolys(o.polys,box,mask);if(!p.length)continue;if(o.owner===side)area=union(area,p);else if(!o.owner)area=union(subtract(area,p),clip.intersection(legalArea,p));else area=subtract(area,p)}
  return area;
 }
 const sampleCache=new WeakMap();function sample(line,t){let cache=sampleCache.get(line);if(!cache){const cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+dist(line[i-1],line[i]));cache={cum,total:cum[cum.length-1]};sampleCache.set(line,cache)}let d=clamp(t,0,1)*cache.total,lo=0,hi=cache.cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cache.cum[m]<d)lo=m;else hi=m}return line.length<2?line[0]:lerp(line[lo],line[hi],(d-cache.cum[lo])/(cache.cum[hi]-cache.cum[lo]||1))}
 function normal(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;return[-dy/d,dx/d]}

 function seedInitialForts(){
  if(S.initialFortsVersion===1)return;
  const owners=new Set(S.countries.map(c=>c.id)),sources=[...G.countries.map(g=>({owner:S.base[g.id],polys:g.polys})),...S.claims];
  if(!sources.some(o=>owners.has(o.owner)))return;
  S.initialFortsVersion=1;S.forts??=[];
  const added=[],byOwner=new Map();
  const add=(owner,kind,p,label,level)=>{
   if(!owners.has(owner)||!Array.isArray(p)||rawControl(p)!==owner||S.forts.some(f=>dist(f.p,p)<.12))return false;
   const f={id:'startfort'+uid(),owner,kind,level,p:p.slice(),name:label,build:1,integrity:1,lastBattle:0,scenarioInitial:true};S.forts.push(f);added.push(f);return true
  };
  // Initial cities are the sandbox's own city records, never a real fortification inventory.
  for(const c of S.cities||[]){const owner=rawControl(c.p);if(owner)add(owner,'city',c.p,c.name+' 방어 요새',1)}
  for(const o of sources){if(!owners.has(o.owner))continue;for(const poly of o.polys||[]){const ring=poly[0];if(!ring||ring.length<4)continue;const b=bounds(ring),size=Math.abs((b[2]-b[0])*(b[3]-b[1]));if(size<.012)continue;
   let row=byOwner.get(o.owner);if(!row)byOwner.set(o.owner,row=[]);row.push({ring,size});
  }}
  // Sparse, schematic game counters, with a small fixed cap per owner.
  for(const [owner,rows] of byOwner){
   rows.sort((a,b)=>b.size-a.size);const max=rows[0].size>120?3:rows[0].size>8?2:1;let n=0;
   for(const {ring} of rows.slice(0,2)){
    const step=Math.max(1,Math.floor((ring.length-1)/36));
    for(let i=0;i<ring.length-1&&n<max;i+=step){
     const a=ring[i],b=ring[i+1],d=dist(a,b);if(d<.00001)continue;const p=lerp(a,b,.5),v=normal(a,b);
     for(const sign of [1,-1]){
      const q=[p[0]+v[0]*sign*.025,p[1]+v[1]*sign*.025],r=[p[0]-v[0]*sign*.025,p[1]-v[1]*sign*.025];
      const other=rawControl(r);if(!other||other===owner||!owners.has(other)||rawControl(q)!==owner)continue;
      if(S.forts.some(f=>f.owner===owner&&f.kind==='border'&&dist(f.p,q)<.8))continue;
      if(add(owner,'border',q,'초기 국경 요새 '+(n+1),1)){n++;break}
     }
    }
    if(n>=max)break
   }
  }
  if(added.length)log('시나리오 초기 요새',added.length+'개 완공된 게임 시설 배치','시나리오')
 }
 window.atlasResolvePeace=(w)=>{gamePeaceCleanup(true,w);rebalanceGameNation(w.a);rebalanceGameNation(w.b);assignCompanies()};
 window.atlasResetInitialForts=function(){S.forts=(S.forts||[]).filter(f=>!f.scenarioInitial);delete S.initialFortsVersion;seedInitialForts()};

 function state(){
  S.forts??=[];seedInitialForts();S.wars??=[];S.warCells??={};S.companyGroups??=[];for(const g of S.companyGroups)if(!g.independent){g.independent=true;g.p=(g.anchor||g.p).slice();g.war=null;g.line=null;g.order=null;g.status='대기'}
  if(Object.keys(S.warCells).length){const grouped=new Map();for(const [k,v] of Object.entries(S.warCells)){const [x,y]=k.split(',').map(Number),d=.12;if(!grouped.has(v.owner))grouped.set(v.owner,[]);grouped.get(v.owner).push(rect([x*d,y*d,(x+1)*d,(y+1)*d])[0])}for(const [owner,polys] of grouped){let merged=[];try{for(let i=0;i<polys.length;i+=100)merged=union(merged,clip.union(...polys.slice(i,i+100).map(p=>[p])))}catch(e){merged=polys}S.occ.push({owner,polys:merged,warVector:true})}S.warCells={};log('기존 점령 상태 변환','이전 격자 저장을 벡터 영토로 이전','시스템')}
  for(const w of S.wars){w.lines??=null;w.orders??=[];if(w.orders.some(o=>!Array.isArray(o.goal)))w.orders=w.orders.filter(o=>Array.isArray(o.goal));w.stats??={front:0,changes:0};w.taken??={[w.a]:0,[w.b]:0};w.forces??={[w.a]:{inf:24,armor:8,arty:6},[w.b]:{inf:24,armor:8,arty:6}};if(w.companyVersion!==1){for(const f of Object.values(w.forces))for(const k of ['inf','armor','arty'])f[k]=Math.max(0,Math.round((f[k]||0)*3));w.companyVersion=1}for(const f of Object.values(w.forces))for(const [k] of forceTypes)f[k]??=0}
  migrateCompanyEntities();seedGameStandingArmy();const activeWars=new Set(S.wars.filter(w=>w.active).map(w=>w.id));gamePeaceCleanup();
  for(const w of S.wars)if(w.active&&w.lines?.length&&(w.autoCompanySignature!==autoSignature(w)||w.companyPlacementVersion!==5)){syncAutoCompanies(w);for(const side of [w.a,w.b])personnelSync(w,side);updateCompanyStrength(w)}
 }
 function seed(w){
  const polys=[];for(const g of G.countries)if(S.base[g.id]===w.a)polys.push(...g.polys);
  for(const o of [...S.claims,...S.occ])if(o.owner===w.a)polys.push(...o.polys);
  const lines=[],seen=new Set();
  for(const poly of polys)for(const ring of poly){
   if(ring.length<2)continue;let run=[],orientation=0;
   function flush(){if(run.length>=2){let line=orientation===1?run:run.slice().reverse(),length=line.slice(1).reduce((t,p,i)=>t+dist(p,line[i]),0);if(length>.025){const id='l'+uid();lines.push({id,p:line,origin:copy(line)})}}run=[];orientation=0}
   for(let i=0;i<ring.length;i++){
    let a=ring[i],b=ring[(i+1)%ring.length],len=dist(a,b);if(len<1e-7)continue;if(len>30){flush();continue}const n=Math.max(1,Math.ceil(len/.075)),v=normal(a,b);
    for(let j=0;j<n;j++){const p=lerp(a,b,j/n),q=lerp(a,b,(j+1)/n),m=lerp(p,q,.5);let side=0;
      for(const eps of [.0015,.006,.02]){const l=rawControl([m[0]+v[0]*eps,m[1]+v[1]*eps]),r=rawControl([m[0]-v[0]*eps,m[1]-v[1]*eps]);if(pair(w,l,r)){side=l===w.a?1:-1;break}}
      const k=[key(p),key(q)].sort().join('/');
      if(!side||seen.has(k)){flush();continue}seen.add(k);
      if(run.length&&((orientation!==side)||dist(run[run.length-1],p)>1e-5))flush();if(!run.length){run=[p];orientation=side}run.push(q);
    }
   }flush()
  }
  w.lines=lines;w.stats.front=lines.length;return lines;
 }

 // ATLAS 4.1: vector territory is authoritative; lines are derived topology.
 const lineLengthCache=new WeakMap();function lineLength(l){let n=lineLengthCache.get(l);if(n!==undefined)return n;n=0;for(let i=1;i<l.length;i++)n+=dist(l[i-1],l[i]);lineLengthCache.set(l,n);return n}
 function areaRing(r){let a=0;for(let i=1;i<r.length;i++)a+=r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1];return a/2}
 function lineBounds(lines,pad=.30){const b=[Infinity,Infinity,-Infinity,-Infinity];for(const l of lines)for(const p of l.p){b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}return b.every(Number.isFinite)?[b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad]:null}
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
 function contactLines(A,B){
  // Spatial index is only for edge lookup, never territory quantization.
  const binSize=.06,bins=new Map(),exact=new Set(),edges=[],edgeKeys=new Set(),tol=2e-6;const ek=(a,b)=>[a.map(x=>Math.round(x*1e7)).join(','),b.map(x=>Math.round(x*1e7)).join(',')].sort().join('/');
  function cells(a,b,fn){for(let x=Math.floor((Math.min(a[0],b[0])-tol)/binSize);x<=Math.floor((Math.max(a[0],b[0])+tol)/binSize);x++)for(let y=Math.floor((Math.min(a[1],b[1])-tol)/binSize);y<=Math.floor((Math.max(a[1],b[1])+tol)/binSize);y++)fn(x+','+y)}
  for(const poly of B)for(const ring of poly)for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if(dist(a,b)<tol)continue;const e={a,b};exact.add(ek(a,b));cells(a,b,k=>{if(!bins.has(k))bins.set(k,[]);bins.get(k).push(e)})}
  const junctions=new Map(),snap=1e-5;let nextNode=0;function nodeKey(p){const x=Math.floor(p[0]/snap),y=Math.floor(p[1]/snap);for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const n of junctions.get(i+':'+j)||[])if(dist(p,n.p)<=snap)return n.id;const k=x+':'+y,n={id:String(nextNode++),p};if(!junctions.has(k))junctions.set(k,[]);junctions.get(k).push(n);return n.id}
  const add=(a,b)=>{const ka=nodeKey(a),kb=nodeKey(b);if(ka===kb)return;const k=ka+'>'+kb;if(edgeKeys.has(k))return;edgeKeys.add(k);edges.push({a,b,ka,kb,used:false})};
  for(const poly of A)for(let ri=0;ri<poly.length;ri++){
   const ring=poly[ri],forward=(areaRing(ring)>0)===(ri===0);
   for(let i=1;i<ring.length;i++){
    let a=ring[i-1],b=ring[i];if(!forward)[a,b]=[b,a];
    const d=[b[0]-a[0],b[1]-a[1]],len=Math.hypot(...d);if(len<tol)continue;
    if(exact.has(ek(a,b))){add(a,b);continue}const hits=new Set(),ranges=[];cells(a,b,k=>{for(const e of bins.get(k)||[])hits.add(e)});
    for(const e of hits){
     const u=[e.a[0]-a[0],e.a[1]-a[1]],v=[e.b[0]-a[0],e.b[1]-a[1]];
     if(Math.abs(cross(d,u))/len>tol||Math.abs(cross(d,v))/len>tol)continue;
     const t=(u[0]*d[0]+u[1]*d[1])/(len*len),z=(v[0]*d[0]+v[1]*d[1])/(len*len),lo=Math.max(0,Math.min(t,z)),hi=Math.min(1,Math.max(t,z));
     if((hi-lo)*len>tol)ranges.push([lo,hi])
    }
    ranges.sort((a,b)=>a[0]-b[0]);const merged=[];for(const v of ranges){const last=merged[merged.length-1];if(last&&v[0]<=last[1]+tol/len)last[1]=Math.max(last[1],v[1]);else merged.push(v.slice())}
    for(const [lo,hi] of merged)add(lerp(a,b,lo),lerp(a,b,hi));
   }
  }
  const out=new Map(),incoming=new Map();for(const e of edges){if(!out.has(e.ka))out.set(e.ka,[]);out.get(e.ka).push(e);incoming.set(e.kb,(incoming.get(e.kb)||0)+1)}
  function trace(start){
   let e=start,raw=[e.a];let closed=false;
   while(e&&!e.used){e.used=true;raw.push(e.b);if(e.kb===start.ka){raw[raw.length-1]=raw[0].slice();closed=true;break}const choices=(out.get(e.kb)||[]).filter(x=>!x.used);if(!choices.length)break;
    if(choices.length===1)e=choices[0];else{const d=[e.b[0]-e.a[0],e.b[1]-e.a[1]];choices.sort((u,v)=>{const turn=x=>Math.atan2(cross(d,[x.b[0]-x.a[0],x.b[1]-x.a[1]]),d[0]*(x.b[0]-x.a[0])+d[1]*(x.b[1]-x.a[1]));return turn(v)-turn(u)});e=choices[0]}
   }
   if(raw.length<2||(!closed&&lineLength(raw)<.006)||closed&&Math.abs(areaRing(raw))<1e-7)return null;
   const boundary=raw.map(p=>p.slice());
   // Remove sub-meter/very small zigzags from the simulation curve; retain exact boundary for rendering.
   function simplify(list,eps){if(list.length<=2)return list;let best=0,idx=-1;for(let i=1;i<list.length-1;i++){const d=projection(list[i],list[0],list[list.length-1]).d;if(d>best){best=d;idx=i}}if(best<=eps||idx<0)return[list[0],list[list.length-1]];return simplify(list.slice(0,idx+1),eps).slice(0,-1).concat(simplify(list.slice(idx),eps))}
   let reduced;if(closed&&raw.length>4){let mid=Math.floor(raw.length/2);reduced=simplify(raw.slice(0,mid+1),.0007).slice(0,-1).concat(simplify(raw.slice(mid),.0007))}else reduced=simplify(raw,.0007);
   const p=[reduced[0]];for(let i=1;i<reduced.length;i++){const n=Math.max(1,Math.ceil(dist(reduced[i-1],reduced[i])/.075));for(let j=1;j<=n;j++)p.push(lerp(reduced[i-1],reduced[i],j/n))}
   if(closed)p[p.length-1]=p[0].slice();
   return{id:'l'+uid(),p,boundary,origin:copy(p),closed,pocket:closed?(areaRing(p)>0?'a':'b'):null}
  }
  const lines=[];for(const e of edges)if(!e.used&&(incoming.get(e.ka)||0)===0){const l=trace(e);if(l)lines.push(l)}
  for(const e of edges)if(!e.used){const l=trace(e);if(l)lines.push(l)}
  return lines
 }
 function projection(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1),0,1);return{t,d:Math.hypot(p[0]-(a[0]+x*t),p[1]-(a[1]+y*t))}}
 function remapOrders(w,oldLines,newLines){
  const result=[];
  for(const o of w.orders){const old=oldLines.find(l=>l.id===o.line);if(!old||!o.targets?.length)continue;
   const src=old.p.slice(o.first,o.last+1);if(src.length!==o.targets.length||src.length<2)continue;
   let fragments=0;const grid=new Map(),cell=.05,pad=.058;for(let j=1;j<src.length;j++){const a=src[j-1],b=src[j];for(let x=Math.floor((Math.min(a[0],b[0])-pad)/cell);x<=Math.floor((Math.max(a[0],b[0])+pad)/cell);x++)for(let y=Math.floor((Math.min(a[1],b[1])-pad)/cell);y<=Math.floor((Math.max(a[1],b[1])+pad)/cell);y++){const k=x+':'+y;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(j)}}
   for(const l of newLines){let run=[];
    const flush=()=>{if(run.length>=2){const first=run[0].i,last=run[run.length-1].i,targets=run.map(x=>x.target),remaining=targets.reduce((a,p,i)=>a+dist(p,l.p[first+i]),0)/targets.length,progress=clamp(1-remaining/Math.max(o.initial,.000001),0,1);result.push({...o,id:fragments++?uid():o.id,line:l.id,first,last,targets,remaining,progress,status:remaining<.001?'reached':'active'})}run=[]};
    for(let i=0;i<l.p.length;i++){const p=l.p[i];let best=null;for(const j of grid.get(Math.floor(p[0]/cell)+':'+Math.floor(p[1]/cell))||[]){const q=projection(p,src[j-1],src[j]);if(!best||q.d<best.d)best={...q,j}}
     if(!best||best.d>.055){flush();continue}
     run.push({i,target:lerp(o.targets[best.j-1],o.targets[best.j],best.t)})
    }flush()
   }
   if(!fragments&&o.status!=='reached')log('공세 구간 재편',name(o.side)+' · 기존 전선 소멸 또는 분리로 명령 종료','전쟁')
  }
  w.orders=result
 }
 function rebuild(w,oldLines,box,working){
  if(!box)return oldLines;
  const A=working?working[w.a]:region(w.a,box),B0=working?working[w.b]:region(w.b,box),B=working?B0:subtract(union(A,B0),A);
  const lines=contactLines(A,B);
  // Preserve exact order vertices along an unchanged boundary. Remap only if topology/geometry changed.
  function sameBoundary(old,newer){if(old.length!==newer.length)return false;const all= new Set(newer.flatMap(l=>l.p.map(p=>key(p))));const allOld=new Set(old.flatMap(l=>l.p.map(p=>key(p))));return all.size===allOld.size&&[...all].every(k=>allOld.has(k))}
  if(sameBoundary(oldLines,lines)){for(const l of oldLines){const match=lines.find(n=>key(n.p[0])===key(l.p[0]));if(match)l.boundary=match.boundary;l.closed=l.p.length>3&&dist(l.p[0],l.p[l.p.length-1])<1e-6;l.pocket=l.closed?(areaRing(l.p)>0?'a':'b'):null}return oldLines}
  // Keep component identity for unchanged geometry even if another component changed.
  const signature=l=>{const p=l.boundary||l.p;return (l.closed?'c':'o')+':'+p.length+':'+p.map(key).join(';')};
  const priorIds=new Map();for(const l of oldLines){const k=signature(l);if(!priorIds.has(k))priorIds.set(k,[]);priorIds.get(k).push(l.id)}
  for(const l of lines){const row=priorIds.get(signature(l));if(row?.length)l.id=row.shift()}
  remapOrders(w,oldLines,lines);
  return lines
 }
 function compactWar(w){
  // Coalesce consecutive vector edits from this war, preserving edit chronology.
  // Compact bounded suffixes instead of periodically replaying a large history.
  const end=S.occ.length;let i=end;while(i>0&&end-i<12&&S.occ[i-1].warId===w.id&&!S.occ[i-1].compactBlock)i--;
  if(end-i<12)return;
  const groups=new Map();try{
   for(const o of S.occ.slice(i)){for(const [owner,p] of groups)if(owner!==o.owner)groups.set(owner,subtract(p,o.polys));groups.set(o.owner,union(groups.get(o.owner)||[],o.polys))}
   S.occ=S.occ.slice(0,i).concat([...groups].filter(([_,p])=>p.length).map(([owner,polys])=>({owner,polys,warVector:true,warId:w.id,compactBlock:true})))
  }catch(e){w.geometryError=String(e.message||e)}
 }
 function reconcile(w,previous,box,working){
  const prior=w.topology||{open:0,pockets:0,total:0};
  try{w.lines=rebuild(w,previous,box,working)}catch(e){w.geometryError=String(e.message||e);return false}
  w.topologyVersion=2;const pockets=w.lines.filter(l=>l.closed),open=w.lines.length-pockets.length;
  w.topology={open,pockets:pockets.length,total:w.lines.length,a:pockets.filter(l=>l.pocket==='a').length,b:pockets.filter(l=>l.pocket==='b').length};
  if(w.topology.pockets>prior.pockets)log('포위망 형성',name(w.a)+' / '+name(w.b)+' · 고립 전선 '+w.topology.pockets+'개','전쟁');
  if(w.topology.pockets<prior.pockets)log('포위망 변화','포위망 연결 해제 또는 고립 지역 소멸','전쟁');
  if(prior.total&&w.topology.total<prior.total)log('전선 통합','분리된 접촉선이 연결되거나 소멸','전쟁');
  w.stats.front=w.lines.length;return true
 }

 function ensure(w){if(!w.lines)seed(w);if(w.topologyVersion!==2){const b=lineBounds(w.lines);if(b)reconcile(w,w.lines,b);else w.topologyVersion=2}return w.lines}
 function newWar(a,b){if(a===b||!country(a)||!country(b)||allied(a,b))return null;state();let existing=S.wars.find(w=>w.active&&pair(w,a,b));if(existing)return existing;snapshot();
  const targets={[a]:automaticArmyPreset(a,null,false),[b]:automaticArmyPreset(b,null,true)},reserveRatio={[a]:nationalReserveRatio(a),[b]:nationalReserveRatio(b)};const w={id:'w'+uid(),a,b,active:true,start:date(),days:0,mobilization:{phase:'assembly',day:0,targets,reserveRatio},power:{[a]:100,[b]:100},auto:{[a]:true,[b]:true},orders:[],taken:{[a]:0,[b]:0},forces:{[a]:mobilizedForces(targets[a],0),[b]:mobilizedForces(targets[b],0)},companyVersion:1,stats:{front:0,changes:0},lines:null};S.wars.push(w);for(const side of [a,b])atlasReserveBank(w,side);w.rosterLimited=true;seed(w);const initialBox=lineBounds(w.lines);if(initialBox)reconcile(w,w.lines,initialBox);selectedWar=w.id;gameCityState(w,true);rebalanceGameNation(a);rebalanceGameNation(b);syncAutoCompanies(w);for(const side of [a,b])personnelSync(w,side);updateCompanyStrength(w);assignCompanies();log('전쟁 준비',name(a)+' ↔ '+name(b)+' · 도착 기준 집결','전쟁');return w}

 function eligible(a,b){return !!b&&a!==b&&!!country(b)&&!allied(a,b)&&!S.wars.some(w=>w.active&&pair(w,a,b))}
 function declare(){state();if(!country(actor))return;speed=0;updateClock();declareFrom=actor;declareTargets=new Set();setTool('wardeclare');$('hint').textContent=name(declareFrom)+' → 지도에서 상대국 선택 (여러 국가 가능)';draw()}
 function declareList(){state();const a=actor,others=S.countries.filter(c=>eligible(a,c.id));if(!others.length){toast('선택 가능한 상대국 없음');return}
  modal('상대국 검색','<div class="field"><label>국가 이름 검색</label><input type="search" id="war-search" placeholder="예: 독일, 프랑스"></div><div class="field"><label>상대 국가</label><select id="war-target" size="7" style="height:auto">'+options(others,others[0].id)+'</select></div><small>지도에서 선택하는 방식도 사용할 수 있습니다.</small>',()=>{const w=newWar(a,$('war-target').value);if(!w){toast('선전포고 불가');return}selectTab('front');refresh();toast('전쟁 시작')});
  $('war-search').oninput=()=>{const q=$('war-search').value.trim().toLowerCase();$('war-target').innerHTML=options(others.filter(c=>c.name.toLowerCase().includes(q)),'')};}
 function finishDeclare(){if(!declareFrom||!declareTargets.size)return;const a=declareFrom,targets=[...declareTargets];setTool('select');actor=a;let count=0;for(const b of targets)if(newWar(a,b))count++;selectTab('front');refresh();toast(count+'개 국가와 전쟁 시작')}

 const forceTypes=[["inf","보병","기본 육상전"],["mot","차량화보병","차량 이동"],["mech","기계화보병","장갑차 이동"],["recon","정찰보병","경량 정찰"],["mountain","산악병","산악 전문"],["marine","해병","상륙 및 육상전"],["militia","민병대","후방 1·2차 방어"],["lt","경전차","경량 기갑"],["armor","중형전차","표준 기갑"],["ht","중전차","중량 기갑"],["assault","돌격포","기갑 지원"],["spg","자주포","별도 포격 지원"],["td","구축전차","대전차 지원"],["aa","대공지원대","대공 지원"],["at","대전차포","견인 대전차 지원"],["arty","야포","후방 포격 지원"]];
 const branchProfile={"inf":{"cap":120,"power":1,"mob":1,"loss":1,"armor":0,"fuel":0,"price":2,"steel":1,"upkeep":0.012,"front":true},"mot":{"cap":110,"power":1.04,"mob":1.6,"loss":0.86,"armor":0,"fuel":0.1,"price":4,"steel":2,"upkeep":0.023,"front":true},"mech":{"cap":100,"power":1.12,"mob":1.4,"loss":0.82,"armor":0,"fuel":0.12,"price":6,"steel":4,"upkeep":0.03,"front":true},"recon":{"cap":70,"power":0.65,"mob":1.3,"loss":0.9,"armor":0,"fuel":0.025,"price":2,"steel":1,"upkeep":0.012,"front":true},"mountain":{"cap":100,"power":1.02,"mob":0.95,"loss":0.86,"armor":0,"fuel":0,"price":3,"steel":1,"upkeep":0.017,"front":true},"marine":{"cap":110,"power":1.08,"mob":1,"loss":0.87,"armor":0,"fuel":0.015,"price":4,"steel":2,"upkeep":0.022,"front":true},"militia":{"cap":100,"power":0.55,"mob":0.8,"loss":1.25,"armor":0,"fuel":0,"price":1,"steel":0.5,"upkeep":0.007,"front":false},"lt":{"cap":55,"power":1.05,"mob":1.65,"loss":0.75,"armor":1,"fuel":0.13,"price":6,"steel":4,"upkeep":0.033,"front":true},"armor":{"cap":65,"power":1.15,"mob":1.25,"loss":0.7,"armor":1,"fuel":0.18,"price":8,"steel":5,"upkeep":0.04,"front":true},"ht":{"cap":75,"power":1.3,"mob":0.75,"loss":0.62,"armor":1,"fuel":0.27,"price":12,"steel":8,"upkeep":0.058,"front":true},"assault":{"cap":65,"power":0.85,"mob":1,"loss":0.72,"armor":1,"fuel":0.15,"price":7,"steel":5,"upkeep":0.036,"front":true},"spg":{"cap":65,"power":0.66,"mob":1.05,"loss":0.58,"armor":0,"fuel":0.14,"price":7,"steel":5,"upkeep":0.036,"front":false},"td":{"cap":60,"power":0.75,"mob":1.1,"loss":0.68,"armor":1,"fuel":0.15,"price":7,"steel":5,"upkeep":0.035,"front":true},"aa":{"cap":70,"power":0.32,"mob":0.95,"loss":0.57,"armor":0,"fuel":0.06,"price":4,"steel":2,"upkeep":0.022,"front":false},"at":{"cap":80,"power":0.45,"mob":0.85,"loss":0.65,"armor":0,"fuel":0.025,"price":4,"steel":2,"upkeep":0.021,"front":false},"arty":{"cap":95,"power":0.48,"mob":0.8,"loss":0.48,"armor":0,"fuel":0.06,"price":5,"steel":3,"upkeep":0.025,"front":false}};
 // Fictional class roles and balance values, shared by UI and worker.
 const branchRole={inf:'line',mot:'line',mech:'line',recon:'screen',mountain:'line',marine:'marine',militia:'guard',lt:'line',armor:'line',ht:'line',assault:'line',spg:'fire',td:'guard',aa:'guard',at:'guard',arty:'fire'};
 const roleTitle={line:'전선',screen:'정찰',marine:'해병',guard:'후방 방어',fire:'포격 지원',reserve:'예비 방어'};
 // Persistent fictional roster; no real military installation data is used.
 // Resolve obsolete game entities when a war or treaty changes ownership.
 let peaceCleanupStamp=null;
 function gamePeaceCleanup(force=false,ended=null){
  const stamp=S.wars.map(w=>w.id+':'+Number(w.active)).join('/')+'/'+S.claims.length+'/'+S.occ.length+'/'+JSON.stringify(S.base);
  if(!force&&peaceCleanupStamp?.world===S&&peaceCleanupStamp.stamp===stamp&&peaceCleanupStamp.claims===S.claims&&peaceCleanupStamp.occ===S.occ)return;
  peaceCleanupStamp={world:S,stamp,claims:S.claims,occ:S.occ};
  const active=S.wars.filter(w=>w.active),activeIds=new Set(active.map(w=>w.id)),homes=new Map();
  const own=(id,p)=>Array.isArray(p)&&legal(p)===id&&rawControl(p)===id;
  function home(id,p){
   if(!homes.has(id)){
    const list=[],add=q=>{if(own(id,q))list.push(q.slice())};
    for(const c of S.cities||[])add(c.p);
    const regions=[...G.countries.filter(g=>S.base[g.id]===id),...S.claims.filter(g=>g.owner===id)];
    for(const g of regions){add(g.center);for(const poly of g.polys||[]){const ring=poly[0];if(!ring?.length)continue;const b=bounds(ring),mid=[(b[0]+b[2])/2,(b[1]+b[3])/2];add(mid);
     const step=Math.max(1,Math.floor(ring.length/12));for(let j=0;j<ring.length;j+=step){add(lerp(ring[j],mid,.2));add(lerp(ring[j],mid,.6))}
    }}
    homes.set(id,list);
   }
   const list=homes.get(id);let best=null,d=Infinity;for(const q of list){const dd=dist(p,q);if(dd<d){d=dd;best=q}}return best?.slice()||null;
  }
  const combatAt=(id,p)=>{const controller=rawControl(p),owner=legal(p);return active.some(w=>countriesOf(w).includes(id)&&(pair(w,id,controller)||pair(w,id,owner)))};
  for(const g of S.companyGroups){
   if(g.eliminated||g.surrendered||g.active===0){g.order=null;g.unplaced=true;continue}
   const was=!!((g.autoWar&&!activeIds.has(g.autoWar))||(g.war&&!activeIds.has(g.war))||(ended&&(g.autoWar===ended.id||g.war===ended.id)));
   if(was)releaseGameCompany(g);
   if(own(g.owner,g.p))continue;
   if(combatAt(g.owner,g.p)&&!was)continue;
   if(g.order?.kind==='landing'&&active.some(w=>countriesOf(w).includes(g.owner))&&!was)continue;
   const p=own(g.owner,g.home)?g.home.slice():home(g.owner,g.p);
   if(!p){releaseGameCompany(g);g.active=0;g.eliminated=true;g.unplaced=true;g.demobilized=true;g.status='주둔 가능 영토 없음 · 편제 해산';continue}
   releaseGameCompany(g);g.p=p;g.unplaced=false;g.isolated=false;g.isolationDays=0;g.pocketLine=null;g.supplyConnected=undefined;g.status='휴전 후 국내 복귀';
  }
  if(ended||force)for(const id of [ended?.a,ended?.b].filter(Boolean)){if(S.standingStock?.[id]&&!home(id,[0,0]))S.standingStock[id]=emptyForce()}
  // Older scenario division markers obey the same peace rule.
  S.units=(S.units||[]).filter(u=>{if(own(u.owner,u.p)||combatAt(u.owner,u.p))return true;const p=home(u.owner,u.p);if(!p)return false;u.p=p;u.front=null;return true});
 }
 function gameSurrender(w,g){
  if(g.eliminated||g.surrendered)return 0;
  const n=Math.max(0,g.active||0),r=w.personnel?.[g.owner]?.[g.type];
  if(r){r.active=Math.max(0,r.active-n);r.captured=(r.captured||0)+n}
  g.active=0;g.eliminated=true;g.surrendered=true;g.unplaced=true;g.order=null;g.line=null;g.opContact=false;g.status='항복';g.transferPending=false;delete g.assemblyRoute;delete g.autoTarget;
  return n
 }
 function releaseGameCompany(g){
  g.autoWar=null;g.war=null;g.line=null;g.autoFollow=false;g.reserveHold=true;g.order=null;
  g.standing=true;delete g.atlasCoverageJob;if(!g.eliminated&&!g.surrendered)g.status='국내 주둔';delete g.transferPending;delete g.assemblyRoute;delete g.transferProgress;delete g.transferFrame;delete g.frontAnchor;delete g.autoTarget;delete g.assemblyCheck;delete g.routeAttempt;
 }
 // Off-map fictional standing roster is conserved separately from rendered markers.
 function takeStoredCompany(side,k,w){
  const stock=S.standingStock?.[side];if(!(stock?.[k]>0))return null;
  const places=S.standingPlaces?.[side]||[],n=stock[k];
  let home=places.length?places[n%places.length]:null;
  if(!home||legal(home)!==side||rawControl(home)!==side)home=places.find(p=>legal(p)===side&&rawControl(p)===side);
  if(!home)return null;
  stock[k]--;return takeGameCompany({id:'c'+uid(),owner:side,type:k,count:1,p:home.slice(),home:home.slice(),standing:true,independent:true,active:personnelSize[k]},w)
 }
 function takeGameCompany(g,w){
  g.autoWar=w.id;g.war=w.id;g.autoFollow=true;g.reserveHold=false;g.unplaced=false;
  g.transferPending=true;g.transferSince=S.time;delete g.atlasCoverageJob;delete g.queueVersion;g.status='집결 수송 대기';g.transferProgress=0;delete g.transferFrame;delete g.assemblyRoute;delete g.frontAnchor;delete g.assemblyCheck;delete g.routeAttempt;return g
 }
 function gameStance(w){
  w.stance??={};
  for(const side of [w.a,w.b]){
   const own=w.supplyStats?.[side],other=w.supplyStats?.[side===w.a?w.b:w.a];
   const ratio=(own?.total||0)/Math.max(1,other?.total||0);
   const previous=w.stance[side];
   w.stance[side]=own?.total>0&&own.average<(previous==='withdraw'?.52:.28)&&ratio<.8?'withdraw':'normal';
  }
 }
 function gameCityState(w,initial=false){
  w.cityOwnership??={};w.cityEvents??=[];
  for(const c of S.cities||[]){
   const now=rawControl(c.p),old=w.cityOwnership[c.id];
   if(now!==w.a&&now!==w.b&&old!==w.a&&old!==w.b)continue;
   w.cityOwnership[c.id]=now;
   if(initial||old==null||old===now||!now||!pair(w,old,now))continue;
   const event={id:c.id,name:c.name,from:old,to:now,day:S.time};w.cityEvents.unshift(event);
   if(w.cityEvents.length>30)w.cityEvents.pop();
   w.cityStores??={};for(const k of Object.keys(w.cityStores))if(k.startsWith(old+'/'+c.name+'/'))w.cityStores[k]=0;
   log('게임 도시 함락',c.name+' · '+name(old)+' → '+name(now),'전쟁');
  }
 }
 function gameCompanyRole(k,i){
  const kind=branchRole[k]||'line';
  if(kind==='guard')return {role:kind,layer:i%2+1};
  if(kind==='line'&&i%5===4)return {role:'reserve',layer:i%2+1};
  return {role:kind,layer:0}
 }
 function roleDaily(w){
  w.roleStats={};
  for(const side of [w.a,w.b])w.roleStats[side]={line:0,screen:0,marine:0,guard:0,fire:0,reserve:0,shots:0};
  for(const g of S.companyGroups){
   if(g.war!==w.id||g.transferPending||g.unplaced||g.eliminated||!(g.active>0))continue;
   const row=w.roleStats[g.owner];if(!row)continue;
   const role=g.role||branchRole[g.type]||'line';row[role]=(row[role]||0)+1;
   if(role==='fire'&&g.line&&g.frontAnchor&&(g.supply??1)>.15&&w.auto[g.owner]&&country(g.owner)?.mode!=='정지'){
    g.fireDay=S.time;row.shots++;g.status='포격 지원';
   }
  }
 }
 const personnelSize=Object.fromEntries(forceTypes.map(([k])=>[k,branchProfile[k].cap]));
 const AUTO_COMPANY_LIMIT=2000;
 function autoSignature(w){return [w.a,w.b].map(side=>forceTypes.map(([k])=>Math.max(0,Math.floor(Number(w.forces?.[side]?.[k])||0))).join(',')).join('/')}
 function migrateCompanyEntities(){
  if(S.companyEntityVersion===2)return;
  const groups=[];for(const g of S.companyGroups){const count=Math.max(0,Math.floor(g.count||1));for(let i=0;i<count;i++)groups.push({...g,id:i?uid():g.id,count:1,p:g.p.slice(),order:g.order?copy(g.order):null,active:Math.min(personnelSize[g.type]||0,g.active==null?(personnelSize[g.type]||0):Math.round(g.active/count))})}
  S.companyGroups=groups;S.companyEntityVersion=2
 }

 // Stable visual company placement: verify actual control, never infer ownership from line orientation.
 function companyTerritory(p,side){return rawControl(p)===side}
 function makeCompanyFrontIndex(lines){
  const size=.2,bins=new Map(),edges=[];for(const l of lines){const total=lineLength(l.p)||1;let offset=0;for(let i=1;i<l.p.length;i++){const a=l.p[i-1],b=l.p[i],length=dist(a,b),e={l,a,b,i,offset,length,total};offset+=length;edges.push(e);for(let x=Math.floor(Math.min(a[0],b[0])/size);x<=Math.floor(Math.max(a[0],b[0])/size);x++)for(let y=Math.floor(Math.min(a[1],b[1])/size);y<=Math.floor(Math.max(a[1],b[1])/size);y++){const k=x+','+y;let row=bins.get(k);if(!row)bins.set(k,row=[]);row.push(e)}}}
  return p=>{let best=null,bd=Infinity;const seen=new Set(),x=Math.floor(p[0]/size),y=Math.floor(p[1]/size);function check(e){if(seen.has(e))return;seen.add(e);const r=projection(p,e.a,e.b);if(r.d<bd){bd=r.d;best={l:e.l,p:lerp(e.a,e.b,r.t),n:normal(e.a,e.b),d:r.d,index:e.i-1+(r.t>=.5?1:0),fraction:clamp((e.offset+e.length*r.t)/e.total,0,1)}}}
   for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const e of bins.get(i+','+j)||[])check(e);
   if(!best||bd>size*.85)for(const e of edges)check(e);return best}
 }
 function friendlySlot(p,n,side,sign,lane,owns){
  // Try both normals, then shallower offsets. Only confirmed friendly points qualify.
  for(const d of [lane,lane*.65,lane*.32,.003])for(const s of [sign,-sign]){
   const q=[p[0]+n[0]*s*d,p[1]+n[1]*s*d];if(owns(q,side))return q
  }return null
 }
 function friendlySegment(a,b,side,owns){const steps=Math.max(2,Math.ceil(dist(a,b)/.008));for(let i=1;i<=steps;i++)if(!owns(lerp(a,b,i/steps),side))return false;return true}

 // Abstract game-board coverage jobs. Slots are bookkeeping subdivisions of the displayed geometry.
 function atlasCoverageJobs(w,lines,groups=S.companyGroups){
  if(!lines.length||w.mobilization?.phase==='assembly')return;
  const stats={};
  for(const side of [w.a,w.b]){
    if(!w.auto?.[side]||country(side)?.mode==='정지')continue;
    const available=lines.filter(l=>!l.closed||gamePocketSide(w,l)!==side);
    if(!available.length)continue;
    const lookup=makeCompanyFrontIndex(available),slots=new Map(),rows=[];
    for(const l of available){
      const count=Math.min(48,Math.max(1,Math.ceil(lineLength(l.p)/.32))),row=[];
      for(let i=0;i<count;i++){
        const slot={line:l.id,anchor:sample(l.p,(i+.5)/count).slice(),count:0,pending:0,enemy:0,pocket:!!l.closed};
        row.push(slot);rows.push(slot);
      }
      slots.set(l.id,row);
    }
    const slotAt=p=>{
      const hit=lookup(p);if(!hit)return null;const row=slots.get(hit.l.id);
      return row?{slot:row[Math.min(row.length-1,Math.floor(hit.fraction*row.length))],distance:hit.d}:null;
    };
    const candidates=[];
    for(const g of groups){
      if((g.war!==w.id&&g.autoWar!==w.id)||g.eliminated||g.surrendered||g.unplaced||g.transferPending||!(g.active>0))continue;
      const here=slotAt(g.p);if(!here||here.distance>.24)continue;
      if(g.owner!==side){here.slot.enemy+=gameReadiness(g)*(branchProfile[g.type]?.power||.3);continue}
      const slot=here.slot,role=g.role||branchRole[g.type]||'line';slot.count++;
      if(g.isolated||g.autoFollow===false||g.order||g.autoWar!==w.id){delete g.atlasCoverageJob;continue}
      if(g.atlasCoverageJob){
        const target=slotAt(g.atlasCoverageJob.anchor);
        if(target&&target.distance<.20){target.slot.pending++;continue}
        delete g.atlasCoverageJob;
      }
      if(gameReadiness(g)>=.25)candidates.push({g,slot,role});
    }
    const maxMoves=Math.min(64,Math.max(4,Math.ceil(candidates.length*.07))),used=new Set();
    let assigned=0;
    const deficit=s=>Math.max(0,1+Math.min(3,Math.ceil(s.enemy*.75))+(s.pocket?1:0)-s.count-s.pending);
    const targets=rows.slice().sort((a,b)=>deficit(b)-deficit(a)||b.enemy-a.enemy||Number(b.pocket)-Number(a.pocket));
    for(const target of targets){
      if(assigned>=maxMoves)break;
      if(!deficit(target))continue;
      let best=null,bestScore=Infinity;
      for(const item of candidates){
        if(used.has(item.g.id)||item.slot===target)continue;
        const src=item.slot,minimum=1+Math.min(2,Math.floor(src.enemy*.4));
        if(src.count-src.pending<=minimum)continue;
        const penalty=item.role==='reserve'?-0.1:item.role==='fire'?.20:0;
        const score=dist(item.g.p,target.anchor)+penalty+(src.pocket?.3:0);
        if(score<bestScore){bestScore=score;best=item}
      }
      if(!best)continue;
      best.g.atlasCoverageJob={anchor:target.anchor.slice(),line:target.line,created:S.time};
      target.pending++;best.slot.count--;used.add(best.g.id);assigned++;
    }
    stats[side]={slots:rows.length,empty:rows.filter(s=>s.count+s.pending===0).length,pending:rows.reduce((n,s)=>n+s.pending,0),assigned,threatened:rows.filter(s=>s.enemy>s.count+s.pending).length};
  }
  w.coverageStats=stats
}
// Game command lifecycle validation, without new target selection or combat weights.
 function atlasValidateAssignments(w,lines,groups=S.companyGroups){
  const ids=new Set(lines.map(l=>l.id));let stale=0;
  for(const g of groups){
   if(g.autoWar!==w.id&&g.war!==w.id)continue;
   if(g.eliminated||g.surrendered||g.order||g.autoFollow===false){delete g.atlasCoverageJob;if(g.eliminated||g.surrendered)g.line=null;continue}
   if(g.line&&!ids.has(g.line)){g.line=null;stale++}
  }
  return stale
 }
 function atlasCommandSummary(w,groups=S.companyGroups){
  const ids=new Set((w.lines||[]).map(l=>l.id)),out={};
  for(const side of [w.a,w.b])out[side]={total:0,manual:0,transport:0,waiting:0,assigned:0,job:0,isolated:0,invalid:0};
  for(const g of groups){
   if((g.autoWar!==w.id&&g.war!==w.id)||!out[g.owner]||g.eliminated||g.surrendered||!(g.active>0))continue;
   const r=out[g.owner];r.total++;
   if(g.isolated)r.isolated++;
   if(g.order||g.autoFollow===false)r.manual++;
   else if(g.transferPending)r.transport++;
   else if(g.unplaced||!ids.has(g.line)){r.waiting++;if(g.line&&!ids.has(g.line))r.invalid++}
   else r.assigned++;
   if(g.atlasCoverageJob&&!g.order&&g.autoFollow!==false)r.job++;
  }
  return out
 }
 function syncAutoCompanies(w,move=false){
  const lines=(w.lines||[]).filter(l=>l.p?.length>1);if(!w.active||!lines.length)return;
  // Each connected game boundary is a valid placement component, including closed loops.
  pocketUnits(w,lines);
  const byLine=new Map(lines.map(l=>[l.id,l])),componentIndexes=new Map(),componentPlans=new Map();
  const pools=new Map();for(const g of S.companyGroups)if(g.standing&&!g.autoWar&&!g.war&&!g.order&&!g.eliminated&&g.active>0){const key=g.owner+'/'+g.type;let row=pools.get(key);if(!row)pools.set(key,row=[]);row.push(g)}
  const existing=new Map();for(const g of S.companyGroups)if(g.autoWar===w.id){const key=g.owner+'/'+g.type;let row=existing.get(key);if(!row)existing.set(key,row=[]);row.push(g)}
  const removed=new Set(),created=[],nearest=makeCompanyFrontIndex(lines),cache=new Map(),owns=(p,side)=>{const k=p[0].toFixed(6)+','+p[1].toFixed(6);if(!cache.has(k))cache.set(k,rawControl(p));return cache.get(k)===side};
  for(const [side,sign] of [[w.a,1],[w.b,-1]])for(let kidx=0;kidx<forceTypes.length;kidx++){
   const k=forceTypes[kidx][0],requested=Math.max(0,Math.floor(Number(w.forces[side][k])||0)),count=Math.min(AUTO_COMPANY_LIMIT,requested);
   if(requested>count){w.forces[side][k]=count;log('중대 편제 한도','병과별 최대 '+AUTO_COMPANY_LIMIT+'개 중대 · '+name(side),'시스템')}
   const row=existing.get(side+'/'+k)||[];
   let plan=componentPlans.get(side);if(!plan){const deployment=lines.filter(l=>!l.closed||gamePocketSide(w,l)!==side),availableLines=deployment.length?deployment:lines;const lengths=availableLines.map(l=>Math.max(.00001,lineLength(l.p))),total=lengths.reduce((a,b)=>a+b,0),cum=[];let sum=0;for(const n of lengths)cum.push(sum+=n);const closedComponents=availableLines.filter(l=>l.closed&&gamePocketSide(w,l)!==side);plan={availableLines,lengths,total,cum,closedComponents};componentPlans.set(side,plan)}const {availableLines,lengths,total,cum,closedComponents}=plan;
   if(!componentIndexes.has(side))componentIndexes.set(side,makeCompanyFrontIndex(availableLines));
   const localIndex=componentIndexes.get(side);
   for(let i=count;i<row.length;i++){if(row[i].eliminated)removed.add(row[i].id);else releaseGameCompany(row[i])}
   for(let i=0;i<count;i++){
    let g=row[i];if(!g){const available=pools.get(side+'/'+k);while(available?.length){const candidate=available.pop();if(!candidate.autoWar){g=takeGameCompany(candidate,w);break}}if(!g&&w.rosterLimited){g=takeStoredCompany(side,k,w);if(g)created.push(g);else continue}}if(g?.eliminated&&!g.surrendered&&!g.isolated&&g.autoFollow!==false&&atlasReserveBank(w,side).available>=personnelSize[k]&&w.personnel?.[side]?.[k]?.active>0){
      // Reconstitute the game counter at a friendly rear roster point, never teleport it to the contact line.
      const homes=S.standingPlaces?.[side]||[],home=homes.length?homes[i%homes.length]:null;
      if(home&&rawControl(home)===side){
        g.eliminated=false;g.unplaced=true;g.active=0;g.p=home.slice();g.transferPending=true;
        g.transferProgress=0;delete g.queueVersion;g.status='후방 증원 대기';
        delete g.atlasCoverageJob;delete g.combatLossCarry;
      }
     }
     if(g&&(g.autoFollow===false||g.order||g.eliminated||g.active===0&&g.isolated))continue;
    const u=(i+.5)/Math.max(1,count),phase=sign===1?0:Math.PI,spread=u+.075*(Math.sin(u*Math.PI*4+phase)-Math.sin(phase))/(Math.PI*2),d=clamp(spread,0,1)*total;
    let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<d)lo=m+1;else hi=m}
    let l=availableLines[lo],t=clamp((d-(lo?cum[lo-1]:0))/lengths[lo],0,1);
    // The ordinal is only an initial layout hint, never a recurring command for an existing entity.
    const component=(!g||!g.frontAnchor)&&!g?.atlasCoverageJob&&i<closedComponents.length?closedComponents[(i+kidx)%closedComponents.length]:null;
    if(component){l=component;t=(.19+kidx*.37)%1}
    let p=sample(l.p,t),n=normal(sample(l.p,Math.max(0,t-.006)),sample(l.p,Math.min(1,t+.006)));
    const duty=gameCompanyRole(k,i),withdrawing=(g?.supply??1)<.25,baseLane=.021+(kidx%4)*.012+Math.floor(kidx/4)*.006+(i%3)*.003,lane=(duty.role==='fire'?baseLane+.055:duty.layer?baseLane+duty.layer*.045:baseLane)+(withdrawing?.035:0);
    // Existing formations keep their own local anchor. They do not re-sort along the entire front every day.
    if(g&&(!g.transferPending||g.frontAnchor)&&(!g.unplaced||g.deployAnchor)){
     const trapped=g.isolated&&byLine.get(g.pocketLine);
     if(trapped){const near=nearest(g.p);l=trapped;if(near?.l.id===trapped.id){p=near.p;n=near.n}else{p=sample(l.p,.5);n=normal(sample(l.p,.49),sample(l.p,.51))}}
     else if(!component){const near=localIndex(g.atlasCoverageJob?.anchor||g.deployAnchor||g.frontAnchor||g.p);if(near){l=near.l;p=near.p;n=near.n}}
    }
    let target=friendlySlot(p,n,side,sign,lane,owns);
    // Deadband for numerical jitter; keep the same valid display destination when geometry barely changes.
    if(g?.autoTarget&&target&&g.line===l.id&&!g.deployAnchor&&!g.atlasCoverageJob&&dist(g.autoTarget,target)<.008&&owns(g.autoTarget,side))target=g.autoTarget.slice();
    if(!target&&g&&owns(g.p,side))target=g.p.slice();
    if(!g){g={id:'c'+uid(),owner:side,type:k,count:1,p:(target||p).slice(),independent:true,autoWar:w.id,autoFollow:true,war:w.id,line:l.id,order:null,status:'자동 전선 배치',active:personnelSize[k],unplaced:!target};created.push(g)}
    g.role=duty.role;g.defenseLayer=duty.layer;g.war=w.id;g.frontAnchor=p.slice();g.autoTarget=g.transferPending&&g.assemblyRoute?.length?g.assemblyRoute[g.assemblyRoute.length-1]:target;g.corrected=false;delete g.deployAnchor;
    if(!target){g.unplaced=!g.transferPending;g.line=null;g.status='배치 대기';continue}
    if(g.transferPending)g.unplaced=false;
    g.line=l.id;
    if(g.isolated&&owns(g.p,side)){g.line=g.pocketLine||l.id;g.status='포위 상태';continue}
    if(g.transferPending){g.status='집결 수송 중';continue}
    if(g.isolated&&!owns(g.p,side)){g.status='포위 상태 · 위치 확인';continue}if(g.unplaced||!owns(g.p,side)){g.p=target.slice();g.unplaced=false;g.corrected=true;g.status='아군 영역 재배치';continue}
    if(!move||country(side)?.mode==='정지')continue;
    if(!g.isolated&&gameReadiness(g)<.25){g.status='재편성 · 병력 보충 대기';continue}
    const delta=dist(g.p,target);
    if(delta<.004){if(g.atlasCoverageJob)delete g.atlasCoverageJob;g.status=duty.layer?duty.layer+'차 방어선 유지':duty.role==='fire'?(g.fireDay===S.time?'포격 지원':'포격 지원 대기'):roleTitle[duty.role]+' 대기';continue}
    const step=.042*branchProfile[k].mob,q=delta<=step?target:lerp(g.p,target,step/delta);
    if(friendlySegment(g.p,q,side,owns)){g.p=q.slice();g.status=g.atlasCoverageJob?'게임 배치 구간 이동':withdrawing?'전략적 후퇴':roleTitle[duty.role]+' 위치 이동'}else g.status='전선 대기';
   }
  }
  if(removed.size)S.companyGroups=S.companyGroups.filter(g=>!removed.has(g.id));if(created.length)S.companyGroups.push(...created);
  w.autoCompanySignature=autoSignature(w);w.companyPlacementVersion=5
 }

 function updateCompanyStrength(w){
  const grouped=new Map();for(const g of S.companyGroups)if(g.autoWar===w.id||(!g.autoWar&&g.war===w.id)){const key=g.owner+'/'+g.type;let a=grouped.get(key);if(!a)grouped.set(key,a=[]);a.push(g)}
  for(const side of [w.a,w.b])for(const [k] of forceTypes){
   const a=grouped.get(side+'/'+k)||[],r=w.personnel?.[side]?.[k],cap=personnelSize[k];if(!r||!a.length)continue;
   for(const g of a)g.active=g.eliminated||g.surrendered?0:clamp(Math.round(g.active??cap),0,cap);
   const target=Math.min(r.active,a.length*cap),current=a.reduce((n,g)=>n+g.active,0),delta=target-current;
   if(delta!==0){const weights=a.map(g=>delta<0?g.active:g.isolated||g.eliminated||g.surrendered||g.supplyConnected===false?0:cap-g.active),total=weights.reduce((n,v)=>n+v,0);let cumulative=0,done=0;
    for(let i=0;i<a.length;i++){cumulative+=weights[i];const n=Math.floor(Math.min(Math.abs(delta),total)*cumulative/Math.max(1,total))-done;done+=n;a[i].active+=Math.sign(delta)*n}
   }
  }
 }
 // National manpower pool is shared by all of a country's wars.
function atlasReserveBank(w,side){
 S.nationalReserves??={};
 let bank=S.nationalReserves[side];
 if(bank&&Number.isFinite(bank.available))return bank;
 const f=armyPreset(nationalArmyCount(side));
 const active=forceTypes.reduce((n,[k])=>n+(f[k]||0)*personnelSize[k],0);
 const ratio=clamp(Number(w.mobilization?.reserveRatio?.[side])||2,1,6);
 const initial=Math.round(active*ratio);
 return S.nationalReserves[side]={initial,available:initial,replaced:0}
}
function personnelSync(w,side){
  w.personnel??={};const rows=w.personnel[side]??={},f=forcesTotal(w,side);
  for(const [k] of forceTypes){const cap=Math.max(0,Math.round((f[k]||0)*personnelSize[k]));let r=rows[k];
   if(!r){rows[k]={cap,active:cap,reserve:0,lost:0,replaced:0,dailyLost:0,dailyReplaced:0,carry:0};continue}
   if(cap!==r.cap){r.active=cap>r.cap?Math.min(cap,r.active+cap-r.cap):Math.round(r.active*cap/Math.max(1,r.cap));r.cap=cap}
  }return rows
 }

 // Sandbox mobilization calendar. These are fictional game allocations, not military statistics.
 const mobilizationCurve=[0,.24,.50,.76,1];
 function mobilizedForces(target,day){return {...target}}
 // The assembly route is part of the fictional sandbox state, not a second visual network.
 function updateRoadAssembly(w){
  for(const g of S.companyGroups){
   if(g.autoWar!==w.id)continue;
   delete g.transferFrame;delete g.assemblyRoute;delete g.routeAttempt;
   if(!g.transferPending||g.eliminated||g.surrendered||g.order||g.autoFollow===false||!g.autoTarget||g.isolated)continue;
   if(rawControl(g.autoTarget)!==g.owner){g.status='게임 배치 대기';continue}
   // Non-geographic game queue: no public road graph or real travel-time inference.
   if(g.queueVersion!==1){g.queueVersion=1;g.transferProgress=0;let h=2166136261;for(const c of g.id)h=Math.imul(h^c.charCodeAt(0),16777619);g.queueWork=2+((h>>>0)%193)/24}
   const from=clamp(g.transferProgress||0,0,1),step=1/g.queueWork,to=Math.min(1,from+step);
   const end=to>=1?Math.min(1,Math.max(1/24,Math.ceil((1-from)/step*24)/24)):1;
   g.transferFrame={day:S.time,from,to,end,abstract:true};g.transferProgress=to;
   g.status=to>=1?'게임 집결 완료':'게임 수송 대기열';
   if(to>=1){g.p=g.autoTarget.slice();g.transferPending=false;g.unplaced=false;delete g.abstractArrival}
  }
 }
 // Game roster validation: uncreated slots cannot be counted as waiting objects.
 function gameAssemblyStatus(w,groups){
  const assigned={[w.a]:0,[w.b]:0},got={[w.a]:0,[w.b]:0},waiting={[w.a]:0,[w.b]:0},shortfall={[w.a]:0,[w.b]:0},lineIds=new Set((w.lines||[]).map(l=>l.id));
  for(const g of groups){
   if(g.autoWar!==w.id||!(g.owner in assigned)||g.eliminated||g.surrendered||!(g.active>0))continue;
   assigned[g.owner]++;
   if(!g.transferPending&&!g.unplaced&&lineIds.has(g.line))got[g.owner]++;else waiting[g.owner]++;
  }
  for(const side of [w.a,w.b])shortfall[side]=Math.max(0,totalForce(w.mobilization.targets[side])-assigned[side]);
  return {assigned,got,waiting,shortfall,complete:got[w.a]+got[w.b]>0&&waiting[w.a]+waiting[w.b]===0}
 }
 function mobilizationDay(w,lines){
  const m=w.mobilization;if(!m||m.phase!=='assembly')return false;
  delete m.duration;
  if(!lines.length){w.stats={front:0,changes:0,losses:0};return true}
  m.day++;
  for(const side of [w.a,w.b])w.forces[side]={...m.targets[side]};
  syncAutoCompanies(w,false);updateRoadAssembly(w);supplyTick(w);
  for(const side of [w.a,w.b]){const rows=personnelSync(w,side);for(const r of Object.values(rows)){atlasReserveBank(w,side);r.reserve=0;r.dailyLost=0;r.dailyReplaced=0}}
  updateCompanyStrength(w);
  const status=gameAssemblyStatus(w,S.companyGroups);m.rosterStatus=status;
  const complete=status.complete;
  w.stats={front:lines.length,changes:0,losses:0};
  if(complete){m.phase='combat';log('집결 완료',name(w.a)+' / '+name(w.b)+' · 실제 배속 중대 도착'+(status.shortfall[w.a]+status.shortfall[w.b]?' · 미생성 편제 별도 집계':''),'전쟁')}
  return true
 }

 // Only companies in opposed front sectors take daily battle casualties.
function atlasBattleCasualties(w,lines,daily){
 const byLine=daily?.index||new Map();
 if(!daily){
 for(const g of S.companyGroups){
  if(g.war!==w.id||!g.line||g.unplaced||g.transferPending||g.eliminated||g.surrendered||!(g.active>0))continue;
  if(!byLine.has(g.line))byLine.set(g.line,[]);
  byLine.get(g.line).push(g);
 }}
 for(const l of lines){
  const roster=byLine.get(l.id);if(!roster?.length)continue;
  const model=daily?.models.get(l.id)||sectorModel(w,l,byLine);
  for(const g of roster){
   const r=w.personnel?.[g.owner]?.[g.type],idx=model.members.get(g);if(!r||idx==null||g.eliminated||g.surrendered||!(g.active>0))continue;
   const v=model.values[idx],A=g.owner===w.a,mine=A?v.a+v.guardA:v.b+v.guardB,enemy=A?v.b+v.guardB:v.a+v.guardA;
   if(enemy<.012||mine+enemy<.035)continue;
   const attacking=model.decisions[idx].sign===(A?1:-1);
   const role=g.role||branchRole[g.type]||'line',t=v.terrain||{};
   const exposure=role==='fire'?.23:role==='reserve'?.42:role==='guard'?.58:role==='screen'?.8:1;
   let rate=(.0011+.0019*clamp(enemy/Math.max(.08,mine),.18,3.2))*(attacking?1.22:.84)*exposure*(branchProfile[g.type]?.loss||1);
   if(!attacking){if(t.river)rate*=.78;if(t.mountain)rate*=.73;if(t.city)rate*=.69;if(t.fort?.owner===g.owner)rate*=.70}
   if(g.isolated)rate*=1.3;
   const hostileFire=g.owner===w.a?v.fireB:v.fireA;
   rate*=1+Math.min(.5,Math.max(0,hostileFire)*.12);
   rate*=clamp(1.15-(g.supply??1)*.15,1,1.2);
   const expected=clamp(rate,0,.022)*g.active+(g.combatLossCarry||0);
   const loss=Math.min(g.active,r.active,Math.floor(expected));
   g.combatLossCarry=expected-Math.floor(expected);
   if(!loss)continue;
   g.active-=loss;r.active-=loss;r.lost+=loss;r.dailyLost=(r.dailyLost||0)+loss;
   if(!g.active){g.eliminated=true;g.unplaced=true;g.line=null;g.order=null;g.transferPending=false;g.status='전투 불능'}
   else if(loss>=2)g.status='전투 손실 '+loss+'명';
  }
 }
}
function personnelDay(w,lines,daily){
 for(const side of [w.a,w.b]){
  const rows=personnelSync(w,side),bank=atlasReserveBank(w,side);
  for(const [k] of forceTypes){
   const r=rows[k];r.dailyLost=0;r.dailyReplaced=0;
   const arrivals=Math.min(bank.available,Math.max(0,r.cap-r.active),Math.floor(r.cap*.0045));
   if(!arrivals)continue;
   bank.available-=arrivals;bank.replaced+=arrivals;
   r.active+=arrivals;r.replaced+=arrivals;r.dailyReplaced=arrivals;
  }
 }
 atlasBattleCasualties(w,lines,daily)
}
function effectiveForce(w,side,f){const rows=w.personnel?.[side];if(!rows)return f;const r={};for(const [k] of forceTypes){const p=rows[k];r[k]=(f[k]||0)*(p?.cap?p.active/p.cap:0)}return r}

 const totalForce=f=>f?forceTypes.reduce((n,[k])=>n+(f[k]||0),0):0,emptyForce=()=>Object.fromEntries(forceTypes.map(([k])=>[k,0]));
 function forcesTotal(w,side){const f={...emptyForce(),...w.forces[side]};for(const g of S.companyGroups)if(g.owner===side&&g.war===w.id&&w.active&&!g.autoWar&&!g.eliminated)f[g.type]+=g.count;return f}
 function closestFront(owner,p,preferred){let best=null;for(const w of S.wars){if(!w.active||!countriesOf(w).includes(owner)||(preferred&&w.id!==preferred))continue;for(const l of w.lines||[]){const b=bounds(l.p);const dd=Math.hypot(Math.max(b[0]-p[0],0,p[0]-b[2]),Math.max(b[1]-p[1],0,p[1]-b[3]));if(best&&dd>best.d)continue;for(let i=1;i<l.p.length;i++){const a=l.p[i-1],b=l.p[i],pr=projection(p,a,b);if(!best||pr.d<best.d)best={w,l,d:pr.d,p:lerp(a,b,pr.t)}}}}return best}

 function assignGroup(g){if(g.eliminated||g.surrendered){g.line=null;return}if(g.reserveHold){g.war=null;g.line=null;return}if(g.autoWar&&g.autoFollow!==false&&!g.order){const w=S.wars.find(w=>w.id===g.autoWar&&w.active);if(w){g.war=w.id;if(g.line&&!w.lines?.some(l=>l.id===g.line))g.line=null;return}}g.war=g.autoWar||null;g.line=null;const n=closestFront(g.owner,g.p,g.autoWar||null);if(n&&n.d<.15){g.war=n.w.id;g.line=n.l.id}}
 function assignCompanies(){for(const g of S.companyGroups)assignGroup(g)}
 function moveCompanies(){for(const g of S.companyGroups){g.opContact=false;g.opFrom=null;if(g.eliminated||g.surrendered){g.order=null;continue}const o=g.order;if(!o||!o.points?.length)continue;if(o.kind==='landing'&&g.type!=='marine'){g.order=null;g.status='해병 전용 명령';continue}if(o.kind==='landing'&&!o.embarked){o.embarked=true;g.status='상륙 수송 준비';continue}if(o.kind==='operation'&&['guard','fire','reserve'].includes(g.role||branchRole[g.type])){g.order=null;g.status='지원·방어 병과: 이동 또는 배치 명령 사용';continue}if(o.kind==='move'){
 const to=o.destination||o.points[o.points.length-1];o.destination=to.slice();
 if(!gameDomesticPoint(g.owner,g.p)||!gameDomesticPoint(g.owner,to)){g.status='국내 이동만 가능';continue}
 o.abstractProgress=(o.abstractProgress||0)+.25;
 if(o.abstractProgress>=1){g.p=to.slice();g.corrected=true;g.order=null;g.status='게임 이동 완료'}else g.status='게임 이동 대기열';continue
 }const target=o.points[o.index||0];if(!target){g.order=null;g.status='대기';continue}const d=dist(g.p,target),step=.04*(branchProfile[g.type]?.mob||1)*(o.transport?1.5:1),q=d<=step?target.slice():lerp(g.p,target,step/d);const ok=[.25,.5,.75,1].every(t=>{const c=rawControl(lerp(g.p,q,t));return o.kind==='move'?gameDomesticPoint(g.owner,lerp(g.p,q,t)):c===g.owner||allied(g.owner,c)||g.type==='marine'&&o.kind==='landing'&&!c||(o.kind==='operation'||o.kind==='landing')&&S.wars.some(w=>w.active&&w.mobilization?.phase!=='assembly'&&pair(w,g.owner,c))});if(!ok){if(o.kind==='move')o.transportChecked=false;g.status=o.transport?'도로 연결 대기':'경계 대기';continue}g.opFrom=g.p.slice();g.p=q;if(o.kind==='landing'&&!rawControl(q))o.atSea=true;g.opContact=(o.kind==='operation'||o.kind==='landing'&&o.atSea)&&!!rawControl(q);g.status=o.kind==='landing'?(rawControl(q)?(o.atSea?'상륙 완료 · 육상전':'승선 이동'):'해상 수송 중'):o.kind==='operation'?'작전 중':o.kind==='line'?'선형 배치 중':'이동 중';if(d<=step){o.index=(o.index||0)+1;if(o.index>=o.points.length){g.order=null;g.status=o.kind==='line'?'선형 배치 완료':o.kind==='landing'?(o.atSea?'상륙 완료':'해상 구간 없음'):'목표 도달'}}}}
 function resolveCompanyOperations(){const groups=new Map();for(const g of S.companyGroups){if(!g.opContact||!branchProfile[g.type]?.front||g.active===0)continue;const enemy=rawControl(g.p);if(!enemy||enemy===g.owner)continue;const w=S.wars.find(w=>w.active&&pair(w,g.owner,enemy));if(!w||w.mobilization?.phase==='assembly')continue;const k=w.id+'/'+g.owner;let group=groups.get(k);if(!group){group={w,owner:g.owner,enemy,polys:[],positions:[]};groups.set(k,group)}const from=g.opFrom||g.p,r=.018,depth=.012,ring=atlasBrushRing(from,g.p,r,depth);if(ring.length<4)continue;group.polys.push([ring]);group.positions.push(from,g.p);(group.strokes??=[]).push({brush:true,war:w.id,id:g.id,owner:g.owner,from,to:g.p.slice(),r,depth})}
 for(const v of groups.values()){try{const box=lineBounds([{p:v.positions}],.03),enemy=region(v.enemy,box),area=clip.intersection(clip.union(v.polys),enemy);if(!area.length)continue;const old=ensure(v.w),oldOccCount=S.occ.length;S.occ.push({owner:v.owner,polys:area,warVector:true,warId:v.w.id});const allBox=lineBounds([...old,{p:v.positions}],.25);if(!reconcile(v.w,old,allBox)){S.occ.length=oldOccCount;continue}S.battles.unshift({id:uid(),date:date(),front:v.w.id,name:name(v.owner)+' · 독립 중대 작전',terrain:'샌드박스 지역 변화',won:true,loss:0,p:v.positions[0]});if(S.battles.length>300)S.battles.pop()}catch(e){v.w.geometryError=String(e.message||e)}}}



 const armyLevels=[['micro','소국',18],['small','중소국',45],['regional','지역 강국',120],['major','강대국',280],['great','대국',650]];
 function armyPreset(level){
  const n=typeof level==='number'?clamp(Math.round(level),0,3600):armyLevels.find(x=>x[0]===level)?.[2]||120,weights={inf:.42,mot:.09,mech:.065,recon:.045,mountain:.04,marine:.025,militia:.035,lt:.045,armor:.075,ht:.015,assault:.025,spg:.025,td:.02,aa:.025,at:.035,arty:.065};
  const out=emptyForce(),sum=Object.values(weights).reduce((a,b)=>a+b,0),parts=forceTypes.map(([k])=>({k,v:n*weights[k]/sum}));let rest=n;
  for(const p of parts){out[p.k]=Math.floor(p.v);rest-=out[p.k]}parts.sort((a,b)=>(b.v%1)-(a.v%1));for(let i=0;i<rest;i++)out[parts[i].k]++;return out
 }

 // Seed small, fictional peacetime formations once per scenario country.
 function seedGameStandingArmy(){
  S.standingSeeded??={};S.standingStock??={};S.standingPlaces??={};S.standingStockVersion??={};
  const todo=S.countries.filter(c=>!S.standingSeeded[c.id]||S.standingStockVersion[c.id]!==atlasArmyVersion());if(!todo.length)return;
  const cities=new Map();for(const c of S.cities||[]){const owner=rawControl(c.p);if(!owner)continue;let row=cities.get(owner);if(!row)cities.set(owner,row=[]);row.push(c.p)}
  const migrated=[];for(const c of todo){
   const id=c.id,places=[],seen=new Set();
   function add(p,kind){if(!Array.isArray(p)||rawControl(p)!==id)return;const key=p.map(x=>x.toFixed(3)).join(',');if(seen.has(key))return;seen.add(key);places.push({p:p.slice(),kind})}
   for(const p of cities.get(id)||[])add(p,'도시 주둔');
   const regions=G.countries.filter(g=>S.base[g.id]===id);
   for(const g of regions){if(g.center)add(g.center,'가상 기지');const poly=g.polys?.[0]?.[0];if(poly?.length&&g.center)for(let j=0;j<6;j++){const p=poly[Math.floor(j*(poly.length-1)/6)];add(lerp(p,g.center,.28),'국경 지역 주둔')}}
   for(const claim of S.claims.filter(o=>o.owner===id)){const ring=claim.polys?.[0]?.[0];if(!ring?.length)continue;const b=bounds(ring),mid=[(b[0]+b[2])/2,(b[1]+b[3])/2];add(mid,'가상 기지');for(let j=0;j<4;j++)add(lerp(ring[Math.floor(j*(ring.length-1)/4)],mid,.3),'국경 지역 주둔')}
   if(!places.length){S.standingSeeded[id]=1;S.standingStockVersion[id]=atlasArmyVersion();S.standingStock[id]=emptyForce();continue}
   S.standingPlaces[id]=places.map(v=>v.p);const wasSeeded=!!S.standingSeeded[id];
   const existing=S.companyGroups.filter(g=>g.owner===id&&!g.eliminated).length;
   const n=wasSeeded?0:Math.max(0,clamp(Math.round(Math.sqrt(nationalArmyCount(id))*1.5),8,72)-existing),counts=armyPreset(n);let seq=0;
   for(const [k] of forceTypes)for(let j=0;j<counts[k];j++){
    const place=places[seq%places.length],idx=seq++,angle=idx*2.399963,offset=.006*(1+Math.floor(idx/places.length)),q=[place.p[0]+Math.cos(angle)*offset,place.p[1]+Math.sin(angle)*offset],p=rawControl(q)===id?q:place.p.slice();
    S.companyGroups.push({id:'s'+id+'-'+idx,owner:id,type:k,count:1,p,home:place.p.slice(),station:place.kind,independent:true,standing:true,active:personnelSize[k],war:null,line:null,order:null,reserveHold:true,status:place.kind});
   }
   const nominal=armyPreset(nationalArmyCount(id)),accounted=emptyForce();
   for(const g of S.companyGroups)if(g.owner===id&&accounted[g.type]!==undefined)accounted[g.type]+=g.count||1;
   S.standingStock[id]=Object.fromEntries(forceTypes.map(([k])=>[k,Math.max(nominal[k]-accounted[k],0)]));
   S.standingSeeded[id]=1;S.standingStockVersion[id]=atlasArmyVersion();if(wasSeeded)migrated.push(id);
  }
  // Active deployed formations are preserved on upgrade; the player may explicitly reapply the national preset.
 }
 function rebalanceGameNation(id,repair=false){
  const wars=S.wars.filter(w=>w.active&&pair(w,id,w.a===id?w.b:w.a));
  if(!wars.length)return;
  const pool={...emptyForce(),...S.standingStock?.[id]};for(const g of S.companyGroups)if(g.owner===id&&!g.eliminated&&g.active>0&&(g.standing||g.autoWar))pool[g.type]++;
  for(const w of wars)w.rosterLimited=true;
  for(const [k] of forceTypes){
   const fraction=wars.some(w=>w.b===id)?1:.82,deploy=Math.round(pool[k]*fraction),each=Math.floor(deploy/wars.length),rem=deploy%wars.length;
   for(let i=0;i<wars.length;i++){const w=wars[i],prior=(w.mobilization?.phase==='assembly'?w.mobilization.targets[id]:w.forces[id])[k]||0,n=repair?Math.max(prior,each+(i<rem?1:0)):each+(i<rem?1:0);
    if(w.mobilization?.phase==='assembly'){w.mobilization.targets[id][k]=n;w.forces[id][k]=mobilizedForces(w.mobilization.targets[id],w.mobilization.day)[k]}
    else w.forces[id][k]=n;
   }
  }
  // Release over-allocation before filling the new assignments.
  for(const w of wars)for(const [k] of forceTypes){const row=S.companyGroups.filter(g=>g.autoWar===w.id&&g.owner===id&&g.type===k),n=w.forces[id][k]||0;for(let i=n;i<row.length;i++)if(!row[i].eliminated)releaseGameCompany(row[i])}
  for(const w of wars){syncAutoCompanies(w,false);for(const side of [w.a,w.b])personnelSync(w,side)}
 }
 // Published conventional-power order (GFP 2026). These are rankings, not actual unit inventories.
 const atlasModernRank=Object.fromEntries('USA RUS CHN IND KOR FRA JPN GBR TUR ITA BRA DEU IDN PAK ISR IRN AUS ESP EGY UKR POL TWN VNM THA SAU SWE DZA CAN SGP GRC PRK ARG NGA NLD MMR MEX BGD PRT NOR ZAF PHL MYS COL IRQ DNK CHE ETH FIN CHL PER VEN ROU UZB ARE CZE MAR HUN KAZ AGO AZE BEL BGR SRB COD CUB SDN AUT LKA SVK BLR QAT ECU HRV JOR BHR KWT ALB TKM TUN LBY PRY BOL KHM KEN TCD OMN SYR LTU TZA NZL SVN MOZ MNG IRL GEO GTM URY YEM CMR TJK ARM LVA HND MLI ZWE EST UGA CIV KGZ LUX ZMB GHA SSD MKD DOM NIC COG LBN ERI NER AFG NAM MRT NPL LAO SEN BFA MNE SLV BWA MDG GAB BIH ISL PAN MDA SOM BEN XKX SLE LBR SUR CAF BLZ BTN'.split(' ').map((k,i)=>[k,i+1]));
 // Historical COW NMC v5.0: rank by annual Composite Index of National Capability, with personnel estimates in thousands.
 const atlasHistoricalRank={"1816":{"UKG":[1,255],"RUS":[2,800],"FRN":[3,132],"AUH":[4,222],"TUR":[5,121],"GMY":[6,130],"SPN":[7,125],"NTH":[8,26],"USA":[9,17],"SIC":[10,27],"SWD":[11,0],"POR":[12,22],"PAP":[13,2],"BAV":[14,0],"ITA":[15,19],"DEN":[16,32],"SAX":[17,13],"WRT":[18,6],"BAD":[19,10],"TUS":[20,4],"SWZ":[21,0],"HSE":[22,9],"HSG":[23,8]},"1878":{"UKG":[1,261],"CHN":[2,1000],"RUS":[3,1213],"USA":[4,36],"FRN":[5,543],"GMY":[6,429],"AUH":[7,278],"ITA":[8,203],"TUR":[9,336],"SPN":[10,150],"JPN":[11,43],"BEL":[12,46],"SWD":[13,86],"NTH":[14,40],"BRA":[15,22],"EGY":[16,21],"MEX":[17,22],"POR":[18,40],"IRN":[19,30],"ROM":[20,16],"ARG":[21,10],"DEN":[22,11],"CHL":[23,5],"GRC":[24,13],"MOR":[25,9],"SWZ":[26,0],"PER":[27,5],"TUN":[28,4],"VEN":[29,12],"COL":[30,3],"YUG":[31,7],"ECU":[32,5],"BOL":[33,3],"HAI":[34,7],"GUA":[35,3],"SAL":[36,1],"PAR":[37,2]},"1880":{"UKG":[1,248],"CHN":[2,1000],"USA":[3,38],"FRN":[4,544],"GMY":[5,430],"RUS":[6,909],"AUH":[7,273],"ITA":[8,167],"SPN":[9,159],"JPN":[10,45],"BEL":[11,46],"TUR":[12,151],"SWD":[13,92],"NTH":[14,41],"BRA":[15,20],"MEX":[16,25],"POR":[17,32],"EGY":[18,15],"IRN":[19,30],"ROM":[20,21],"ARG":[21,9],"DEN":[22,6],"CHL":[23,5],"GRC":[24,10],"MOR":[25,9],"SWZ":[26,0],"PER":[27,7],"TUN":[28,5],"VEN":[29,12],"YUG":[30,7],"COL":[31,2],"BOL":[32,3],"HAI":[33,7],"ECU":[34,1],"GUA":[35,3],"SAL":[36,1],"PAR":[37,1]},"1900":{"USA":[1,126],"UKG":[2,487],"GMY":[3,624],"CHN":[4,1000],"RUS":[5,1142],"FRN":[6,621],"AUH":[7,308],"JPN":[8,182],"ITA":[9,262],"TUR":[10,273],"SPN":[11,111],"BEL":[12,51],"BRA":[13,21],"SWD":[14,75],"NTH":[15,31],"ETH":[16,150],"MEX":[17,33],"ARG":[18,18],"ROM":[19,63],"IRN":[20,25],"POR":[21,36],"CHL":[22,21],"THI":[23,10],"DEN":[24,11],"KOR":[25,5],"SWZ":[26,0],"GRC":[27,25],"MOR":[28,10],"YUG":[29,22],"COL":[30,1],"URU":[31,3],"PER":[32,3],"VEN":[33,4],"HAI":[34,7],"GUA":[35,7],"BOL":[36,3],"ECU":[37,3],"SAL":[38,4],"PAR":[39,2],"NIC":[40,2],"DOM":[41,1],"HON":[42,1]},"1914":{"USA":[1,166],"GMY":[2,862],"UKG":[3,532],"RUS":[4,1321],"CHN":[5,460],"FRN":[6,789],"AUH":[7,839],"JPN":[8,300],"ITA":[9,344],"SPN":[10,162],"TUR":[11,249],"BEL":[12,115],"BRA":[13,25],"ETH":[14,250],"NTH":[15,41],"ROM":[16,145],"SWD":[17,0],"ARG":[18,30],"MEX":[19,30],"IRN":[20,59],"THI":[21,32],"POR":[22,36],"CHL":[23,27],"BUL":[24,52],"GRC":[25,29],"DEN":[26,15],"SWZ":[27,0],"YUG":[28,41],"NOR":[29,5],"CUB":[30,13],"COL":[31,6],"URU":[32,10],"PER":[33,7],"VEN":[34,10],"HAI":[35,6],"ECU":[36,8],"BOL":[37,5],"GUA":[38,7],"SAL":[39,3],"NIC":[40,4],"PAR":[41,3],"PAN":[42,0],"ALB":[43,2],"DOM":[44,1],"HON":[45,2]},"1920":{"USA":[1,343],"UKG":[2,596],"CHN":[3,1442],"RUS":[4,3050],"GMY":[5,114],"FRN":[6,1457],"JPN":[7,306],"ITA":[8,840],"POL":[9,962],"SPN":[10,236],"BEL":[11,156],"CZE":[12,150],"CAN":[13,4],"BRA":[14,56],"ROM":[15,252],"MEX":[16,120],"AUL":[17,6],"YUG":[18,205],"SWD":[19,101],"AUS":[20,29],"ARG":[21,29],"NTH":[22,14],"TUR":[23,109],"GRC":[24,65],"HUN":[25,27],"SAF":[26,0],"IRN":[27,40],"ETH":[28,100],"THI":[29,25],"POR":[30,36],"CHL":[31,30],"DEN":[32,16],"SWZ":[33,0],"AFG":[34,55],"CUB":[35,18],"FIN":[36,39],"LIT":[37,50],"LUX":[38,0],"NOR":[39,7],"NEP":[40,30],"LAT":[41,20],"BUL":[42,20],"COL":[43,6],"PER":[44,14],"URU":[45,11],"NEW":[46,0],"EST":[47,16],"VEN":[48,10],"BOL":[49,4],"GUA":[50,8],"ECU":[51,5],"SAL":[52,3],"ALB":[53,4],"HON":[54,3],"PAR":[55,4],"NIC":[56,1],"COS":[57,1],"PAN":[58,0],"LBR":[59,2]},"1930":{"USA":[1,256],"RUS":[2,562],"CHN":[3,1700],"UKG":[4,318],"GMY":[5,114],"FRN":[6,411],"JPN":[7,293],"ITA":[8,333],"POL":[9,263],"SPN":[10,134],"BEL":[11,69],"CZE":[12,130],"BRA":[13,57],"ROM":[14,192],"CAN":[15,5],"TUR":[16,149],"ARG":[17,38],"YUG":[18,112],"MEX":[19,65],"AUL":[20,7],"NTH":[21,14],"AUS":[22,21],"SWD":[23,39],"ETH":[24,100],"HUN":[25,35],"LUX":[26,0],"GRC":[27,66],"IRN":[28,40],"THI":[29,28],"SAF":[30,1],"POR":[31,40],"AFG":[32,60],"CHL":[33,23],"DEN":[34,11],"SWZ":[35,0],"FIN":[36,27],"CUB":[37,13],"BUL":[38,20],"COL":[39,7],"LAT":[40,21],"PER":[41,11],"NEP":[42,20],"NOR":[43,4],"IRE":[44,6],"LIT":[45,20],"URU":[46,9],"VEN":[47,6],"YAR":[48,18],"EST":[49,14],"NEW":[50,1],"BOL":[51,8],"ECU":[52,7],"GUA":[53,7],"ALB":[54,11],"SAU":[55,4],"PAR":[56,3],"SAL":[57,3],"DOM":[58,2],"LBR":[59,6],"HON":[60,2],"MON":[61,2],"NIC":[62,3],"COS":[63,0],"PAN":[64,0]},"1938":{"USA":[1,323],"RUS":[2,1566],"GMY":[3,782],"CHN":[4,900],"UKG":[5,376],"JPN":[6,370],"FRN":[7,581],"ITA":[8,486],"POL":[9,308],"SPN":[10,550],"CZE":[11,163],"BEL":[12,90],"BRA":[13,97],"CAN":[14,6],"ROM":[15,169],"TUR":[16,211],"AUL":[17,8],"ARG":[18,59],"YUG":[19,144],"MEX":[20,49],"SWD":[21,41],"AUS":[22,58],"NTH":[23,16],"HUN":[24,35],"IRN":[25,90],"SAF":[26,4],"EGY":[27,24],"GRC":[28,95],"THI":[29,38],"AFG":[30,103],"POR":[31,38],"LUX":[32,0],"COL":[33,18],"CHL":[34,23],"DEN":[35,11],"FIN":[36,36],"CUB":[37,19],"SWZ":[38,0],"IRQ":[39,28],"BUL":[40,20],"PER":[41,14],"NEP":[42,20],"NOR":[43,4],"LAT":[44,26],"LIT":[45,23],"IRE":[46,6],"VEN":[47,6],"URU":[48,9],"YAR":[49,18],"BOL":[50,10],"NEW":[51,1],"ECU":[52,8],"EST":[53,12],"SAU":[54,4],"GUA":[55,6],"HAI":[56,3],"PAR":[57,8],"ALB":[58,9],"MON":[59,2],"DOM":[60,3],"SAL":[61,3],"HON":[62,2],"NIC":[63,2],"LBR":[64,1],"COS":[65,0],"PAN":[66,0]},"1939":{"USA":[1,334],"GMY":[2,2750],"RUS":[3,1789],"UKG":[4,394],"CHN":[5,1488],"JPN":[6,957],"FRN":[7,581],"ITA":[8,581],"POL":[9,275],"SPN":[10,539],"CZE":[11,163],"BRA":[12,93],"BEL":[13,85],"CAN":[14,6],"ROM":[15,148],"ARG":[16,61],"AUL":[17,8],"YUG":[18,146],"NTH":[19,47],"TUR":[20,148],"MEX":[21,49],"SWD":[22,0],"SAF":[23,5],"HUN":[24,33],"EGY":[25,25],"IRN":[26,32],"GRC":[27,98],"THI":[28,31],"AFG":[29,103],"POR":[30,40],"LUX":[31,0],"COL":[32,15],"DEN":[33,12],"BUL":[34,48],"FIN":[35,37],"CHL":[36,24],"SWZ":[37,0],"CUB":[38,19],"NOR":[39,4],"IRQ":[40,19],"PER":[41,15],"NEP":[42,20],"IRE":[43,8],"LAT":[44,29],"LIT":[45,27],"VEN":[46,2],"URU":[47,9],"YAR":[48,18],"ECU":[49,8],"BOL":[50,10],"NEW":[51,1],"SAU":[52,4],"EST":[53,15],"GUA":[54,6],"HAI":[55,3],"ALB":[56,9],"PAR":[57,3],"SAL":[58,3],"DOM":[59,2],"NIC":[60,4],"HON":[61,1],"MON":[62,2],"LBR":[63,1],"COS":[64,0],"PAN":[65,0]},"1940":{"USA":[1,458],"GMY":[2,3300],"RUS":[3,4200],"UKG":[4,1020],"CHN":[5,2036],"FRN":[6,5000],"JPN":[7,957],"ITA":[8,1634],"SPN":[9,531],"CAN":[10,21],"ROM":[11,815],"BRA":[12,103],"BEL":[13,82],"AUL":[14,82],"ARG":[15,0],"SWZ":[16,650],"MEX":[17,0],"HUN":[18,0],"SAF":[19,0],"NTH":[20,64],"SWD":[21,100],"YUG":[22,149],"EGY":[23,50],"TUR":[24,0],"IRN":[25,120],"FIN":[26,300],"THI":[27,0],"GRC":[28,105],"COL":[29,0],"BUL":[30,163],"POR":[31,37],"CHL":[32,0],"AFG":[33,60],"DEN":[34,13],"LUX":[35,0],"CUB":[36,19],"PER":[37,0],"NOR":[38,4],"IRQ":[39,0],"IRE":[40,8],"VEN":[41,2],"URU":[42,0],"NEP":[43,20],"LAT":[44,34],"ECU":[45,0],"LIT":[46,33],"BOL":[47,10],"NEW":[48,1],"HAI":[49,0],"SAU":[50,4],"GUA":[51,0],"YAR":[52,18],"EST":[53,18],"DOM":[54,3],"PAR":[55,3],"SAL":[56,0],"HON":[57,0],"NIC":[58,0],"MON":[59,0],"LBR":[60,5],"COS":[61,0],"PAN":[62,0]},"1945":{"USA":[1,12123],"RUS":[2,12500],"CHN":[3,4775],"UKG":[4,5090],"GMY":[5,5300],"JPN":[6,6095],"FRN":[7,578],"CAN":[8,801],"ITA":[9,276],"BRA":[10,0],"AUL":[11,596],"SPN":[12,477],"POL":[13,197],"ARG":[14,0],"CZE":[15,250],"MEX":[16,0],"SAF":[17,0],"EGY":[18,0],"TUR":[19,514],"SWD":[20,400],"BEL":[21,80],"THI":[22,0],"ROM":[23,119],"NTH":[24,87],"HUN":[25,0],"IRN":[26,90],"YUG":[27,156],"SWZ":[28,525],"ETH":[29,0],"COL":[30,11],"IRQ":[31,0],"POR":[32,0],"GRC":[33,117],"CHL":[34,0],"CUB":[35,21],"AFG":[36,90],"BUL":[37,39],"DEN":[38,13],"PER":[39,32],"NEW":[40,0],"VEN":[41,2],"URU":[42,0],"FIN":[43,32],"NOR":[44,4],"NEP":[45,20],"SAU":[46,4],"IRE":[47,11],"ECU":[48,0],"BOL":[49,10],"GUA":[50,0],"LUX":[51,0],"HAI":[52,5],"YAR":[53,18],"MON":[54,80],"DOM":[55,4],"ALB":[56,60],"PAR":[57,6],"SAL":[58,0],"HON":[59,0],"NIC":[60,0],"LBR":[61,5],"PAN":[62,0],"COS":[63,1],"ICE":[64,0]},"1960":{"USA":[1,2306],"RUS":[2,3600],"CHN":[3,3234],"IND":[4,535],"UKG":[5,519],"GFR":[6,310],"JPN":[7,263],"FRN":[8,1025],"ITA":[9,321],"BRA":[10,241],"POL":[11,200],"INS":[12,316],"CAN":[13,121],"CZE":[14,303],"PAK":[15,223],"SPN":[16,371],"ROK":[17,650],"GDR":[18,111],"TAW":[19,600],"BEL":[20,110],"MEX":[21,50],"TUR":[22,435],"YUG":[23,370],"AUL":[24,47],"ROM":[25,227],"NTH":[26,151],"ARG":[27,130],"EGY":[28,160],"IRN":[29,208],"VEN":[30,23],"PRK":[31,400],"SAF":[32,22],"DRV":[33,240],"NIG":[34,5],"SWD":[35,29],"HUN":[36,80],"AUS":[37,35],"COL":[38,18],"PHI":[39,58],"THI":[40,97],"RVN":[41,160],"GRC":[42,160],"MYA":[43,79],"BUL":[44,118],"CHL":[45,41],"LUX":[46,3],"IRQ":[47,74],"POR":[48,78],"CUB":[49,46],"PER":[50,42],"MOR":[51,27],"ETH":[52,29],"SWZ":[53,0],"MAL":[54,20],"DEN":[55,32],"SAU":[56,30],"DRC":[57,25],"AFG":[58,60],"FIN":[59,42],"ISR":[60,65],"NOR":[61,37],"SUD":[62,10],"CAM":[63,35],"SRI":[64,6],"NEP":[65,20],"ECU":[66,18],"IRE":[67,13],"GHA":[68,5],"NEW":[69,12],"URU":[70,7],"TUN":[71,16],"DOM":[72,18],"ALB":[73,27],"BOL":[74,12],"GUA":[75,8],"LAO":[76,29],"LEB":[77,10],"MAG":[78,1],"YAR":[79,18],"HAI":[80,6],"MON":[81,24],"SEN":[82,1],"CAO":[83,1],"MLI":[84,3],"PAR":[85,11],"JOR":[86,0],"SAL":[87,7],"CDI":[88,1],"GUI":[89,3],"SOM":[90,4],"BFO":[91,0],"NIC":[92,5],"LIB":[93,5],"HON":[94,4],"CHA":[95,0],"NIR":[96,0],"PAN":[97,0],"BEN":[98,0],"COS":[99,0],"TOG":[100,0],"CEN":[101,0],"LBR":[102,3],"CYP":[103,1],"CON":[104,0],"MAA":[105,0],"GAB":[106,0],"ICE":[107,0]},"1962":{"USA":[1,2807],"RUS":[2,3000],"CHN":[3,2300],"IND":[4,800],"GFR":[5,354],"JPN":[6,235],"UKG":[7,475],"FRN":[8,705],"ITA":[9,470],"BRA":[10,185],"POL":[11,310],"INS":[12,375],"CAN":[13,124],"CZE":[14,305],"PAK":[15,249],"SPN":[16,340],"GDR":[17,144],"ROK":[18,570],"ROM":[19,304],"MEX":[20,64],"TUR":[21,420],"BEL":[22,110],"AUL":[23,49],"TAW":[24,570],"ARG":[25,129],"NTH":[26,141],"VEN":[27,23],"EGY":[28,220],"IRN":[29,200],"YUG":[30,250],"PRK":[31,380],"RVN":[32,400],"SAF":[33,24],"HUN":[34,120],"SWD":[35,80],"NIG":[36,7],"DRV":[37,260],"COL":[38,55],"CUB":[39,270],"AUS":[40,38],"PHI":[41,60],"THI":[42,83],"BUL":[43,135],"CHL":[44,63],"MYA":[45,100],"GRC":[46,160],"IRQ":[47,91],"LUX":[48,6],"PER":[49,48],"SWZ":[50,29],"POR":[51,80],"MOR":[52,45],"MAL":[53,46],"DEN":[54,47],"AFG":[55,104],"ETH":[56,30],"SAU":[57,37],"ALG":[58,45],"DRC":[59,20],"FIN":[60,47],"NOR":[61,34],"SYR":[62,54],"ISR":[63,65],"CAM":[64,70],"TRI":[65,1],"SUD":[66,18],"SRI":[67,10],"KUW":[68,1],"ECU":[69,24],"NEP":[70,20],"LAO":[71,60],"URU":[72,20],"GHA":[73,10],"ALB":[74,50],"IRE":[75,7],"TAZ":[76,2],"NEW":[77,12],"TUN":[78,18],"JOR":[79,35],"BOL":[80,18],"DOM":[81,19],"GUA":[82,8],"UGA":[83,2],"MAG":[84,3],"LEB":[85,10],"CAO":[86,5],"MON":[87,28],"SEN":[88,4],"PAR":[89,18],"HAI":[90,5],"MLI":[91,3],"CDI":[92,4],"SOM":[93,4],"SAL":[94,6],"GUI":[95,5],"YAR":[96,2],"LIB":[97,8],"BFO":[98,0],"HON":[99,6],"NIC":[100,5],"SIE":[101,2],"NIR":[102,0],"BUI":[103,1],"CHA":[104,0],"PAN":[105,0],"RWA":[106,1],"BEN":[107,1],"JAM":[108,2],"CON":[109,1],"COS":[110,0],"CEN":[111,0],"TOG":[112,1],"LBR":[113,3],"CYP":[114,1],"MAA":[115,0],"GAB":[116,0],"ICE":[117,0]},"1994":{"USA":[1,1710],"CHN":[2,2930],"RUS":[3,1400],"IND":[4,1260],"JPN":[5,233],"GMY":[6,362],"BRA":[7,296],"UKG":[8,257],"ROK":[9,750],"FRN":[10,506],"ITA":[11,436],"UKR":[12,495],"TUR":[13,811],"INS":[14,280],"MEX":[15,175],"PAK":[16,580],"PRK":[17,1100],"CAN":[18,75],"IRN":[19,528],"SPN":[20,213],"TAW":[21,425],"SAU":[22,164],"POL":[23,255],"EGY":[24,430],"DRV":[25,700],"SAF":[26,75],"AUL":[27,65],"NIG":[28,80],"THI":[29,290],"NTH":[30,77],"IRQ":[31,425],"BNG":[32,113],"ARG":[33,69],"ROM":[34,200],"BEL":[35,53],"PHI":[36,104],"MYA":[37,322],"VEN":[38,75],"COL":[39,146],"SYR":[40,320],"SWD":[41,70],"ALG":[42,126],"CZR":[43,90],"MOR":[44,195],"KZK":[45,18],"ISR":[46,185],"GRC":[47,206],"MAL":[48,115],"PER":[49,112],"ETH":[50,120],"DRC":[51,40],"CHL":[52,102],"SIN":[53,56],"AUS":[54,45],"YUG":[55,130],"UZB":[56,20],"POR":[57,122],"SUD":[58,82],"BUL":[59,80],"FIN":[60,35],"BLR":[61,75],"HUN":[62,60],"LIB":[63,80],"CUB":[64,140],"SWZ":[65,39],"SLO":[66,47],"TAZ":[67,50],"UAE":[68,60],"NOR":[69,33],"KUW":[70,15],"SRI":[71,110],"DEN":[72,28],"ANG":[73,120],"ECU":[74,57],"AFG":[75,45],"KEN":[76,22],"YEM":[77,69],"JOR":[78,100],"UGA":[79,60],"AZE":[80,50],"CRO":[81,70],"ZIM":[82,43],"CDI":[83,15],"CAM":[84,70],"NEP":[85,35],"MZM":[86,11],"GHA":[87,7],"BOS":[88,70],"NEW":[89,10],"OMA":[90,35],"BOL":[91,28],"TUN":[92,35],"CAO":[93,12],"GUA":[94,34],"LUX":[95,1],"DOM":[96,22],"ZAM":[97,16],"ARM":[98,45],"MAG":[99,21],"SEN":[100,14],"SAL":[101,30],"ALB":[102,65],"IRE":[103,17],"LEB":[104,50],"TKM":[105,15],"QAT":[106,10],"SOM":[107,0],"CHA":[108,40],"MLD":[109,11],"LAO":[110,45],"ERI":[111,55],"GRG":[112,7],"BFO":[113,9],"URU":[114,25],"MLI":[115,12],"LIT":[116,10],"HON":[117,17],"MAW":[118,10],"BAH":[119,8],"HAI":[120,0],"SLV":[121,17],"RWA":[122,30],"GUI":[123,12],"TRI":[124,2],"NIR":[125,5],"PAR":[126,16],"NIC":[127,14],"KYR":[128,13],"LAT":[129,6],"BUI":[130,17],"BEN":[131,8],"TAJ":[132,3],"CON":[133,10],"MON":[134,18],"PAN":[135,11],"COS":[136,8],"MAC":[137,10],"CYP":[138,10],"TOG":[139,8],"SIE":[140,5],"MAA":[141,16],"PNG":[142,4],"CEN":[143,4],"BOT":[144,7],"GAB":[145,6],"LBR":[146,0],"EST":[147,4],"JAM":[148,3],"BRU":[149,5],"NAM":[150,8],"BHU":[151,5],"DJI":[152,8],"GNB":[153,7],"LES":[154,2],"FIJ":[155,4],"MAS":[156,1],"SWA":[157,3],"SUR":[158,2],"GUY":[159,2],"GAM":[160,1],"ICE":[161,0],"BHM":[162,0],"MLT":[163,2],"EQG":[164,1],"COM":[165,0],"CAP":[166,1],"BLZ":[167,1],"BAR":[168,0],"SEY":[169,1],"SOL":[170,0],"STP":[171,1],"MAD":[172,0],"WSM":[173,0],"VAN":[174,0],"SLU":[175,0],"FSM":[176,0],"SVG":[177,0],"GRN":[178,0],"AAB":[179,0],"MNC":[180,0],"DMA":[181,0],"SKN":[182,0],"SNM":[183,0],"AND":[184,0],"MSI":[185,0],"LIE":[186,0],"PAL":[187,0]},"2000":{"CHN":[1,2810],"USA":[2,1366],"IND":[3,1303],"RUS":[4,1004],"JPN":[5,237],"GMY":[6,221],"BRA":[7,288],"ROK":[8,683],"UKG":[9,212],"FRN":[10,294],"ITA":[11,251],"UKR":[12,304],"TUR":[13,610],"INS":[14,297],"MEX":[15,193],"PAK":[16,612],"IRN":[17,513],"TAW":[18,370],"CAN":[19,59],"SAU":[20,202],"PRK":[21,1055],"SPN":[22,166],"EGY":[23,448],"POL":[24,217],"DRV":[25,484],"SAF":[26,63],"THI":[27,301],"AUL":[28,51],"BNG":[29,137],"NIG":[30,76],"IRQ":[31,429],"ARG":[32,71],"PHI":[33,106],"NTH":[34,52],"COL":[35,152],"ETH":[36,352],"MYA":[37,344],"VEN":[38,56],"BEL":[39,39],"ROM":[40,207],"SYR":[41,316],"ALG":[42,124],"AFG":[43,400],"ISR":[44,172],"SWD":[45,53],"MOR":[46,198],"MAL":[47,96],"GRC":[48,159],"KZK":[49,64],"DRC":[50,56],"CHL":[51,87],"PER":[52,115],"CZR":[53,58],"UZB":[54,59],"SIN":[55,60],"AUS":[56,40],"BLR":[57,83],"SUD":[58,104],"UAE":[59,65],"YUG":[60,98],"FIN":[61,32],"LIB":[62,76],"ANG":[63,108],"BUL":[64,80],"TAZ":[65,34],"KUW":[66,15],"SRI":[67,115],"HUN":[68,44],"POR":[69,45],"ERI":[70,200],"CAM":[71,140],"NOR":[72,27],"SLO":[73,39],"ECU":[74,58],"SWZ":[75,28],"CUB":[76,58],"KEN":[77,22],"YEM":[78,66],"JOR":[79,104],"DEN":[80,22],"AZE":[81,72],"UGA":[82,50],"NEP":[83,50],"ZIM":[84,40],"GHA":[85,7],"OMA":[86,44],"MZM":[87,6],"CDI":[88,8],"CRO":[89,61],"BOL":[90,32],"NEW":[91,9],"TUN":[92,35],"MAG":[93,0],"GUA":[94,31],"DOM":[95,24],"RWA":[96,70],"QAT":[97,12],"CAO":[98,7],"SOM":[99,50],"LEB":[100,64],"ZAM":[101,22],"ARM":[102,41],"TKM":[103,14],"IRE":[104,12],"SEN":[105,9],"SAL":[106,17],"CHA":[107,30],"LUX":[108,1],"GRG":[109,27],"ALB":[110,54],"BUI":[111,40],"URU":[112,24],"BAH":[113,11],"BFO":[114,7],"TRI":[115,3],"LIT":[116,13],"HAI":[117,0],"BOS":[118,30],"MLD":[119,10],"PAR":[120,20],"MLI":[121,7],"MAW":[122,5],"NIR":[123,5],"LAO":[124,29],"HON":[125,8],"GUI":[126,10],"NIC":[127,16],"KYR":[128,9],"SLV":[129,9],"TAJ":[130,6],"CON":[131,10],"LAT":[132,5],"BEN":[133,5],"MAC":[134,16],"LBR":[135,15],"PAN":[136,0],"TOG":[137,7],"COS":[138,0],"MAA":[139,16],"MON":[140,9],"SIE":[141,3],"CYP":[142,10],"PNG":[143,4],"BOT":[144,9],"JAM":[145,3],"CEN":[146,3],"EST":[147,5],"GAB":[148,5],"BRU":[149,5],"NAM":[150,9],"BHU":[151,6],"DJI":[152,8],"GNB":[153,7],"LES":[154,2],"SWA":[155,0],"FIJ":[156,4],"MAS":[157,0],"SUR":[158,2],"GUY":[159,2],"ICE":[160,0],"GAM":[161,1],"BHM":[162,1],"EQG":[163,1],"MLT":[164,2],"COM":[165,0],"CAP":[166,1],"BAR":[167,1],"BLZ":[168,1],"MAD":[169,0],"SOL":[170,0],"STP":[171,0],"VAN":[172,0],"WSM":[173,0],"SLU":[174,0],"SEY":[175,0],"TON":[176,0],"FSM":[177,0],"SVG":[178,0],"AAB":[179,0],"GRN":[180,0],"KIR":[181,0],"AND":[182,0],"MNC":[183,0],"SNM":[184,0],"DMA":[185,0],"MSI":[186,0],"SKN":[187,0],"LIE":[188,0],"PAL":[189,0],"NAU":[190,0],"TUV":[191,0]},"2010":{"CHN":[1,2285],"USA":[2,1580],"IND":[3,1325],"RUS":[4,1027],"JPN":[5,230],"BRA":[6,328],"ROK":[7,687],"GMY":[8,251],"FRN":[9,353],"UKG":[10,175],"TUR":[11,511],"MEX":[12,268],"INS":[13,302],"PAK":[14,617],"IRN":[15,523],"ITA":[16,293],"SAU":[17,234],"PRK":[18,1106],"EGY":[19,469],"CAN":[20,66],"UKR":[21,130],"NIG":[22,80],"SPN":[23,128],"DRV":[24,455],"THI":[25,306],"IRQ":[26,578],"BNG":[27,157],"AUL":[28,55],"COL":[29,285],"SAF":[30,62],"TAW":[31,290],"POL":[32,100],"ARG":[33,73],"PHI":[34,120],"MYA":[35,406],"NTH":[36,47],"SYR":[37,325],"DRC":[38,151],"MAL":[39,109],"VEN":[40,115],"ISR":[41,177],"ALG":[42,147],"UAE":[43,51],"MOR":[44,196],"ETH":[45,138],"GRC":[46,157],"PER":[47,114],"BEL":[48,38],"KZK":[49,49],"SIN":[50,73],"SUD":[51,109],"CHL":[52,61],"ROM":[53,73],"UZB":[54,67],"ANG":[55,107],"ERI":[56,202],"SWD":[57,13],"SRI":[58,161],"AUS":[59,27],"TAZ":[60,27],"BLR":[61,73],"CZR":[62,18],"AFG":[63,94],"KUW":[64,16],"POR":[65,43],"YEM":[66,67],"KEN":[67,24],"FIN":[68,23],"LIB":[69,76],"NOR":[70,24],"NEP":[71,96],"ECU":[72,58],"CAM":[73,124],"UGA":[74,45],"QAT":[75,12],"SWZ":[76,22],"JOR":[77,101],"AZE":[78,67],"CUB":[79,49],"HUN":[80,29],"OMA":[81,43],"GHA":[82,16],"MZM":[83,11],"DEN":[84,27],"CDI":[85,17],"SLO":[86,17],"CAO":[87,14],"BOL":[88,46],"BUL":[89,35],"DOM":[90,50],"YUG":[91,29],"LEB":[92,59],"TUN":[93,36],"ZIM":[94,29],"MAG":[95,14],"GUA":[96,15],"NEW":[97,10],"ZAM":[98,15],"TKM":[99,22],"BFO":[100,11],"SEN":[101,14],"MAW":[102,5],"RWA":[103,33],"GUI":[104,12],"SOM":[105,2],"CHA":[106,25],"ARM":[107,47],"MLI":[108,7],"IRE":[109,10],"LAO":[110,29],"CRO":[111,19],"HAI":[112,0],"NIR":[113,5],"URU":[114,25],"PAR":[115,11],"BAH":[116,8],"TRI":[117,4],"HON":[118,12],"BUI":[119,20],"GRG":[120,21],"CON":[121,10],"SAL":[122,16],"LIT":[123,9],"BEN":[124,5],"BOS":[125,11],"LUX":[126,1],"NIC":[127,12],"TAJ":[128,9],"TOG":[129,9],"SIE":[130,11],"KYR":[131,11],"SLV":[132,7],"LAT":[133,6],"MAA":[134,16],"ALB":[135,14],"MON":[136,10],"PAN":[137,0],"COS":[138,0],"PNG":[139,3],"MAC":[140,8],"MLD":[141,6],"LBR":[142,2],"BOT":[143,9],"NAM":[144,9],"CEN":[145,3],"GAB":[146,5],"JAM":[147,3],"CYP":[148,10],"EST":[149,5],"BRU":[150,7],"DJI":[151,10],"GNB":[152,6],"GAM":[153,1],"KOS":[154,0],"LES":[155,2],"MNG":[156,3],"FIJ":[157,4],"SWA":[158,0],"EQG":[159,1],"BHU":[160,0],"SUR":[161,2],"MAS":[162,0],"MLT":[163,2],"ETM":[164,1],"GUY":[165,1],"ICE":[166,0],"COM":[167,0],"BHM":[168,1],"CAP":[169,1],"BAR":[170,1],"BLZ":[171,1],"SOL":[172,0],"FSM":[173,0],"MAD":[174,0],"STP":[175,0],"VAN":[176,0],"SEY":[177,0],"WSM":[178,0],"SLU":[179,0],"AAB":[180,0],"GRN":[181,0],"SVG":[182,0],"TON":[183,0],"AND":[184,0],"KIR":[185,0],"MNC":[186,0],"LIE":[187,0],"SNM":[188,0],"DMA":[189,0],"SKN":[190,0],"MSI":[191,0],"PAL":[192,0],"NAU":[193,0],"TUV":[194,0]}};
 const atlasCowAliases=Object.fromEntries('GBR:UKG NLD:NTH FRA:FRN CHE:SWZ ESP:SPN PRT:POR DEU:GMY AUT:AUS CZE:CZR SVN:SLV SVK:SLO MNE:MNG MKD:MAC BIH:BOS XKX:KOS GRC:GRC MDA:MLD GEO:GRG AZE:AZE SWE:SWD ISL:ICE CPV:CAP SEN:SEN MRT:MAA NER:NIR CIV:CDI GIN:GUI BFA:BFO CMR:CAO NGA:NIG CAF:CEN TCD:CHA COG:CON COD:DRC TZA:TAZ BDI:BUI MOZ:MZM MWI:MAW ZAF:SAF SWZ:SWA MDG:MAG MUS:MAS SYC:SEY DZA:ALG MAR:MOR LBY:LIB SAU:SAU KAZ:KZK MNG:MON TWN:TAW KOR:ROK BGD:BNG LKA:SRI THA:THI KHM:CAM VNM:DRV MYS:MAL SGP:SIN BRN:BRU PHL:PHI IDN:INS TLS:ETM AUS:AUL NZL:NEW VUT:VAN SLB:SOL FJI:FIJ BHS:BHM TTO:TRI BRB:BAR GRD:GRN LCA:SLU VCT:SVG ATG:AAB KNA:SKN GTM:GUA HND:HON SLV:SAL CRI:COS PRY:PAR URY:URU BOL:BOL ROU:ROM LVA:LAT LTU:LIT BGR:BUL SDN:SUD SSD:SSD ARE:UAE BHR:BAH'.split(' ').map(x=>x.split(':')));
 // Personnel ranking is derived separately: CINC measures material capacity, not standing force size.
 const atlasPersonnelRanks=Object.fromEntries(Object.entries(atlasHistoricalRank).map(([year,table])=>{
  const ordered=Object.entries(table).filter(([,v])=>v[1]>0).sort((a,b)=>b[1][1]-a[1][1]),ranks={};let rank=0,last=Infinity;
  for(let i=0;i<ordered.length;i++){const [code,v]=ordered[i];if(v[1]!==last){rank=i+1;last=v[1]}ranks[code]=rank}
  return [year,{ranks,max:ordered[0]?.[1]?.[1]||1}];
 }));
 function atlasRosterYear(){const mode=String(S.mode||'');if(mode==='modern')return 2026;if(mode.startsWith('alt_'))return 1962;const match=mode.match(/(?:historic)?(\d{4})/);return match?Number(match[1]):1939}
 const atlasArmyVersion=()=> '5:'+atlasRosterYear();
 const atlasGeoISO=g=>g.code!=='-99'?g.code:({'France':'FRA','Norway':'NOR','Kosovo':'XKX'})[g.name];
 function atlasCountryISO(id){
  const c=country(id);if(!c)return null;
  const name0=String(c.name||'').toLowerCase(),equal=n=>String(n||'').toLowerCase()===name0;
  const match=G.countries.find(g=>equal(g.name)||equal(ko[g.name])||equal(atlasGeoISO(g)));
  if(match)return atlasGeoISO(match);
  // Exact known labels take precedence over large modern territory overlap.
  const labels=[
   [/^(?:united states(?: of america)?|usa|미국)$/,'USA'],[/^(?:british empire|great britain|united kingdom(?: of great britain and ireland)?|uk|대영제국|영국)$/,'GBR'],
   [/^(?:german empire|german reich|germany|prussia|kingdom of prussia|독일 제국|독일국|프로이센)$/,'DEU'],[/^(?:russian empire|soviet union|ussr|union of soviet socialist republics|러시아 제국|소련)$/,'RUS'],
   [/^(?:austrian empire|austria-hungary|austro-hungarian empire|오스트리아 제국|오스트리아-헝가리)$/,'AUT'],[/^(?:ottoman empire|ottoman turkey|turkiye|türkiye|오스만 제국|튀르키예)$/,'TUR'],
   [/^(?:qing empire|qing dynasty|china, empire of|republic of china|people's republic of china|청나라|중화민국|중화인민공화국)$/,'CHN'],
   [/^(?:empire of japan|japanese empire|일본 제국)$/,'JPN'],[/^(?:kingdom of italy|이탈리아 왕국)$/,'ITA'],
   [/^(?:french empire|french republic|vichy france|프랑스 제국|프랑스 공화국|비시 프랑스)$/,'FRA'],
   [/^(?:persia|persian empire|페르시아)$/,'IRN'],[/^(?:republic of korea|대한민국|남한)$/,'KOR'],[/^(?:democratic people's republic of korea|dprk|북한)$/,'PRK'],[/^(?:kingdom of korea|korean empire|joseon|대한제국|조선)$/,'KOR'],
   [/^(?:czechoslovakia|체코슬로바키아)$/,'CZE'],[/^(?:yugoslavia|kingdom of yugoslavia|유고슬라비아)$/,'YUG'],[/^(?:west germany|federal republic of germany|서독)$/,'GFR'],[/^(?:east germany|german democratic republic|동독)$/,'GDR']
  ];
  for(const [rx,code] of labels)if(rx.test(name0))return code;
  // A custom federation or renamed state must not inherit a major power's exact published rank.
  return null
 }
 function atlasArmyProfile(id){
  const year=atlasRosterYear(),iso=atlasCountryISO(id),modern=year>=2020&&String(S.mode)==='modern';
  if(modern&&atlasModernRank[iso])return {year:2026,rank:atlasModernRank[iso],source:'GFP 2026 · 재래식 종합 순위',historical:false};
  const ref=year===1815?1816:year,table=atlasHistoricalRank[ref];if(!table||!iso)return null;
  let code=atlasCowAliases[iso]||iso;
  if(iso==='AUT'&&year<1919)code='AUH';
  if(iso==='CZE'&&year<1993)code='CZE';
  if(iso==='DEU'&&year>=1949&&year<1990)code='GFR';
  if(iso==='KOR'&&year<1910)code='KOR';
  if(iso==='TWN'&&year<1949)return null;
  if(iso==='VNM'&&year>=1976)code='DRV';
  const record=table[code];if(!record)return null;
  const data=atlasPersonnelRanks[ref],personnel=record[1]*1000;return {year:ref,rank:data.ranks[code]??null,materialRank:record[0],personnel,maxPersonnel:data.max*1000,source:'COW NMC v5.0 · 당시 군 인원 추정',historical:true};
 }
 function atlasRankCompanies(rank){return clamp(Math.round(12+3438/(1+.16*(rank-1))**1.10+(146-Math.min(rank,146))),8,3600)}
 function nationalArmyCount(id){
  const profile=atlasArmyProfile(id);if(profile?.historical&&profile.personnel>0)return clamp(Math.round(8+3592*(profile.personnel/profile.maxPersonnel)**.75),8,3600);if(profile)return atlasRankCompanies(profile.rank??profile.materialRank);
  let area=0;const measure=poly=>Math.abs(areaRing(poly[0]))*12300*Math.max(.15,Math.cos((poly[0][0]?.[1]||0)*Math.PI/180));
  for(const g of G.countries)if(S.base[g.id]===id)for(const poly of g.polys)area+=measure(poly);
  for(const o of S.claims)if(o.owner===id)for(const poly of o.polys)area+=measure(poly);
  const population=S.economy?.states?.[id]?.population||Math.max(50000,Math.min(150000000,area*22));
  // Unranked recognized modern states get a small estimate; fictional states keep their sandbox size.
  const ceiling=S.mode==='modern'&&atlasCountryISO(id)?75:3600;
  return clamp(Math.round(8+32*Math.sqrt(Math.max(0,area)/1000)+50*Math.sqrt(population/1000000)),8,ceiling)
 }
 function nationalArmyLevel(id){const n=nationalArmyCount(id);return n<80?'micro':n<300?'small':n<900?'regional':n<2200?'major':'great'}
 function nationalReserveRatio(id){
  const profile=atlasArmyProfile(id),rank=profile?.rank??profile?.materialRank;
  if(rank==null){const n=nationalArmyCount(id);return n>=2200?4.65:n>=900?3.9:n>=300?2.75:n>=80?1.8:1.15}
  return rank<=8?4.65:rank<=20?3.9:rank<=50?2.75:rank<=100?1.8:1.15
 }
 function atlasMilitaryProfileHTML(id){
  const p=atlasArmyProfile(id),rank=p?.rank!=null?'#'+p.rank:'미평가',note=p?(p.historical?p.year+'년 군 인원 규모 순위 · 전체 군 인원 추정':p.source):'공개 순위에 정확히 대응하지 않는 국가 · 게임 추정';
  return '<div class="item"><b>'+esc(name(id))+' · '+esc(rank)+'</b><small> · '+esc(note)+(p?' · <a href="'+(p.historical?'https://correlatesofwar.org/data-sets/national-material-capabilities/':'https://www.globalfirepower.com/countries-listing.php')+'" target="_blank" rel="noopener noreferrer">출처</a>':'')+'</small><div class="statgrid">'+stat('기준 모의 중대',num(nationalArmyCount(id)))+stat('게임 예비 비율',nationalReserveRatio(id).toFixed(2)+'×')+(p?.historical&&p.personnel>0?stat('자료상 군 인원 (추정)',num(p.personnel))+stat('CINC 물적 국력 순위','#'+p.materialRank):p?.historical?stat('CINC 물적 국력 순위','#'+p.materialRank):'')+'</div></div>'
 }
function automaticArmyPreset(id,exclude=null,defending=false){
  let used=0;for(const w of S.wars||[])if(w.active&&w.id!==exclude&&countriesOf(w).includes(id))used+=totalForce(w.mobilization?.phase==='assembly'?w.mobilization.targets[id]:w.forces[id]);
  return armyPreset(Math.max(0,Math.round(nationalArmyCount(id)*(defending?1:.82))-used))
 }
 const recruitPresets={inf:{inf:10},mixed:{inf:12,mot:4,mech:2,armor:3,arty:3,at:2},armor:{lt:4,armor:8,ht:2,mech:6,spg:2},marine:{marine:12,arty:2},support:{arty:6,aa:3,at:3,spg:2}};
 function reserveCompanies(owner){return S.companyGroups.filter(g=>g.owner===owner&&!g.autoWar&&!g.war&&!g.order)}
 function reserveOrigin(owner,preferred){
  const owns=p=>Array.isArray(p)&&rawControl(p)===owner;
  if(owns(preferred))return preferred.slice();
  const center=[view.lon,view.lat];if(owns(center))return center;
  for(const g of S.companyGroups)if(g.owner===owner&&owns(g.p))return g.p.slice();
  for(const c of S.cities||[])if(owns(c.p))return c.p.slice();
  const polygons=[...S.occ.filter(o=>o.owner===owner).flatMap(o=>o.polys),...S.claims.filter(o=>o.owner===owner).flatMap(o=>o.polys),...G.countries.filter(g=>S.base[g.id]===owner).flatMap(g=>g.polys)];
  for(const poly of polygons){const ring=poly[0];if(!ring?.length)continue;const b=bounds(ring),mid=[(b[0]+b[2])/2,(b[1]+b[3])/2];if(owns(mid))return mid;
   for(let i=0;i<ring.length;i+=Math.max(1,Math.floor(ring.length/20)))for(const t of [.15,.4,.7]){const p=lerp(ring[i],mid,t);if(owns(p))return p}
  }return null
 }
 function recruitmentDialog(preferred=null,deployDefault=false,existing=null){
  state();const owner=actor,world=S;if(!country(owner))return toast('먼저 국가를 선택하세요.');
  const wars=S.wars.filter(w=>w.active&&w.mobilization?.phase!=='assembly'&&countriesOf(w).includes(owner)&&w.lines?.some(l=>l.p?.length>1)),picked=wars.find(w=>w.id===selectedWar)||wars[0],transfer=Array.isArray(existing),eligible=new Set(reserveCompanies(owner).map(g=>g.id)),groups=transfer?existing.filter(g=>eligible.has(g.id)):[];
  if(transfer&&(!groups.length||!wars.length))return toast('선택한 예비대 또는 투입 가능한 전선이 없습니다.');
  const initial=Object.fromEntries(forceTypes.map(([k])=>[k,transfer?groups.filter(g=>g.type===k).length:0]));
  const lineOptions=w=>'<option value="">전체 전선 자동 배치</option>'+(w?.lines||[]).filter(l=>l.p.length>1).map((l,i)=>'<option value="'+esc(l.id)+'">전선 '+(i+1)+'</option>').join('');
  const rows=forceTypes.map(([k,n])=>'<div class="recruit-row"><span>'+esc(n)+'<small>'+personnelSize[k]+'명 / 중대</small></span>'+(transfer?'<b>'+num(initial[k])+'</b>':'<button type="button" data-rstep="'+k+'" data-delta="-1">−</button><input type="number" inputmode="numeric" min="0" max="2000" id="recruit-'+k+'" value="0"><button type="button" data-rstep="'+k+'" data-delta="1">+</button>')+'</div>').join('');
  const presets=transfer?'':'<div class="recruit-presets">'+[['national','국가 규모 추천'],...armyLevels.map(([k,n,c])=>['army-'+k,n+' '+c]),['inf','보병 10'],['mixed','혼합 편제'],['armor','기갑 편제'],['marine','해병 편제'],['support','지원 편제'],['reset','초기화']].map(([k,n])=>'<button type="button" data-rpreset="'+k+'">'+n+'</button>').join('')+'</div>';
  const destination='<div class="field"><label>배치 방식</label><select id="recruit-mode">'+(!transfer?'<option value="reserve" '+(!deployDefault?'selected':'')+'>예비대 생성</option>':'')+(wars.length?'<option value="front" '+(deployDefault||transfer?'selected':'')+'>전선 즉시 투입</option>':'')+'</select></div><div id="recruit-front-fields"><div class="field"><label>대상 전쟁</label><select id="recruit-war">'+options(wars.map(w=>({id:w.id,name:name(w.a===owner?w.b:w.a)+' 전선'})),picked?.id)+'</select></div><div class="field"><label>배치 구역</label><select id="recruit-line">'+lineOptions(picked)+'</select></div></div>';
  let result=null;
  modal(transfer?'예비대 전선 투입':'중대 일괄 생성 · 배치','<small>'+esc(name(owner))+' · '+(transfer?'기존 중대 이동 · 중복 생성 없음':'병종 수량 또는 빠른 편제 선택')+'</small>'+destination+presets+'<div class="recruit-scroll">'+rows+'</div><div class="recruit-summary" id="recruit-summary"></div><small id="recruit-message"></small>',()=>{
   if(!result||S!==world||actor!==owner)return;
   const {quantities,count,w,line,origin,mode}=result;
   if(!transfer&&window.atlasCompanyBatch&&!window.atlasCompanyBatch(owner,quantities,false).ok)return toast('국고 또는 철강 부족');
   snapshot();if(!transfer)window.atlasCompanyBatch?.(owner,quantities,true);
   const entries=transfer?groups:[];
   if(!transfer)for(const [k] of forceTypes)for(let i=0;i<quantities[k];i++)entries.push({id:'c'+uid(),owner,type:k,count:1,p:origin?origin.slice():sample((line||w.lines[0]).p,.5),independent:true,active:personnelSize[k],war:null,line:null,order:null,status:'예비 대기'});
   selectedCompanies.clear();
   if(mode==='front'){
    personnelSync(w,owner);const deficit=Object.fromEntries(forceTypes.map(([k])=>[k,0]));
    for(let i=0;i<entries.length;i++){const g=entries[i],k=g.type;deficit[k]+=personnelSize[k]-(g.active??personnelSize[k]);w.forces[owner][k]=(w.forces[owner][k]||0)+1;g.autoWar=w.id;g.war=w.id;g.autoFollow=true;g.reserveHold=false;g.order=null;g.unplaced=true;g.status='전선 투입 대기';if(line)g.deployAnchor=sample(line.p,(i+.5)/entries.length);else delete g.deployAnchor;selectedCompanies.add(g.id)}
    if(!transfer)S.companyGroups.push(...entries);
    syncAutoCompanies(w);const after=personnelSync(w,owner);for(const [k] of forceTypes)after[k].active=Math.max(0,after[k].active-deficit[k]);updateCompanyStrength(w);selectedWar=w.id;
   }else{for(const g of entries){g.reserveHold=true;selectedCompanies.add(g.id)}S.companyGroups.push(...entries)}
   chosen={type:'company',id:entries[0]?.id};frontLabelCache=null;setTool('select');selectTab('unit');refresh();const waiting=entries.filter(g=>g.unplaced).length;toast(num(count)+'개 중대 '+(mode==='front'?'투입 · 배치 대기 '+waiting:'예비대 생성'));
  });
  const dlg=$('dlg'),ok=dlg.querySelector('button[value="ok"]'),modeEl=$('recruit-mode'),warEl=$('recruit-war'),lineEl=$('recruit-line');
  const read=()=>Object.fromEntries(forceTypes.map(([k])=>[k,transfer?initial[k]:clamp(Math.floor(Number($('recruit-'+k).value)||0),0,AUTO_COMPANY_LIMIT)]));
  let originChecked=false,origin=null;
  function update(){
   const quantities=read(),count=Object.values(quantities).reduce((n,v)=>n+v,0),people=transfer?groups.reduce((n,g)=>n+(g.active??personnelSize[g.type]),0):forceTypes.reduce((n,[k])=>n+quantities[k]*personnelSize[k],0);
   const mode=modeEl.value,w=wars.find(w=>w.id===warEl.value),line=w?.lines.find(l=>l.id===lineEl.value);$('recruit-front-fields').hidden=mode!=='front';
   const price=forceTypes.reduce((n,[k])=>n+quantities[k]*branchProfile[k].price,0),steel=forceTypes.reduce((n,[k])=>n+quantities[k]*branchProfile[k].steel,0),quote=transfer?{ok:true,enforced:false}:window.atlasCompanyBatch?.(owner,quantities,false)||{ok:true,enforced:false};
   if(mode==='reserve'&&!originChecked){origin=reserveOrigin(owner,preferred);originChecked=true}
   let reason=!count?'병종 수량을 입력하세요.':count>2000?'한 번에 최대 2,000개 중대입니다.':mode==='front'&&!w?'투입 가능한 전선이 없습니다.':mode==='front'&&forceTypes.some(([k])=>(w.forces[owner][k]||0)+quantities[k]>AUTO_COMPANY_LIMIT)?'병종별 전선 중대 한도 초과':!quote.ok?'국고 또는 철강 부족':mode==='reserve'&&!origin?'아군 영토를 찾을 수 없습니다.':'';
   $('recruit-summary').innerHTML='<b>'+num(count)+'개 중대 · '+num(people)+'명</b><small>'+(transfer?'추가 구매 비용 없음':'게임 비용 '+num(price)+' / 철강 '+num(steel)+(quote.enforced?' · 비용 적용':' · 비용 제한 OFF'))+'</small>';
   $('recruit-message').textContent=reason||(mode==='front'?'확인된 아군 영역에 배치합니다.':'독립 예비대로 대기합니다.');
   ok.disabled=!!reason;ok.textContent=mode==='front'?(transfer?'선택 중대 투입':'생성 및 투입'):'예비대 생성';result=reason?null:{quantities,count,w,line,origin:mode==='reserve'?origin:null,mode};
  }
  if(!transfer){
   for(const [k] of forceTypes)$('recruit-'+k).oninput=update;
   dlg.querySelectorAll('[data-rstep]').forEach(b=>b.onclick=()=>{const e=$('recruit-'+b.dataset.rstep);e.value=clamp((Number(e.value)||0)+Number(b.dataset.delta),0,AUTO_COMPANY_LIMIT);update()});
   dlg.querySelectorAll('[data-rpreset]').forEach(b=>b.onclick=()=>{const key=b.dataset.rpreset,p=key==='national'?armyPreset(Math.min(2000,nationalArmyCount(owner))):key.startsWith('army-')?armyPreset(key.slice(5)):recruitPresets[key]||{};for(const [k] of forceTypes)$('recruit-'+k).value=p[k]||0;update()})
  }
  modeEl.onchange=update;warEl.onchange=()=>{lineEl.innerHTML=lineOptions(wars.find(w=>w.id===warEl.value));update()};lineEl.onchange=update;
  const previous=dlg.onclose;dlg.onclose=()=>{ok.disabled=false;ok.textContent='확정';previous?.()};update()
 }

 function companyCreate(p){if(rawControl(p)!==actor)return toast('아군 영토를 선택하세요.');recruitmentDialog(p,false)}
 let landingOrder=false;function commandCompany(kind){landingOrder=false;if(!S.companyGroups.some(g=>g.owner===actor&&selectedCompanies.has(g.id))){toast('먼저 중대를 선택하세요.');return}speed=0;updateClock();setTool(kind)}
 function finishCompany(){const gs=S.companyGroups.filter(g=>g.owner===actor&&selectedCompanies.has(g.id));if(!gs.length||!points.length)return;const kind=tool==='companyline'?'line':tool==='companyop'?(landingOrder?'landing':'operation'):'move';if(kind==='landing'&&(gs.some(g=>g.type!=='marine')||!rawControl(points[points.length-1])))return toast('해병만 선택하고 육지에 최종 목적지를 지정하세요.');if(kind==='operation'&&gs.some(g=>['guard','fire','reserve'].includes(g.role||branchRole[g.type])))return toast('지원·후방 병과는 이동 또는 선형 배치 명령을 사용하세요.');if(kind==='landing'&&!points.some(p=>!rawControl(p)))return toast('가상 지도에서 해상 경유점을 추가하세요.');if(kind==='line'&&points.length<2)return;const route=copy(points);snapshot();for(let i=0;i<gs.length;i++){const g=gs[i],ps=kind==='line'?[sample(route,gs.length===1?.5:i/(gs.length-1))]:copy(route);g.reserveHold=false;g.autoFollow=false;delete g.atlasCoverageJob;g.order={kind,points:ps,index:0};g.status='명령 대기'}setTool('select');refresh();toast(gs.length+'개 중대에 명령 전달')}
 const allocationCache=new WeakMap();
 function allocation(w){let f=allocationCache.get(w),ls=w.lines||[],groups=S.companyGroups.filter(g=>g.war===w.id),key=ls.map(l=>l.id).join('/')+'|'+countriesOf(w).map(s=>forceTypes.map(([k])=>w.forces[s][k]).join(',')).join('/')+'|'+groups.map(g=>[g.id,g.line,g.count,g.type].join(',')).join('/');if(f?.lines===ls&&f.key===key)return f.data;
  const data=new Map(),weights=ls.map(l=>Math.max(.001,lineLength(l.p))),sum=weights.reduce((a,b)=>a+b,0)||1;for(const l of ls)data.set(l.id,{[w.a]:emptyForce(),[w.b]:emptyForce()});
  for(const side of countriesOf(w))for(const [k] of forceTypes){const total=w.autoCompanySignature==null?w.forces[side][k]:0,parts=weights.map((v,i)=>({i,n:Math.floor(total*v/sum),r:total*v/sum%1}));let left=total-parts.reduce((a,p)=>a+p.n,0);parts.sort((a,b)=>b.r-a.r);for(let i=0;i<parts.length&&left>0;i++,left--)parts[i].n++;for(const p of parts)data.get(ls[p.i].id)[side][k]=p.n}
  for(const g of groups){const row=data.get(g.line)?.[g.owner];if(row)row[g.type]+=g.count}
  allocationCache.set(w,{lines:ls,key,data});return data
 }
 function frontlineCount(f){return forceTypes.reduce((n,[k])=>n+(branchProfile[k].front?(f[k]||0):0),0)}
 function mobility(f){let n=0,d=0;for(const [k] of forceTypes)if(branchProfile[k].front){const c=f[k]||0;n+=c*branchProfile[k].mob;d+=c}return d?n/d:1}
 function forcePower(w,side,f=forcesTotal(w,side)){return forceTypes.reduce((n,[k])=>n+(f[k]||0)*branchProfile[k].power,0)*(w.power?.[side]??100)/300}
 function forceHTML(w,side,prefix){const arrived=S.companyGroups.filter(g=>g.owner===side&&(g.autoWar===w.id||g.war===w.id)&&!g.transferPending&&!g.unplaced&&!g.eliminated&&g.active>0&&g.line),enroute=S.companyGroups.filter(g=>g.autoWar===w.id&&g.owner===side&&g.transferPending),gathering=w.mobilization?.phase==='assembly',supply=w.supplyStats?.[side],f=w.forces[side],target=gathering?w.mobilization.targets[side]:f,all=forcesTotal(w,side),r=personnelSync(w,side),sum=k=>Object.values(r).reduce((n,v)=>n+v[k],0);return '<div class="force-side"><b>'+esc(name(side))+'</b><span class="force-total">'+num(totalForce(all))+' 중대</span><div style="clear:both;font-size:12px;padding-top:6px">'+(gathering?'집결 '+num(arrived.length)+' / '+num(totalForce(target))+' 중대 · 목표 병력 '+num(forceTypes.reduce((n,[k])=>n+target[k]*personnelSize[k],0))+'명<br>':'')+'전선 배속 현역 '+num(sum('active'))+'명 / 정원 '+num(sum('cap'))+'명<br>전선 도착 <span data-assembly-war="'+esc(w.id)+'" data-assembly-side="'+esc(side)+'" data-assembly-kind="count">'+num(arrived.length)+'</span>중대 · <span data-assembly-war="'+esc(w.id)+'" data-assembly-side="'+esc(side)+'">'+num(arrived.reduce((n,g)=>n+g.active,0))+'</span>명<br>'+(w.mobilization?.rosterStatus?.shortfall?.[side]?'미생성 편제 '+num(w.mobilization.rosterStatus.shortfall[side])+'중대<br>':'')+'국가 전체 현역 '+num(countryPersonnel().get(side)?.active||0)+'명 / 전국 후방 예비 '+num(atlasReserveBank(w,side).available)+'명 (전쟁 간 공유)<br>'+(supply?'보급 '+Math.round(supply.average*100)+'% · 연결 '+num(supply.supplied)+'명 / 단절 '+num(supply.cut)+'명 · 추상 보급'+(supply.unknown?' · 도로 정보 미확인 '+num(supply.unknown)+'명':'')+'<br>':'')+(w.roleStats?.[side]?'후방 방어 '+num(w.roleStats[side].guard+w.roleStats[side].reserve)+' · 포격 지원 '+num(w.roleStats[side].shots)+'중대<br>':'')+(enroute.length?'게임 수송 대기열 '+num(enroute.length)+'중대<br>':'')+(w.stance?.[side]==='withdraw'?'전략적 후퇴 상태<br>':'')+'당일 −'+num(sum('dailyLost'))+' / +'+num(sum('dailyReplaced'))+' · 누적 전투 손실 '+num(sum('lost'))+' / 보충 '+num(sum('replaced'))+'</div>'+forceTypes.map(([key,label,role])=>'<div class="force-row"><span>'+label+'<small>'+role+' · '+num(r[key].active)+'/'+num(r[key].cap)+'명'+(all[key]!==f[key]?' · 독립 추가 '+num(all[key]-f[key])+'중대':'')+'</small></span><input aria-label="'+label+' 기본 자동 중대 수" type="number" min="0" max="2000" step="1" id="'+prefix+key+'" value="'+target[key]+'"></div>').join('')+'</div>'}
 const currentWar=()=>{state();return S.wars.find(w=>w.id===selectedWar&&countriesOf(w).includes(actor))||S.wars.find(w=>w.active&&countriesOf(w).includes(actor))||S.wars.find(w=>countriesOf(w).includes(actor))};
 function quad(a,b,c,d){
  const r=[a,b,d,c,a];if(r.some(p=>!p.every(Number.isFinite)))return null;
   if(Math.max(dist(a,c),dist(b,d))>ATLAS_FRONT_MAX_STEP*1.08||Math.max(dist(a,b),dist(c,d))>ATLAS_FRONT_MAX_EDGE)return null;
  const orient=(p,q,z)=>(q[0]-p[0])*(z[1]-p[1])-(q[1]-p[1])*(z[0]-p[0]);
  const crosses=(p,q,u,v)=>orient(p,q,u)*orient(p,q,v)<0&&orient(u,v,p)*orient(u,v,q)<0;
  if(crosses(a,b,d,c)||crosses(b,d,c,a))return null;
  let area=0;for(let i=1;i<r.length;i++)area+=orient(a,r[i-1],r[i]);return Math.abs(area)>1e-12?[[r]]:null
 }
 function valid(p,q,w,side){const enemy=side===w.a?w.b:w.a;for(const t of [.1,.25,.5,.75,1]){const c=rawControl(lerp(p,q,t));if(c!==enemy&&c!==side)return false}return true}

 // Abstract game sectors: a persistent company's actual coordinate determines its influence.

 // Fictional map-game terrain and siege rules. No real-world military model.
 let terrainRiverSource=null,terrainRiverBins=new Map();
 function gameRiverNear(p){
  if(terrainRiverSource!==G.rivers){terrainRiverSource=G.rivers;terrainRiverBins=new Map();
   for(const line of G.rivers||[])for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],e={a,b};for(let x=Math.floor(Math.min(a[0],b[0])*2);x<=Math.floor(Math.max(a[0],b[0])*2);x++)for(let y=Math.floor(Math.min(a[1],b[1])*2);y<=Math.floor(Math.max(a[1],b[1])*2);y++){const k=x+','+y;let row=terrainRiverBins.get(k);if(!row)terrainRiverBins.set(k,row=[]);row.push(e)}}
  }
  const x=Math.floor(p[0]*2),y=Math.floor(p[1]*2);for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const e of terrainRiverBins.get(i+','+j)||[])if(projection(p,e.a,e.b).d<.055)return true;return false
 }
 // Broad, hand-authored terrain zones: approximate map art, not elevation data.
 const gameMountainZones=[[10,46,7,2.2],[24,45,5,3],[45,42,9,3],[70,35,16,7],[90,32,16,5],[104,31,9,7],[-113,42,8,20],[-72,-20,5,30],[135,-5,8,3],[128,38,2,5],[138,36,3,6],[15,65,5,8],[35,-2,6,12],[50,31,10,5]];

 function fortDay(){
  for(const f of S.forts||[]){
   const owner=rawControl(f.p);
   if(owner&&owner!==f.owner){f.owner=owner;f.integrity=Math.min(f.integrity,.20);f.captured=true}
   if(owner!==f.owner)continue;
   if(f.build<1)f.build=Math.min(1,f.build+1/(f.kind==='city'?12:8)/f.level);
   else if((f.lastBattle||0)<S.time-86400000*2)f.integrity=Math.min(1,f.integrity+.012)
  }
 }

 let fortIndexSource=null,fortIndexCount=-1,fortIndex=new Map();
 function gameFortNear(p){
  const forts=S.forts||[];if(fortIndexSource!==forts||fortIndexCount!==forts.length){fortIndexSource=forts;fortIndexCount=forts.length;fortIndex=new Map();for(const f of forts){const key=Math.floor(f.p[0]*4)+','+Math.floor(f.p[1]*4);let row=fortIndex.get(key);if(!row)fortIndex.set(key,row=[]);row.push(f)}}
  let best=null,score=0;const x=Math.floor(p[0]*4),y=Math.floor(p[1]*4);
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const f of fortIndex.get(i+','+j)||[]){if(f.build<1||f.integrity<=0||dist(p,f.p)>(f.kind==='city'?.22:.13))continue;const value=f.level*f.integrity;if(value>score){best=f;score=value}}
  return best
 }
 function gameTerrain(p){
  let city=null,bd=.16;for(const c of S.cities||[]){const d=dist(c.p,p);if(d<bd){bd=d;city=c}}
  const river=gameRiverNear(p),mountain=gameMountainZones.some(([x,y,rx,ry])=>((p[0]-x)/rx)**2+((p[1]-y)/ry)**2<1);
  return {city,river,mountain,fort:gameFortNear(p)}
 }
 function gamePocketSide(w,l){return l.closed?(l.pocket==='a'?w.a:l.pocket==='b'?w.b:areaRing(l.p)>0?w.a:w.b):null}

 // Small closed loops are simplified as a sandbox surrender event, not real-world planning.
 function minorGamePocket(w,l){
  if(!l.closed||l.p.length<4)return null;
  const ring=l.boundary||l.p,box=bounds(ring),owner=gamePocketSide(w,l);
  if(!owner)return null;
  const inside=p=>p[0]>=box[0]&&p[0]<=box[2]&&p[1]>=box[1]&&p[1]<=box[3]&&ringContains(p,ring);
  const contained=S.companyGroups.filter(g=>g.owner===owner&&inside(g.p));
  if(contained.some(g=>!g.eliminated&&!g.surrendered&&g.active>0))return null;
  const resolved=contained.length>0&&contained.every(g=>g.eliminated||g.surrendered||g.active===0);
  // Empty closed game regions may be resolved independently of their drawn area.
  if(!Number.isFinite(areaRing(ring))||Math.abs(areaRing(ring))<1e-12)return null;
  if(!resolved&&(S.cities||[]).some(c=>inside(c.p)&&rawControl(c.p)===owner))return null;
  if(!resolved&&(S.forts||[]).some(f=>f.owner===owner&&f.level>=3&&f.build>=1&&f.integrity>.25&&inside(f.p)))return null;
  return {owner,ring,box,inside}
 }
 function settleMinorPockets(w,lines){
  let changed=false;for(const l of lines){
   const p=minorGamePocket(w,l);if(!p)continue;const other=p.owner===w.a?w.b:w.a;if(!w.auto[other]||country(other)?.mode==='정지')continue;
   try{
    const shape=[[p.ring]],area=clip.intersection(shape,region(p.owner,p.box));if(!area.length)continue;
    const ringArea=Math.abs(areaRing(p.ring)),actual=area.reduce((n,poly)=>n+Math.abs(areaRing(poly[0]))-poly.slice(1).reduce((a,r)=>a+Math.abs(areaRing(r)),0),0);
    if(actual<ringArea*.96)continue;
    let captured=0;personnelSync(w,p.owner);
    for(const g of S.companyGroups){if(g.owner!==p.owner||g.eliminated||g.surrendered||g.active>0||!p.inside(g.p))continue;if(g.autoWar&&g.autoWar!==w.id)continue;captured+=gameSurrender(w,g)}
    S.occ.push({owner:other,polys:area,warVector:true,warId:w.id});w.surrendered=(w.surrendered||0)+captured;w.minorPockets=(w.minorPockets||0)+1;changed=true;
   }catch(e){w.geometryError=String(e.message||e)}
  }
  if(changed){const box=lineBounds(lines,.3);if(box)reconcile(w,lines,box);territoryCache.delete(w);allocationCache.delete(w)}
  return changed
 }

 // Board topology only: classify disconnected drawn pieces, not real supply routes.
 const atlasDetachedCache=new WeakMap();
 function atlasDetachedPieces(w,lines){
  const open=lines.filter(l=>!l.closed&&l.p.length>1);if(!open.length)return [];
  const prior=atlasDetachedCache.get(w),base=JSON.stringify(S.base);
  if(prior&&prior.lines===lines&&prior.occ===S.occ&&prior.n===S.occ.length&&prior.claims===S.claims&&prior.cn===S.claims.length&&prior.geo===G.countries&&prior.base===base)return prior.pieces;
  const pieces=[],box=lineBounds(lines,.85);if(!box)return pieces;
  try{
   const entry=territoryCache.get(w),reusable=entry?.working&&entry.occ===S.occ&&entry.occCount===S.occ.length&&entry.claims===S.claims&&entry.claimCount===S.claims.length&&entry.geo===G.countries&&entry.base===base&&entry.box[0]<=box[0]&&entry.box[1]<=box[1]&&entry.box[2]>=box[2]&&entry.box[3]>=box[3];
   const limit=reusable?entry.box:box;
   const areas=reusable?entry.working:{[w.a]:region(w.a,box),[w.b]:region(w.b,box)};
   for(const side of [w.a,w.b]){
    const polys=areas[side]||[];if(polys.length<2)continue;
    const rows=polys.map(poly=>({poly,box:bounds(poly[0]),area:Math.abs(areaRing(poly[0]))})).sort((a,b)=>b.area-a.area);
    const enemy=side===w.a?w.b:w.a;
    // Ignore the main piece, crop edges, and pre-existing disconnected legal map pieces.
    const legalPolys=G.countries.filter(g=>S.base[g.id]===side).flatMap(g=>g.polys||[]);
    for(const row of rows.slice(1)){
     const b=row.box;if(b[0]<=limit[0]+1e-6||b[1]<=limit[1]+1e-6||b[2]>=limit[2]-1e-6||b[3]>=limit[3]-1e-6)continue;
     const border=contactLines([row.poly],areas[enemy]||[]).filter(l=>!l.closed);if(!border.length)continue;
     // Only a separation within an originally shared legal polygon qualifies.
     const anchor=row.poly[0][0],main=rows[0].poly[0][0],same=legalPolys.some(p=>{const b=bounds(p[0]);return [anchor,main].every(q=>q[0]>=b[0]-1e-6&&q[0]<=b[2]+1e-6&&q[1]>=b[1]-1e-6&&q[1]<=b[3]+1e-6)});
     if(!same)continue;
     const match=makeCompanyFrontIndex(open)(sample(border[0].p,.5));if(match&&match.d<.003)pieces.push({side,poly:row.poly,box:b,l:match.l});
    }
   }
  }catch(e){return []}
  atlasDetachedCache.set(w,{lines,occ:S.occ,n:S.occ.length,claims:S.claims,cn:S.claims.length,geo:G.countries,base,pieces});return pieces
 }
 function pocketUnits(w,lines){
  const pockets=lines.filter(l=>l.closed&&l.p.length>3).map(l=>({l,side:gamePocketSide(w,l),ring:l.boundary||l.p,box:bounds(l.boundary||l.p)})),detached=atlasDetachedPieces(w,lines);
  for(const g of S.companyGroups){if(g.eliminated||g.surrendered||(g.war!==w.id&&g.autoWar!==w.id))continue;
   const inBox=x=>x.side===g.owner&&g.p[0]>=x.box[0]&&g.p[0]<=x.box[2]&&g.p[1]>=x.box[1]&&g.p[1]<=x.box[3];
   const p=pockets.find(x=>inBox(x)&&ringContains(g.p,x.ring))||detached.find(x=>inBox(x)&&contains(g.p,[x.poly]));
   if(p){g.isolated=true;if(g.isolationChecked!==S.time){g.isolationDays=(g.isolationDays||0)+1;g.isolationChecked=S.time}g.pocketLine=p.l.id}else{g.isolated=false;g.isolationDays=0;g.emptySupplyDays=0;g.pocketLine=null;g.pocketCarry=0;delete g.isolationChecked}
  }
 }
 // Abstract sandbox balance; reversible low-readiness state is distinct from removal.
 function gameReadiness(g){return clamp((g.active||0)/Math.max(1,personnelSize[g.type]),0,1)}
 function gamePocketOutcome(g){
  if(!g.isolated||g.eliminated||g.surrendered)return 'hold';
  // A fixed fictional game-turn expiry, independent of real-world attrition models.
  return (g.isolationDays||0)>=14?'surrender':'hold'
 }
 function pocketAttrition(w){
  let trapped=0,loss=0;for(const g of S.companyGroups){if((g.war!==w.id&&g.autoWar!==w.id)||!g.isolated||g.active<=0)continue;trapped+=g.active;
   const r=w.personnel?.[g.owner]?.[g.type];if(!r)continue;
   if(g.pocketAttritionDay===S.time)continue;g.pocketAttritionDay=S.time;
   g.emptySupplyDays=(g.supply??1)<=.001?(g.emptySupplyDays||0)+1:0;
   if(gamePocketOutcome(g)==='surrender'){const captured=gameSurrender(w,g);w.surrendered=(w.surrendered||0)+captured;continue}
   const expected=g.active*Math.min(.012,.0015+(g.isolationDays||0)*.0005)*(1-(g.supply??1))+(g.pocketCarry||0),n=Math.min(g.active,r.active,Math.floor(expected));g.pocketCarry=expected-Math.floor(expected);
   g.active-=n;r.active-=n;r.lost+=n;r.dailyLost+=n;loss+=n;if(!g.active){g.eliminated=true;g.unplaced=true;g.order=null;g.line=null;g.transferPending=false;delete g.assemblyRoute}g.status=g.active?'포위 · 보급 단절':'전투 불능'
  }return {trapped,loss}
 }
 // Game-only local influence. Equal arc-length cells use a cached spatial index, never a global average.
 const atlasSectorGeometry=new WeakMap();
 function atlasSectorLayout(l){
  const line=l.p,prior=atlasSectorGeometry.get(line);if(prior)return prior;
  const len=Math.max(.001,lineLength(line)),count=clamp(Math.ceil(len/.13),1,640),closed=!!l.closed,spacing=len/count;
  const centers=Array.from({length:count},(_,i)=>sample(line,(i+.5)/count)),size=.22,bins=new Map();let offset=0;
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],length=dist(a,b);if(length<1e-10)continue;
   const dx=b[0]-a[0],dy=b[1]-a[1],e={x:a[0],y:a[1],dx,dy,inv:1/(dx*dx+dy*dy),offset,length};offset+=length;
   for(let x=Math.floor((Math.min(a[0],b[0])-.24)/size);x<=Math.floor((Math.max(a[0],b[0])+.24)/size);x++)for(let y=Math.floor((Math.min(a[1],b[1])-.24)/size);y<=Math.floor((Math.max(a[1],b[1])+.24)/size);y++){const k=x+','+y;let row=bins.get(k);if(!row)bins.set(k,row=[]);row.push(e)}
  }
  const locate=p=>{let best=null,bd=.24*.24,station=0;for(const e of bins.get(Math.floor(p[0]/size)+','+Math.floor(p[1]/size))||[]){const px=p[0]-e.x,py=p[1]-e.y,t=Math.max(0,Math.min(1,(px*e.dx+py*e.dy)*e.inv)),dx=px-e.dx*t,dy=py-e.dy*t,d=dx*dx+dy*dy;if(d<bd){bd=d;station=e.offset+e.length*t;best=e}}return best?{d:Math.sqrt(bd),t:Math.max(0,Math.min(1,station/len))}:null};
  const slot=i=>closed?(i%count+count)%count:clamp(i,0,count-1);
  const layout={len,count,closed,spacing,centers,locate,slot};atlasSectorGeometry.set(line,layout);return layout
 }
 function gameCombatModifiers(v,attacker){
  const t=v.terrain||{},defender=-attacker,A=attacker===1,own=A?v.a:v.b,enemy=A?v.b:v.a,guardOwn=A?v.guardA:v.guardB,guardEnemy=A?v.guardB:v.guardA;
  const supportOwn=A?v.fireA:v.fireB,supportEnemy=A?v.fireB:v.fireA,scout=A?v.scoutA:v.scoutB;
  let attack=own*(1+Math.min(.22,(scout||0)*.045))+Math.min(own*.55,supportOwn||0)*.7;
  let defense=enemy+(guardEnemy||0)*.8+Math.min((enemy+(guardEnemy||0))*.55,supportEnemy||0)*.55;
  let defenseBonus=1.10,move=1;
  defenseBonus*=1+Math.min(.22,.08*Math.min(A?v.antiB||0:v.antiA||0,A?v.armorA||0:v.armorB||0));
  if(t.river){defenseBonus*=1.33;move*=.72}
  if(t.mountain){defenseBonus*=1.38;move*=.65}
  if(t.city){defenseBonus*=1.46;move*=.59;defenseBonus=1+(defenseBonus-1)*(1-clamp(v.siege||0,0,1)*.70)}
  const fort=t.fort;if(fort&&v.fortSide===defender){defenseBonus*=1+.20*fort.level*fort.integrity;move/=1+.23*fort.level*fort.integrity}
  const specialist=A?v.specialA:v.specialB;if(t.mountain&&specialist>0){defenseBonus=1+(defenseBonus-1)*(1-.25*specialist);move=Math.min(1,move*(1+.30*specialist))}
  if(v.pocketSide===attacker)attack*=.82;if(v.pocketSide===defender)defense*=.86;
  // Both sides use the same normalized rules, including defensive support and local readiness.
  const supply=clamp((A?v.supplyA:v.supplyB)??1,0,1);attack*=.45+.55*supply;move*=.30+.70*supply;
  defense*=defenseBonus;
  return {pressure:(attack-defense)/Math.max(.001,attack+defense),move,defenseBonus,attack,defense}
 }
 function sectorDecision(v,autoA,autoB){
  const a=gameCombatModifiers(v,1),b=gameCombatModifiers(v,-1),occupied=(v.a||0)+(v.b||0)+(v.guardA||0)+(v.guardB||0)>1e-8;
  // Advantage is a signed game score, not a probability or a declared win.
  const score=!occupied?0:clamp((a.pressure-b.pressure)/2,-1,1);
  const canA=autoA&&v.frontA>.015&&(v.supplyA??1)>.04&&a.pressure>.055;
  const canB=autoB&&v.frontB>.015&&(v.supplyB??1)>.04&&b.pressure>.055;
  const sign=canA&&(!canB||a.pressure>b.pressure+.025)?1:canB&&(!canA||b.pressure>a.pressure+.025)?-1:0;
  if(!sign)return {sign:0,step:0,score,occupied,defense:true};
  const m=sign===1?a:b,gap=clamp((m.pressure-.055)/.945,0,1),mob=clamp(sign===1?v.mobA:v.mobB,.55,1.65),front=sign===1?v.frontA:v.frontB;
  // Pace continuously varies without the old top-end saturation at a single movement distance.
  const step=.031*(.10*gap+.90*gap**1.55)*(.62+.38*mob/1.65)*clamp(front/.85,.12,1)*m.move;
  return {sign,step:clamp(step,0,.031),score,occupied}
 }
 function atlasAutoFlags(w){return [!!w.auto?.[w.a]&&country(w.a)?.mode!=='정지',!!w.auto?.[w.b]&&country(w.b)?.mode!=='정지']}
 function sectorModel(w,l,groupIndex){
  const {count,len,closed,spacing,centers,locate,slot}=atlasSectorLayout(l),members=new Map();
  const cell=()=>({forces:emptyForce(),guard:0,anti:0,fire:0,weight:0,supply:0});
  const cells=centers.map(()=>({[w.a]:cell(),[w.b]:cell()}));
  const roster=groupIndex?groupIndex.get(l.id)||[]:S.companyGroups;
  for(const g of roster){
   if(g.transferPending||g.unplaced||g.war!==w.id||g.line!==l.id||(g.owner!==w.a&&g.owner!==w.b)||!branchProfile[g.type]||g.eliminated||g.surrendered)continue;
   const active=g.active??personnelSize[g.type];if(!(active>0))continue;
   const role=g.role||branchRole[g.type]||'line',support=role==='guard'||role==='reserve'||role==='fire';
   const hit=locate(g.p);if(!hit||hit.d>(support?.22:.115))continue;
   const x=clamp(hit.t,0,1)*count-.5,primary=slot(Math.round(x));members.set(g,primary);
   const lo=Math.floor(x),r=x-lo,first=slot(lo),second=slot(lo+1),weights=first===second?1:.28*(1-r)+(primary===first?.72:0);
   const supply=clamp(g.supply??1,0,1),strength=clamp(active/personnelSize[g.type],0,1)*(.35+.65*supply)*clamp(1-hit.d/(support?.44:.25),.45,1),power=branchProfile[g.type].power*(w.power?.[g.owner]??100)/300;
   const add=(i,weight)=>{
    if(weight<=0)return;const c=cells[i][g.owner],value=strength*weight,base=value*power;
    c.weight+=value;c.supply+=value*supply;
    if(role==='guard'||role==='reserve'){c.guard+=base;if(g.type==='td'||g.type==='at')c.anti+=value}
    else if(role==='fire'){if(g.fireDay===S.time)c.fire+=base}
    else c.forces[g.type]+=value;
   };
   add(first,weights);if(first!==second)add(second,1-weights);
  }
  const measures=(side,f)=>{let power=0,front=0,mob=0;for(const [k] of forceTypes){const n=f[k]||0,profile=branchProfile[k];power+=n*profile.power;if(profile.front){front+=n;mob+=n*profile.mob}}return{power:power*(w.power?.[side]??100)/300,front,mob:front?mob/front:1}};
  const pocket=gamePocketSide(w,l),values=cells.map((row,i)=>{
   const a=row[w.a],b=row[w.b],fa=a.forces,fb=b.forces,p=centers[i],terrain=gameTerrain(p),cityKey=terrain.city?.id;
   const ma=measures(w.a,fa),mb=measures(w.b,fb);return {a:ma.power,b:mb.power,guardA:a.guard,guardB:b.guard,fireA:a.fire,fireB:b.fire,scoutA:fa.recon,scoutB:fb.recon,antiA:a.anti,antiB:b.anti,armorA:fa.lt+fa.armor+fa.ht,armorB:fb.lt+fb.armor+fb.ht,terrain,fortSide:terrain.fort?.owner===w.a?1:terrain.fort?.owner===w.b?-1:0,pocketSide:pocket===w.a?1:pocket===w.b?-1:0,siege:cityKey?(w.sieges?.[cityKey]?.progress||0):0,cityKey,frontA:ma.front,frontB:mb.front,mobA:ma.mob,mobB:mb.mob,specialA:fa.mountain/Math.max(.01,ma.front),specialB:fb.mountain/Math.max(.01,mb.front),supplyA:a.weight?a.supply/a.weight:1,supplyB:b.weight?b.supply/b.weight:1,p}
  });
  const flags=atlasAutoFlags(w),decisions=values.map(v=>sectorDecision(v,...flags)),idx=t=>slot(Math.round(clamp(t,0,1)*count-.5));return {count,len,closed,values,members,centers,decisions,at:t=>values[idx(t)],decisionAt:t=>decisions[idx(t)]}
 }
 // Shared daily snapshot means casualty, siege, and area decisions see the same cells.
 function atlasDailySectors(w,lines){
  const index=new Map();for(const g of S.companyGroups){if(g.war!==w.id||!g.line)continue;let row=index.get(g.line);if(!row)index.set(g.line,row=[]);row.push(g)}
  const models=new Map();for(const l of lines)if(l.p.length>=2)models.set(l.id,sectorModel(w,l,index));
  return {index,models}
 }
 function atlasSectorReport(w,lines,models){
  const totals=[0,0,0,0,0,0],rows=[];
  for(const l of lines){const m=models.get(l.id);if(!m)continue;const bins=[0,0,0,0,0,0],cells=m.decisions.map((d,i)=>{
   const score=clamp(Math.round(d.score*100),-100,100),tier=!d.occupied?5:score>=50?0:score>=12?1:score<=-50?4:score<=-12?3:2;
   bins[tier]++;totals[tier]++;
   return [score,Math.round(d.step*1e5),d.sign,tier,...m.centers[i].map(x=>Math.round(x*1e4)/1e4)]
  });rows.push({id:l.id,p:m.centers[Math.floor(m.count/2)],bins,cells,closed:!!l.closed})}
  return {day:w.days,totals,rows}
 }
 function updateGameSieges(w,model){
  w.sieges??={};w.defenseStats??={city:0,river:0,mountain:0,held:0,defensive:0};
  for(const v of model.values){
   if(v.terrain.river)w.defenseStats.river++;if(v.terrain.mountain)w.defenseStats.mountain++;
   const d=sectorDecision(v,...atlasAutoFlags(w));if(!d.sign)w.defenseStats.held++;if((v.terrain.city||v.terrain.river||v.terrain.mountain||v.terrain.fort)&&v.a>0&&v.b>0)w.defenseStats.defensive++;
   const fort=v.terrain.fort;if(fort&&fort.lastBattle!==S.time&&v.fortSide){const attacker=-v.fortSide,enabled=w.auto[attacker===1?w.a:w.b],m=gameCombatModifiers(v,attacker);if(enabled&&m.pressure>-.22&&(attacker===1?v.frontA:v.frontB)>.001){fort.lastBattle=S.time;fort.integrity=Math.max(0,fort.integrity-(.015+.045*Math.max(0,m.pressure)));}}if(!v.cityKey)continue;w.defenseStats.city++;
   const c=v.terrain.city,owner=rawControl(c.p);if(owner!==w.a&&owner!==w.b)continue;
   const defending=owner===w.a?1:-1,attacking=-defending,m=gameCombatModifiers(v,attacking),enabled=w.auto[attacking===1?w.a:w.b];
   let r=w.sieges[v.cityKey];if(!r||r.owner!==owner)r=w.sieges[v.cityKey]={name:c.name,owner,progress:0,days:0,last:-1};
   if(r.last===w.days)continue;r.last=w.days;
   if(enabled&&m.pressure>-.20&&(attacking===1?v.frontA:v.frontB)>.001){r.days++;r.progress=clamp(r.progress+.025+Math.max(0,m.pressure)*.055,0,1)}
   else r.progress=Math.max(0,r.progress-.025)
  }
 }
 // Geometric correspondence: a detailed boundary retains its residual offset from the control curve.
 function atlasBoundaryOffset(p,d0,d1,f){return [p[0]+d0[0]+(d1[0]-d0[0])*f,p[1]+d0[1]+(d1[1]-d0[1])*f]}
 function atlasOutlineStations(exact,curve,stations,fallback){
  if(exact.length<3||curve.length<3)return fallback;
  const n=exact.length,out=[0];let cursor=0;
  for(let i=1;i<n-1;i++){
   while(cursor+1<stations.length-1&&stations[cursor+1]<fallback[i])cursor++;
   let best=Infinity,t=fallback[i];
   for(let j=Math.max(0,cursor-3);j<=Math.min(curve.length-2,cursor+3);j++){
    const hit=projection(exact[i],curve[j],curve[j+1]),at=stations[j]+(stations[j+1]-stations[j])*hit.t;
    if(hit.d<best){best=hit.d;t=at}
   }
   // Keep every source vertex distinct, including vertices projecting onto the same endpoint.
   const low=out[i-1]+1e-9,high=1-(n-1-i)*1e-9;
   out.push(clamp(t*.999+fallback[i]*.001,low,high));
  }
  out.push(1);return out
 }
 // Sector displacement is tied to an actual nearby combat company.
 const ATLAS_FRONT_MAX_STEP=.031,ATLAS_FRONT_MAX_EDGE=.095;
 function atlasFrontSupport(w,l,index){
  const bins=new Map(),size=.12;
  for(const g of index?.get(l.id)||[]){
   if((g.owner!==w.a&&g.owner!==w.b)||g.transferPending||g.unplaced||g.eliminated||g.surrendered||!(g.active>0)||!branchProfile[g.type]?.front||g.order)continue;
   const role=g.role||branchRole[g.type]||'line';if(role==='guard'||role==='reserve'||role==='fire')continue;
   const key=Math.floor(g.p[0]/size)+','+Math.floor(g.p[1]/size);let row=bins.get(key);if(!row)bins.set(key,row=[]);row.push(g)
  }
  return (p,side)=>{
   const x=Math.floor(p[0]/size),y=Math.floor(p[1]/size);let best=null,dd=.105;
   for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const g of bins.get(i+','+j)||[]){
    if(g.owner!==side)continue;const d=dist(p,g.p);if(d<dd){dd=d;best=g}
   }
   return best
  }
 }
 const oGroup=o=>o.group||o.id;function advance(w,l,working,forces,batch){
  const old=l.p;if(old.length<2)return 0;const supported=atlasFrontSupport(w,l,batch?.groupIndex),next=old.map(p=>p.slice()),moved=old.map(()=>0),closed=!!l.closed||old.length>3&&dist(old[0],old[old.length-1])<1e-6;
  const candidates=new Map();const active=w.orders.filter(o=>o.line===l.id&&o.status!=='cancelled'),[autoA,autoB]=atlasAutoFlags(w),model=batch?.models?.get(l.id)||sectorModel(w,l,batch?.groupIndex);updateGameSieges(w,model);
  const lengths=[0];for(let i=1;i<old.length;i++)lengths.push(lengths[i-1]+dist(old[i-1],old[i]));
  const total=lengths[lengths.length-1]||1;
  for(let i=0;i<old.length;i++){
   if(closed&&i===old.length-1)continue;
   const p=old[i],span=Math.min(4,Math.max(1,Math.floor((old.length-1)/5))),left=closed?(i-span+old.length-1)%(old.length-1):Math.max(0,i-span),right=closed?(i+span)%(old.length-1):Math.min(old.length-1,i+span),n=normal(old[left],old[right]);
   const v=model.at(lengths[i]/total),d=model.decisionAt?model.decisionAt(lengths[i]/total):sectorDecision(v,autoA,autoB),order=active.find(o=>i>=o.first&&i<=o.last);
   let side,goal,step;
   if(order){
    side=order.side;const sign=side===w.a?1:-1;
    if(order.status==='reached')continue;
    if(d.sign===sign){const target=order.targets[i-order.first];if(!target)continue;const distance=dist(p,target);if(distance<1e-6)continue;step=Math.min(distance,d.step*1.25);goal=lerp(p,target,step/distance)}
    else if(d.sign===-sign){side=d.sign===1?w.a:w.b;step=d.step;goal=[p[0]-n[0]*step*d.sign,p[1]-n[1]*step*d.sign]}
    else continue;
   }else{
    if(!d.sign||d.step<1e-6)continue;side=d.sign===1?w.a:w.b;step=d.step;goal=[p[0]-n[0]*step*d.sign,p[1]-n[1]*step*d.sign]
   }
   const company=supported(p,side);if(!company)continue;
    const delta=dist(p,goal);if(!Number.isFinite(delta)||delta<1e-7)continue;
    if(delta>ATLAS_FRONT_MAX_STEP)goal=lerp(p,goal,ATLAS_FRONT_MAX_STEP/delta);
    const enemy=side===w.a?w.b:w.a;
   if(!valid(p,goal,w,side)||rawControl(goal)!==enemy)continue;
   const proximity=dist(company.p,p),previous=candidates.get(company.id);
   if(!previous||proximity<previous.proximity)candidates.set(company.id,{company,side,i,p,goal,proximity})
  }
  // Each live formation earns one short stroke, not an entire displaced front segment.
  // Straight-edged overlapping footprints combine naturally; gaps remain until another brush reaches them.
  const strokes=[];
  for(const {company,side,i,p,goal} of candidates.values()){
   const r=.041+Math.min(.013,(branchProfile[company.type]?.mob||1)*.008),depth=Math.min(.023,r*.55);
   const ring=atlasBrushRing(p,goal,r,depth);
   if(ring.length<4)continue;
   batch.groups[side].push([[ring]]);strokes.push({brush:true,war:w.id,id:l.id,owner:side,from:p.slice(),to:goal.slice(),r,depth});
   next[i]=goal;moved[i]=side===w.a?1:-1
  }
  if(closed){next[next.length-1]=next[0].slice();moved[moved.length-1]=moved[0]}
  if(!strokes.length)return 0;
  batch.moves.push({l,next,active,movement:strokes.length,strokes});
  return strokes.length
 }
 // Reject a vector-clip result that covers more ground than its actual local strips.
 function atlasVectorArea(polys){
  return (polys||[]).reduce((sum,p)=>sum+Math.max(0,Math.abs(areaRing(p[0]||[]))-(p.slice(1)||[]).reduce((h,r)=>h+Math.abs(areaRing(r)),0)),0)
 }
 function atlasMotionFollowsFront(m,lines){
  if(!m.to?.length)return false;
  const samples=[0,.2,.4,.6,.8,1],last=m.to.length-1;
  const boxes=lines.map(l=>({l,b:bounds(l.p)}));
  let good=0;
  for(const t of samples){
   const p=m.to[Math.min(last,Math.round(t*last))];let best=Infinity;
   for(const {l,b} of boxes){
    if(p[0]<b[0]-.07||p[0]>b[2]+.07||p[1]<b[1]-.07||p[1]>b[3]+.07)continue;
    for(let i=1;i<l.p.length;i++){const d=projection(p,l.p[i-1],l.p[i]).d;if(d<best)best=d;if(best<.018)break}
    if(best<.018)break
   }
   if(best<.055)good++;
  }
  return good>=5
 }

 function commitBatch(w,batch,working){
  const patches=[];try{
   for(const side of countriesOf(w)){const qs=batch.groups[side];if(!qs.length)continue;const enemy=side===w.a?w.b:w.a;
    // One boolean operation per side against a shared start-of-turn area.
    const proposed=atlasVectorArea(qs.flat()),swept=clip.union(...qs);if(!swept.length)continue;
     if(atlasVectorArea(swept)>proposed*1.035+1e-7)throw Error('brush union exceeded proposed area');
     const bb=lineBounds(swept.map(p=>({p:p[0]})),.0001);if(!bb)continue;const def=working?working[enemy]:region(enemy,bb),area=clip.intersection(swept,def);
     if(atlasVectorArea(area)>proposed*1.035+1e-7)throw Error('brush growth exceeded source geometry');
     if(area.length)patches.push({owner:side,polys:area,warVector:true,warId:w.id})}
   if(!patches.length)return 0;
   if(working){const oldA=working[w.a],oldB=working[w.b],pa=patches.find(p=>p.owner===w.a)?.polys||[],pb=patches.find(p=>p.owner===w.b)?.polys||[];
    const a=union(subtract(oldA,pb),pa),b=working.domain?subtract(working.domain,a):union(subtract(oldB,pa),pb);working[w.a]=a;working[w.b]=b}
   S.occ.push(...patches);for(const p of patches)w.taken[p.owner]=(w.taken[p.owner]||0)+1;
   for(const m of batch.moves){for(const o of m.active){let sum=0;for(let i=o.first;i<=o.last;i++)sum+=dist(m.next[i],o.targets[i-o.first]);o.remaining=sum/(o.last-o.first+1);o.progress=clamp(1-o.remaining/Math.max(o.initial,.000001),0,1);if(o.remaining<1e-6){o.status='reached';o.progress=1}}}
   batch.appliedOwners=new Set(patches.map(p=>p.owner));return batch.moves.reduce((n,m)=>n+m.movement,0)
  }catch(e){w.geometryError=String(e.message||e);return 0}
 }
 // Ownership and its exact polygon contact line commit as one transaction.
 function commitAndReconcile(w,batch,working,lines,box){
  const occ=S.occ,occCount=occ.length,oldA=working?.[w.a],oldB=working?.[w.b],oldOrders=w.orders.map(o=>({...o})),oldTaken={...w.taken},oldTopology=w.topology,oldVersion=w.topologyVersion,oldFront=w.stats.front;
  const changed=commitBatch(w,batch,working);
  if(!changed&&occ.length===occCount)return 0;
  if(!changed||!reconcile(w,lines,box,working)){
   occ.length=occCount;S.occ=occ;
   if(working){working[w.a]=oldA;working[w.b]=oldB}
   w.orders=oldOrders;w.taken=oldTaken;w.lines=lines;w.topology=oldTopology;w.topologyVersion=oldVersion;w.stats.front=oldFront;
   
   return 0
  }
  compactWar(w);return changed
 }
 const territoryCache=new WeakMap();function warTurn(){state();fortDay();moveCompanies();resolveCompanyOperations();assignCompanies();for(const w of S.wars.filter(w=>w.active)){w.days++;let lines=ensure(w);const stale=atlasValidateAssignments(w,lines);if(mobilizationDay(w,lines)){delete w.sectorReport;continue;}if(stale&&lines.length)syncAutoCompanies(w,false);gameCityState(w);updateRoadAssembly(w);if(lines.length&&w.autoCompanySignature!==autoSignature(w))syncAutoCompanies(w);pocketUnits(w,lines);supplyTick(w);gameStance(w);roleDaily(w);const daily=atlasDailySectors(w,lines);w.sectorReport=atlasSectorReport(w,lines,daily.models);personnelDay(w,lines,daily);updateCompanyStrength(w);w.pocketStats=pocketAttrition(w);w.defenseStats={city:0,river:0,mountain:0,held:0,defensive:0};delete w.geometryError;w.stats={front:lines.length,changes:0,losses:Object.values(w.personnel).reduce((n,rows)=>n+Object.values(rows).reduce((x,r)=>x+r.dailyLost,0),0)};if(!w.auto[w.a]&&!w.auto[w.b]){syncAutoCompanies(w,true);continue;}const beforeBox=lineBounds(lines,.15);if(beforeBox){let working=null,entry=territoryCache.get(w);const baseVersion=JSON.stringify(S.base);if(entry&&entry.geo===G.countries&&entry.claims===S.claims&&entry.claimCount===S.claims.length&&entry.occ===S.occ&&entry.occCount===S.occ.length&&entry.base===baseVersion&&entry.box[0]<=beforeBox[0]&&entry.box[1]<=beforeBox[1]&&entry.box[2]>=beforeBox[2]&&entry.box[3]>=beforeBox[3])working=entry.working;else try{const box=lineBounds(lines,.85),a=region(w.a,box),b=region(w.b,box);const domain=union(a,b);working={[w.a]:a,[w.b]:subtract(domain,a),domain};entry={box,working,geo:G.countries,claims:S.claims,claimCount:S.claims.length,base:baseVersion};territoryCache.set(w,entry)}catch(e){w.geometryError=String(e.message||e);entry=null;territoryCache.delete(w)}
const batch={groups:{[w.a]:[],[w.b]:[]},moves:[],groupIndex:daily.index,models:daily.models};for(const l of lines)advance(w,l,working,null,batch);w.stats.changes=commitAndReconcile(w,batch,working,lines,entry?.box||beforeBox);if(w.stats.changes&&batch.appliedOwners&&w.sectorReport){const rows=new Map(w.sectorReport.rows.map(r=>[r.id,r]));for(const m of batch.moves){const r=rows.get(m.l.id);if(!r)continue;r.strokes=[0,0];for(const q of m.strokes)if(batch.appliedOwners.has(q.owner))r.strokes[q.owner===w.a?0:1]++}}if(entry){entry.occ=S.occ;entry.occCount=S.occ.length}if(w.stats.changes){allocationCache.delete(w);
  }}atlasValidateAssignments(w,w.lines||[]);atlasCoverageJobs(w,w.lines||[]);syncAutoCompanies(w,true);w.commandStats=atlasCommandSummary(w);if(w.stats.changes)gameCityState(w);if(w.stats.changes&&lines.length){S.battles.unshift({id:uid(),date:date(),front:w.id,name:name(w.a)+' / '+name(w.b)+' 국지 전선 변화 · '+(w.sectorReport?.rows||[]).reduce((n,r)=>n+(r.strokes?.[0]||0),0)+' / '+(w.sectorReport?.rows||[]).reduce((n,r)=>n+(r.strokes?.[1]||0),0)+' 공세 획',terrain:'다각형 접촉선',won:true,loss:w.stats.losses,p:lines[0].p[Math.floor(lines[0].p.length/2)]});if(S.battles.length>300)S.battles.pop()}}assignCompanies()}
 tick=function(){const f=refresh;refresh=()=>{};try{legacyTick();warTurn();window.atlasEconomyDay?.()}finally{refresh=f}updateClock();const panel=$('right');if(W>720||panel.classList.contains?.('open')||!speed)renderInfo();draw()};$('step').onclick=tick;
 function operation(){const w=currentWar();if(!w?.active){toast('먼저 전쟁을 시작하세요.');return}if(w.mobilization?.phase==='assembly'){toast('병력 집결이 끝난 뒤 명령을 지정하세요.');return}if(!ensure(w).length){toast('자동 접경 전선이 없습니다.');return}selectedWar=w.id;speed=0;updateClock();setTool('waroffense')}
 setTool=function(t){legacySet(t);pending=null;if(t!=='wardeclare'){declareFrom=null;declareTargets.clear()}if(t==='unit')$('hint').textContent='아군 영토 터치 → 독립 중대 생성';if(['companymove','companyline','companyop'].includes(t))$('hint').textContent=t==='companyline'?'배치할 선을 여러 점으로 그리고 확정':'이동할 지점을 순서대로 터치하고 확정';if(t==='companyselect')$('hint').textContent='지도에서 중대 선택 · 다시 터치하면 해제';if(t==='wardeclare'){$('hint').textContent='지도에서 상대국 선택 → 선전포고 확정';$('finish').disabled=true}if(t==='waroffense'){$('hint').textContent='1. 현재 전선의 시작과 끝 지점을 터치하세요.';$('finish').disabled=true}};
 function nearest(w,p,only){let best=null;for(const l of ensure(w)){if(only&&l.id!==only)continue;for(let i=0;i<l.p.length;i++){let d=dist(l.p[i],p);if(!best||d<best.d)best={l,i,d}}}return best}
 clickMap=function(p){if(tool==='fortplace'){fortCreate(p);return}if(tool==='unit'){companyCreate(p);return}if(['companymove','companyline','companyop'].includes(tool)){points.push(p);$('finish').disabled=points.length<(tool==='companyline'?2:1);draw();return}if((tool==='select'||tool==='companyselect')&&layers.units){const q=project(p),hit=visibleCompanyHits.filter(g=>g.owner===actor&&dist([g.x,g.y],q)<13).sort((a,b)=>dist([a.x,a.y],q)-dist([b.x,b.y],q))[0],hits=hit?S.companyGroups.filter(g=>g.id===hit.id):[];if(hits.length){if(tool==='select')selectedCompanies.clear();const all=hits.every(g=>selectedCompanies.has(g.id));for(const g of hits)if(all)selectedCompanies.delete(g.id);else selectedCompanies.add(g.id);chosen={type:'company',id:hits[0].id};selectTab('unit');draw();return}if(tool==='companyselect')return}if(tool==='wardeclare'){const b=rawControl(p)||legal(p);if(!eligible(declareFrom,b)){toast('자국·동맹·교전 중인 국가 또는 바다는 선택할 수 없습니다.');return}if(declareTargets.has(b))declareTargets.delete(b);else declareTargets.add(b);$('finish').disabled=!declareTargets.size;$('hint').textContent=name(declareFrom)+' → '+([...declareTargets].map(name).join(', ')||'상대국 선택')+' · '+declareTargets.size+'개국';draw();return}if(tool!=='waroffense'){legacyClick(p);return}const w=currentWar();if(!w?.active)return;
  if(!pending){const n=nearest(w,p);if(!n||n.d>Math.max(.12,24/view.z)){toast('현재 전선 가까이를 선택하세요.');return}pending={line:n.l.id,first:n.i,last:null,goal:[]};points=[n.l.p[n.i]];$('hint').textContent='2. 같은 전선의 끝 지점을 선택하세요.';draw();return}
  if(pending.last===null){const n=nearest(w,p,pending.line);if(!n||n.d>Math.max(.12,24/view.z)||n.i===pending.first){toast('같은 전선의 다른 지점을 선택하세요.');return}pending.last=n.i;points=[];$('hint').textContent='3. 원하는 최종 목표 전선을 여러 점으로 그리고 확정하세요.';draw();return}
  const enemy=w.a===actor?w.b:w.a,c=rawControl(p);if(c!==enemy&&c!==actor){toast('전쟁 당사국 영역 안에 목표선을 그리세요.');return}pending.goal.push(p);points=copy(pending.goal);$('finish').disabled=points.length<2;draw()
 };
 const oldFinish=$('finish').onclick;$('finish').onclick=()=>{if(['companymove','companyline','companyop'].includes(tool)){finishCompany();return}if(tool==='wardeclare'){finishDeclare();return}if(tool!=='waroffense'){oldFinish();return}const w=currentWar();if(!w||!pending||pending.last===null||pending.goal.length<2)return;const l=w.lines.find(l=>l.id===pending.line),first=Math.min(pending.first,pending.last),last=Math.max(pending.first,pending.last);if(!l||first===last)return;
  let goal=copy(pending.goal),a=l.p[first],b=l.p[last];if(dist(a,goal[0])+dist(b,goal[goal.length-1])>dist(a,goal[goal.length-1])+dist(b,goal[0]))goal.reverse();
  const source=l.p.slice(first,last+1);
  function fractions(line){const arr=[0];for(let i=1;i<line.length;i++)arr.push(arr[i-1]+dist(line[i-1],line[i]));const d=arr[arr.length-1]||1;return arr.map(x=>x/d)}
  const fractionsOfGoal=fractions(goal),fractionsOfSource=fractions(source);
  const ts=[...fractionsOfSource,...fractionsOfGoal].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-8);
  const newSource=ts.map(t=>sample(source,t)),targets=ts.map(t=>sample(goal,t)),initial=targets.reduce((s,p,i)=>s+dist(p,newSource[i]),0)/targets.length,added=newSource.length-source.length,newLast=last+added;
  snapshot();w.orders=w.orders.filter(o=>o.line!==l.id||o.last<first||o.first>last);for(const o of w.orders)if(o.line===l.id&&o.first>last){o.first+=added;o.last+=added}
  l.p=l.p.slice(0,first).concat(newSource,l.p.slice(first+source.length));allocationCache.delete(w);
  w.orders.push({id:uid(),group:uid(),side:actor,line:l.id,first,last:newLast,goal,targets,initial,remaining:initial,progress:0,status:'active'});log('목표 전선 공세',name(actor)+' · 목표선 '+goal.length+'점','전쟁');setTool('select');refresh();toast('목표 전선 지정 완료 · 도달하면 해당 구간 정지')};
 function smoothStroke(line,c,width,closed){
  if(line.length<2)return;const b=bounds(line);if(b[2]<view.lon-W/(2*view.z)||b[0]>view.lon+W/(2*view.z)||b[3]<view.lat-H/(2*view.z)||b[1]>view.lat+H/(2*view.z))return;
  ctx.save();ctx.beginPath();ctx.moveTo(...project(line[0]));for(let i=1;i<line.length;i++)ctx.lineTo(...project(line[i]));if(closed)ctx.closePath();
  ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin='bevel';ctx.lineCap='butt';ctx.stroke();ctx.restore()
 }
 window.atlasVisualRouteSample=sample;window.atlasPaintCompanies=drawReserveCompanies;window.atlasWarDraw=function(){if(!S)return;if(tool==='wardeclare'&&declareTargets.size){ctx.save();for(const g of G.countries)if(declareTargets.has(S.base[g.id]))drawPoly(g.polys,'#f5d486',.42);for(const o of S.claims)if(declareTargets.has(o.owner))drawPoly(o.polys,'#f5d486',.42);ctx.restore()}if(!atlasCinematic()&&layers.labels&&layers.politics&&view.z>5&&view.z<75&&String(S.mode).startsWith('historic')){const best=new Map();for(const c of S.claims){for(const poly of c.polys){if(!poly[0]?.length)continue;const b=bounds(poly[0]),area=(b[2]-b[0])*(b[3]-b[1]);if(area>(best.get(c.owner)?.area||0))best.set(c.owner,{area,p:[(b[0]+b[2])/2,(b[1]+b[3])/2]})}}const seen=[];for(const [id,o] of [...best].sort((a,b)=>b[1].area-a[1].area)){const q=project(o.p);if(o.area*view.z*view.z<700||q[0]<0||q[0]>W||q[1]<0||q[1]>H||seen.some(p=>dist(p,q)<60)||rawControl(o.p)!==id)continue;seen.push(q);textAt(name(id),o.p,view.z>25?15:12,atlasLook().label)}}paintGameRoads();if(atlasCinematic())atlasPaintNationLabels();drawGameForts();if(!layers.front){if(!window.atlasStaticCapture)drawReserveCompanies();return;}for(const w of S.wars.filter(w=>w.active)){for(const l of w.lines||[]){smoothStroke(l.boundary||l.p,atlasLook().halo,atlasCinematic()?2.6:3.5,l.closed);smoothStroke(l.boundary||l.p,l.closed?atlasLook().pocket:atlasLook().front,atlasCinematic()?1.25:1.65,l.closed);}const drawnGoals=new Set();for(const o of w.orders){const g=oGroup(o);if(!drawnGoals.has(g)&&o.status!=='reached'){drawnGoals.add(g);strokeLine(o.goal,'#554725',3,[6,4]);strokeLine(o.goal,'#fff0a4',1.5,[6,4])}const l=w.lines.find(l=>l.id===o.line);if(l){if(o.status!=='reached')smoothStroke(l.p.slice(o.first,o.last+1),color(o.side),2.2,false);}}}
  if(tool==='waroffense'&&pending){const w=currentWar(),l=w?.lines.find(l=>l.id===pending.line);if(l&&pending.last!==null)strokeLine(l.p.slice(Math.min(pending.first,pending.last),Math.max(pending.first,pending.last)+1),'#fff1a4',5)}
  if(!window.atlasStaticCapture)drawReserveCompanies();
 };





 // Original miniature side silhouettes, cached per branch/color/zoom; no NATO symbol substitution.
 const branchSprites=new Map();
 function paintBranch(g,k){
  g.fillStyle='#e9e8da';g.strokeStyle='#172322';g.lineWidth=.75;g.lineCap='round';g.lineJoin='round';
  const poly=p=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);g.closePath();g.fill();g.stroke()};
  const box=(x,y,w,h)=>{g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h)};
  const wheel=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle='#1c2929';g.fill();g.strokeStyle='#dddccd';g.stroke();g.fillStyle='#e9e8da';g.strokeStyle='#172322'};
  const line=(a,b,w=1.4)=>{g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle='#e9e8da';g.lineWidth=w;g.stroke();g.strokeStyle='#172322';g.lineWidth=.75};
  const helmet=(x=0,y=0)=>{g.save();g.translate(x,y);g.beginPath();g.moveTo(-7,2);g.quadraticCurveTo(-8,-6,-1,-7);g.quadraticCurveTo(6,-7,7,0);g.lineTo(9,2);g.lineTo(2,3);g.lineTo(1,5);g.lineTo(-5,5);g.lineTo(-5,3);g.closePath();g.fill();g.stroke();g.restore()};
  const track=(x,y,w,h)=>{g.beginPath();g.roundRect(x,y,w,h,h/2);g.fillStyle='#252e2c';g.fill();g.strokeStyle='#d7d9c9';g.stroke();g.strokeStyle='#172322';g.fillStyle='#e9e8da';for(let i=x+2.5;i<x+w-1;i+=4)wheel(i,y+h/2,1.4)};
  if(k==='inf'||k==='militia'){helmet();if(k==='militia'){line([-7,-5],[7,4],1)}return}
  if(k==='mountain'){poly([[-10,6],[-4,-5],[0,1],[5,-7],[11,6]]);g.save();g.scale(.56,.56);helmet(0,-2);g.restore();return}
  if(k==='marine'){g.save();g.scale(.78,.78);helmet(-2,-2);g.restore();line([6,-3],[6,7]);line([2,4],[10,4]);line([2,4],[4,7]);line([10,4],[8,7]);return}
  if(k==='recon'){g.save();g.scale(.72,.72);helmet(-5,-1);g.restore();box(2,-2,7,5);wheel(3,2,2.3);wheel(8,2,2.3);return}
  if(k==='mot'){box(-10,-4,12,7);poly([[2,-5],[6,-5],[10,0],[10,3],[2,3]]);wheel(-7,5,2.5);wheel(6,5,2.5);return}
  if(k==='mech'){poly([[-10,-1],[-7,-5],[4,-5],[9,-2],[11,3],[-10,3]]);track(-10,2,15,5);wheel(8,5,2.4);line([2,-5],[5,-8]);return}
  if(k==='lt'||k==='armor'||k==='ht'||k==='assault'||k==='spg'||k==='td'){
   const light=k==='lt',heavy=k==='ht',w=light?17:heavy?23:21,x=-w/2;
   track(x,1,w,6);poly([[x,-1],[x+3,-4],[x+w-4,-4],[x+w,0],[x+w,2],[x,2]]);
   if(k==='lt'){poly([[-5,-4],[-4,-7],[2,-7],[5,-4]]);line([3,-6],[10,-6],1.2)}
   if(k==='armor'){poly([[-6,-4],[-5,-8],[4,-8],[7,-5],[6,-4]]);line([5,-6],[13,-6],1.5)}
   if(k==='ht'){poly([[-8,-4],[-8,-9],[6,-9],[9,-5],[7,-4]]);line([7,-7],[14,-7],2)}
   if(k==='assault'){poly([[-7,-4],[-4,-7],[4,-7],[8,-4]]);line([5,-5],[12,-5],2)}
   if(k==='spg'){box(-6,-8,9,5);line([2,-7],[12,-12],2)}
   if(k==='td'){poly([[-7,-4],[-4,-8],[5,-8],[9,-4]]);line([6,-7],[15,-8],1.5)}
   return
  }
  if(k==='arty'||k==='at'||k==='aa'){
   line([-10,6],[-2,1],1.6);wheel(-1,4,3);box(-3,-2,7,4);
   if(k==='aa'){line([0,-2],[7,-10],1.8);line([3,-1],[10,-9],1.2)}
   else if(k==='at'){line([2,-1],[13,-4],1.4);poly([[-3,-4],[2,-4],[3,2],[-3,2]])}
   else{line([1,-1],[11,-8],2.1)}
   return
  }
  helmet()
 }
 function unitIcon(x,y,k,col,sel=false,strength=1){
  const scale=view.z<12?.27:view.z<30?.34:view.z<90?.42:.52,key=k+'/'+col+'/'+scale;
  let sprite=branchSprites.get(key);if(!sprite){
   if(branchSprites.size>1024)branchSprites.clear();
   sprite=document.createElement('canvas');sprite.width=64;sprite.height=48;const g=sprite.getContext('2d');g.scale(2,2);g.translate(16,11);
   g.fillStyle=col;g.strokeStyle='#263333';g.lineWidth=.7;g.fillRect(-15,-10,30,21);g.strokeRect(-15,-10,30,21);g.save();g.scale(.85,.85);paintBranch(g,k);g.restore();branchSprites.set(key,sprite)
  }
  const w=32*scale,h=24*scale;ctx.drawImage(sprite,x-w/2,y-11*scale,w,h);
  if(sel){ctx.strokeStyle='#ffdf83';ctx.lineWidth=2;ctx.strokeRect(x-15*scale,y-10*scale,30*scale,21*scale)}
  ctx.fillStyle='#273331';ctx.fillRect(x-14*scale,y+12*scale,28*scale,2*scale);ctx.fillStyle=strength<.3?'#e0a17f':'#9dc18d';ctx.fillRect(x-14*scale,y+12*scale,28*scale*clamp(strength,0,1),2*scale)
 }
 let frontLabelCache=null,visibleCompanyHits=[];
 function countryPersonnel(){
  const out=new Map(),get=id=>{if(!out.has(id))out.set(id,{active:0,lost:0,replaced:0});return out.get(id)};
  for(const w of S.wars||[]){if(!w.active)continue;for(const side of [w.a,w.b]){const t=get(side),rows=w.personnel?.[side]||{};for(const r of Object.values(rows)){t.lost+=r.dailyLost||0;t.replaced+=r.dailyReplaced||0}}}
  // National display counts materialized live entities and off-map stock only, never planned slots.
  for(const g of S.companyGroups||[])if(!g.eliminated&&!g.surrendered)get(g.owner).active+=g.active??g.count*(personnelSize[g.type]||0);
  for(const [id,stock] of Object.entries(S.standingStock||{})){const t=get(id);for(const [k] of forceTypes)t.active+=(stock[k]||0)*personnelSize[k]}
  for(const u of S.units||[])get(u.owner).active+=Math.max(0,(u.battalions||0)*(u.size||0));return out
 }
 function buildFrontDisplay(){
  const totals=countryPersonnel(),labels=[],cells=new Set();
  for(const w of S.wars||[]){if(!w.active||!w.lines?.length||labels.length>=18)continue;let best=null,bd=Infinity;
   for(const l of w.lines){if(l.p.length<2)continue;const bb=bounds(l.p),q0=project([bb[0],bb[3]]),q1=project([bb[2],bb[1]]);if(q1[0]<-90||q0[0]>W+90||q1[1]<-90||q0[1]>H+90)continue;
    const steps=Math.min(160,Math.max(1,Math.ceil(lineLength(l.p)*view.z/38)));for(let i=0;i<steps;i++){const t=(i+.5)/steps,p=sample(l.p,t),q=project(p);if(q[0]<40||q[0]>W-40||q[1]<25||q[1]>H-25)continue;const d=Math.hypot(q[0]-W/2,q[1]-H/2);if(d<bd){bd=d;const n=normal(sample(l.p,Math.max(0,t-.2/steps)),sample(l.p,Math.min(1,t+.2/steps)));best={q,nx:n[0],ny:-n[1]}}}
   }
   if(!best)continue;const {q,nx,ny}=best,key=Math.floor(q[0]/140)+'/'+Math.floor(q[1]/100);if(cells.has(key))continue;cells.add(key);
   for(const [side,sign] of [[w.a,1],[w.b,-1]]){const t=totals.get(side);if(!t)continue;const rows=personnelSync(w,side),sum=k=>Object.values(rows).reduce((n,r)=>n+r[k],0);const offset=34+Math.abs(nx)*19;labels.push({x:clamp(q[0]+nx*sign*offset,35,W-35),y:clamp(q[1]+ny*sign*offset,15,H-15),side,warId:w.id,gathering:true,target:w.mobilization?.phase==='assembly'?forceTypes.reduce((n,[k])=>n+(w.mobilization.targets[side][k]||0)*personnelSize[k],0):0,active:sum('active'),national:t.active,lost:sum('dailyLost'),replaced:sum('dailyReplaced')})}
  }return {labels}
 }

 // Lightweight independent live labels; integers interpolate between committed game days.
 let assemblyOverlay=null,assemblyLabels=new Map(),assemblyFrame=0,assemblyLastPaint=-Infinity;
 function assemblyValue(w,side,now){
  if(!w?.active)return null;
  const target=forceTypes.reduce((n,[k])=>n+((w.mobilization?.phase==='assembly'?w.mobilization.targets[side]:w.forces[side])?.[k]||0)*personnelSize[k],0);
  const shown=window.atlasArrivalDisplay?.(w.id,side);if(shown)return {...shown,target};
  let n=0,count=0;for(const g of S.companyGroups||[])if(g.owner===side&&(g.war===w.id||g.autoWar===w.id)&&!g.transferPending&&!g.unplaced&&!g.eliminated&&!g.surrendered&&g.line&&g.active>0){n+=g.active;count++}
  return {n,count,target}
 }
 function syncAssemblyLabels(items){
  if(!assemblyOverlay){assemblyOverlay=document.createElement('div');assemblyOverlay.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2';C.parentElement.append(assemblyOverlay)}
  const present=new Set();for(const {b,x,y} of items){const key=b.warId+'/'+b.side;present.add(key);let row=assemblyLabels.get(key);
   if(!row){const el=document.createElement('div');el.style.cssText='position:absolute;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;color:#fff9e6;font:750 12px system-ui;text-shadow:0 1px 2px #172323,1px 0 #172323,-1px 0 #172323';const n=document.createElement('span'),sub=document.createElement('small');sub.style.cssText='display:block;font-size:9px;color:#f1d3bf';el.append(n,sub);assemblyOverlay.append(el);row={el,n,sub,id:b.warId,side:b.side,national:b.national};assemblyLabels.set(key,row)}
   row.national=b.national;const left=x+'px',top=(y+4)+'px',border='1px solid '+color(b.side);if(row.left!==left){row.el.style.left=left;row.left=left}if(row.top!==top){row.el.style.top=top;row.top=top}if(row.border!==border){row.el.style.borderTop=border;row.border=border}
  }
  for(const [key,row] of assemblyLabels)if(!present.has(key)){row.el.remove();assemblyLabels.delete(key)}
  const now=performance.now();if(!window.atlasUnitPosition||window.atlasVisualTime>=S.time||now-assemblyLastPaint>=50){assemblyLastPaint=now;assemblyPulse(now)}
 }
 function assemblyPulse(now){
  const active=new Map((S?.wars||[]).filter(w=>w.active).map(w=>[w.id,w]));
  const cache=new Map(),value=(id,side)=>{const key=id+'/'+side;if(!cache.has(key))cache.set(key,assemblyValue(active.get(id),side,now));return cache.get(key)};
  if(assemblyOverlay)assemblyOverlay.style.visibility=window.atlasNavigating?'hidden':'visible';
  for(const [key,row] of assemblyLabels){const v=value(row.id,row.side);if(!v){row.el.remove();assemblyLabels.delete(key);continue}const n=num(v.displayN??v.n),sub='도착 '+num(v.count)+'중대 · 목표 '+num(v.target)+'명 · 국가 '+num(row.national);if(row.n.textContent!==n)row.n.textContent=n;if(row.sub.textContent!==sub)row.sub.textContent=sub}
  for(const el of document.querySelectorAll('[data-assembly-war]')){const v=value(el.dataset.assemblyWar,el.dataset.assemblySide);if(v){const label=num(el.dataset.assemblyKind==='count'?v.count:(v.displayN??v.n));if(el.textContent!==label)el.textContent=label}}
 }

 function drawFrontPersonnel(){
  if(!layers.front||!layers.units||view.z<3||W<110){syncAssemblyLabels([]);return;}
  const key=[S.time,view.lon,view.lat,view.z,W,H,actor].join('/'),now=performance.now();
  if(!frontLabelCache||frontLabelCache.world!==S||frontLabelCache.key!==key||now-frontLabelCache.at>500)frontLabelCache={world:S,key,at:now,...buildFrontDisplay()};
  const drawn=[],assembly=[];for(const b of frontLabelCache.labels){let {x,y}=b;const col=color(b.side);
   if(drawn.some(p=>Math.abs(p.x-x)<105&&Math.abs(p.y-y)<37)){const alt=y+40<=H-25?y+40:y-40;if(alt<25||drawn.some(p=>Math.abs(p.x-x)<105&&Math.abs(p.y-alt)<37))continue;y=alt}drawn.push({x,y});if(b.gathering){assembly.push({b,x,y});continue}
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle='#203034';ctx.lineWidth=2.5;ctx.font='750 11px system-ui';const label=num(b.gathering?b.active:b.national);ctx.strokeText(label,x,y);ctx.fillStyle='#fff9e6';ctx.fillText(label,x,y);
   ctx.font='bold 8px system-ui';ctx.lineWidth=2;const change=b.gathering?'집결 '+Math.round(100*b.active/Math.max(1,b.target))+'%':'−'+num(b.lost)+'  +'+num(b.replaced);ctx.strokeText(change,x,y+10);ctx.fillStyle='#f1d3bf';ctx.fillText(change,x,y+10);if(b.national!==b.active){const detail='전선 '+num(b.active);ctx.strokeText(detail,x,y+20);ctx.fillStyle='#e3e4d6';ctx.fillText(detail,x,y+20)}
   ctx.fillStyle=col;ctx.fillRect(x-13,y-8,26,1)
  }syncAssemblyLabels(assembly)
 }


 const gameRoadStyles=[{label:'주도로',zoom:7,w:1.45,color:'#e7d4a0'},{label:'간선도로',zoom:20,w:.95,color:'#dfd1b3'},{label:'세부도로',zoom:55,w:.65,color:'#d6d4bf'}];
 let gameRoadCache=null;

 // Smooth the existing fictional artwork without changing graph junction coordinates.
 function gameDomesticPoint(owner,p){return legal(p)===owner&&rawControl(p)===owner}
 function gameDomesticSegment(owner,a,b){
  const steps=Math.min(64,Math.max(4,Math.ceil(dist(a,b)/.05)));
  for(let i=0;i<=steps;i++)if(!gameDomesticPoint(owner,lerp(a,b,i/steps)))return false;return true
 }

 function supplyTick(w){
  w.cityStores??={};w.supplyStats={};
  for(const side of [w.a,w.b]){
   let total=0,supplied=0,cut=0,weighted=0,queued=0;
   for(const g of S.companyGroups){
    if(g.owner!==side||(g.war!==w.id&&g.autoWar!==w.id)||g.eliminated||g.unplaced||g.active<=0)continue;
    const access=!g.isolated;g.supplyConnected=access;g.supply=clamp((g.supply??1)+(access?.12:-.055),0,1);total+=g.active;weighted+=g.supply*g.active;
    if(g.transferPending)queued+=g.active;if(access)supplied+=g.active;else cut+=g.active
   }
   w.supplyStats[side]={supplied,cut,stocked:0,unknown:0,queued,total,average:total?weighted/total:0,abstract:true};
  }
 }

 let detailRoadKey='',detailRoadCanvas=null,visibleTrafficRows=[];
 function paintGameRoads(){
  const label=$('road-attribution'),overlay=window.ATLAS_ROAD_OVERLAY,enabled=(layers.road||layers.city)&&view.z>=3&&overlay;
  if(label)label.hidden=!enabled;
  if(!enabled){overlay?.clear();visibleTrafficRows=[]}
  else if(!window.atlasNavigating){
   const v=overlay.visible(view,W,H,atlasLowMemory(),()=>{if(!window.atlasNavigating)draw()});
   visibleTrafficRows=layers.road?v.rows.flatMap(t=>t.traffic||[]):[];
   const status=$('road-status');if(status)status.textContent=v.failed?' · 도로 연결 실패':v.loading?' · 로딩 중':'';
   const key=[view.lon,view.lat,view.z,W,H,C.width,C.height,v.revision,v.z,layers.road,layers.city,layers.labels,window.atlasMapLook].join('/');
   if(!detailRoadCanvas)detailRoadCanvas=document.createElement('canvas');
   if(key!==detailRoadKey){
    detailRoadKey=key;detailRoadCanvas.width=C.width;detailRoadCanvas.height=C.height;
    const r=detailRoadCanvas.getContext('2d'),dx=C.width/W,dy=C.height/H;
    r.setTransform(dx*view.z,0,0,-dy*view.z,dx*(W/2-view.lon*view.z),dy*(H/2+view.lat*view.z));
    r.lineJoin='round';r.lineCap='round';
    const styles=atlasCinematic()?(view.z<26?[['#9da7ac',.25,.035],['#a1a6ab',.4,.07],['#b1b5b5',.55,.12]]:view.z<70?[['#9ba5ab',.35,.10],['#a1acb0',.55,.22],['#c0c5c5',.78,.35]]:[['#c2b59a',.6,.55],['#eed5a8',.9,.78],['#fff1c9',1.2,.94]]):window.atlasMapLook==='night'?[['#a3b1b6',.46,.54],['#d3bd94',.8,.8],['#f1d1a1',1.15,.9]]:[['#f0ebdb',view.z<30?.34:.59,.65],['#e7d4ac',.73,.82],['#fff0c9',1.14,.94]];
    if(layers.road)for(let i=0;i<3;i++){const [color,width,alpha]=styles[i];r.globalAlpha=alpha;r.lineWidth=width/view.z;r.strokeStyle=color;for(const t of v.rows)r.stroke(t.groups[i])}
    if(layers.city){
     r.setTransform(dx,0,0,dy,0,0);r.globalAlpha=1;
     const places=v.rows.flatMap(t=>t.places||[]).sort((a,b)=>a.rank-b.rank),dots=new Set(),names=new Set();
     for(const c of places){
      if(atlasCinematic()&&c.rank>(view.z<26?0:view.z<55?1:view.z<95?2:4))continue;
      const x=(c.p[0]-view.lon)*view.z+W/2,y=(view.lat-c.p[1])*view.z+H/2;
      if(x<0||x>W||y<0||y>H)continue;
      const cell=Math.floor(x/3)+'/'+Math.floor(y/3);if(dots.has(cell))continue;dots.add(cell);
      const size=c.rank===0?2.5:c.rank===1?1.8:c.rank===2?1.25:.85;
      r.fillStyle=atlasCinematic()?'#9ba1a5':c.rank<=1?'#f5ead3':'#e5d8bc';r.strokeStyle='#35403a';r.lineWidth=.65;
      r.beginPath();r.arc(x,y,size,0,Math.PI*2);r.fill();r.stroke();
     }
     if(layers.labels&&(!atlasCinematic()||view.z>=48)){
      r.font='10px system-ui';r.textBaseline='bottom';r.lineWidth=2.5;r.strokeStyle='#25322e';r.fillStyle='#f5edda';
      for(const c of places){
       if(!c.name||c.rank>(view.z<20?0:view.z<45?1:view.z<110?2:4))continue;
       const x=(c.p[0]-view.lon)*view.z+W/2,y=(view.lat-c.p[1])*view.z+H/2;
       if(x<5||x>W-10||y<12||y>H)continue;
       const w=r.measureText(c.name).width,keys=[];for(let i=Math.floor((x+4)/42);i<=Math.floor((x+4+w)/42);i++)for(let j=Math.floor((y-15)/14);j<=Math.floor(y/14);j++)keys.push(i+'/'+j);
       if(keys.some(k=>names.has(k)))continue;keys.forEach(k=>names.add(k));r.strokeText(c.name,x+4,y-3);r.fillText(c.name,x+4,y-3);
      }
     }
    }
   }
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(detailRoadCanvas,0,0);ctx.restore()
  }
 }
 // A bounded presentation-only assembly animation. Actual unit counts and final locations
 // remain authoritative in the existing simulation; this does not compute real-world routes.
 let transitCanvas=null,transitKey='',transitRows=[],transitIds=new Set(),transitLast=0;
 function transitHash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
 function prepareGameTransit(active){
  const key=active.map(w=>w.id+':'+w.mobilization.day).join('/')+'/'+S.companyGroups.length+'/'+view.lon+'/'+view.lat+'/'+view.z+'/'+W+'/'+H;
  if(key===transitKey)return;transitKey=key;transitRows=[];transitIds=new Set();if(!layers.units||!active.length)return;
  const ids=new Set(active.map(w=>w.id)),seen=new Set(),max=atlasLowMemory()?120:260;
  for(const g of S.companyGroups){if(!ids.has(g.autoWar)||g.unplaced||g.eliminated||transitRows.length>=max)continue;
   const goal=g.autoTarget||g.p,q=project(goal);if(q[0]<-60||q[0]>W+60||q[1]<-60||q[1]>H+60)continue;
   const bin=g.owner+'/'+Math.floor(q[0]/11)+'/'+Math.floor(q[1]/11);if(seen.has(bin))continue;seen.add(bin);
   if(!g.assemblyRoute?.length)continue;
   transitIds.add(g.id);transitRows.push({g,route:g.assemblyRoute,goal,war:g.autoWar,progress:g.transferProgress||0})
  }
 }
 function clearGameTransit(){if(transitCanvas){transitCanvas.remove();transitCanvas.width=1;transitCanvas.height=1;transitCanvas=null}transitRows=[];transitIds.clear();transitKey=''}
 function paintGameTransit(active,now){
  if(!active.length||!layers.units){clearGameTransit();return}
  if(window.atlasNavigating){if(transitCanvas)transitCanvas.style.visibility='hidden';return}
  if(now-transitLast<32)return;transitLast=now;prepareGameTransit(active);
  if(!transitRows.length){if(transitCanvas)transitCanvas.style.visibility='hidden';return}
  if(!transitCanvas){transitCanvas=document.createElement('canvas');transitCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';C.parentElement.append(transitCanvas)}
  transitCanvas.style.visibility='visible';const d=Math.min(1,Math.sqrt(450000/(W*H))),w=Math.max(1,Math.round(W*d)),h=Math.max(1,Math.round(H*d));if(transitCanvas.width!==w||transitCanvas.height!==h){transitCanvas.width=w;transitCanvas.height=h}
  const gctx=transitCanvas.getContext('2d');gctx.setTransform(w/W,0,0,h/H,0,0);gctx.clearRect(0,0,W,H);
  const byId=new Map(active.map(w=>[w.id,w]));
  for(const row of transitRows){const war=byId.get(row.war);if(!war)continue;const m=war.mobilization,clock=speed&&atlasClock.rate?clamp(1-(atlasClock.next-now)/(1000/atlasClock.rate),0,1):0,phase=clamp((m.day+clock)/m.duration,0,1),t=clamp(row.progress+clock*.25,0,1),p=sample(row.route,t),q=project(p),goal=project(row.goal);
   gctx.fillStyle=color(row.g.owner);gctx.strokeStyle='#343c36';gctx.lineWidth=.8;gctx.fillRect(q[0]-4,q[1]-2.5,8,5);gctx.strokeRect(q[0]-4,q[1]-2.5,8,5);gctx.fillStyle='#eee9d6';gctx.fillRect(q[0]-2,q[1]-.6,4,1.2);
   if(selectedCompanies.has(row.g.id)){gctx.strokeStyle='#f5e4a0';gctx.setLineDash([3,3]);gctx.beginPath();for(let i=0;i<row.route.length;i++){const pt=project(row.route[i]);i?gctx.lineTo(...pt):gctx.moveTo(...pt)}gctx.stroke();gctx.setLineDash([]);gctx.strokeRect(goal[0]-3,goal[1]-3,6,6)}
  }
 }

 // Lightweight arcade-style firing animation, no ballistic simulation.
 let fireFxCanvas=null,fireFxRows=[],fireFxFrame=0,fireFxLast=0;
 function updateFireFx(rows){
  fireFxRows=window.atlasBattleEffects===true?rows.slice(0,60):[];
  if(!fireFxRows.length||!layers.units){if(fireFxCanvas)fireFxCanvas.style.display='none';return}
  if(!fireFxCanvas){fireFxCanvas=document.createElement('canvas');fireFxCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';C.parentElement.append(fireFxCanvas)}
  fireFxCanvas.style.display='block';if(!fireFxFrame)fireFxFrame=requestAnimationFrame(paintFireFx)
 }
 function paintFireFx(now){
  fireFxFrame=0;
  if(!layers.units||!fireFxRows.length||window.atlasNavigating||!speed){if(fireFxCanvas)fireFxCanvas.style.display='none';return}
  if(now-fireFxLast>=33){
   fireFxLast=now;const w=Math.max(1,Math.min(960,W)),h=Math.max(1,Math.round(H*w/W));
   if(fireFxCanvas.width!==w||fireFxCanvas.height!==h){fireFxCanvas.width=w;fireFxCanvas.height=h}
   const r=fireFxCanvas.getContext('2d');r.setTransform(w/W,0,0,h/H,0,0);r.clearRect(0,0,W,H);
   for(const row of fireFxRows){
    const phase=((now+row.seed*67)%1450)/1450;if(phase>.55)continue;
    const t=phase/.55,x=row.x,y=row.y,dx=row.dx,dy=row.dy,px=x+dx*t*18,py=y+dy*t*18-7*Math.sin(t*Math.PI);
    r.globalAlpha=1-t*.6;r.strokeStyle='#f6d089';r.lineWidth=1.4;r.beginPath();r.moveTo(px-dx*3,py-dy*3);r.lineTo(px,py);r.stroke();
    if(t<.25){r.fillStyle='#ffdc8c';r.beginPath();r.arc(x,y,2.5*(1-t),0,Math.PI*2);r.fill()}
    if(t>.8){r.globalAlpha=(1-t)*2;r.fillStyle='#e2bb87';r.beginPath();r.arc(x+dx*18,y+dy*18,3+5*t,0,Math.PI*2);r.fill()}
   }r.globalAlpha=1;
  }
  fireFxFrame=requestAnimationFrame(paintFireFx)
 }
 function paintRoadTraffic(){
  if(!layers.road||!layers.units||!visibleTrafficRows.length||!S.wars?.some(w=>w.active&&w.mobilization?.phase==='assembly'))return;
  const t=(window.atlasVisualTime??S.time)/86400000,limit=W<700?24:44;let count=0;
  ctx.save();ctx.fillStyle='#c4d2d7';ctx.strokeStyle='#424b4f';ctx.lineWidth=.6;
  const stride=Math.max(1,Math.floor(visibleTrafficRows.length/limit));
  for(let i=0;i<visibleTrafficRows.length&&count<limit;i+=stride){
   const line=visibleTrafficRows[i];if(line.length<2)continue;
   const start=project(line[0]),end=project(line[line.length-1]);
   if(Math.max(start[0],end[0])<0||Math.min(start[0],end[0])>W||Math.max(start[1],end[1])<0||Math.min(start[1],end[1])>H)continue;
   const phase=((t*.17+i*.137)%1+1)%1;
   for(let j=0;j<3;j++){const u=phase-j*.065;if(u<0)continue;const q=project(sample(line,u));if(q[0]<0||q[0]>W||q[1]<0||q[1]>H)continue;ctx.fillRect(q[0]-2,q[1]-1.2,4,2.4);ctx.strokeRect(q[0]-2,q[1]-1.2,4,2.4)}
   count++
  }ctx.restore()
 }
 let atlasRearRowsCache=null;
 function drawReserveCompanies(){
  visibleCompanyHits=[];if(!layers.units){window.atlasVisibleMarkerCount=0;updateFireFx([]);return}const shots=[],occupied=new Set(),groups=window.atlasVisibleFrameGroups||S.companyGroups||[],frameColors=new Map();const markerColor=id=>{if(!frameColors.has(id))frameColors.set(id,color(id));return frameColors.get(id)};ctx.save();
  // No synthetic or combined counters: a rendered marker always belongs to one entity.
  const grid=view.z<20?7:view.z<65?9:12,limit=W<700?850:1600;
  function show(g,selected){if(atlasCinematic()&&view.z<33&&!selected&&!g.war&&!g.autoWar)return;if(g.unplaced||g.eliminated||g.surrendered||visibleCompanyHits.length>=limit)return;const visual=window.atlasUnitPosition?window.atlasUnitPosition(g):g.p;if(!visual)return;const p=project(visual),x=p[0],y=p[1];if(x<-12||x>W+12||y<-12||y>H+12)return;const travelling=g.transferPending||!!(g.transferFrame?.day===S.time&&window.atlasVisualTime!==null&&window.atlasVisualTime!==undefined&&window.atlasVisualTime<S.time-86400000+(g.transferFrame.end||1)*86400000);const spacing=travelling?Math.min(5,grid):grid,stable=window.atlasUnitPosition?project(g.p):p,cell=(Math.floor(stable[0]/spacing)+8)+(Math.floor(stable[1]/spacing)+8)*8192+Number(travelling)*67108864;if(occupied.has(cell))return;occupied.add(cell);
   const cap=personnelSize[g.type]||1;if(travelling&&!selected){ctx.fillStyle=markerColor(g.owner);ctx.strokeStyle='#3a423e';ctx.lineWidth=.65;ctx.fillRect(x-3,y-2,6,4);ctx.strokeRect(x-3,y-2,6,4)}else unitIcon(x,y,g.type,markerColor(g.owner),selected,(g.active??cap)/cap);if(g.supplyConnected===false){ctx.fillStyle=(g.supply??1)<.35?'#b34f42':'#e2bc72';ctx.fillRect(x+5,y-5,2,2)}if(window.atlasBattleEffects===true&&g.fireDay===S.time&&(g.role||branchRole[g.type])==='fire'){ctx.strokeStyle='#ffd58d';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffe2a6';ctx.fillRect(x-1,y-1,2,2);if(shots.length<60){const angle=(transitHash(g.id)%16)*Math.PI/8;shots.push({x,y,dx:Math.cos(angle),dy:Math.sin(angle),seed:transitHash(g.id)%31})}}visibleCompanyHits.push({id:g.id,owner:g.owner,x,y});
  }
  // Show the assigned rear defense rows as dashed game-map links.
  if(view.z>=12){
   const rearKey=[S.time,view.lon,view.lat,view.z,W,H].join('/');let rows;if(window.atlasUnitPosition&&atlasRearRowsCache?.groups===groups&&atlasRearRowsCache.key===rearKey)rows=atlasRearRowsCache.rows;else{rows=new Map();for(const g of groups){if(!g.defenseLayer||g.transferPending||g.unplaced||g.eliminated||!g.line)continue;const q=project(g.p);if(q[0]<-80||q[0]>W+80||q[1]<-80||q[1]>H+80)continue;const key=g.owner+'/'+g.line+'/'+g.defenseLayer;let row=rows.get(key);if(!row)rows.set(key,row=[]);row.push({g,q})}
   for(const row of rows.values())row.sort((a,b)=>a.q[0]-b.q[0]||a.q[1]-b.q[1]);if(window.atlasUnitPosition)atlasRearRowsCache={groups,key:rearKey,rows};else atlasRearRowsCache=null}
   for(const row of rows.values()){ctx.strokeStyle=color(row[0].g.owner);ctx.globalAlpha=.75;ctx.lineWidth=1.2;ctx.setLineDash(row[0].g.defenseLayer===1?[4,3]:[2,4]);ctx.beginPath();for(let i=0;i<row.length;i++){const q=row[i].q;if(!i||dist(q,row[i-1].q)>55)ctx.moveTo(q[0]-3,q[1]);else ctx.lineTo(...q);ctx.lineTo(q[0]+3,q[1])}ctx.stroke()}
   ctx.globalAlpha=1;ctx.setLineDash([]);
  }
  if(selectedCompanies.size)for(const g of groups){if(visibleCompanyHits.length>=limit)break;if(selectedCompanies.has(g.id))show(g,true)}
  for(const g of groups){if(visibleCompanyHits.length>=limit)break;if(g.transferPending&&!selectedCompanies.has(g.id))show(g,false)}
  for(const g of groups){if(visibleCompanyHits.length>=limit)break;if(!g.transferPending&&!selectedCompanies.has(g.id))show(g,false)}
  if(selectedCompanies.size===1){const g=groups.find(g=>selectedCompanies.has(g.id));if(g?.order&&g.order.kind!=='move')strokeLine([g.p,...g.order.points.slice(g.order.index||0)],'#f8e5a1',1.3,[4,3])}
  paintRoadTraffic();updateFireFx(shots);drawFrontPersonnel();window.atlasVisibleMarkerCount=visibleCompanyHits.length;ctx.restore()
 }
 function companyPanel(){const gs=S.companyGroups.filter(g=>g.owner===actor),sel=gs.filter(g=>selectedCompanies.has(g.id)),e=document.createElement('div');e.className='section war-command';e.innerHTML='<h3>독립 중대 / COMPANY COMMAND</h3><div class="statgrid">'+stat('전체 중대',num(gs.reduce((n,g)=>n+g.count,0)))+stat('선택 중대',num(sel.reduce((n,g)=>n+g.count,0)))+stat('평시 주둔',num(gs.filter(g=>g.standing&&!g.autoWar&&!g.war&&!g.eliminated).length))+stat('미표시 상비 편제',num(totalForce(S.standingStock?.[actor]||{})))+stat('전선 수송 대기·이동',num(gs.filter(g=>g.transferPending).length))+'</div><div class="grid">'+button('company-add','＋ 일괄 중대 생성','primary')+button('company-map-add','지도 위치 지정')+button('company-deploy','선택 예비대 투입','primary')+button('company-reserves','예비대 전체 선택')+button('company-select','지도 다중 선택')+button('company-all','전체 선택')+button('company-clear','선택 해제')+button('company-move','이동 명령')+button('company-line','선형 배치')+button('company-op','독립 작전')+button('company-landing','해병 상륙')+button('company-hold','정지')+button('company-auto','자동 전선 복귀')+button('company-remove','선택 해체')+'</div><small>중대는 위치와 명령을 독립 보유합니다. 이동·선형 배치와 별도 작전이 가능하며 근처 전선의 게임 전력에도 반영됩니다. 지도 위의 각 병과 마크는 실제 중대 1개입니다. 겹치는 중대는 확대하면 확인할 수 있습니다.</small>'+gs.filter(g=>!g.eliminated&&!g.surrendered).slice(0,80).map(g=>'<div class="item" data-company="'+esc(g.id)+'"><b>'+(selectedCompanies.has(g.id)?'✓ ':'')+forceTypes.find(t=>t[0]===g.type)[1]+' · '+esc(g.id)+' </b><small> · '+num(g.active??personnelSize[g.type]??0)+'명 / '+esc(g.status||'대기')+'</small></div>').join('');$('info').prepend(e);bind('company-add',()=>recruitmentDialog());bind('company-map-add',()=>setTool('unit'));bind('company-reserves',()=>{selectedCompanies=new Set(reserveCompanies(actor).map(g=>g.id));renderInfo();draw()});bind('company-deploy',()=>recruitmentDialog(null,true,sel));bind('company-select',()=>setTool('companyselect'));bind('company-all',()=>{selectedCompanies=new Set(gs.map(g=>g.id));renderInfo();draw()});bind('company-clear',()=>{selectedCompanies.clear();renderInfo();draw()});for(const [id,t] of [['company-move','companymove'],['company-line','companyline'],['company-op','companyop']])bind(id,()=>commandCompany(t));bind('company-landing',()=>{if(!sel.length||sel.some(g=>g.type!=='marine'))return toast('해병 중대만 선택하세요.');commandCompany('companyop');landingOrder=true;$('hint').textContent='해병 상륙: 바다를 지나 육지로 이동 경로를 그리세요.'});bind('company-hold',()=>{snapshot();for(const g of sel){g.autoFollow=false;delete g.atlasCoverageJob;g.order=null;g.status='대기'}refresh()});bind('company-auto',()=>{snapshot();for(const g of sel)if(g.autoWar){g.autoFollow=true;delete g.atlasCoverageJob;g.order=null;g.status='자동 전선 복귀'}refresh()});bind('company-remove',()=>{snapshot();for(const g of sel)if(g.autoWar){const w=S.wars.find(w=>w.id===g.autoWar);if(w?.forces?.[g.owner])w.forces[g.owner][g.type]=Math.max(0,w.forces[g.owner][g.type]-1)}const ids=new Set(sel.map(g=>g.id));S.companyGroups=S.companyGroups.filter(g=>!ids.has(g.id));selectedCompanies.clear();refresh()});e.querySelectorAll('[data-company]').forEach(b=>b.onclick=()=>{const id=b.dataset.company;if(selectedCompanies.has(id))selectedCompanies.delete(id);else selectedCompanies.add(id);renderInfo();draw()})}

 let fortToolKind='border';
 function fortPlacement(kind){fortToolKind=kind;speed=0;updateClock();setTool('fortplace');$('hint').textContent=kind==='city'?'아군 도시를 클릭하여 도시 요새 건설':'아군 영토 클릭 · 국경 요새 건설';}
 function fortCreate(p){
  let city=null;if(fortToolKind==='city'){let d=.25;for(const c of S.cities||[]){const n=dist(p,c.p);if(n<d){city=c;d=n}}if(!city)return toast('도시를 확대해 선택하세요.');p=city.p.slice()}
  if(rawControl(p)!==actor)return toast('아군 통제 지역만 건설할 수 있습니다.');
  const owner=actor,kind=fortToolKind,world=S,old=(S.forts||[]).find(f=>f.owner===owner&&dist(f.p,p)<.035);
  modal(old?'요새 증축':'요새 건설','<small>'+esc(city?.name||'지정 지역')+' · '+(kind==='city'?'도시 방어 요새':'국경 요새')+'</small><div class="field"><label>요새 등급 (게임 수치)</label><select id="fort-level">'+[1,2,3,4,5].map(n=>'<option value="'+n+'" '+(n===(old?.level||1)?'selected':'')+'>'+n+'단계</option>').join('')+'</select></div><small>완공 후에만 방어 효과가 적용되며 교전으로 내구도가 감소합니다. 샌드박스 건설 비용은 무료입니다.</small>',()=>{
   if(S!==world||rawControl(p)!==owner)return;const level=clamp(Number($('fort-level').value)||1,1,5);snapshot();S.forts??=[];
   if(old){old.level=level;old.build=0;old.integrity=1;old.kind=kind}else S.forts.push({id:'fort'+uid(),owner,kind,level,p:p.slice(),name:city?.name||'국경 요새',build:0,integrity:1,lastBattle:0});
   setTool('select');refresh();toast('요새 건설 시작')
  })
 }
 function fortPanel(){
  const forts=(S.forts||[]).filter(f=>f.owner===actor),e=document.createElement('div');e.className='section';e.innerHTML='<h3>요새 / FORTIFICATIONS</h3><div class="grid">'+button('fort-border','＋ 국경 요새','primary')+button('fort-city','＋ 도시 요새','primary')+'</div><small>지도에서 위치를 지정하세요. 완공된 요새는 방어 판정에 반영됩니다.</small>'+forts.slice(0,80).map(f=>'<div class="item"><b>'+esc(f.name)+' · Lv.'+f.level+'</b><small> · '+(f.build<1?'건설 '+Math.round(f.build*100)+'%':'내구도 '+Math.round(f.integrity*100)+'%')+'</small><progress max="1" value="'+(f.build<1?f.build:f.integrity)+'" style="width:100%"></progress><div class="row"><button data-fort-go="'+esc(f.id)+'">위치 보기</button><button data-fort-delete="'+esc(f.id)+'">철거</button></div></div>').join('');
  $('info').append(e);bind('fort-border',()=>fortPlacement('border'));bind('fort-city',()=>fortPlacement('city'));
  e.querySelectorAll('[data-fort-go]').forEach(b=>b.onclick=()=>{const f=forts.find(f=>f.id===b.dataset.fortGo);if(f){view.lon=f.p[0];view.lat=f.p[1];view.z=Math.max(view.z,65);draw()}});
  e.querySelectorAll('[data-fort-delete]').forEach(b=>b.onclick=()=>{snapshot();S.forts=S.forts.filter(f=>f.id!==b.dataset.fortDelete);refresh()})
 }
 function drawGameForts(){if(!layers.front||view.z<4)return;ctx.save();
  for(const f of S.forts||[]){const [x,y]=project(f.p);if(x<-12||x>W+12||y<-12||y>H+12)continue;const r=view.z<20?3:5;ctx.fillStyle=f.build<1?'#a89b77':'#d5cbb1';ctx.strokeStyle=color(f.owner);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-r,y+r);ctx.lineTo(x-r,y-r);ctx.lineTo(x-r*.45,y-r);ctx.lineTo(x-r*.45,y-r*.4);ctx.lineTo(x+r*.45,y-r*.4);ctx.lineTo(x+r*.45,y-r);ctx.lineTo(x+r,y-r);ctx.lineTo(x+r,y+r);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#39453b';ctx.fillRect(x-r,y+r+2,2*r,2);ctx.fillStyle='#e1c773';ctx.fillRect(x-r,y+r+2,2*r*(f.build<1?f.build:f.integrity),2)}
  ctx.restore()
 }

 let atlasSectorChoice=new Map();
 const atlasSectorColors=['#69b99b','#477d69','#76818b','#a96a57','#e48872','#293842'];
 function atlasSectorHTML(w,actor){
  const r=w.sectorReport;if(!r?.rows?.length)return '<h3>국지 전황 / SECTORS</h3><small>집결 완료 후 하루 진행하면 각 구간의 독립 전투 판정이 표시됩니다.</small>';
  const reversed=actor===w.b,orient=t=>t===5?5:reversed?4-t:t,labels=['아군 대우세','아군 우세','교착','상대 우세','상대 대우세','미접촉'];
  const totals=r.totals.map((_,i)=>r.totals[orient(i)]),choice=atlasSectorChoice.get(w.id)||{line:0,cell:0},li=clamp(choice.line,0,r.rows.length-1),row=r.rows[li],ci=clamp(choice.cell,0,row.cells.length-1),cell=row.cells[ci],score=cell[0]*(reversed?-1:1),sign=cell[2]*(reversed?-1:1),tier=orient(cell[3]);
  const summary=totals.map((n,i)=>'<div class="row" style="justify-content:space-between"><span><i style="display:inline-block;width:9px;height:9px;margin-right:6px;background:'+atlasSectorColors[i]+'"></i>'+labels[i]+'</span><b>'+num(n)+'</b></div>').join('');
  const strip=row.cells.map((c,i)=>'<span data-atlas-sector="'+i+'" title="'+esc(labels[orient(c[3])]+' · '+(c[0]*(reversed?-1:1)))+'" style="flex:1 0 7px;min-width:7px;height:22px;background:'+atlasSectorColors[orient(c[3])]+';cursor:pointer;'+(i===ci?'outline:2px solid #f7f0d9;outline-offset:-2px;':'')+'"></span>').join('');
  return '<h3>국지 전황 / SECTORS</h3><small>제 '+r.day+'일 판정 · '+num(totals.reduce((a,b)=>a+b,0))+'개 구간 · 우세 점수는 게임 판정이며 승률이 아닙니다.</small><div style="padding:8px 0;display:grid;gap:4px">'+summary+'</div><div class="field"><label>전선별 상세</label><select id="atlas-sector-line">'+r.rows.map((v,i)=>'<option value="'+i+'" '+(i===li?'selected':'')+'>전선 '+(i+1)+(v.closed?' · 고립':'')+' / '+v.cells.length+'구간</option>').join('')+'</select></div><div style="display:flex;gap:1px;overflow-x:auto;padding:4px 0;touch-action:pan-x">'+strip+'</div><small>색 구간을 선택해 상세 판정을 확인하세요.</small><div class="item"><b>구간 '+(ci+1)+' / '+row.cells.length+' · '+labels[tier]+'</b><div class="statgrid">'+stat('아군 우세 점수',score>0?'+'+score:String(score))+stat('예상 이동 방향',sign===1?'아군 진격':sign===-1?'상대 진격':'정지')+stat('게임 진격 지수',Math.round(cell[1]/31)+'/100')+stat('전선 공세 획 (아군/상대)',(row.strokes?.[reversed?1:0]||0)+' / '+(row.strokes?.[reversed?0:1]||0))+'</div>'+button('atlas-sector-jump','지도 위치 보기')+'</div>'
 }
 function battlePanel(){const w=currentWar(),ws=S.wars.filter(w=>countriesOf(w).includes(actor));let h='<h3>WAR COMMAND / 전쟁 지휘</h3><div class="grid">'+button('declare-war','⚑ 지도 선전포고','primary')+button('major-offensive','⌁ 대규모 공세')+button('declare-search','국가 검색')+button('war-recruit','＋ 중대 생성 및 투입','primary')+button('war-reserve','예비대 투입')+button('war-scale','국가 규모 편제 적용')+'</div>';
  if(ws.length)h+='<div class="field"><label>전쟁 선택</label><select id="war-select">'+options(ws.map(w=>({id:w.id,name:name(w.a===actor?w.b:w.a)+(w.active?' · 전쟁 중':' · 휴전')})),w?.id)+'</select></div>';
  if(w){const enemy=w.a===actor?w.b:w.a,activeOrders=w.orders.filter(o=>o.side===actor);h+=atlasMilitaryProfileHTML(actor)+atlasMilitaryProfileHTML(enemy)+'<h2>'+esc(name(actor))+' / '+esc(name(enemy))+'</h2><small>'+esc(w.start)+' · '+(w.active?'전쟁 중':'휴전')+' · '+w.days+'일</small><div class="statgrid">'+stat('활성 전선',w.stats.front)+stat('최근 이동 지점',w.stats.changes)+stat('비정상 전선 도형 차단',num(w.rejectedGeometry||0))+stat('아군 전선 변화',w.taken[actor]||0)+stat('상대 전선 변화',w.taken[enemy]||0)+stat('고립 포위망',w.topology?.pockets||0)+stat('연결 전선',w.topology?.open??w.stats.front)+'</div>'+atlasSectorHTML(w,actor)+(w.mobilization?.phase==='assembly'?'<div class="item"><b>병력 집결 · '+w.mobilization.day+'일 경과</b><small> · 기간 제한 없음 · 모든 목표 중대 도착 시 완료</small><progress max="'+Math.max(1,totalForce(w.mobilization.targets[w.a])+totalForce(w.mobilization.targets[w.b]))+'" value="'+S.companyGroups.filter(g=>g.autoWar===w.id&&!g.transferPending&&!g.unplaced&&!g.eliminated&&g.active>0&&g.line).length+'" style="width:100%"></progress></div>':'')+'<h3>지형 · 공성 / DEFENSE</h3><div class="statgrid">'+stat('도시 구간',w.defenseStats?.city||0)+stat('하천 구간',w.defenseStats?.river||0)+stat('산악 구간',w.defenseStats?.mountain||0)+stat('교착 구간',w.defenseStats?.held||0)+stat('지형 방어 구간',w.defenseStats?.defensive||0)+stat('포위 병력',num(w.pocketStats?.trapped||0)) +stat('포위 당일 손실',num(w.pocketStats?.loss||0))+stat('소형 포위 정리',num(w.minorPockets||0))+stat('항복 인원',num(w.surrendered||0))+'</div>'+Object.values(w.sieges||{}).filter(r=>r.last>=w.days-1).map(r=>'<div class="item"><b>'+esc(r.name)+'</b><small> · '+r.days+'일 · 공성 '+Math.round(r.progress*100)+'%</small><progress max="1" value="'+r.progress+'" style="width:100%"></progress></div>').join('')+(w.cityEvents?.length?'<h3>도시 점령 기록</h3>'+w.cityEvents.slice(0,8).map(e=>'<div class="item"><b>'+esc(e.name)+'</b><small> · '+esc(name(e.from))+' → '+esc(name(e.to))+'</small></div>').join(''):'')+'<h3>중대 편제 / COMPANIES</h3>'+forceHTML(w,actor,'force-own-')+forceHTML(w,enemy,'force-enemy-')+field('아군 전쟁 강도 (게임 값)','war-power',w.power[actor])+field('상대 전쟁 강도 (게임 값)','war-enemy-power',w.power[enemy])+'<div class="grid">'+button('war-auto',w.auto[actor]?'자동 공세 끄기':'자동 공세 켜기')+button('war-peace','휴전 / 현 판도 유지')+'</div><h3 style="margin-top:15px">대규모 공세 설정</h3>' + '<small>현재 전선의 양 끝을 선택한 뒤 목표 전선을 그리세요. 해당 구간은 목표선 도달 시 정지하고 다른 구간은 자동 진행합니다.</small>'+activeOrders.map(o=>'<div class="item"><b>'+(o.status==='reached'?'목표 도달':'목표선 공세')+'</b><small> · '+Math.round(o.progress*100)+'%</small><button data-cancel-order="'+esc(o.id)+'">취소</button></div>').join('');
  }else h+='<p class="muted">국가를 선택한 뒤 선전포고하세요. 직접 전선을 그릴 필요가 없습니다.</p>';
  if(w){const stats=atlasCommandSummary(w),r=stats[actor];if(r)h+='<h3 style="margin-top:15px">지휘 상태 / COMMAND STATUS</h3><div class="statgrid">'+stat('실제 중대',num(r.total))+stat('자동 배속',num(r.assigned))+stat('수송 대기·이동',num(r.transport))+stat('배치 대기',num(r.waiting))+stat('재배치 작업',num(r.job))+stat('방어 구간',num(w.coverageStats?.[actor]?.slots||0))+stat('미배치 방어 구간',num(w.coverageStats?.[actor]?.empty||0))+stat('적 우세 위험 구간',num(w.coverageStats?.[actor]?.threatened||0))+stat('수동 명령·정지',num(r.manual))+stat('고립 상태',num(r.isolated))+stat('잘못된 배속',num(r.invalid))+'</div><small>중대 상태는 현재 게임 객체 기준이며, 고립·재배치 수치는 다른 상태와 중복될 수 있습니다.</small>'}
  const e=document.createElement('div');e.className='section war-command';e.innerHTML=h;$('info').prepend(e);
  bind('declare-war',declare);bind('declare-search',declareList);bind('major-offensive',operation);bind('war-recruit',()=>recruitmentDialog(null,true));bind('war-reserve',()=>recruitmentDialog(null,true,reserveCompanies(actor)));
  change('war-select',v=>{selectedWar=v;refresh()});
  if(w){
   change('atlas-sector-line',v=>{atlasSectorChoice.set(w.id,{line:Number(v)||0,cell:0});renderInfo()});
   e.querySelectorAll('[data-atlas-sector]').forEach(el=>el.onclick=()=>{const c=atlasSectorChoice.get(w.id)||{line:0};atlasSectorChoice.set(w.id,{line:c.line,cell:Number(el.dataset.atlasSector)||0});renderInfo()});
   bind('atlas-sector-jump',()=>{const c=atlasSectorChoice.get(w.id)||{line:0,cell:0},rows=w.sectorReport?.rows;if(!rows?.length)return;const row=rows[clamp(c.line,0,rows.length-1)],cell=row.cells[clamp(c.cell,0,row.cells.length-1)],p=cell.length>=6?[cell[4],cell[5]]:row.p;view.lon=p[0];view.lat=p[1];view.z=Math.max(view.z,65);draw()});
   bind('war-scale',()=>{if(!w.active||!confirm('양측 자동 편제를 국가 규모 기준으로 재설정할까요? 기존 자동 편제 수가 변경됩니다.'))return;snapshot();for(const side of [w.a,w.b]){const f=automaticArmyPreset(side,w.id,side===w.b);if(w.mobilization?.phase==='assembly'){w.mobilization.targets[side]=f;w.forces[side]=mobilizedForces(f,w.mobilization.day)}else w.forces[side]=f}syncAutoCompanies(w);for(const side of [w.a,w.b])personnelSync(w,side);updateCompanyStrength(w);frontLabelCache=null;refresh()});for(const [prefix,side] of [['force-own-',actor],['force-enemy-',w.a===actor?w.b:w.a]])for(const [key] of forceTypes)change(prefix+key,v=>{snapshot();const n=clamp(Math.floor(Number(v)||0),0,AUTO_COMPANY_LIMIT);if(w.mobilization?.phase==='assembly'){w.mobilization.targets[side][key]=n;w.forces[side]=mobilizedForces(w.mobilization.targets[side],w.mobilization.day)}else w.forces[side][key]=n;syncAutoCompanies(w);for(const s of [w.a,w.b])personnelSync(w,s);updateCompanyStrength(w);frontLabelCache=null;refresh()});for(const [id,side] of [['war-power',actor],['war-enemy-power',w.a===actor?w.b:w.a]])change(id,v=>{snapshot();w.power[side]=clamp(Number(v)||100,1,1000);refresh()});
   
   bind('war-auto',()=>{if(!w.active)return;snapshot();w.auto[actor]=!w.auto[actor];refresh()});
   bind('war-peace',()=>{if(!w.active||!confirm('현재 실효 지배 상태에서 휴전할까요?'))return;snapshot();w.active=false;w.orders=[];gamePeaceCleanup(true,w);rebalanceGameNation(w.a);rebalanceGameNation(w.b);assignCompanies();log('휴전',name(w.a)+' / '+name(w.b),'전쟁');refresh()});
   e.querySelectorAll('[data-cancel-order]').forEach(b=>b.onclick=()=>{snapshot();w.orders=w.orders.filter(o=>o.id!==b.dataset.cancelOrder);refresh()});
  }
 }
 renderInfo=function(){legacyRender();state();if(tab==='unit'){if(!S.units.some(u=>u.owner===actor))$('info').innerHTML='';companyPanel()}else if(tab==='front'){if(!S.fronts.some(f=>f.owner===actor))$('info').innerHTML='';battlePanel();fortPanel()}else if(tab==='nation'){const e=document.createElement('div');e.className='section';e.innerHTML='<h3>전쟁 · 외교</h3>'+atlasMilitaryProfileHTML(actor)+'<div class="grid">'+button('nation-declare','⚑ 지도 선전포고','primary')+button('nation-wars','전쟁 지휘')+button('nation-search','국가 검색')+button('nation-recruit','＋ 중대 생성','primary')+'</div>';$('info').prepend(e);bind('nation-declare',declare);bind('nation-search',declareList);bind('nation-wars',()=>selectTab('front'));bind('nation-recruit',()=>recruitmentDialog());bind('war',declare);fortPanel()}};
 document.querySelectorAll('[data-tool="front"],[data-tool="retreat"],[data-tool="frontcurve"],[data-tool="retreatcurve"]').forEach(b=>{b.textContent='수동 '+b.textContent;b.classList.add('legacy-front-tool')});const toolButton=document.createElement('button');toolButton.textContent='⚑ 지도 선전포고';toolButton.onclick=declare;$('tools').prepend(toolButton);
 const createBtn=document.querySelector('[data-tool="unit"]');if(createBtn)createBtn.textContent='＋ 중대 생성';const opButton=document.createElement('button');opButton.textContent='⌁ 대규모 공세';opButton.onclick=operation;$('tools').prepend(opButton);

 layers.relief=false;layers.river=false;layers.city=true;for(const e of document.querySelectorAll('[data-layer]'))if(['relief','river'].includes(e.dataset.layer))e.checked=false;
 makeWorld=function(mode){legacyWorld(mode);state();refresh()};
 $('legend').textContent='실효 지배 접촉선 ━ · 포위 전선 ━ · 목표 전선 ┄ · 게임 도로망 3등급';refresh();
})();

// Coalesce pointer and UI invalidations into a single frame. Simulation data stays full precision.
;(()=>{if(typeof requestAnimationFrame!=='function')return;const paint=draw;window.atlasPaintNow=paint;let queued=false;draw=function(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(!window.atlasNavigating&&!window.atlasAnimation?.active())paint()})};img.onload=draw;draw()})();


/* Navigation preview: no vector repaint, simulation commit or full-resolution allocation during a gesture. */
;(()=>{
 const full=draw,preview=document.createElement('canvas');let start=null,queued=false,wheelTimer=0,settle=0,held=new Set();
 const camera=()=>({lon:view.lon,lat:view.lat,z:view.z,w:W,h:H});
 function capture(){
  if(start||!C.width||!C.height||!W||!H)return;
  window.atlasAnimation?.finish(false);const w=C.width,h=C.height;
  if(preview.width!==w||preview.height!==h){preview.width=w;preview.height=h}
  const p=preview.getContext('2d');p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,w,h);p.drawImage(C,0,0);start=camera();window.atlasNavigating=true;
 }
 function end(){
  if(held.size||wheelTimer)return;window.atlasNavigating=false;const old=start;start=null;preview.width=1;preview.height=1;
  if(!old)return;
  // Single precise repaint on release, even after many pinch/wheel events.
  if(settle)cancelAnimationFrame(settle);settle=requestAnimationFrame(()=>{settle=0;if(!start)full()});
 }
 C.addEventListener('pointerdown',e=>{if(tool!=='select'&&e.button!==2)return;held.add(e.pointerId);capture()},true);
 window.addEventListener('pointerup',e=>{held.delete(e.pointerId);end()},true);
 window.addEventListener('pointercancel',e=>{held.delete(e.pointerId);end()},true);
 C.addEventListener('lostpointercapture',e=>{held.delete(e.pointerId);end()});
 C.addEventListener('wheel',()=>{capture();clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{wheelTimer=0;end()},130)}, {capture:true,passive:true});
 window.addEventListener('blur',()=>{held.clear();clearTimeout(wheelTimer);wheelTimer=0;end()});
 window.atlasNavigationPreview={begin:capture,end};
 draw=function(){
  if(!start){full();return}if(queued)return;queued=true;
  requestAnimationFrame(()=>{queued=false;if(!start)return;if(W!==start.w||H!==start.h){start=null;window.atlasNavigating=false;full();return}
   const scale=view.z/start.z,dx=(start.lon-view.lon)*view.z+W/2-W*scale/2,dy=(view.lat-start.lat)*view.z+H/2-H*scale/2;
   ctx.save();atlasScreenTransform();ctx.fillStyle=atlasLook().sea;ctx.fillRect(0,0,W,H);const dw=W*scale,dh=H*scale,l=Math.max(0,dx),r=Math.min(W,dx+dw),t=Math.max(0,dy),b=Math.min(H,dy+dh);if(r>l&&b>t)ctx.drawImage(preview,(l-dx)*preview.width/dw,(t-dy)*preview.height/dh,(r-l)*preview.width/dw,(b-t)*preview.height/dh,l,t,r-l,b-t);ctx.restore()
  })
 }
})();

;(()=>{if(typeof window==='undefined')return;for(const t of ['touchstart','touchmove','gesturestart','gesturechange','gestureend'])C.addEventListener(t,e=>{if(e.cancelable)e.preventDefault()},{passive:false});})();


/* ATLAS 5.2 presentation clock. The simulation remains authoritative; only display geometry is interpolated. */
;(()=>{if(typeof requestAnimationFrame!=='function')return;
 const make=()=>document.createElement('canvas'),newGround=make(),overlay=make();let current=null,serial=0;
 const camera=()=>[W,H,C.width,C.height,view.lon,view.lat,view.z].join('/');
 function size(c){if(c.width!==C.width||c.height!==C.height){c.width=C.width;c.height=C.height}}
 function copyGround(c){size(c);const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.drawImage(mapBaseCache,0,0);if(layers.occupation&&S.occ.length)x.drawImage(occCanvas,0,0)}
 function capture(c){
  const main=ctx;window.atlasStaticCapture=true;window.atlasCaptureLayers=()=>{
   copyGround(c);size(overlay);ctx=overlay.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,overlay.width,overlay.height);atlasScreenTransform();ctx.lineJoin='round';ctx.lineCap='round'
  };
  try{window.atlasPaintNow()}finally{ctx=main;window.atlasStaticCapture=false;window.atlasCaptureLayers=null}
  // One opaque, complete polygon map frame is reused throughout the day.
  const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.drawImage(overlay,0,0)
 }
 let idleClockToken=0;
 function playIdleClock(duration){
  const token=++idleClockToken,world=S,end=S.time,start=end-86400000,at=performance.now();
  function pulse(now){if(token!==idleClockToken||S!==world||S.time!==end)return;const t=clamp((now-at)/Math.max(16,duration),0,1);window.atlasVisualTime=start+(end-start)*t;atlasPaintGameClock(window.atlasVisualTime);if(t<1)requestAnimationFrame(pulse);else window.atlasVisualTime=null}
  pulse(at)
 }
 function finish(paint=true){idleClockToken++;if(!current){window.atlasVisualTime=null;atlasPaintGameClock(S.time);return}current=null;serial++;window.atlasUnitPosition=null;window.atlasArrivalDisplay=null;window.atlasVisualTime=null;atlasPaintGameClock(S.time);if(paint&&atlasLowMemory()){for(const c of [newGround,overlay]){c.width=1;c.height=1}}if(paint)draw()}
 function linePathFast(line,closed){if(!line.length)return;ctx.beginPath();ctx.moveTo(...line[0]);for(let i=1;i<line.length;i++)ctx.lineTo(...line[i]);if(closed)ctx.closePath()}
 function lineFast(line,closed,alpha=1){if(line.length<2||alpha<=0)return;ctx.globalAlpha=alpha;linePathFast(line,closed);ctx.strokeStyle=atlasLook().halo;ctx.lineWidth=atlasCinematic()?2.6:3.5;ctx.stroke();ctx.strokeStyle=closed?atlasLook().pocket:atlasLook().front;ctx.lineWidth=atlasCinematic()?1.25:1.65;ctx.stroke();ctx.globalAlpha=1}
 function visible(points){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of points){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1])}return minX<W+15&&maxX>-15&&minY<H+15&&maxY>-15}
 // A single playback clock drives actual game-entity arrival markers and counters.
 function arrivalHour(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return 1+(h>>>0)%24}
 function arrived(g){return !!(g&&(g.autoWar||g.war)&&g.line&&!g.transferPending&&!g.unplaced&&!g.eliminated&&!g.surrendered&&g.active>0)}
 function buildArrivalTimeline(previous,groups){
  const bins=new Map(),events=new Map();
  for(const g of groups){
   if(!arrived(g))continue;
   const key=(g.autoWar||g.war)+'/'+g.owner,prev=previous.get(g.id),same=arrived(prev)&&(prev.autoWar||prev.war)===(g.autoWar||g.war);
   const frame=g.transferFrame?.day===S.time?g.transferFrame:null;
   const hour=same?0:frame?Math.max(1,Math.min(24,Math.round(frame.end*24))):24;
   if(hour)events.set(g.id,hour);
   let a=bins.get(key);if(!a){a=Array.from({length:25},()=>({n:0,count:0}));bins.set(key,a)}
   a[hour].n+=g.active;a[hour].count++;
  }
  for(const a of bins.values())for(let i=1;i<=24;i++){a[i].n+=a[i-1].n;a[i].count+=a[i-1].count}
  return {bins,events}
 }
 function counterAt(bins,t){
  if(!bins)return {n:0,count:0,displayN:0};
  const x=Math.max(0,Math.min(24,t*24)),hour=Math.floor(x+1e-8),now=bins[hour];
  // The cosmetic integer roll-up starts only after the real arrival; never predicts future arrivals.
  let displayN=bins[0].n;
  for(let h=1;h<=hour;h++){const added=bins[h].n-bins[h-1].n;displayN+=added*Math.min(1,(x-h)/Math.min(3,Math.max(1,24-h)))}
  displayN=hour===24?now.n:Math.floor(displayN);
  return {...now,displayN:Math.min(now.n,displayN)}
 }
 function atlasFrameCandidate(g,old,project,w,h,pad=30){
 if(g.transferFrame?.route)return true;
 const p=[old?.p||g.home||g.p,g.p].map(project);
 return Math.max(p[0][0],p[1][0])>=-pad&&Math.min(p[0][0],p[1][0])<=w+pad&&Math.max(p[0][1],p[1][1])>=-pad&&Math.min(p[0][1],p[1][1])<=h+pad
 }
 function visualUnit(a,g,t){
  if(t>=1)return g.p;
  const old=a.unitStates.get(g.id),frame=g.transferFrame?.day===S.time?g.transferFrame:null;
  if(frame?.abstract){return t>=frame.end&&!g.transferPending?g.p:(old?.p||g.home||g.p)}
  if(frame?.route&&window.atlasVisualRouteSample){
   const begin=frame.begin||0,f=clamp((t-begin)/Math.max(1/24,frame.end-begin),0,1);
   return window.atlasVisualRouteSample(frame.route,frame.from+(frame.to-frame.from)*f)
  }
  // A waiting formation remains at its last known position; no linear shortcut.
  if(g.transferPending||old?.transferPending)return old?.p||g.p;
  const hour=a.arrivals.events.get(g.id),prev=old?.p||g.home;
  if(hour&&t<hour/24)return prev||null;
  if(g.corrected&&prev)return lerp(prev,g.p,t);
  return prev?lerp(prev,g.p,t):g.p
 }
 function drawFrame(a,t){
  if(current!==a)return;if(a.camera!==camera()||a.world!==S||tool!=='select'||fingers.size){finish();return}
  const main=ctx;atlasScreenTransform();ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.lineJoin='round';ctx.lineCap='round';
  // Never paint both an old and new front. Fill and exact contour are the same cached snapshot.
  ctx.drawImage(newGround,0,0,W,H);
  labelRects=a.labels.slice();
  window.atlasVisualTime=a.oldTime+(S.time-a.oldTime)*t;atlasPaintGameClock(window.atlasVisualTime);
  window.atlasArrivalDisplay=(id,side)=>counterAt(a.arrivals.bins.get(id+'/'+side),t);
  window.atlasUnitPosition=g=>visualUnit(a,g,t);window.atlasVisibleFrameGroups=a.visibleGroups;
  try{window.atlasPaintCompanies?.()}finally{window.atlasVisibleFrameGroups=null;window.atlasUnitPosition=null;ctx.restore();ctx=main}
 }
 function prepare(){
  finish(false);if(window.atlasNavigating||fingers.size||tool!=='select'||!W||!H)return null;
  return {preparedAt:performance.now(),camera:camera(),world:S,oldTime:S.time,unitStates:new Map((S.companyGroups||[]).map(g=>[g.id,{p:g.p.slice(),home:g.home,autoWar:g.autoWar,war:g.war,line:g.line,transferPending:g.transferPending,unplaced:g.unplaced,eliminated:g.eliminated,surrendered:g.surrendered,active:g.active}]))}
 }
 function begin(old,m,duration,startedAt=performance.now()){
  idleClockToken++;if(!old||old.camera!==camera()||fingers.size||tool!=='select'){draw();playIdleClock(Math.max(16,duration-(performance.now()-startedAt)));return}
  const groups=S.companyGroups||[],unitChange=groups.some(g=>!old.unitStates.has(g.id)||dist(old.unitStates.get(g.id).p,g.p)>1e-8||arrived(old.unitStates.get(g.id))!==arrived(g));
  if(!m.occDelta&&!m.motion?.length&&!unitChange){draw();playIdleClock(Math.max(16,duration-(performance.now()-startedAt)));return}
  capture(newGround);
  const arrivals=buildArrivalTimeline(old.unitStates,groups),visibleGroups=groups.filter(g=>atlasFrameCandidate(g,old.unitStates.get(g.id),project,W,H));
  const a={...old,labels:labelRects.slice(),arrivals,visibleGroups,start:startedAt,duration:Math.max(16,duration)};current=a;const id=++serial;
  drawFrame(a,clamp((performance.now()-startedAt)/a.duration,0,1));
  function loop(now){if(serial!==id||current!==a)return;const t=clamp((now-a.start)/a.duration,0,1);
   if(t>=1){drawFrame(a,1);finish(false);if(!speed)draw();return}
   if(!a.lastFrame||now-a.lastFrame>=((window.atlasQuality!=='sharp'&&atlasLowMemory()&&(window.atlasFrameStats?.cost||0)>14)?30:15)){const started=performance.now(),gap=a.lastFrame?now-a.lastFrame:null;a.lastFrame=now;drawFrame(a,t);const elapsed=performance.now()-started;window.atlasFrameStats={cost:window.atlasFrameStats?window.atlasFrameStats.cost*.85+elapsed*.15:elapsed,gap:gap?(window.atlasFrameStats?.gap?window.atlasFrameStats.gap*.85+gap*.15:gap):window.atlasFrameStats?.gap,at:now}}
   if(current===a)requestAnimationFrame(loop)
  }requestAnimationFrame(loop)
 }
 window.atlasAnimation={prepare,begin,finish,complete:()=>{if(current){drawFrame(current,1);finish(false)}},active:()=>!!current};
 // A real UI/viewport redraw takes precedence over playback; automatic frame rendering does not call draw().
 const ordinary=draw;draw=function(){if(current){if(current.camera===camera()&&current.world===S&&tool==='select'&&!fingers.size&&!window.atlasNavigating)return;finish(false)}ordinary()};
})();
;(()=>{const build='6.27.2';window.atlasEngineBuild=build;window.atlasBuild='6.27.2';const brand=document.querySelector('.brand small');if(brand)brand.textContent='WORLD HISTORY SANDBOX / '+window.atlasBuild;if(typeof Worker!=='function'){const badge=document.createElement('span');badge.id='worker-status';badge.textContent='호환 계산 모드';document.querySelector('.footer')?.append(badge);return}const syncTick=tick,oldSnapshot=snapshot;let worker=null,ready=false,epoch=0,workerEpoch=-1,sequence=0,inFlight=null,geo=null,world=null,disabled=false,manual=false,lastPanel=0,queuedResult=null,averageMs=0;
const status=document.createElement('span');status.id='worker-status';status.textContent='계산 엔진 연결 중';document.querySelector('.footer')?.append(status);
function invalidate(){epoch++;workerEpoch=-1;window.atlasAnimation?.finish();}
snapshot=function(){invalidate();oldSnapshot()};
function setStatus(t){status.textContent=t}
window.atlasWorkerEnabled=true;function busy(x){window.atlasWorkerBusy=x;$('step').disabled=x}
function fallback(message){if(disabled)return;disabled=true;window.atlasWorkerEnabled=false;window.atlasAnimation?.finish();worker?.terminate();worker=null;inFlight=null;busy(false);speed=0;updateClock();tick=syncTick;$('step').onclick=tick;setStatus('호환 계산 모드');console.warn('ATLAS worker:',message);toast('별도 계산 엔진 연결 실패 · 호환 모드로 전환')}
function start(){try{worker=new Worker('war-worker.js?v='+build);worker.onerror=e=>fallback(e.message||'worker error');worker.onmessage=e=>{const m=e.data;if(m.type==='ready'){if(m.build!==build){fallback('버전 불일치: '+(m.build||'이전 버전')+' / '+build);status.textContent='버전 불일치 · 새로고침 필요';return}window.atlasWorkerBuild=m.build;ready=true;setStatus('별도 계산 활성');if(manual){manual=false;tick()}return}if(m.type==='error'){fallback(m.message);return}if(m.type!=='result'||!inFlight||m.id!==inFlight.id)return;const job=inFlight;job.receivedAt=performance.now();averageMs=averageMs?averageMs*.75+m.ms*.25:m.ms;queuedResult=m;
function apply(){if(queuedResult!==m||inFlight!==job)return;if(window.atlasNavigating){setTimeout(apply,80);return}const clockNow=performance.now();clockSync(clockNow);if(job.epoch!==epoch||S!==job.world||G.countries!==job.geo||tool!=='select'||$('dlg').open||document.activeElement?.matches('input,select,textarea')||job.automatic&&!atlasClock.rate){queuedResult=null;inFlight=null;busy(false);invalidate();setStatus('별도 계산 활성');return}if(job.automatic&&clockNow<atlasClock.next){setTimeout(apply,Math.min(50,Math.max(1,atlasClock.next-clockNow)));return}if(window.atlasAnimation?.active())window.atlasAnimation.complete();if(job.automatic)clockCommit(clockNow);
const applyStarted=performance.now();queuedResult=null;inFlight=null;busy(false);const motionNeeded=!window.atlasNavigating&&!!(m.occDelta||m.motion?.length||S.companyGroups?.length!==m.state.companyGroups?.length||S.companyGroups?.some((g,i)=>{const p=m.state.companyGroups?.[i];return !p||p.id!==g.id||dist(p.p,g.p)>1e-8||p.transferPending!==g.transferPending||p.war!==g.war||p.line!==g.line||p.unplaced!==g.unplaced||p.eliminated!==g.eliminated}));const old=motionNeeded?window.atlasAnimation?.prepare():null;const {claims,occ,wars,fronts,units,companyGroups,logs,battles,...rest}=S;history.push({...copy(rest),claims:claims.slice(),occ:occ.slice(),wars,fronts,units,companyGroups,logs,battles});if(history.length>(atlasLowMemory()?3:12))history.shift();if(m.occDelta){const d=m.occDelta;S.occ=S.occ.slice(0,d.prefix).concat(d.tail)}Object.assign(S,m.state);window.atlasEconomyDay?.();workerEpoch=epoch;window.atlasVisualTime=old?.oldTime??S.time-86400000;updateClock();setStatus('전선 '+Math.round(m.ms)+'ms'+(job.automatic&&atlasClock.rate&&m.ms>1000/atlasClock.rate?' · 배속 지연':''));const now=performance.now();if(!window.atlasNavigating&&!fingers.size&&(W>720||$('right').classList.contains('open')||!speed)&&(!speed||now-lastPanel>250)){renderInfo();lastPanel=now}
const period=job.automatic&&atlasClock.rate?1000/atlasClock.rate:360;
 const duration=period;
 window.atlasAnimation?window.atlasAnimation.begin(old,m,duration,applyStarted):draw();const renderMs=performance.now()-applyStarted,transportMs=Math.max(0,job.receivedAt-job.sentAt-m.ms);const priorCommit=window.atlasPerformance?.committedAt;window.atlasPerformance={worker:m.ms,render:renderMs,transport:transportMs,phases:m.phases||{},committedAt:now,interval:priorCommit?now-priorCommit:null};window.atlasRefreshHUD?.();setStatus('계산 '+Math.round(m.ms)+'ms · 화면 '+Math.round(renderMs)+'ms');const phaseRows=Object.entries(m.phases||{}).filter(([k])=>k!=='게임').sort((a,b)=>b[1]-a[1]);status.title='데이터 '+Math.round(transportMs)+'ms · '+Object.entries(m.phases||{}).map(([k,v])=>k+' '+Math.round(v)+'ms').join(' / ');if(phaseRows.length&&m.ms>250)status.textContent+=' · '+phaseRows[0][0]+' '+Math.round(phaseRows[0][1])+'ms';if(job.automatic&&atlasClock.rate)atlasClock.next=applyStarted+duration
}apply()};geo=G.countries;worker.postMessage({type:'init',geo:{countries:G.countries,rivers:G.rivers}})}catch(e){fallback(e.message)}}
tick=function(automatic=false){automatic=automatic===true;if(disabled){syncTick();return}if(inFlight)return;if(automatic&&!clockAllowed())return;if(!worker){manual=!automatic;start();return}if(geo!==G.countries){ready=false;geo=G.countries;invalidate();manual=!automatic;worker.postMessage({type:'init',geo:{countries:G.countries,rivers:G.rivers}});return}if(!ready){if(!automatic)manual=true;return}if(world!==S){world=S;invalidate()}const id=++sequence,job={id,epoch,world:S,geo:G.countries,automatic,sentAt:performance.now()};inFlight=job;busy(true);setStatus('전선 계산 중');setTimeout(()=>{if(inFlight===job)setStatus('복잡한 전선 계산 중')},700);try{const msg={type:'step',id,epoch};if(workerEpoch!==epoch)msg.state=S;worker.postMessage(msg)}catch(e){fallback(e.message)}};
$('step').onclick=tick;document.addEventListener('focusin',e=>{if(e.target.matches?.('input,select,textarea')&&inFlight)invalidate()});document.addEventListener('pointerdown',e=>{if(e.target.closest?.('.panel,dialog')){window.atlasAnimation?.finish();if(inFlight)invalidate()}},true);start();
})();
