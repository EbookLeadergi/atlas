
/* Read-only cartographic overlay; not used by the simulation or routing. */
(function(){
 const utf=new TextDecoder();
 function reader(bytes){let p=0;function v(){let n=0,k=1;while(p<bytes.length){const b=bytes[p++];n+=(b&127)*k;if(!(b&128))return n;k*=128;if(k>2**56)throw Error('overflow')}throw Error('truncated tile')}
 return {v,get pos(){return p},get end(){return bytes.length},block(){const n=v(),e=p+n;if(e>bytes.length)throw Error('invalid length');const b=bytes.subarray(p,e);p=e;return b},skip(w){if(w===0)v();else if(w===1)p+=8;else if(w===2){const n=v();p+=n}else if(w===5)p+=4;else throw Error('wire type');if(p>bytes.length)throw Error('truncated field')}}}
 function fields(bytes,fn){const r=reader(bytes);while(r.pos<r.end){const t=r.v(),f=Math.floor(t/8),w=t%8;if(!fn(f,w,r))r.skip(w)}}
 function value(bytes){let v=null;fields(bytes,(f,w,r)=>{if(f===1&&w===2){v=utf.decode(r.block());return true}return false});return v}
 function packed(bytes){const r=reader(bytes),a=[];while(r.pos<r.end)a.push(r.v());return a}
 function decode(bytes,z,x,y){
  const groups=[new Path2D(),new Path2D(),new Path2D()],scale=2**z,places=[],traffic=[];let vertices=0;
  const maxVertices=90000,zig=v=>(v%2?-(v+1)/2:v/2);
  fields(new Uint8Array(bytes),(f,w,r)=>{
   if(f!==3||w!==2)return false;
   const layer=r.block(),features=[],keys=[],vals=[];let name='',extent=4096;
   fields(layer,(f,w,r)=>{if(f===1&&w===2){name=utf.decode(r.block());return true}if(f===2&&w===2){features.push(r.block());return true}if(f===3&&w===2){keys.push(utf.decode(r.block()));return true}if(f===4&&w===2){vals.push(value(r.block()));return true}if(f===5&&w===0){extent=r.v();return true}return false});
   if((name!=='transportation'&&name!=='place')||!extent)return true;
   const ci=keys.indexOf('class'),ni=keys.indexOf('name'),ki=keys.indexOf('name:ko'),ei=keys.indexOf('name:en');
   if(name==='place'){
    for(const feature of features){
     let type=0,tags=[],geometry=null;
     fields(feature,(f,w,r)=>{if(f===2&&w===2){tags=packed(r.block());return true}if(f===3&&w===0){type=r.v();return true}if(f===4&&w===2){geometry=r.block();return true}return false});
     if(type!==1||!geometry)continue;
     const props=new Map();for(let i=0;i+1<tags.length;i+=2)props.set(tags[i],vals[tags[i+1]]);
     const cls=props.get(ci),rank=['city','town','village','hamlet','suburb','neighbourhood','isolated_dwelling'].indexOf(cls);
     if(rank<0)continue;
     const g=reader(geometry),cmd=g.v();if(cmd%8!==1||g.pos>=g.end)continue;
     const xx=zig(g.v()),yy=zig(g.v());if(xx<0||xx>=extent||yy<0||yy>=extent)continue;
     const lon=(x+xx/extent)/scale*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+yy/extent)/scale)))*180/Math.PI;
     places.push({p:[lon,lat],rank,name:props.get(ki)||props.get(ni)||props.get(ei)||''});
    }
    return true
   }
   for(const feature of features){if(vertices>=maxVertices)break;
    let type=0,tags=[],geometry=null;
    fields(feature,(f,w,r)=>{if(f===2&&w===2){tags=packed(r.block());return true}if(f===3&&w===0){type=r.v();return true}if(f===4&&w===2){geometry=r.block();return true}return false});
    if(type!==2||!geometry)continue;
    let cls='';for(let i=0;i+1<tags.length;i+=2)if(tags[i]===ci){cls=vals[tags[i+1]];break}
    const tier=['motorway','trunk'].includes(cls)?2:['primary','secondary'].includes(cls)?1:['tertiary','minor','service','residential','unclassified','living_street','track','road','path','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'].includes(cls)?0:-1;
    if(tier<0)continue;
    const path=groups[tier],g=reader(geometry);let xx=0,yy=0,line=null;
    while(g.pos<g.end&&vertices<maxVertices){const c=g.v(),cmd=c%8,count=Math.floor(c/8);if(cmd===7)continue;if(cmd!==1&&cmd!==2||count>100000)break;
     for(let i=0;i<count;i++){xx+=zig(g.v());yy+=zig(g.v());const lon=(x+xx/extent)/scale*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+yy/extent)/scale)))*180/Math.PI;cmd===1?path.moveTo(lon,lat):path.lineTo(lon,lat);
     if(tier>=1){if(cmd===1){if(line?.length>1&&traffic.length<48)traffic.push(line);line=[[lon,lat]]}else if(line&&line.length<128)line.push([lon,lat]);}
     vertices++;if(vertices>=maxVertices)break}
    }
    if(line?.length>1&&traffic.length<48)traffic.push(line);
   }return true
  });return {groups,vertices,places,traffic}
 }
 const cache=new Map(),pending=new Map(),wanted=new Map();let active=0,redraw=null,timer=0,revision=0,smallMode=false;
 function notify(){if(timer)return;timer=setTimeout(()=>{timer=0;revision++;redraw?.()},180)}
 function trim(){let points=0;for(const v of cache.values())points+=v.vertices||0;for(const [k,v] of cache){if(cache.size<=(smallMode?180:330)&&points<=(smallMode?2000000:4000000))break;if(wanted.has(k))continue;cache.delete(k);points-=v.vertices||0}}
 function pump(){for(const [key,t] of wanted){if(active>=(smallMode?4:6))break;if(cache.has(key)||pending.has(key))continue;
  active++;const c=new AbortController();pending.set(key,c);
  fetch('https://tiles.openfreemap.org/planet/latest/'+key+'.pbf',{signal:c.signal,cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('tile '+r.status);return r.arrayBuffer()})
  .then(b=>{if(b.byteLength>4000000)throw Error('tile budget');if(!c.signal.aborted)cache.set(key,decode(b,t.z,t.x,t.y))})
  .catch(()=>{if(!c.signal.aborted)cache.set(key,{failed:true,until:Date.now()+30000})})
  .finally(()=>{pending.delete(key);active--;trim();notify();pump()})
 }}
 const merc=lat=>{const r=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;return (1-Math.asinh(Math.tan(r))/Math.PI)/2};
 function tileRange(left,right,bottom,top,z){const n=2**z,x0=Math.max(0,Math.floor((left+180)/360*n)),x1=Math.min(n-1,Math.floor((right+180)/360*n)),y0=Math.max(0,Math.floor(merc(top)*n)),y1=Math.min(n-1,Math.floor(merc(bottom)*n));return {x0,x1,y0,y1,count:Math.max(0,x1-x0+1)*Math.max(0,y1-y0+1)}}
 function tiles(left,right,bottom,top,z){const {x0,x1,y0,y1}=tileRange(left,right,bottom,top,z);const out=[];for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)out.push({z,x,y,key:z+'/'+x+'/'+y});return out}
 function visible(view,W,H,small,draw){
  redraw=draw;const left=Math.max(-180,view.lon-W/(2*view.z)),right=Math.min(180,view.lon+W/(2*view.z)),bottom=Math.max(-85.05,view.lat-H/(2*view.z)),top=Math.min(85.05,view.lat+H/(2*view.z));
  smallMode=small;
  // Load a complete overview first, then finer tiles across the entire visible region.
  const budget=small?120:220,ideal=Math.min(14,Math.max(9,Math.ceil(Math.log2(view.z*360/48))));
  let z=ideal;while(z>3&&tileRange(left,right,bottom,top,z).count>budget)z--;
  let baseZ=z;while(baseZ>3&&tileRange(left,right,bottom,top,baseZ).count>8)baseZ--;const base=tiles(left,right,bottom,top,baseZ),list=tiles(left,right,bottom,top,z);
  wanted.clear();for(const t of base)wanted.set(t.key,t);
  list.sort((a,b)=>{const n=2**z,cx=(view.lon+180)/360*n,cy=merc(view.lat)*n;return Math.hypot(a.x+.5-cx,a.y+.5-cy)-Math.hypot(b.x+.5-cx,b.y+.5-cy)});
  for(const t of list)wanted.set(t.key,t);for(const [k,c] of pending)if(!wanted.has(k))c.abort();
  for(const t of wanted.values()){const v=cache.get(t.key);if(v?.failed&&v.until<Date.now())cache.delete(t.key)}
  trim();pump();
  const ok=t=>{const v=cache.get(t.key);return v&&!v.failed?v:null},rows=[];
  // Coarse overview remains visible while detailed tiles fill in independently.
  for(const p of base){const children=list.filter(t=>Math.floor(t.x/2**(z-baseZ))===p.x&&Math.floor(t.y/2**(z-baseZ))===p.y);
   if(children.some(t=>!ok(t))&&ok(p))rows.push(ok(p));
   for(const t of children){const v=ok(t);if(v)rows.push(v)}
  }
  return {z,revision,rows:[...new Set(rows)],loading:list.some(t=>!cache.has(t.key)),failed:list.length>0&&list.every(t=>cache.get(t.key)?.failed)}
 }
 function clear(){wanted.clear();for(const c of pending.values())c.abort()}
 window.ATLAS_ROAD_OVERLAY={visible,decode,clear};
})();
