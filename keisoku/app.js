{
const $=id=>document.getElementById(id),stage=$('stage'),cb=$('base'),co=$('over'),xb=cb.getContext('2d'),xo=co.getContext('2d');
const SHU='#d92b12',FONT='"Hiragino Sans","BIZ UDPGothic","Yu Gothic",sans-serif';
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('dxfm.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('dxfm.'+k,JSON.stringify(v))}catch(e){}}};
let D=null,S=null,doc=null,W=1,H=1,R=1,V={x:0,y:0,k:1},hid=new Set;
let P=null,full=null,hi=null,ldn=0;
let ask=null,ms=[],cur=[],tool='dist',hov=null,hist=[],fut=[],slow=0,sel=-1;
const opt=ls.get('opt',{snap:true,ortho:false,d:true,t:true,f:true,m:true});
let cal=null,ocrJob=null,shift=false;let lev=null;const ortho=()=>(opt.ortho||shift)&&tool!=='lev'; // shiftを押している間だけ直交
const u=()=>doc?.factor||D?.unit||1;

/* ---- 保存（この端末の中） ---- */
const dbp=new Promise(r=>{try{const q=indexedDB.open('dxf-measure',1);q.onupgradeneeded=()=>q.result.createObjectStore('docs',{keyPath:'name'});q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}});
const idb=async(m,f)=>{const d=await dbp;if(!d)return null;return new Promise(r=>{try{const q=f(d.transaction('docs',m).objectStore('docs'));q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}})};
const docs=async()=>(await idb('readonly',s=>s.getAll())||[]).sort((a,b)=>b.t-a.t);
let svT=0;
function save(now){if(!doc)return;clearTimeout(svT);const d=doc;d.ms=ms;d.wl=wl;d.view={cx:V.x+W/2/V.k,cy:V.y-H/2/V.k,w:W/V.k};d.hid=[...hid];if(d.page)(d.per=d.per||{})[d.page]={ms,wl,view:d.view,hid:d.hid,factor:d.factor,auto:d.auto,og:d.og,rot:d.rot,tl:d.tl};const go=()=>{d.t=Date.now();idb('readwrite',s=>s.put(d))};now?go():svT=setTimeout(go,500)}

/* ---- 座標 ---- */
const sx=x=>(x-V.x)*V.k,sy=y=>(V.y-y)*V.k,wx=x=>x/V.k+V.x,wy=y=>V.y-y/V.k;
function fit(b,pad=.06){const w=b[2]-b[0]||1,h=b[3]-b[1]||1;V.k=Math.min(W/w,H/h)*(1-pad*2);V.x=(b[0]+b[2])/2-W/2/V.k;V.y=(b[1]+b[3])/2+H/2/V.k}
function zoom(f,px=W/2,py=H/2){const X=wx(px),Y=wy(py),span=Math.max(D.box[2]-D.box[0],D.box[3]-D.box[1])||1;V.k=Math.min(Math.max(V.k*f,Math.min(W,H)/span/8),4000/span*Math.max(W,H));V.x=X-px/V.k;V.y=Y+py/V.k;draw()}

/* ---- 図面を描く ---- */
const vis=o=>!hid.has(o.l)&&(opt.d||!o.d);
// PDFの紙面。低解像度の全体図に、見えている範囲の高解像度を重ねる
function sheet(x,v,w,h){const px=-v.x*v.k,py=v.y*v.k,pw=D.w*v.k,ph=D.h*v.k;x.fillStyle='#dde2e4';x.fillRect(0,0,w,h);x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();x.fillStyle='#fff';x.fillRect(0,0,w,h);if(full)x.drawImage(full,px,py,pw,ph);
  if(hi){const q=v.k/hi.v.k;x.drawImage(hi.c,(hi.v.x-v.x)*v.k,(v.y-hi.v.y)*v.k,hi.w*q,hi.h*q)}x.restore()}
function clipTo(x,c,X,Y){for(;c;c=c.up){x.beginPath();for(const p of c.p){for(let i=0;i<p.length;i+=2)i?x.lineTo(X(p[i]),Y(p[i+1])):x.moveTo(X(p[0]),Y(p[1]));x.closePath()}x.clip('evenodd')}}
function scene(x,v,w,h,lens){
  if(D?.pdf){sheet(x,v,w,h);if(!lens)return}else{x.fillStyle='#fff';x.fillRect(0,0,w,h)}if(!D)return;
  const X=a=>(a-v.x)*v.k,Y=b=>(v.y-b)*v.k,x0=v.x,x1=v.x+w/v.k,y1=v.y,y0=v.y-h/v.k;
  const out=b=>b[2]<x0||b[0]>x1||b[3]<y0||b[1]>y1;
  if(opt.f&&!D.pdf){for(const f of D.F){if(!vis(f)||out(f.b))continue;x.globalAlpha=f.d?1:f.solid?.2:.1;x.fillStyle=f.col;x.beginPath();for(const p of f.p){for(let i=0;i<p.length;i+=2)i?x.lineTo(X(p[i]),Y(p[i+1])):x.moveTo(X(p[0]),Y(p[1]));x.closePath()}x.fill('evenodd')}x.globalAlpha=1}
  x.lineWidth=1;x.lineJoin='round';const by=new Map;
  for(const l of D.L){if(!vis(l)||out(l.b))continue;const b=l.b;if(l.clip){x.save();clipTo(x,l.clip,X,Y);x.strokeStyle=l.col;x.beginPath();for(let i=0;i<l.p.length;i+=2)i?x.lineTo(X(l.p[i]),Y(l.p[i+1])):x.moveTo(X(l.p[0]),Y(l.p[1]));if(l.c)x.closePath();x.stroke();x.restore();continue}if((b[2]-b[0])*v.k<.4&&(b[3]-b[1])*v.k<.4)continue;const key=l.col+(l.d?'d':'');let a=by.get(key);if(!a)by.set(key,a=[]);a.push(l)}
  for(const[key,a]of by){x.strokeStyle=a[0].col;x.globalAlpha=a[0].d?.55:1;x.lineWidth=a[0].d?.8:1.1;x.beginPath();let n=0;
    for(const l of a){const p=l.p;x.moveTo(X(p[0]),Y(p[1]));let lx=X(p[0]),ly=Y(p[1]);for(let i=2;i<p.length;i+=2){const a=X(p[i]),b=Y(p[i+1]);if(i<p.length-2&&Math.abs(a-lx)<.5&&Math.abs(b-ly)<.5)continue;x.lineTo(a,b);lx=a;ly=b}if(l.c)x.closePath();if((n+=p.length)>8000){x.stroke();x.beginPath();n=0}}x.stroke()}
  x.globalAlpha=1;
  if(opt.t&&!D.pdf)for(const t of D.T){if(!vis(t))continue;const px=t.h*v.k;if(px<3.2||px>h*3)continue;const X0=X(t.x),Y0=Y(t.y),m=px*60;if(X0<-m||X0>w+m||Y0<-m||Y0>h+m)continue;
    const fs=px*1.12,lh=px*1.62*t.ls;x.save();x.translate(X0,Y0);x.rotate(-t.r);x.font=fs+'px '+FONT;x.fillStyle=t.col;x.textBaseline='alphabetic';x.textAlign=['left','center','right'][t.ax*2];
    let s=t.s;if(t.wd>0){const mw=t.wd*v.k*1.15;s=s.flatMap(q=>{if(x.measureText(q).width<=mw)return[q];const o=[];let c='';for(const ch of q){if(c&&x.measureText(c+ch).width>mw){o.push(c);c=''}c+=ch}o.push(c);return o})}
    const tot=(s.length-1)*lh+px,y0=px-tot*t.ay;s.forEach((q,i)=>x.fillText(q,0,y0+i*lh));x.restore()}
}
let bv=null,idle=0,rq=0;
function paint(){const t=performance.now();xb.setTransform(R,0,0,R,0,0);scene(xb,V,W,H);slow=performance.now()-t;bv={...V};cb.style.transform='';if(D?.pdf){slow=0;if(!hi||hi.v.x!==V.x||hi.v.y!==V.y||hi.v.k!==V.k||hi.w!==W||hi.h!==H){clearTimeout(idle);idle=setTimeout(sharp,150)}}}
async function sharp(){const d=D,v={...V},w=W,h=H;if(!d?.pdf||pt.size)return;try{const c=await d.part(v,w,h,R,hid);if(c&&D===d){hi={c,v,w,h};draw()}}catch(e){console.error(e)}}
async function relayer(){const d=D;if(!d.pdf)return;const c=await d.full(hid);if(D===d){full=c;hi=null;draw()}}
function draw(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;
  if(slow>14&&bv){const k=V.k/bv.k;cb.style.transform=`translate(${(bv.x-V.x)*V.k}px,${(V.y-bv.y)*V.k}px) scale(${k})`;clearTimeout(idle);idle=setTimeout(paint,110)}else paint();over()})}

/* ---- 計測 ---- */
const len=(p,c)=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(c&&p.length>2)s+=Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1]);return s};
const area=p=>{let s=0;const[ox,oy]=p[0];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=(a[0]-ox)*(b[1]-oy)-(b[0]-ox)*(a[1]-oy)}return Math.abs(s)/2};
const nf=(v,d)=>v.toLocaleString('ja-JP',{minimumFractionDigits:0,maximumFractionDigits:d}),raw=v=>nf(v*u(),D?.pdf&&u()>=20?0:1),m1=v=>(v*u()/1e3).toLocaleString('ja-JP',{minimumFractionDigits:2,maximumFractionDigits:2});
const m2=v=>(v*u()*u()/1e6).toLocaleString('ja-JP',{minimumFractionDigits:2,maximumFractionDigits:2});
// 丸め：表示する長さを10mm（または5mm）単位に四捨五入する。計測点と面積はそのまま
const rn=()=>opt.round&&!(D?.pdf&&!doc?.factor)?(opt.ru||10):0,rl=v=>{const r=rn();v*=u();return r?Math.round((v+1e-6)/r)*r:v},fm=v=>nf(v,rn()?0:D?.pdf&&u()>=20?0:1),mm=v=>fm(rl(v));
// 合計は、表示どおり（小数2桁）の面積を足す
// 面積の単位。もとの値は必ず㎡（小数2桁）で持ち、表示のときだけ坪・畳に直す
const TJ=[[1.62,'不動産表示の基準'],[1.5488,'江戸間'],[1.6562,'中京間'],[1.8241,'京間']],AU=()=>opt.au===1?{u:'坪',d:400/121}:opt.au===2?{u:'畳',d:(TJ[opt.tj]||TJ[0])[0]}:{u:'㎡',d:1};
const ua=a=>f2(a/AU().d),sq=a=>opt.au?`${f2(a)} ㎡　`:'',eqv=a=>opt.au?`（${ua(a)} ${AU().u}）`:'';
const f2=v=>v.toLocaleString('ja-JP',{minimumFractionDigits:2,maximumFractionDigits:2}),n2=s=>+s.replace(/,/g,''),aN=m=>n2(m2(val(m).a)),pN=m=>n2(m1(val(m).l)),add2=q=>Math.round(q.reduce((s,v)=>s+v,0)*100)/100;
const mem=m=>m.ids.map(i=>ms.find(z=>z.id===i)).filter(Boolean),grp=m=>ms.find(z=>z.k==='sum'&&z.ids.includes(m.id));
// 面積どうしをつないだ外形。2mm以内のずれは同じ点・同じ線とみなし、共有する辺を消す
const uc=new Map;function uni(q){const key=q.map(z=>z.id+JSON.stringify([z.p,z.h||[]])).sort().join()+'|'+u();if(uc.has(key))return uc.get(key);if(uc.size>150)uc.clear();
  const o=q[0].p[0],e=D?.pdf&&!doc?.factor?.02:2,k=u(),R=q.map(z=>[z.p,...(z.h||[])].map(p=>p.map(v=>[(v[0]-o[0])*k,(v[1]-o[1])*k]))),pts=[];
  for(const g of R)for(const c of g)c.forEach((v,i)=>{const f=pts.find(w=>Math.hypot(w[0]-v[0],w[1]-v[1])<=e);if(f)c[i]=[...f];else pts.push(v)});
  for(const g of R)g.forEach((c,ci)=>{const n=[];c.forEach((a,i)=>{const b=c[(i+1)%c.length],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;n.push(a);if(!L)return;pts.map(w=>{const t=((w[0]-a[0])*dx+(w[1]-a[1])*dy)/L;return[t,w,Math.hypot(w[0]-a[0]-t*dx,w[1]-a[1]-t*dy)]}).filter(z=>z[2]<=e&&z[0]*Math.sqrt(L)>e&&(1-z[0])*Math.sqrt(L)>e).sort((a,b)=>a[0]-b[0]).forEach(z=>n.push(z[1]))});g[ci]=n});
  let U,G=R.map(g=>[g]);try{G=R.map(g=>g.length>1?polygonClipping.difference([g[0]],...g.slice(1).map(h=>[h])):[[g[0]]]);U=polygonClipping.union(...G)}catch(x){console.error(x);G=R.map(g=>[g]);U=R}
  const one=g=>area(g[0])-g.slice(1).reduce((s,h)=>s+area(h),0),A=U.reduce((s,g)=>s+one(g),0)/1e6,T=G.reduce((s,M)=>s+M.reduce((s,g)=>s+one(g),0),0)/1e6,P=U.reduce((s,g)=>s+g.reduce((s,c)=>s+len(c,1),0),0)/1e3,Po=U.reduce((s,g)=>s+len(g[0],1),0)/1e3;
  const th=q.some(z=>[z.p,...(z.h||[])].some(r=>r.some(p=>p[2])))?.001:.5; // 円弧の細かい点は間引かない
  const P2=U.map(g=>g.map(c=>{const z=c.slice();if(z.length>1&&z[0][0]===z.at(-1)[0]&&z[0][1]===z.at(-1)[1])z.pop();return z.filter((b,i)=>{const a=z[(i+z.length-1)%z.length],c=z[(i+1)%z.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);return!L||Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/L>th}).map(v=>[v[0]/k+o[0],v[1]/k+o[1]])})).filter(g=>g[0].length>2).sort((a,b)=>area(b[0])-area(a[0]));
  const v={P:P2,over:T-A>.01?Math.round((T-A)*100)/100:0,per:Math.round(P*100)/100,po:Math.round(Po*100)/100,a:A*1e6/k/k,l:P*1e3/k,lo:Po*1e3/k};uc.set(key,v);return v}
// 壁面積：表示している周長 × 天井高 − 開口部。m.w={h:天井高mm, o:[[幅,高さ,数]], x:引いた所の周囲を入れない}
const r2=v=>Math.round(v*100+1e-6)/100;function wallOf(w,per,po){const L=w.x?po:per,g=r2(L*w.h/1e3),o=r2(w.o.reduce((s,q)=>s+q[0]*q[1]*q[2],0)/1e6);return{L,g,o,A:Math.max(0,r2(g-o)),bad:o>g}}
const wtx=(m,w)=>`壁 ${f2(w.A)} ㎡（高さ ${nf(m.w.h,0)}${w.o?`・開口 ${f2(w.o)} ㎡を除く`:''}）`,wok=()=>!(D?.pdf&&!doc?.factor);
// 結合した面積。重なりがなければ、表示どおりの内訳の和
const joined=q=>{const U=uni(q);return{A:add2([...q.map(aN),-U.over]),...U}};
function val(m){const p=m.p;
  if(m.k==='sum'){const q=mem(m),J=joined(q);return{n:ua(J.A),u:AU().u,s:sq(J.A)+q.map(z=>z.n).join('＋')+`　周長 ${f2(J.per)} m`+(J.over?`　重なり ${f2(J.over)} ㎡を除く`:''),A:J.A,P:J.per,po:J.po,U:J.P,over:J.over,w:m.w&&wok()?wallOf(m.w,J.per,J.po):null}}
  if(m.k==='area'){const h=m.h||[],U=h.length?uni([m]):null,a=U?U.a:area(p),l=U?U.l:len(p,1),lo=U?U.lo:l,q=n2(m2(a)),cut=U?r2(n2(m2(area(p)))-q):0;return{n:ua(q),u:AU().u,s:sq(q)+(U?`引いた所 ${f2(cut)} ㎡　`:'')+`周長 ${m1(l)} m`,a,l,lo,cut,U:U?.P,w:m.w&&wok()?wallOf(m.w,n2(m1(l)),n2(m1(lo))):null}}
  const l=len(p),a=p[0],b=p.at(-1);let t=rl(l);
  if(rn()&&m.k==='chain'&&p.length<40){const q=p.slice(1).map((c,i)=>Math.hypot(c[0]-p[i][0],c[1]-p[i][1]));if(q.every(v=>v*u()>=50))t=q.reduce((s,v)=>s+rl(v),0)} // 合計は、丸めた各区間の和にそろえる
  return{n:fm(t),u:'mm',s:(rn()?`実測 ${raw(l)}　`:'')+(m.k==='chain'?`${p.length-1}区間の合計`:`横 ${mm(Math.abs(b[0]-a[0]))}　縦 ${mm(Math.abs(b[1]-a[1]))}`),l,t}}
const KN={dist:'距離',chain:'連続',area:'面積',sum:'結合'};
/* ---- R（円弧）。点の3番目が 1＝円弧の途中の点、2＝指定した円弧上の点（直すときに動かせる） ---- */
let ra=null; // R指定中 {m:途中の点|null}
function arcPts(a,m,b,n1,n2){const bx=m[0]-a[0],by=m[1]-a[1],cx=b[0]-a[0],cy=b[1]-a[1],D=2*(bx*cy-by*cx),L=cx*cx+cy*cy||bx*bx+by*by,out=[];let at,d1,d2;
  if(Math.abs(D)<L*2e-4){d1=d2=0;at=(t,h)=>{const p=h?m:a,q=h?b:m;return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]}}
  else{const B=bx*bx+by*by,C=cx*cx+cy*cy,ux=(cy*B-by*C)/D,uy=(bx*C-cx*B)/D,r=Math.hypot(ux,uy),ox=a[0]+ux,oy=a[1]+uy,s=D>0?1:-1,T=p=>Math.atan2(p[1]-oy,p[0]-ox),w=v=>(v*s%(2*Math.PI)+2*Math.PI)%(2*Math.PI),ta=T(a),tm=T(m);
    d1=w(tm-ta);d2=w(T(b)-tm);at=(t,h)=>{const g=(h?tm+s*d2*t:ta+s*d1*t);return[ox+r*Math.cos(g),oy+r*Math.sin(g)]}}
  const N=d=>Math.min(360,Math.max(2,Math.ceil(d/(Math.PI/180))));n1=n1||N(d1);n2=n2||N(d2);
  for(let i=1;i<n1;i++)out.push([...at(i/n1,0),1]);out.push([m[0],m[1],2]);for(let i=1;i<n2;i++)out.push([...at(i/n2,1),1]);return out}
// 端や途中の点を動かしたあと、円弧を引き直す
function reArc(R){const n=R.length,J=i=>(i%n+n)%n;R.forEach((q,i)=>{if(q[2]!==2)return;let s=i,e=i;while(R[J(s-1)][2]===1)s--;while(R[J(e+1)][2]===1)e++;arcPts(R[J(s-1)],q,R[J(e+1)],i-s+1,e-i+1).forEach((p,k)=>R[J(s+k)]=p)})}
function rTap(pt){const q=[pt.x,pt.y],A=cur.at(-1),near=a=>Math.hypot(sx(q[0])-sx(a[0]),sy(q[1])-sy(a[1]))<3;
  if(!ra.m){if(near(A))return;push();ra={m:q}}
  else{if(near(A)||near(ra.m))return;push();const close=pt.close||cur.length>1&&near(cur[0]);cur=[...cur,...arcPts(A,ra.m,close?cur[0]:q)];ra=null;if(close)tool==='hole'?cut(cur):add('area',cur);else cur.push(q)}
  ui();save()}
let wl=null,wp=null; // 壁芯 {on,L:[{a,b,t}],t0,t1,ed}
const snapS=()=>JSON.stringify({ms,cur,tool,wl,sel,ra});
function push(){hist.push(snapS());if(hist.length>80)hist.shift();fut=[];}
function rest(s){palI=-1;hp=drag=null;const o=JSON.parse(s),was=ms[sel];ms=o.ms;cur=o.cur;wl=o.wl||null;ra=o.ra||null;ask=null;if(cur.length&&o.tool)tool=o.tool;hov=null;if(tool!=='edit'&&tool!=='hole')sel=-1;else if(o.tool===tool)sel=o.sel;else if(!was||ms[sel]?.n!==was.n)sel=-1;ui();save()}
function add(k,p,h){const n=ms.filter(m=>m.k===k).length+1;let nm=KN[k]+n,i=n;while(ms.some(m=>m.n===nm))nm=KN[k]+(++i);ms.push({k,p,h,n:nm});cur=[];sel=ms.length-1}
function place(pt){if(tool==='lev'){const q=[pt.x,pt.y];if(!cur.length)cur=[q];else if(Math.hypot(q[0]-cur[0][0],q[1]-cur[0][1])*V.k>=20){const a=cur[0];cur=[];levelBy(a,q);return}ui();return}
  if(tool==='cal'){const q=ortho()&&cur.length?orth(cur[0],pt):[pt.x,pt.y];if(!cur.length){cal={p:null};cur=[q]}else if(Math.hypot(q[0]-cur[0][0],q[1]-cur[0][1])*V.k>=3){cal={p:[cur[0],q]};cur=[]}ui();if(cal.p)$('cv').focus({preventScroll:true});return}
  if(ra&&ar()&&cur.length)return rTap(pt);
  push();const q=ortho()&&cur.length&&!pt.close?orth(cur.at(-1),pt):[pt.x,pt.y];
  if(tool==='dist'){if(cur.length){if(Math.hypot(q[0]-cur[0][0],q[1]-cur[0][1])*V.k<1){hist.pop();return}add('dist',[cur[0],q])}else cur=[q]}
  else if(ar()&&cur.length>2&&Math.hypot(sx(q[0])-sx(cur[0][0]),sy(q[1])-sy(cur[0][1]))<3)tool==='hole'?cut(cur):add('area',cur);
  else if(cur.length&&Math.hypot(q[0]-cur.at(-1)[0],q[1]-cur.at(-1)[1])*V.k<1){if(tool==='chain'&&cur.length>1)add('chain',cur);else hist.pop()}
  else cur.push(q);
  ui();save()}
const orth=(a,p)=>Math.abs(p.x-a[0])>=Math.abs(p.y-a[1])?[p.x,a[1]]:[a[0],p.y];
function finish(){if(tool==='chain'&&cur.length>1||ar()&&cur.length>2){push();tool==='hole'?cut(cur):add(tool,cur);ui();save()}}
function cancel(){if(cur.length){push();cur=[];ui()}hov=null;over()}

/* ---- 吸着 ---- */
function build(){const n=D.L.reduce((s,l)=>s+l.p.length/2,0);const a=new Float64Array(n*4),w=new Int32Array(n),f=new Uint8Array(n);let i=0;
  D.L.forEach((l,li)=>{const p=l.p,N=p.length/2,e=l.c?N:N-1;for(let j=0;j<e;j++){const q=(j+1)%N;a.set([p[j*2],p[j*2+1],p[q*2],p[q*2+1]],i*4);w[i]=li;const A=!l.k||l.k[j],B=!l.k||l.k[q]||0;f[i]=(A?1:0)|(B?2:0)|(A&&B&&!l.crv?4:0);i++}});S={a,w,f,n:i,cen:D.L.map((l,i)=>l.cen?[l.cen[0],l.cen[1],i]:0).filter(Boolean)}}
function near(X,Y,r){const o=[],a=S.a;for(let i=0;i<S.n;i++){const j=i*4,x1=a[j],y1=a[j+1],x2=a[j+2],y2=a[j+3];if((x1<x2?x1:x2)>X+r||(x1>x2?x1:x2)<X-r||(y1<y2?y1:y2)>Y+r||(y1>y2?y1:y2)<Y-r)continue;const l=D.L[S.w[i]];if(!vis(l))continue;
    const dx=x2-x1,dy=y2-y1,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((X-x1)*dx+(Y-y1)*dy)/q)):0,fx=x1+t*dx,fy=y1+t*dy,d=Math.hypot(X-fx,Y-fy);if(d<=r&&(!l.clip||PDFX.inClip(l.clip,fx,fy,r)))o.push({i,d,fx,fy,x1,y1,x2,y2,g:l.d,li:S.w[i]})}return o}
function snap(px,py,R0=22){const X=wx(px),Y=wy(py),free={x:X,y:Y,k:''};
  if(cur.length>(ra?1:2)&&ar()&&Math.hypot(sx(cur[0][0])-px,sy(cur[0][1])-py)<R0)return{x:cur[0][0],y:cur[0][1],k:'始点で閉じる',close:1};
  if(!opt.snap||!D)return free;const r=R0/V.k;let N=near(X,Y,r);const G=N.filter(s=>!s.g);const lst=G.length?G:N;let b=null;
  const c=(x,y,k,pen,li)=>{const d=Math.hypot(x-X,y-Y);if(d<=r&&(!b||d+pen*r<b.s)&&(li==null||!D.L[li].clip||PDFX.inClip(D.L[li].clip,x,y,.05)))b={x,y,k,s:d+pen*r}};
  for(const s of lst){const f=S.f[s.i];if(f&1)c(s.x1,s.y1,'端点',0,s.li);if(f&2)c(s.x2,s.y2,'端点',0,s.li);if(f&4)c((s.x1+s.x2)/2,(s.y1+s.y2)/2,'中点',.4,s.li);
    const p=cur.at(-1);if(p&&!ortho()){const dx=s.x2-s.x1,dy=s.y2-s.y1,q=dx*dx+dy*dy,t=q?((p[0]-s.x1)*dx+(p[1]-s.y1)*dy)/q:-1;if(t>=0&&t<=1)c(s.x1+t*dx,s.y1+t*dy,'垂線',.25,s.li)}}
  const I=lst.sort((a,b)=>a.d-b.d).slice(0,40);for(let i=0;i<I.length;i++)for(let j=i+1;j<I.length;j++){const a=I[i],q=I[j],d=(a.x2-a.x1)*(q.y2-q.y1)-(a.y2-a.y1)*(q.x2-q.x1);if(Math.abs(d)<1e-9*(Math.hypot(a.x2-a.x1,a.y2-a.y1)*Math.hypot(q.x2-q.x1,q.y2-q.y1)+1e-30))continue;const t=((q.x1-a.x1)*(q.y2-q.y1)-(q.y1-a.y1)*(q.x2-q.x1))/d,v=((q.x1-a.x1)*(a.y2-a.y1)-(q.y1-a.y1)*(a.x2-a.x1))/d;if(t<-1e-9||t>1+1e-9||v<-1e-9||v>1+1e-9)continue;c(a.x1+t*(a.x2-a.x1),a.y1+t*(a.y2-a.y1),'交点',.06,a.li)}
  for(const q of S.cen)if(vis(D.L[q[2]]))c(q[0],q[1],'中心',.2,q[2]);
  let wb=null;if(wl?.on){const pv=cur.at(-1),wc=(x,y,k,pen)=>{const d=Math.hypot(x-X,y-Y);if(d<=r&&(!wb||d+pen*r<wb.s))wb={x,y,k,s:d+pen*r}},Q=[];
    for(const l of wl.L){const[x1,y1]=l.a,[x2,y2]=l.b,dx=x2-x1,dy=y2-y1,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((X-x1)*dx+(Y-y1)*dy)/q)):0,fx=x1+t*dx,fy=y1+t*dy;if(Math.hypot(X-fx,Y-fy)>r)continue;Q.push(l);wc(fx,fy,'壁芯',.8);wc(x1,y1,'芯の端',.1);wc(x2,y2,'芯の端',.1);
      if(pv&&!ortho()){const t=((pv[0]-x1)*dx+(pv[1]-y1)*dy)/q;if(t>=0&&t<=1&&Math.hypot(pv[0]-x1-t*dx,pv[1]-y1-t*dy)*V.k>2)wc(x1+t*dx,y1+t*dy,'芯へ垂線',.12)}}
    for(let i=0;i<Q.length;i++)for(let j=i+1;j<Q.length;j++){const a=Q[i],c=Q[j],ax=a.b[0]-a.a[0],ay=a.b[1]-a.a[1],cx=c.b[0]-c.a[0],cy=c.b[1]-c.a[1],d=ax*cy-ay*cx;if(Math.abs(d)<.01*Math.hypot(ax,ay)*Math.hypot(cx,cy))continue;const t=((c.a[0]-a.a[0])*cy-(c.a[1]-a.a[1])*cx)/d,v=((c.a[0]-a.a[0])*ay-(c.a[1]-a.a[1])*ax)/d,e=1e-3;if(t<-e||t>1+e||v<-e||v>1+e)continue;wc(a.a[0]+t*ax,a.a[1]+t*ay,'芯の交点',0)}
    if(wb&&(!b||wb.s<b.s+r*.5))return wb} // 壁芯の表示中は、壁の面より芯を優先
  if(b)return b;const on=lst.find(q=>!D.L[q.li].clip||PDFX.inClip(D.L[q.li].clip,q.fx,q.fy,.05));return on?{x:on.fx,y:on.fy,k:'線上'}:free}
const toP=p=>{const o=[];for(let i=0;i<p.length;i+=2)o.push([p[i],p[i+1]]);const a=o[0],b=o.at(-1);if(o.length>3&&Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)o.pop();return o};
const inP=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};

/* ---- 面積の色 ---- */
// [塗り, 線と文字]。隣り合う番号どうしが見分けやすい順
const PAL=[['#ff8f00','#a84f00','オレンジ'],['#00b4d8','#006a85','水色'],['#9c4dff','#6a1fc2','紫'],['#00a86b','#00704a','緑'],['#ff4fa0','#b8155f','ピンク'],['#3d6bff','#2543b8','青'],['#d6c200','#686000','黄'],['#a0622d','#74431a','茶'],['#8fcb00','#4a6e00','黄緑'],['#607d8b','#3f5660','グレー']];
const nextC=()=>{const n=PAL.map(()=>0);ms.forEach(m=>{if(m.k==='area'&&m.c!=null)n[m.c]++});return n.indexOf(Math.min(...n))};
let idn=0;const tint=()=>{ms.forEach(m=>{if(m.k!=='area')return;if(!PAL[m.c])m.c=nextC();if(!m.id)m.id=Date.now().toString(36)+(idn++)});
  // 消した面積は合計からも外し、1つ以下になった合計はなくす
  const on=ms[sel];ms.forEach(m=>{if(m.k==='sum')m.ids=m.ids.filter(i=>ms.some(z=>z.id===i))});ms.forEach(m=>{if(m.k==='sum'&&!PAL[m.c])m.c=mem(m)[0]?.c??0});if(ms.some(m=>m.k==='sum'&&m.ids.length<2)){ms=ms.filter(m=>m.k!=='sum'||m.ids.length>1);sel=on?ms.indexOf(on):-1}};let palI=-1;

/* ---- 朱書き ---- */
// hits：画面に出ている数字の札。hm：いま描いている計測
let hits=null,hm=null;
function tagAt(px,py,g=0){for(let i=(hits||[]).length-1;i>=0;i--){const t=hits[i],c=Math.cos(t.r),s=Math.sin(t.r),x=px-t.X,y=py-t.Y;if(Math.abs(x*c+y*s)<=t.w/2+g&&Math.abs(y*c-x*s)<=t.h/2+g&&ms.includes(t.m)){const v=Math.min(...ms.flatMap(m=>m.p?m.p.map(q=>Math.hypot(sx(q[0])-px,sy(q[1])-py)):[]));return v<18&&v<Math.hypot(x,y)?-1:ms.indexOf(t.m)}}return-1} // 測った点のすぐ近くは、続きを測るタップとみなす
function tag(x,s,X,Y,big,rot=0,col=SHU){x.save();x.translate(X,Y);if(rot)x.rotate(rot);x.textAlign='center';x.textBaseline='middle';const L=s.split('\n'),f=big?16:13;let w=0;L.forEach((t,i)=>{x.font=(i===0?'700 '+f:'400 13')+'px '+FONT;w=Math.max(w,x.measureText(t).width)});const h=f+6+(L.length-1)*17;if(hits&&hm&&x===xo)hits.push({m:hm,X,Y,w:w+12,h,r:rot});x.fillStyle='rgba(255,255,255,.93)';x.beginPath();x.roundRect?x.roundRect(-w/2-6,-h/2,w+12,h,4):x.rect(-w/2-6,-h/2,w+12,h);x.fill();x.fillStyle=col;L.forEach((t,i)=>{x.font=(i===0?'700 '+f:'400 13')+'px '+FONT;x.fillText(t,0,-h/2+(f+6)/2+1+i*17)});x.restore()}
function mark(x,m,on,live){const P=m.p.map(p=>[sx(p[0]),sy(p[1])]);if(!P.length)return;const pc=PAL[m.c],col=pc?pc[1]:SHU;x.strokeStyle=col;x.fillStyle=pc?pc[0]:col;x.lineJoin='round';
  const v=val(m);if(v.U&&m.k==='area'){markCut(x,m,v,on);return}
  const path=q=>{x.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length;i++)x.lineTo(q[i][0],q[i][1])};
  x.beginPath();path(P);if(m.k==='area'){x.closePath();x.globalAlpha=pc?(on?.45:.32):on?.2:.11;x.fill('evenodd');x.globalAlpha=1}x.fillStyle=col;
  x.lineWidth=on?3:2;x.stroke();
  const C=P.filter((p,i)=>!m.p[i][2]);if(C.length<60)for(const p of C){x.beginPath();x.arc(p[0],p[1],on?4:3,0,7);x.fill()}
  if(on&&!live&&tool==='edit')return; // 直している間は点を隠さないよう、値は左上だけに出す
  if(m.k==='area'){if(P.length<3)return;const[cx,cy]=inside(P);tag(x,areaTag(v,m1(v.l),live?'':m.n,P,live||on),cx,cy,1,0,col)}
  else{if(P.length<2)return;if(m.k==='chain'&&P.length>2&&P.length<40)for(let i=1;i<P.length;i++){const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);const t=mm(Math.hypot(m.p[i][0]-m.p[i-1][0],m.p[i][1]-m.p[i-1][1]));if(d>t.length*8+14)seg(x,t,P[i-1],P[i],0,col)}
    if(m.k==='dist')seg(x,v.n,P[0],P[1],1,col);else if(!live){const e=P.at(-1);tag(x,'計 '+v.n,e[0],e[1]-20,1)}}}
function seg(x,t,a,b,big,col){let r=Math.atan2(b[1]-a[1],b[0]-a[0]);if(r>Math.PI/2+.01)r-=Math.PI;if(r<=-Math.PI/2+.01&&r<-Math.PI/2-.01)r+=Math.PI;if(Math.abs(r-Math.PI/2)<.02)r=-Math.PI/2;const d=Math.hypot(b[0]-a[0],b[1]-a[1]),o=d<t.length*9+24?20:0;tag(x,t,(a[0]+b[0])/2+Math.sin(r)*o,(a[1]+b[1])/2-Math.cos(r)*o,big,r,col)}
// 一部を引いた面積。引いた後の形を塗る
function markCut(x,m,v,on){const[fl,col]=PAL[m.c]||PAL[0],G=v.U.map(g=>g.map(c=>c.map(p=>[sx(p[0]),sy(p[1])])));x.beginPath();for(const g of G)for(const c of g){c.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()}
  x.fillStyle=fl;x.globalAlpha=on?.45:.32;x.fill('evenodd');x.globalAlpha=1;x.strokeStyle=x.fillStyle=col;x.lineWidth=on?3:2;x.stroke();const R=[m.p,...(m.h||[])];for(const c of R.some(r=>r.some(p=>p[2]))?R.map(r=>r.filter(p=>!p[2]).map(p=>[sx(p[0]),sy(p[1])])):G.flat())if(c.length<60)for(const p of c){x.beginPath();x.arc(p[0],p[1],on?4:3,0,7);x.fill()}
  if(G.length&&!(on&&tool==='edit')){const[cx,cy]=spot(G[0]);tag(x,areaTag(v,m1(v.l),m.n,G[0][0],on),cx,cy,1,0,col)}}
// 文字を置く所。まん中が引いた所にかかるときは、いちばん広く空いた所を探す
function spot(g){const c=inside(g[0]),H=g.slice(1);if(!H.length)return c;const gap=(x,y)=>{if(!inP(g[0],x,y)||H.some(h=>inP(h,x,y)))return-1;let b=1/0;for(const r of g)for(let i=0;i<r.length;i++){const a=r[i],q=r[(i+1)%r.length],dx=q[0]-a[0],dy=(q[1]-a[1])*2.2,X=x-a[0],Y=(y-a[1])*2.2,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,(X*dx+Y*dy)/L)):0;b=Math.min(b,Math.hypot(X-t*dx,Y-t*dy))}return b};
  if(gap(...c)>62)return c;const X=g[0].map(p=>p[0]),Y=g[0].map(p=>p[1]),x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0;let b=gap(...c),r=c;for(let i=1;i<16;i++)for(let j=1;j<16;j++){const x=x0+w*i/16,y=y0+h*j/16,d=gap(x,y);if(d>b+.01){b=d;r=[x,y]}}return r}
// 面積の下に周長を小さく書く。狭い所では名前、次に壁、周長の順に省く
function areaTag(v,per,n,P,all){const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),w=Math.max(...X)-Math.min(...X),h=Math.max(...Y)-Math.min(...Y),t=`周長 ${per} m`,o=[`${v.n} ${v.u}`];if(all||(w>=t.length*6.6+6&&h>=44)){o.push(t);const q=v.w?`壁 ${f2(v.w.A)} ㎡`:'',b=q&&(all||(w>=q.length*8+10&&h>=62));if(b)o.push(q);if(n&&w>=n.length*13+30&&h>=(q?82:64)&&(!q||b))o.push(n)}return o.join('\n')}
function inside(P){let A=0,X=0,Y=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],c=a[0]*b[1]-b[0]*a[1];A+=c;X+=(a[0]+b[0])*c;Y+=(a[1]+b[1])*c}if(Math.abs(A)<1e-6)return P[0];X/=3*A;Y/=3*A;if(inP(P,X,Y))return[X,Y];
  const xs=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if((a[1]>Y)!==(b[1]>Y))xs.push((b[0]-a[0])*(Y-a[1])/(b[1]-a[1])+a[0])}xs.sort((a,b)=>a-b);let w=0,r=[X,Y];for(let i=0;i+1<xs.length;i+=2)if(xs[i+1]-xs[i]>w){w=xs[i+1]-xs[i];r=[(xs[i]+xs[i+1])/2,Y]}return r}
function live(){if(!hov||!cur.length)return cur;if(ra&&ar()){const h=[hov.s.x,hov.s.y];return ra.m?[...cur,...arcPts(cur.at(-1),ra.m,h),h]:[...cur,h]}return[...cur,ortho()&&!hov.s.close?orth(cur.at(-1),hov.s):[hov.s.x,hov.s.y]]}
function axes(x){if(!wl?.on)return;x.save();x.beginPath();for(const l of wl.L){x.moveTo(sx(l.a[0]),sy(l.a[1]));x.lineTo(sx(l.b[0]),sy(l.b[1]))}x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=5;x.stroke();x.strokeStyle='#0b63c9';x.lineWidth=2;x.setLineDash([16,4,3,4]);x.stroke();x.restore()}
// 結合した面積は、つないだ外形を1色で塗り、いちばん大きい部分に合計を書く
function markJoin(x,m,on){const v=val(m),[fl,col]=PAL[m.c],G=v.U.map(g=>g.map(c=>c.map(p=>[sx(p[0]),sy(p[1])])));x.lineJoin='round';x.beginPath();for(const g of G)for(const c of g){c.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()}
  x.fillStyle=fl;x.globalAlpha=on?.45:.32;x.fill('evenodd');x.globalAlpha=1;x.strokeStyle=x.fillStyle=col;x.lineWidth=on?3:2;x.stroke();const R=mem(m).flatMap(z=>[z.p,...(z.h||[])]);for(const c of R.some(r=>r.some(p=>p[2]))?R.map(r=>r.filter(p=>!p[2]).map(p=>[sx(p[0]),sy(p[1])])):G.flat())if(c.length<60)for(const p of c){x.beginPath();x.arc(p[0],p[1],on?4:3,0,7);x.fill()}
  G.forEach((g,i)=>{const[cx,cy]=spot(g),X=g[0].map(p=>p[0]),w=Math.max(...X)-Math.min(...X);if(!i)tag(x,areaTag(v,f2(v.P),m.n,g[0],on),cx,cy,1,0,col);else if(w>m.n.length*13+20)tag(x,m.n+'に含む',cx,cy,0,0,col)})}
function calMark(x){if(!cal?.p)return;const[a,b]=cal.p.map(p=>[sx(p[0]),sy(p[1])]),n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=(b[1]-a[1])/n*9,v=(b[0]-a[0])/n*9;x.lineWidth=3;x.strokeStyle='#0b63c9';x.beginPath();x.moveTo(...a);x.lineTo(...b);for(const p of[a,b]){x.moveTo(p[0]-u,p[1]+v);x.lineTo(p[0]+u,p[1]-v)}x.stroke();tag(x,'ここの寸法は？',(a[0]+b[0])/2,(a[1]+b[1])/2-18,1,0,'#0b63c9')}
function marks(x){axes(x);calMark(x);if(opt.m){const a=ask&&ms.find(z=>z.id===ask.id),ag=a&&!ask.rm&&grp(a),on=(m,i)=>i===sel||m===ag||m===a;
    const D1=(m,i)=>{hm=m;D2(m,i);hm=null},D2=(m,i)=>m.k==='sum'?markJoin(x,m,on(m,i)):m.k==='area'&&grp(m)&&!on(m,i)?0:m===a&&ag?0:mark(x,m,on(m,i));const ln=m=>m.k==='dist'||m.k==='chain';ms.forEach((m,i)=>on(m,i)||ln(m)||D1(m,i));ms.forEach((m,i)=>on(m,i)&&m.k==='sum'&&D1(m,i));ms.forEach((m,i)=>on(m,i)&&m.k==='area'&&D1(m,i));
    ms.forEach((m,i)=>ln(m)&&!on(m,i)&&D1(m,i));ms.forEach((m,i)=>ln(m)&&on(m,i)&&D1(m,i))} // 距離の寸法は面積より手前
  const p=live();if(p.length&&tool==='lev'){if(p.length>1){const[a,b]=p.map(q=>[sx(q[0]),sy(q[1])]),h=Math.abs(b[0]-a[0])>=Math.abs(b[1]-a[1]);x.lineWidth=1.5;x.strokeStyle='#0b63c9';x.setLineDash([6,5]);x.beginPath();if(h){x.moveTo(0,a[1]);x.lineTo(W,a[1])}else{x.moveTo(a[0],0);x.lineTo(a[0],H)}x.stroke();x.setLineDash([]);x.lineWidth=3;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()}}
  else if(p.length)mark(x,{k:ar()&&p.length>2?'area':p.length>2?'chain':'dist',p,c:tool==='area'?nextC():null},1,1)
  // 面積の始点は青い大きめの点。ここをタップすると閉じる
  if(tool==='edit')grips(x);
  if(ar()&&ra?.m){x.beginPath();x.arc(sx(ra.m[0]),sy(ra.m[1]),5,0,7);x.fillStyle='#0b63c9';x.fill()}
  if(ar()&&cur.length){const X=sx(cur[0][0]),Y=sy(cur[0][1]);x.beginPath();x.arc(X,Y,9,0,7);x.fillStyle='#fff';x.fill();x.beginPath();x.arc(X,Y,6.5,0,7);x.fillStyle='#0b63c9';x.fill()}}
function glyph(x,s,X,Y){x.lineWidth=2.5;x.strokeStyle='#0b63c9';x.beginPath();const r=8;
  if(s.k==='端点'||s.k==='芯の端'||s.close)x.rect(X-r,Y-r,2*r,2*r);else if(s.k==='中点'){x.moveTo(X,Y-r);x.lineTo(X+r,Y+r*.8);x.lineTo(X-r,Y+r*.8);x.closePath()}else if(s.k==='交点'||s.k==='芯の交点'){x.moveTo(X-r,Y-r);x.lineTo(X+r,Y+r);x.moveTo(X+r,Y-r);x.lineTo(X-r,Y+r)}else if(s.k==='中心')x.arc(X,Y,r,0,7);else if(s.k==='垂線'||s.k==='芯へ垂線'){x.moveTo(X-r,Y-r);x.lineTo(X-r,Y+r);x.lineTo(X+r,Y+r);x.moveTo(X-r,Y);x.lineTo(X,Y);x.lineTo(X,Y+r)}else{x.moveTo(X-12,Y);x.lineTo(X+12,Y);x.moveTo(X,Y-12);x.lineTo(X,Y+12)}x.stroke()}
function over(){xo.setTransform(R,0,0,R,0,0);xo.clearRect(0,0,W,H);if(!D)return;hits=[];marks(xo);const H1=hits;hits=null;
  if(hov&&(!pick()||drag)){const s=hov.s,X=sx(s.x),Y=sy(s.y);
    if(ortho()&&cur.length&&!s.close&&!ra){const q=orth(cur.at(-1),s);xo.setLineDash([4,4]);xo.lineWidth=1.5;xo.strokeStyle='#0b63c9';xo.beginPath();xo.moveTo(X,Y);xo.lineTo(sx(q[0]),sy(q[1]));xo.stroke();xo.setLineDash([])}
    glyph(xo,s,X,Y);if(hov.touch)loupe(X,Y,s)}
  rHint();
  hits=H1;
  read()}
// R指定中は、次にどこをタップするかをポインタのそばに出す（指で触る時は最後の点のそば）
function rHint(){if(!ra||!ar()||!cur.length||drag)return;const t=ra.m?'曲線の終わりの点をタップ':'曲線の途中の点をタップ';xo.save();xo.font='700 14px '+FONT;xo.textAlign='left';xo.textBaseline='middle';
  const w=xo.measureText(t).width+20,h=30;let x,y;if(hov&&!hov.touch){x=hov.px+18;y=hov.py+20;if(x+w>W-6)x=hov.px-w-18;if(y+h>H-6)y=hov.py-h-20}else{const p=ra.m||cur.at(-1);x=sx(p[0])-w/2;y=sy(p[1])+22;if(y+h>H-6)y=sy(p[1])-h-22}
  x=Math.max(6,Math.min(W-w-6,x));y=Math.max(6,Math.min(H-h-6,y));const z=$('zoom').getBoundingClientRect(),c=xo.canvas.getBoundingClientRect();if(z.width&&x+w>z.left-c.left-6&&y+h>z.top-c.top-6)x=Math.max(6,z.left-c.left-w-6); // 拡大ボタンに重ねない
  xo.fillStyle='#0b63c9';xo.beginPath();xo.roundRect?xo.roundRect(x,y,w,h,6):xo.rect(x,y,w,h);xo.fill();xo.fillStyle='#fff';xo.fillText(t,x+10,y+h/2+1);xo.restore()}
function loupe(X,Y,s){const r=Math.min(74,W*.2),z=2.5;let cx=hov.px,cy=hov.py-r-58;if(cy<r+6){cy=Math.max(r+6,hov.py);cx=hov.px<W/2?hov.px+r+64:hov.px-r-64}cx=Math.min(W-r-6,Math.max(r+6,cx));
  xo.save();xo.beginPath();xo.arc(cx,cy,r,0,7);xo.clip();xo.translate(cx-r,cy-r);const o=V;V={k:o.k*z,x:wx(X)-r/o.k/z,y:wy(Y)+r/o.k/z};scene(xo,V,2*r,2*r,1);marks(xo);glyph(xo,s,r,r);V=o;xo.restore();
  xo.beginPath();xo.arc(cx,cy,r,0,7);xo.lineWidth=3;xo.strokeStyle='#15191b';xo.stroke();if(s.k){xo.font='700 13px '+FONT;const w=xo.measureText(s.k).width+16;xo.fillStyle='#0b63c9';xo.fillRect(cx-w/2,cy+r-24,w,20);xo.fillStyle='#fff';xo.textAlign='center';xo.textBaseline='middle';xo.fillText(s.k,cx,cy+r-13.500)}}
const HINT={edit:['直したい計測をタップ'],hole:['引く所の角を順にタップ','続けてタップ。青い始点か「完了」で閉じる'],lev:['傾き補正：1点目をタップ','傾き補正：2点目をタップ'],cal:['縮尺合わせ：1点目をタップ','縮尺合わせ：2点目をタップ'],sum:['結合したい面積を順にタップ'],wall:['消したい芯をタップ。足りない壁はタップで足せます'],dist:['1点目をタップ','2点目をタップ'],chain:['測る順に点をタップ','続けてタップ。終わったら「完了」'],area:['角を順にタップ','続けてタップ。青い始点か「完了」で閉じる']};
function read(){const p=tool==='lev'?[]:live();let n='',un='',s='';if(tool==='lev'){$('rv').hidden=true;$('rs').textContent=HINT.lev[cur.length?1:0];return}
  if(p.length>1&&cur.length){const v=val({k:ar()&&p.length>2?'area':tool==='dist'?'dist':'chain',p});n=v.n;un=v.u;s=v.s}
  else if(cur.length)s=HINT[tool][1];else if(ms[sel]){const v=val(ms[sel]);n=v.n;un=v.u;s=ms[sel].n+'　'+v.s}else s=HINT[tool][0];
  if(ra&&ar()&&cur.length)s=ra.m?'R：曲線の終わりの点をタップ':'R：曲線の途中の点をタップ';
  if(D?.pdf&&!doc.factor&&n)s='縮尺が未設定です。紙の上の寸法を表示しています';$('rv').textContent=n;if(n){const e=document.createElement('small');e.textContent=un;$('rv').append(e)}$('rv').hidden=!n;$('rs').textContent=s;seat()}

/* ---- 画面部品 ---- */
function ui(){if(!cur.length||!ar())ra=null;$('rbtn').hidden=!ar();$('rbtn').setAttribute('aria-pressed',!!ra);tint();if(tool==='hole'&&!/area|sum/.test(ms[sel]?.k)){tool='area';cur=[]}if(tool!=='edit')hp=null;editBar();document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===tool));$('tsnap').setAttribute('aria-pressed',opt.snap);$('tortho').setAttribute('aria-pressed',ortho());$('tround').setAttribute('aria-pressed',!!opt.round);$('twall').setAttribute('aria-pressed',!!wl?.on);$('uu').textContent=AU().u;$('tunit').setAttribute('aria-label',`面積の単位。今は${AU().u}`);$('wbar').hidden=!wl?.on||!$('ebar').hidden||!!cur.length||tool==='sum'||tool==='cal'||tool==='edit'||tool==='hole'||!!lev;calBar();levBar();sumBar();$('wn').textContent=wl?`壁芯 ${wl.L.length}本`:'';$('wed').setAttribute('aria-pressed',tool==='wall');if(!wl?.on)$('pwall').hidden=true;
  $('ur').hidden=!D;$('undo').disabled=!hist.length;$('redo').disabled=!fut.length;$('cnt').textContent=ms.length;$('act').hidden=!cur.length||tool==='cal'||tool==='lev';$('done').hidden=tool==='dist';$('back').hidden=tool==='dist';$('done').disabled=cur.length<(ar()?3:2);$('clear').disabled=$('copy').disabled=!ms.length;
  $('none').hidden=!!ms.length;const ord=[];ms.forEach((m,i)=>{if(m.k==='area'&&grp(m))return;ord.push(i);if(m.k==='sum')mem(m).forEach(z=>{const j=ms.indexOf(z);if(!ord.includes(j))ord.push(j)})});
  $('rows').replaceChildren(...ord.map(i=>{const m=ms[i],sub=m.k==='area'&&!!grp(m),v=val(m),li=document.createElement('li'),a=document.createElement('input'),d=document.createElement('button'),b=document.createElement('button'),n=document.createElement('b'),un=document.createElement('small'),s=document.createElement('span');
    a.value=m.n;a.id='n'+i;a.setAttribute('aria-label','名前');a.onchange=()=>{push();m.n=a.value.trim()||KN[m.k];ui();save()};
    d.className='del';d.setAttribute('aria-label',m.k==='sum'?m.n+'の結合を解く':m.n+'を消す');d.innerHTML='<svg class="i" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>';d.onclick=()=>{push();ms.splice(i,1);sel=-1;palI=-1;ask=null;ui();save();if(m.k==='sum')toast('結合を解きました。元の面積は残っています')};
    b.className='v';n.textContent=v.n;un.textContent=v.u;n.append(un);s.textContent=v.s;b.append(n,s);if(v.w){const w=document.createElement('span');w.className='wl';w.textContent=wtx(m,v.w);b.append(w)}b.onclick=()=>{sel=i;ask=hp=null;if(tool==='hole')cur=[];const f=(m.k==='sum'?mem(m).flatMap(z=>z.p):m.p).flat(),X=f.filter((_,j)=>j%2===0),Y=f.filter((_,j)=>j%2);const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);if(sx(x0)<0||sx(x1)>W||sy(y1)<0||sy(y0)>H||Math.max(x1-x0,y1-y0)*V.k<60)fit([x0,y0,x1,y1],.25);if(innerWidth<900)side(false);ui();draw()};
    if(sub){li.className='sub';li.append(a,d,b)}
    else if(m.k==='area'||m.k==='sum'){const h=document.createElement('div'),w=document.createElement('button');h.className='nm';w.className='sw';w.style.setProperty('--c',PAL[m.c][0]);w.setAttribute('aria-label',`${m.n}の色を変える（今は${PAL[m.c][2]}）`);w.setAttribute('aria-expanded',palI===i);w.onclick=()=>{palI=palI===i?-1:i;ui()};h.append(w,a);li.append(h,d);if(m.k==='sum'){li.className='sumrow';d.innerHTML='<svg class="i" viewBox="0 0 24 24"><path d="M9 8H7a4 4 0 0 0 0 8h2M15 8h2a4 4 0 0 1 0 8h-2M12 4v3M12 17v3"/></svg>'}
      if(palI===i){const q=document.createElement('div');q.className='pal';q.append(...PAL.map((c,j)=>{const z=document.createElement('button');z.className='sw';z.style.setProperty('--c',c[0]);z.setAttribute('aria-label',c[2]);z.setAttribute('aria-pressed',j===m.c);z.onclick=()=>{palI=-1;if(j!==m.c){push();m.c=j;save()}ui()};return z}));li.append(q)}li.append(b)}
    else li.append(a,d,b);if(i===sel)li.classList.add('on');return li}));
  const A=ms.filter(m=>m.k==='area'),Ls=ms.filter(m=>m.p&&m.k!=='area'),sm=$('sum');sm.replaceChildren();const r=(a,b)=>{const p=document.createElement('span'),q=document.createElement('b');p.textContent=a;q.textContent=b;if(a==='周長の合計')p.className=q.className='s';sm.append(p,q)};
  const Q=ms.filter(m=>m.k==='sum'),once=Q.flatMap(m=>m.ids),ok=new Set(once).size===once.length,T1=ok?[...Q,...A.filter(m=>!grp(m))]:A;if(A.length>1){const ta=add2(T1.map(m=>m.k==='sum'?val(m).A:aN(m)));r('面積の合計',`${ua(ta)} ${AU().u}`);if(opt.au)r('',f2(ta)+' ㎡');r('周長の合計',f2(add2(T1.map(m=>m.k==='sum'?val(m).P:pN(m))))+' m')}const WW=ms.filter(m=>m.w&&(m.k==='sum'||m.k==='area'&&!grp(m)?.w)).map(m=>val(m).w).filter(Boolean);if(WW.length>1)r('壁面積の合計',f2(add2(WW.map(w=>w.A)))+' ㎡');if(Ls.length>1)r('長さの合計',fm(Ls.reduce((s,m)=>s+val(m).t,0))+' mm');sm.hidden=!sm.childNodes.length;
  over()}
// お知らせが左上の数字や「戻る」に重なるときは、その下に出す
// 測っている途中（act）・計測を選んだとき（ebar）・結合の確認（sbar）・壁芯（wbar）のボタンは、どれか1つを上の中央に出す。左上の「戻る」に重なるなら右へ寄せ、入らなければ下の段に置く
function seat(){const t=$('toast'),e=['act','ebar','sbar','wbar'].map($).find(q=>!q.hidden),S=stage.getBoundingClientRect(),b=$('tl').getBoundingClientRect(),r=b.right-S.left,y=b.bottom-S.top;let E=null;
  if(e){const room=W-r-22,row=innerWidth>600&&room>=({ebar:420,sbar:560}[e.id]||e.offsetWidth);e.style.maxWidth=row?room+'px':'';const w=e.offsetWidth,x=Math.max((W-w)/2,r+10);e.style.left=(row?x:(W-w)/2)+'px';e.style.top=(row?12:Math.max(y,96)+8)+'px';e.style.visibility=drag||hov?.touch?'hidden':'';E=e.getBoundingClientRect()} // 指で押している間は拡大鏡を隠さない
  if(t.hidden)return;t.style.top='';for(const q of[b,E]){if(!q)continue;const a=t.getBoundingClientRect();if(a.left<q.right+8&&a.right>q.left-8&&a.top<q.bottom+4&&a.bottom>q.top-4)t.style.top=q.bottom-S.top+8+'px'}}
let tt=0;function toast(s,t=2600){$('toast').textContent=s;$('toast').hidden=false;seat();clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,t)}
function msg(s){$('mt').textContent=s;$('msg').hidden=false}
const side=o=>{$('side').hidden=!o;ls.set('side',o)};
const pops=['pclr','pwh','phelp','pout','pdisp','popen','shot','pscale','pwall'],shut=x=>pops.forEach(p=>p!==x&&($(p).hidden=true));
const COMMON=[10,20,30,50,60,100,150,200,300,500],fr=f=>'1/'+nf(f,f<20?2:1);
function info(){const n=Object.values(D.skipped).reduce((a,b)=>a+b,0),f=doc.factor&&doc.factor!==D.unit;$('fname').textContent=doc.name;
  $('finfo').textContent=D.pdf?`PDF　${PDFX.paper(D.pw,D.ph)}`+(D.rot?`　傾き補正 ${deg(D.rot)}`:''):(f?(doc.auto?'寸法値から縮尺を判定':'縮尺を調整済み'):D.unitKnown?'実寸':'単位の記録なし。mmとして表示')+(n?`　読めない図形 ${n}個`:'');
  $('sct').textContent=D.pdf?(doc.factor?fr(doc.factor):'未設定'):f?(doc.auto&&doc.factor>=2?fr(doc.factor):'調整済み'):'実寸';$('scale').classList.toggle('est',doc.auto>1&&!!doc.factor);$('scale').classList.toggle('bad',!!D.pdf&&!doc.factor);$('scale').hidden=false;
  $('pages').hidden=!(P&&P.n>1);if(P){$('pno').textContent=`${doc.page} / ${P.n}`;$('pp').disabled=doc.page<=1;$('pn').disabled=doc.page>=P.n}}
function scalePop(){if(D.pdf){$('lvt').textContent=D.rot?`今は ${deg(D.rot)} 補正しています。`:'図面が傾いているときは、水平になるはずの線を2点で選ぶと、まっすぐに直せます。';$('lv0').hidden=!D.rot}const g=D.guess;$('spdf').hidden=$('slev').hidden=!D.pdf;
  if(D.pdf){let t;const a=doc.auto,of=g.wr&&Math.abs(g.wr/g.r-1)>.02;
    if(!doc.factor)t=ocrJob?'縮尺を自動で調べています。お待ちください。':'縮尺を自動で判定できませんでした。縮尺を選ぶか、下の「2点を指定する」を使ってください。';
    else{t=`今は ${fr(doc.factor)} です。`+(a===1?`${g.ocr?'画像から読み取った':'図面の'}寸法 ${g.n}か所と線の長さが一致しました。`+(of?`図面の表記は 1/${g.wr} ですが、拡大・縮小して書き出されたPDFのようです。`:'')+(g.adj?`書き出し時のわずかな伸び縮み（${(Math.abs(g.adj)*100).toFixed(2)}%）も補正しています。`:''):
      a===2?`${g.n?`寸法 ${g.n}か所だけの一致`:'図面の表記'}からの推定です。分かっている寸法を1か所測って確かめてください。`:a===3?'ほかのページと同じ縮尺にした推定です。分かっている寸法を1か所測って確かめてください。':'手動で決めた縮尺です。')}
    $('sev').textContent=t;
    const gv=doc.factor||g.r||50,o=[...COMMON.filter(v=>Math.abs(v/gv-1)>.006),gv].sort((a,b)=>a-b);$('spick').replaceChildren(...o.map(v=>{const b=document.createElement('button');b.textContent=fr(v);b.setAttribute('aria-pressed',!!doc.factor&&Math.abs(doc.factor/v-1)<1e-6);b.onclick=()=>setScale(v);return b}))}
  $('calr').hidden=D.pdf||g.lv?!g.lv||!!doc.auto:!doc.factor;$('calr').textContent=D.pdf||g.lv?'自動判定に戻す':'図面の単位に戻す'}
const rewall=()=>{if(wl&&!wl.ed)wl.L=findWalls(wl.t0,wl.t1)}; // 縮尺が変わったら壁を見直す
function setScale(v){doc.factor=v;doc.auto=0;rewall();info();ui();save();shut();toast(`縮尺を ${fr(v)} にしました。分かっている寸法を1か所測って確かめてください`,4200)}
function panel(){$('tj'+(opt.tj||0)).checked=true;$('ru'+(opt.ru||10)).checked=true;for(const[k,i]of[['d','kd'],['t','kt'],['f','kf'],['m','km']]){$(i).checked=opt[k];$(i).parentNode.hidden=D.pdf&&k!=='m'}
  const L=D.layers.map((l,i)=>[l,i]).filter(([l])=>!l.hide&&!(D.pdf&&D.layers.length===1));$('layh').hidden=!L.length;
  $('lays').replaceChildren(...L.map(([l,i])=>{const a=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.id='l'+i;c.checked=!hid.has(i);c.onchange=()=>{c.checked?hid.delete(i):hid.add(i);D.pdf?relayer():draw();save()};a.append(c,l.name==='0'?'0（標準）':l.name);return a}))}

/* ---- 合計 ---- */
// ms[sel] が合計ならそれに足し引きし、面積ならそれを1つ目とする。ask は確認中の面積
function sumTap(px,py){const X=wx(px),Y=wy(py);let m=null,b=1/0;for(const z of ms)if(z.k==='area'&&inP(z.p,X,Y)&&!(z.h||[]).some(h=>inP(h,X,Y))){const a=area(z.p);if(a<b){b=a;m=z}}
  if(!m)return toast(ms.some(z=>z.k==='area')?'色の付いた面積の中をタップしてください':'先に「面積」で2か所以上を測ってください',2600);
  if(ms[sel]?.k==='area'&&grp(ms[sel]))sel=ms.indexOf(grp(ms[sel]));
  const c=ms[sel],g=grp(m);ask=null;
  if(c?.k==='sum')ask={id:m.id,rm:c.ids.includes(m.id)};
  else if(c?.k==='area'){if(c===m)sel=-1;else ask={id:m.id}}
  else sel=ms.indexOf(g||m);
  ui()}
// すでに結合済みの面積をタップしたら、そのまとまりごと結合する
function sumYes(){let c=ms[sel];const m=ms.find(z=>z.id===ask?.id);if(!c||!m)return;push();
  if(c.k==='sum'&&ask.rm)c.ids=c.ids.filter(i=>i!==m.id);
  else{const g=grp(m),add=g?g.ids:[m.id];
    if(c.k==='sum'){c.ids=[...new Set([...c.ids,...add])];if(g&&g!==c)ms=ms.filter(z=>z!==g)}
    else if(g){g.ids=[c.id,...g.ids.filter(i=>i!==c.id)];g.c=c.c;c=g}
    else{let i=1;while(ms.some(z=>z.n==='結合'+i))i++;c={k:'sum',n:'結合'+i,ids:[c.id,m.id],c:c.c};ms.push(c)}
    sel=ms.indexOf(c)}
  ask=null;ui();save()}
function sumBar(){const c=ms[sel],on=tool==='sum'&&c&&(c.k==='sum'||c.k==='area');$('sbar').hidden=!on;if(!on)return;const m=ask&&ms.find(z=>z.id===ask.id);let t,q='';
  if(m){const A=c.k==='sum'?mem(c):[c],T=joined(A).A;
    if(ask.rm){const B=A.filter(z=>z!==m),last=B.length<2;t=last?`${c.n}の結合を解きますか？`:`${c.n}から${m.n}を外しますか？`;q=last?'元の2つの面積に戻ります':`${f2(T)} → ${f2(joined(B).A)} ㎡${eqv(joined(B).A)}`}
    else{const g=grp(m),B=g?mem(g):[m],v=joined(B).A,J=joined([...A,...B]).A,ov=add2([T,v,-J]);t=`${c.n}と${(g||m).n}を結合しますか？`;q=`${f2(T)} ＋ ${f2(v)}${ov>0?` − 重なり ${f2(ov)}`:''} ＝ ${f2(J)} ㎡${eqv(J)}`}}
  else{t=`${c.n}　${val(c).n} ${val(c).u}`;q=c.k==='sum'?'別の面積をタップすると結合できます':'結合する相手の面積をタップ'}
  $('sq').textContent=t;$('se').textContent=q;$('sy').hidden=!m;$('sy').textContent=ask?.rm?(c.ids.length<3?'結合を解く':'外す'):'結合する';$('sn').textContent=m?'やめる':c.k==='sum'?'完了':'選び直す'}

/* ---- 測った後の手直し（点を直す・差し引き・壁面積） ---- */
function ar(){return tool==='area'||tool==='hole'}
let hp=null,drag=null,tl0='dist'; // hp：選んだ点 {r:輪の番号, i}、drag：動かしている点
const rings=m=>m.k==='sum'?[]:[m.p,...(m.h||[])],rmin=m=>m.k==='area'?3:2;
const mids=m=>m.k==='dist'?[]:rings(m).flatMap((R,r)=>R.map((a,i)=>[a,R[(i+1)%R.length],r,i]).slice(0,m.k==='area'?undefined:-1)).filter(([a,b])=>!a[2]&&!b[2]).map(([a,b,r,i])=>({r,i,mid:1,x:(sx(a[0])+sx(b[0]))/2,y:(sy(a[1])+sy(b[1]))/2,d:Math.hypot(sx(a[0])-sx(b[0]),sy(a[1])-sy(b[1]))})).filter(q=>q.d>=70);
function grips(x){const m=ms[sel];if(!m)return;x.lineWidth=2;x.setLineDash([5,4]);x.strokeStyle='#0b63c9';(m.h||[]).forEach(R=>{x.beginPath();R.forEach((p,i)=>i?x.lineTo(sx(p[0]),sy(p[1])):x.moveTo(sx(p[0]),sy(p[1])));x.closePath();x.stroke()});x.setLineDash([]);
  if(!drag)for(const q of mids(m)){x.beginPath();x.arc(q.x,q.y,8,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=1.5;x.strokeStyle='#0b63c9';x.stroke();x.beginPath();x.moveTo(q.x-4,q.y);x.lineTo(q.x+4,q.y);x.moveTo(q.x,q.y-4);x.lineTo(q.x,q.y+4);x.stroke()}
  rings(m).forEach((R,r)=>R.forEach((p,i)=>{if(p[2]===1)return;if(drag&&drag.r===r&&drag.i===i)return;const on=hp&&hp.r===r&&hp.i===i;x.beginPath();x.arc(sx(p[0]),sy(p[1]),on?11:9,0,7);x.fillStyle=on?'#0b63c9':'#fff';x.fill();x.lineWidth=3;x.strokeStyle=on?'#fff':'#0b63c9';x.stroke()}))}
function grab(px,py,R){const m=ms[sel];if(!m)return null;let b=null,bd=R;rings(m).forEach((q,r)=>q.forEach((p,i)=>{if(p[2]===1)return;const d=Math.hypot(sx(p[0])-px,sy(p[1])-py);if(d<bd){bd=d;b={r,i}}}));if(b)return b;for(const q of mids(m)){const d=Math.hypot(q.x-px,q.y-py);if(d<bd){bd=d;b={r:q.r,i:q.i,mid:1}}}return b}
function dragTo(p,x,y){const m=ms[sel];if(!drag){push();const g=p.g,R=rings(m)[g.r];let i=g.i;if(g.mid){const a=R[i],b=R[(i+1)%R.length];R.splice(++i,0,[(a[0]+b[0])/2,(a[1]+b[1])/2])}drag={r:g.r,i,o:[...R[i]]};hp=null}
  hset(sx(drag.o[0])+x-p.x0,sy(drag.o[1])+y-p.y0,p.t!=='mouse');const to=ortho()?orth(drag.o,hov.s):[hov.s.x,hov.s.y],R=rings(m)[drag.r];R[drag.i]=drag.o[2]?[to[0],to[1],drag.o[2]]:to;reArc(R);over()}
const cross=(R,cl)=>{const n=R.length,e=cl?n:n-1,o=(a,b,c)=>Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));for(let i=0;i<e;i++)for(let j=i+2;j<e;j++){if(cl&&i===0&&j===n-1)continue;const a=R[i],b=R[(i+1)%n],c=R[j],d=R[(j+1)%n];if(o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)return true}return false};
function drop(ok){if(!drag)return;const m=ms[sel],R=rings(m)[drag.r],{r,i}=drag,q=R[i];drag=null;hov=null;
  if(!ok){rest(hist.pop());return}
  const n=R.length,cl=m.k==='area',near=!q[2]&&[i-1,i+1].map(j=>cl?(j+n)%n:j).some(j=>R[j]&&!R[j][2]&&Math.hypot(R[j][0]-q[0],R[j][1]-q[1])*V.k<1);
  if(near){const arcs=R.some(p=>p[2]);if(n>rmin(m)&&!arcs)R.splice(i,1);else{rest(hist.pop());return toast('となりの点と重なるので、元に戻しました')}}
  else hp={r,i};ui();save();if(cl&&cross(R,1))toast('線が交差しています。面積が正しく出ないので、点を直してください',4500)}
// 点をタップ＝選ぶ、引いた所の中＝その引いた所、ほかの計測＝直す相手を替える
function editTap(px,py){const X=wx(px),Y=wy(py),c=ms[sel],hi=(c?.h||[]).findIndex(q=>inP(q,X,Y));if(hi>=0){hp={r:hi+1,i:0};ui();return}
  let b=-1,bd=16;ms.forEach((m,i)=>{if(m.k!=='dist'&&m.k!=='chain')return;for(let j=1;j<m.p.length;j++){const a=m.p[j-1].map((v,k)=>k?sy(v):sx(v)),q=m.p[j].map((v,k)=>k?sy(v):sx(v)),dx=q[0]-a[0],dy=q[1]-a[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/L)):0,d=Math.hypot(px-a[0]-t*dx,py-a[1]-t*dy);if(d<bd){bd=d;b=i}}});
  if(b<0){let s=1/0;ms.forEach((m,i)=>{if(m.k==='area'&&inP(m.p,X,Y)&&area(m.p)<s){s=area(m.p);b=i}})}hp=null;if(b>=0)sel=b;ui()}
function editOn(){if(!ms.length)return;tl0=/dist|chain|area/.test(tool)?tool:'dist';if(ms[sel]?.k==='sum')sel=-1;tool='edit';cur=[];hov=hp=null;shut();ui();if(sel<0)toast('直したい面積の中をタップしてください')}
function cutOn(){if(!/area|sum/.test(ms[sel]?.k))return;tl0='area';tool='hole';cur=[];hov=hp=null;shut();ui()}
function modeOff(){tool=tl0;cur=[];hov=hp=null;ui()}
function delPt(){const m=ms[sel],R=m&&hp&&rings(m)[hp.r];if(!R||R.length<=rmin(m))return;push();const n=R.length,J=i=>(i%n+n)%n,del=new Set([hp.i]); // 円弧の端や途中の点を消すと、その円弧は直線になる
  for(const d of[-1,1])for(let i=J(hp.i+d);R[i][2]===1||R[hp.i][2]!==2&&R[i][2];i=J(i+d))del.add(i);
  const left=R.filter((p,i)=>!del.has(i));if(left.length<rmin(m)){hist.pop();return toast('点が足りなくなるため、消せません')}R.splice(0,n,...left);hp=null;ui();save();if(m.k==='area'&&cross(R,1))toast('線が交差しています。面積が正しく出ないので、点を直してください',4500)}
function delCut(){const m=ms[sel];if(!m||!hp?.r)return;push();m.h.splice(hp.r-1,1);if(!m.h.length)delete m.h;hp=null;ui();save();toast('差し引きをやめました')}
// 囲んだ所を面積から引く。結合した面積なら、かかっている面積すべてから引く
function cut(c){const t=ms[sel],o=c[0],mv=q=>q.map(p=>[p[0]-o[0],p[1]-o[1]]),T=(t.k==='sum'?mem(t):[t]).filter(m=>{try{return polygonClipping.intersection([mv(m.p)],[mv(c)]).reduce((s,g)=>s+area(g[0])-g.slice(1).reduce((s,h)=>s+area(h),0),0)>area(c)*1e-6}catch(e){return false}}),A=()=>t.k==='sum'?val(t).A:aN(t),a=A();cur=[];
  if(!T.length){hist.pop();return toast(`「${t.n}」の中を囲んでください`,3200)}
  const B=T.map(m=>m.h);T.forEach(m=>m.h=[...(m.h||[]),c]);const b=A(),z=T.some(m=>aN(m)<=0);if(z||a-b<=0){T.forEach((m,i)=>{if(B[i])m.h=B[i];else delete m.h});hist.pop();return toast(z?'面積がなくなるため、引けません':'もう引いてある所です',3200)}
  toast(`${f2(r2(a-b))} ㎡ 引きました。続けて囲めます`,3200)}
// 「完了」などを続けて押したとき、消えたボタンの跡へのタップで点が打たれたり、別のボタンが反応したりしないようにする
let doneT=-1e3,doneR=null;function gone(){doneT=performance.now();doneR=$('act').getBoundingClientRect()}
$('ebar').addEventListener('click',e=>{if(performance.now()-doneT<400)e.stopPropagation()},true);
function editBar(){const m=ms[sel],E=tool==='edit',H=tool==='hole',ok=!!m&&/dist|chain|area/.test(tool),on=D&&!cur.length&&!lev&&(E||H||ok);$('ebar').hidden=!on;if(!on)return;const A=/area|sum/.test(m?.k),R=E&&m&&hp&&rings(m)[hp.r];
  $('ebar').classList.toggle('md',E||H);$('ebar').classList.toggle('pt',!!R);$('en').textContent=H?`${m.n}から引く所の角を順にタップ`:E?(m&&m.k!=='sum'?(hp?.r?'引いた所':`${m.n}：丸い点を動かして直す`):'直したい計測をタップ'):m.n;
  $('e1').hidden=E||H;$('e2').hidden=$('e3').hidden=E||H||!A;$('ec').hidden=E||H;$('ex').hidden=!E&&!H;$('ed').hidden=!R||R.length<=rmin(m);$('eh').hidden=!R||!hp.r;$('e3').textContent=m?.w?'壁面積を直す':'壁面積'}
// 壁面積の画面。wd は入力中の内容
let wd=null;const mmv=s=>{const v=num(String(s));return v>0?(v<20?v*1e3:v):0}; // 2.4 と入れたら 2.4m とみなす
function wallOn(){const m=ms[sel];if(!/area|sum/.test(m?.k))return;if(!wok())return toast('先に「縮尺」を決めてください',3200);shut('pwh');if(!(wd?.keep&&wd.m===m))wd={m,h:m.w?.h||opt.ch||2400,o:(m.w?.o||[]).map(q=>[...q]),x:!!m.w?.x};$('wt').textContent=m.n+'の壁面積';wd.keep=false;$('wh').value=wd.h||'';$('wi').checked=!wd.x;const v=val(m);$('wil').hidden=(m.k==='sum'?v.P-v.po:n2(m1(v.l))-n2(m1(v.lo)))<.01;$('wdel').hidden=!m.w;$('pwh').hidden=false;wallRows();$('pwh').scrollTop=0}
function wallRows(){$('wo').replaceChildren(...wd.o.map((q,i)=>{const d=document.createElement('div'),x=document.createElement('button');d.className='op';['幅','高さ','数'].forEach((t,j)=>{const l=document.createElement('label'),n=document.createElement('input');l.textContent=t;n.inputMode=j<2?'decimal':'numeric';n.value=q[j];n.autocomplete='off';n.oninput=()=>{q[j]=j<2?mmv(n.value):Math.max(0,Math.round(num(n.value)||0));wallCalc()};if(j<2)n.onchange=()=>{if(q[j])n.value=q[j]};l.append(n);d.append(l)});x.setAttribute('aria-label','この開口部を消す');x.innerHTML='<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';x.onclick=()=>{wd.o.splice(i,1);wallRows()};d.append(x);return d}));wallCalc()}
function wallCalc(){const v=val(wd.m),w=wallOf(wd,wd.m.k==='sum'?v.P:n2(m1(v.l)),wd.m.k==='sum'?v.po:n2(m1(v.lo))),e=!wd.h?'天井高を入れてください':w.bad?'開口部が壁より大きくなっています':'';$('wr').textContent=e||`${f2(w.A)} ㎡`;$('wr').classList.toggle('er',!!e);$('wf').textContent=e?'':`周長 ${f2(w.L)} m × 高さ ${nf(wd.h/1e3,3)} m`+(w.o?` − 開口 ${f2(w.o)} ㎡`:'');$('wok').disabled=!!e}
$('e1').onclick=editOn;$('e2').onclick=cutOn;$('e3').onclick=wallOn;$('ex').onclick=modeOff;$('ed').onclick=delPt;$('eh').onclick=delCut;$('ec').onclick=()=>{sel=-1;ui()};$('whx').onclick=()=>{wd=null;shut()};$('pcl').onclick=()=>shut();
$('wh').oninput=()=>{wd.h=mmv($('wh').value);wallCalc()};$('wh').onchange=()=>{if(wd.h)$('wh').value=wd.h};$('wi').onchange=()=>{wd.x=!$('wi').checked;wallCalc()};[['wa1',800,2000],['wa2',1650,2000],['wa3',1650,1100]].forEach(([i,a,b])=>$(i).onclick=()=>{wd.o.push([a,b,1]);wallRows()});
$('wok').onclick=()=>{const m=wd.m;if(!ms.includes(m))return shut();wd.keep=false;push();m.w={h:wd.h,o:wd.o.filter(q=>q[0]&&q[1]&&q[2]),...(wd.x?{x:1}:{})};opt.ch=wd.h;ls.set('opt',opt);shut();ui();save();toast(`${m.n}の壁面積は ${f2(val(m).w.A)} ㎡ です`,3200)};
$('wdel').onclick=()=>{const m=wd.m;wd.keep=false;push();delete m.w;shut();ui();save();toast('壁面積を消しました')};

/* ---- 壁芯 ---- */
const pick=()=>tool==='wall'||tool==='sum'||tool==='edit';
const prepW=()=>wp&&wp.D===D&&wp.k===u()+[...hid].join()?wp.P:(wp={D,k:u()+[...hid].join(),P:WALLS.prep(D,vis,u(),D.pdf?PDFX.dimSegs(D):null)}).P;
function findWalls(t0,t1){try{return WALLS.find(prepW(),t0,t1)}catch(e){console.error(e);return[]}}
async function wallScan(t0=60,t1=250){toast('壁を探しています…',60000);await new Promise(r=>setTimeout(r,40));push();const L=findWalls(t0,t1);wl={on:true,L,t0,t1,ed:0};ui();save();toast(L.length?`壁芯を${L.length}本入れました。要らない線は「直す」で消せます`:'壁を見つけられませんでした。「厚さ」を変えるか、「直す」で壁をタップしてください',4500)}
function wallBtn(){if(!D)return toast('先に図面を開いてください');if(wl?.on){wl.on=false;if(tool==='wall')tool='dist';hov=null;ui();save();toast('壁芯を隠しました');return}
  if(D.pdf&&!doc.factor)return toast('先に「縮尺」を決めてください。壁の厚さを実寸で見分けます',4000);sel=-1;if(wl){wl.on=true;ui();save();toast('壁芯を表示しました')}else wallScan()}
function wallTap(px,py){const X=wx(px),Y=wy(py);let b=-1,bd=14/V.k;wl.L.forEach((l,i)=>{const dx=l.b[0]-l.a[0],dy=l.b[1]-l.a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((X-l.a[0])*dx+(Y-l.a[1])*dy)/q)):0,d=Math.hypot(X-l.a[0]-t*dx,Y-l.a[1]-t*dy);if(d<bd){bd=d;b=i}});
  if(b>=0){push();wl.L.splice(b,1);wl.ed=1;ui();save();toast('芯を消しました',1400);return}
  const l=WALLS.at(prepW(),X,Y,wl.L);if(!l)return toast('ここには平行な2本の線が見つかりません。壁の内側をタップしてください',3200);push();wl.L.push(l);wl.ed=1;ui();save();toast(`芯を足しました（厚さ ${nf(l.t,0)} mm）`,1800)}

/* ---- 図面を開く ---- */
const ERR={DWG:'DWGはこのページでは読めません。Vectorworksの「取り出す」で、DXF形式を選んで書き出してください。',EMPTY:'この図面には、測れる線がありませんでした。デザインレイヤを書き出しているか確認してください。',PASS:'パスワードのかかったPDFは開けません。パスワードなしで書き出してください。',BADPDF:'PDFを読み込めませんでした。ファイルが壊れていないか確認してください。',NET:'PDFの読み取り機能を取得できませんでした。通信状態を確認して、もう一度開いてください。'};
const keep=d=>{const q=d.per?.[d.page];d.ms=q?.ms||[];d.wl=q?.wl;d.view=q?.view;d.hid=q?.hid;d.factor=q?.factor;d.auto=q?.auto;d.og=q?.og;d.rot=q?.rot;d.tl=q?.tl};
async function load(d){const me=++ldn;let N,q=null,f=null;
  try{if(PDFX.isPdf(d.bytes)){q=await PDFX.open(d.bytes);d.page=Math.min(d.page||1,q.n);keep(d);N=await q.page(d.page,d.rot);f=await N.full(hids(N,d))}else N=DXF.read(d.bytes.slice(0))}
  catch(e){console.error(e);if(me!==ldn)return false;$('toast').hidden=true;msg(ERR[e.message]||'図面として読めませんでした。Vectorworksから書き出した DXF か PDF を選んでください。');if(!D)$('rs').textContent='右上の「開く」から図面を選んでください';return false}
  if(me!==ldn){q?.close();return false}
  clearTimeout(svT);if(P)P.close();P=q;show(N,d,f);return true}
const hids=(N,d)=>new Set(d.hid||N.layers.map((l,i)=>l.on?-1:i).filter(i=>i>=0));
// 自動判定：寸法値と線の一致＝確定(1)、表記など＝推定(2)、同じPDFの別ページ＝推定(3)
function autoScale(N,d){if(N.pdf&&N.guess.lv<2&&d.og?.lv===2)N.guess=d.og;const g=N.guess;delete d.factor;d.auto=0;if(g.lv){d.factor=g.r;d.auto=g.lv===2?1:2}else if(N.pdf){const q=Object.values(d.per||{}).find(q=>q.factor&&q.auto!==3);if(q){d.factor=q.factor;d.auto=3}}}
function tellScale(){const g=D.guess;if(!doc.factor)return D.pdf?openCal(true):$('toast').hidden=true;
  if(doc.auto===1)toast(`縮尺を ${fr(doc.factor)} と判定しました（${g.ocr?'画像から読んだ':''}寸法 ${g.n}か所が一致）${g.ocr&&D.L.length<20?'。画像のPDFは線に吸着しないので、拡大してタップしてください':''}`,g.ocr?7000:5000);else if(doc.auto)toast(`縮尺を ${fr(doc.factor)} と推定しました（${doc.auto===3?'ほかのページと同じ':g.n?'寸法から':'図面の表記から'}）。分かっている寸法を1か所測って確かめてください`,7000);else $('toast').hidden=true}
// 文字のデータがないPDF：画像から寸法を読んで縮尺を割り出す。だめなら2点と寸法を入れてもらう
async function readScale(N,d){const me=ocrJob={};let g=null;const say=s=>me===ocrJob&&toast((N.img>.3?'画像のPDFです。':'')+s+'…',95000);say('縮尺を自動で調べています');
  try{await new Promise(r=>setTimeout(r,60));g=await N.ocr(say,me,d.ta)}catch(e){if(e.message==='stop')return;console.warn(e)}
  if(me!==ocrJob||D!==N)return;ocrJob=null;if(g)d.og=g;if(d.factor&&!d.auto){$('toast').hidden=true;return} // 待つ間に手動で決めた
  if(g?.lv===2){N.guess=g;d.factor=g.r;d.auto=1;rewall()}info();if(!$('pscale').hidden)scalePop();ui();save();tellScale()}
/* ---- 傾き補正（PDF） ---- */
const deg=a=>(Math.abs(a)*180/Math.PI).toFixed(2)+'°';
// 縮尺を調べる前に傾きを見る。はっきり傾いているときだけ確認する
async function tiltCheck(N,d){const me=ocrJob={};let t=null;if(N.L.length<20)toast('図面の傾きを調べています…',30000);
  try{t=await N.tilt(me)}catch(e){if(e.message==='stop')return;console.warn(e)}
  if(me!==ocrJob||D!==N)return;ocrJob=null;d.ta=t?.a||0;if(!t?.sure){d.tl=1;scaleStep(N,d);return}
  $('toast').hidden=true;lev={ask:true,a:t.a,next:true};cur=[];hov=null;shut();ui()}
function levPick(){lev={...(lev||{}),ask:false};tool='lev';cur=[];hov=null;sel=-1;ask=null;cal=null;shut();ui()}
// 補正しない・やめる
function levSkip(sw){const nx=lev?.next;lev=null;cur=[];hov=null;if(tool==='lev')tool='dist';doc.tl=1;ui();save();if(nx)scaleStep(D,doc);else if(sw!==true&&!doc.factor)openCal(false)}
function levelBy(a,b){let t=Math.atan2(b[1]-a[1],b[0]-a[0]);t-=Math.round(t/(Math.PI/2))*Math.PI/2;if(Math.abs(t)>Math.PI/9){ui();return toast('傾きが20度を超えています。水平か垂直になるはずの線を選んでください',3500)}level((D.rot||0)-t)}
// 図面を回し、測った点や壁芯も同じだけ回す。縮尺は変わらない
async function level(rot){const N0=D,d=doc,me=++ldn;if(Math.abs(rot)<2e-4)rot=0;ocrJob?.stop?.();ocrJob=null;toast('傾きを補正しています…',60000);
  try{const N=await P.page(d.page,rot),f=await N.full(hids(N,d));if(me!==ldn)return;const t=rot-(N0.rot||0),c=Math.cos(t),n=Math.sin(t),m=p=>{const x=p[0]-N0.w/2,y=p[1]+N0.h/2;return[x*c-y*n+N.w/2,x*n+y*c-N.h/2]};
    const mk=q=>q[2]?[...m(q),q[2]]:m(q);
    d.ms=ms.map(z=>z.p?{...z,p:z.p.map(mk),...(z.h?{h:z.h.map(q=>q.map(mk))}:{})}:z);d.wl=wl?{...wl,L:wl.L.map(l=>({...l,a:m(l.a),b:m(l.b)}))}:null;d.view=null;d.rot=rot;d.tl=1;d.ta=0;d.hid=[...hid];if(d.og?.lv!==2)delete d.og;uc.clear();lev=null;
    show(N,d,f);save();const s=rot?`傾きを ${deg(rot)} 補正しました`:'傾き補正を取り消しました';if(!ocrJob&&tool!=='cal')toast(s+(doc.factor?`。縮尺は ${fr(doc.factor)} です`:''),4500)}
  catch(e){console.error(e);$('toast').hidden=true;msg('傾きを補正できませんでした。')}}
function levBar(){$('lev').hidden=!lev;if(!lev)return;const k=lev.ask,t=lev.a&&Math.abs(lev.a)>1e-3;$('lev').classList.toggle('ask',!!k);
  $('lm').textContent=k?`図面が約${(Math.abs(lev.a)*180/Math.PI).toFixed(1)}°傾いています。傾き補正しますか？`:'水平になるはずの線の、両端の2点をタップして下さい。';
  $('ls').textContent=k?'水平にしたい線の2点を選ぶと、図面をまっすぐに直します。':(cur.length?'2点目をタップ':'1点目をタップ')+'（長い線ほど正確です。垂直の線でも直せます）';
  $('lp').hidden=!k;$('la').hidden=!t;$('la').textContent=t?`自動で直す（${deg(lev.a)}）`:'';$('lx').textContent=k?'補正しない':'やめる'}
function openCal(fail){tool='cal';cal={p:null,fail:!!fail};cur=[];hov=null;sel=-1;ask=null;shut();$('toast').hidden=true;$('cv').value='';ui()}
function closeCal(){cal=null;cur=[];hov=null;if(tool==='cal')tool='dist';ui()}
function calBar(){const on=tool==='cal';$('cal').hidden=!on;if(!on)return;if(cal?.fail!=null)$('cm').textContent=cal.fail?'このPDFは自動での縮尺設定が出来ませんでした。2点をタップし、寸法を手動で入れて下さい。':'寸法の分かる2点をタップし、寸法を入れて下さい。';
  $('cs').textContent=cur.length?'2点目をタップ':cal?.p?'この2点の間の実際の寸法を入れて下さい':'1点目をタップ（長い寸法ほど正確です）';$('cs').classList.toggle('ok',!!cal?.p)}
function calOk(){if(!cal?.p)return toast(cur.length?'2点目をタップしてください':'先に、寸法の分かる2点をタップしてください');const v=num($('cv').value);if(!(v>0))return toast('実際の寸法を数字で入れてください');
  doc.factor=v/len(cal.p);doc.auto=0;rewall();$('cv').blur();info();closeCal();save();toast(`${D.pdf?`縮尺を ${fr(doc.factor)} に`:'図面の寸法を'}合わせました。別の寸法も1か所測って確かめてください`,5000)}
function show(N,d,f){$('empty').hidden=true;D=N;full=f;hi=null;doc=d;ms=d.ms||[];for(const m of ms)if(m.k==='sum'&&/^合計\d+$/.test(m.n))m.n=m.n.replace('合計','結合');wl=d.wl||null;wp=null;if(!/^(dist|chain|area|sum)$/.test(tool))tool='dist';cal=lev=hp=drag=null;ocrJob?.stop?.();ocrJob=null;cur=[];hov=null;hist=[];fut=[];sel=-1;palI=-1;ask=null;bv=null;slow=0;hid=hids(N,d);shut();build();
  if(!N.pdf)N.guess=PDFX.dxfScale(N);if(!d.factor||d.auto)autoScale(N,d);
  info();const v=d.view;if(v){V.k=W/v.w;V.x=v.cx-W/2/V.k;V.y=v.cy+H/2/V.k}else fit(d.box||D.box,N.pdf?.02:.06);ui();draw();
  if(N.pdf){if(!d.tl&&!d.rot&&!d.og&&(!d.factor||d.auto))tiltCheck(N,d);else scaleStep(N,d)}
  else if(d.auto&&!ms.length)tellScale()}
function scaleStep(N,d){if(N.guess.lv<2&&(!d.factor||d.auto>1)&&!d.og&&(N.img>.3||N.guess.of<3))return readScale(N,d);
  if(ms.length&&d.factor)$('toast').hidden=true;else tellScale()}
async function turn(n){if(!P||n<1||n>P.n)return;save(true);const me=++ldn,d=doc;toast('読み込んでいます…',60000);try{const N=await P.page(n,d.per?.[n]?.rot);const o=d.page;d.page=n;keep(d);const f=await N.full(hids(N,d));if(me!==ldn){d.page=o;return}$('toast').hidden=true;show(N,d,f);save()}catch(e){console.error(e);$('toast').hidden=true;msg('このページを読み込めませんでした。')}}
async function take(f){if(!f)return;shut();toast('読み込んでいます…',60000);await new Promise(r=>setTimeout(r,30));try{const bytes=await f.arrayBuffer(),old=(await docs()).find(x=>x.name===f.name);save(true);if(await load({name:f.name,bytes,ms:old?.ms,wl:old?.wl,factor:old?.factor,auto:old?.auto,per:old?.per,page:old?.page})){save(true);if(ms.length)toast('前回の計測も表示しました');else if(!D.pdf&&!doc.auto)toast('開きました');const a=await docs();for(const x of a.slice(12))idb('readwrite',s=>s.delete(x.name))}}catch(e){console.error(e);$('toast').hidden=true;msg('ファイルを読み込めませんでした。もう一度選んでください。')}}
async function sample(){const r=await fetch('sample.json');if(!r.ok)throw 0;const[s]=await r.json(),b=atob(s.data),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return{name:s.name,bytes:a.buffer,ms:s.ms,box:s.box}}
async function recent(){const a=await docs(),o=$('recent');o.replaceChildren(...a.map(x=>{const b=document.createElement('button');b.className='f';b.textContent=x.name+(x.ms?.length?`（計測${x.ms.length}件）`:'');b.onclick=async()=>{shut();if(x.name===doc?.name)return;save(true);toast('読み込んでいます…',60000);if(await load(x)){if(!D.pdf)$('toast').hidden=true;save()}};return b}));$('rh').hidden=!a.length}

/* ---- 指・ペン・マウス ---- */
const pt=new Map;let tap2=null,gst=null,pen=false,moved=false,block=false;
const xy=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const hset=(x,y,t)=>{hov={px:x,py:y,touch:t,s:snap(x,y,t?24:14)}};
function setShift(on){if(on===shift)return;shift=on;$('tortho').setAttribute('aria-pressed',ortho());if(hov)hov.s=snap(hov.px,hov.py,hov.touch?24:14);over()}
const syncShift=e=>{if(e.shiftKey)setShift(true);else if(e.pointerType==='mouse')setShift(false)};
co.addEventListener('pointerdown',e=>{if(!D)return;e.preventDefault();window.focus();syncShift(e);document.activeElement?.blur?.();shut();try{co.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=xy(e);if(e.pointerType==='pen')pen=true;
  pt.set(e.pointerId,{x,y,x0:x,y0:y,t:e.pointerType,b:e.button,at:e.timeStamp});
  if(pt.size===2){if(drag)drop(false);for(const q of pt.values())q.g=null;const[a,b]=[...pt.values()];gst={d:Math.hypot(a.x-b.x,a.y-b.y)||1,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};block=true;hov=null;tap2=a.t==='touch'&&b.t==='touch'&&e.timeStamp-a.at<300?{at:a.at,v:{...V}}:null;over();return}
  if(pt.size>2){tap2=null;return}if(pt.size===1)tap2=null;moved=false;block=false;
  const p=pt.get(e.pointerId);p.pan=e.button===1||(e.pointerType==='touch'&&pen);if(tool==='edit'&&!p.pan&&!e.button)p.g=grab(x,y,e.pointerType==='mouse'?14:28);
  if(!p.pan&&e.pointerType!=='mouse'&&!pick()){hset(x,y,1);over()}});
co.addEventListener('pointermove',e=>{if(!D)return;syncShift(e);const[x,y]=xy(e),p=pt.get(e.pointerId);
  if(!p){if(tool==='edit')co.style.cursor=grab(x,y,14)?'grab':'';else{const on=e.pointerType!=='touch'&&!cur.length&&/^(dist|chain|area)$/.test(tool)&&tagAt(x,y)>=0;co.style.cursor=on?'pointer':'';if(on){if(hov){hov=null;over()}return}}if(e.pointerType!=='touch'&&!pick()){hset(x,y,0);over()}return}
  const ox=p.x,oy=p.y;p.x=x;p.y=y;if(tap2&&Math.hypot(x-p.x0,y-p.y0)>14)tap2=null;
  if(pt.size===2&&gst){const[a,b]=[...pt.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;V.x-=(mx-gst.mx)/V.k;V.y+=(my-gst.my)/V.k;zoom(d/gst.d,mx,my);gst={d,mx,my};return}
  if(block||pt.size>1)return;if(Math.hypot(x-p.x0,y-p.y0)>6)moved=true;if(p.g){if(moved)dragTo(p,x,y);return}
  if(p.pan||((p.t==='mouse'||pick())&&moved)){if(moved){V.x-=(x-ox)/V.k;V.y+=(y-oy)/V.k;hov=null;draw()}return}
  if(p.t!=='mouse'&&!pick()){hset(x,y,1);over()}});
function up(e){const p=pt.get(e.pointerId);if(!p)return;pt.delete(e.pointerId);
  if(e.type==='pointercancel')tap2=null;
  if(pt.size){gst=null;return}gst=null;if(block){block=false;hov=null;const t=tap2;tap2=null;
    if(t&&e.timeStamp-t.at<450){V=t.v;draw();if(hist.length){undo();toast('1つ戻しました',1200)}else toast('これ以上は戻せません',1600);return} // 2本指タップ＝元に戻す
    save();over();return}
  if(e.type==='pointercancel'){if(drag)drop(false);hov=null;over();return}
  if(p.g){if(drag)drop(true);else{hp=p.g.mid?null:p.g;ui()}return}
  if(p.pan||((p.t==='mouse'||pick())&&moved)){save();return}if(p.b)return;const[x,y]=xy(e);
  if(tool==='wall'){wallTap(x,y);return}if(tool==='sum'){sumTap(x,y);return}if(tool==='edit'){editTap(x,y);return}
  if(performance.now()-doneT<450&&doneR&&e.clientX>doneR.left-8&&e.clientX<doneR.right+8&&e.clientY>doneR.top-8&&e.clientY<doneR.bottom+8){hov=null;over();return}
  if(!moved&&!cur.length&&/^(dist|chain|area)$/.test(tool)){const i=tagAt(x,y,p.t==='mouse'?0:5);if(i>=0){sel=i;ask=null;hov=null;ui();document.querySelector('#rows .on')?.scrollIntoView({block:'nearest'});return}} // 測っていないときに数字をタップ＝その計測を選ぶ
  const s=snap(x,y,p.t==='mouse'?14:24);hov=null;place(s)}
co.addEventListener('pointerup',up);co.addEventListener('pointercancel',up);co.addEventListener('pointerleave',e=>{if(!pt.size&&hov){hov=null;over()}});
co.addEventListener('wheel',e=>{if(!D)return;e.preventDefault();const[x,y]=xy(e);zoom(Math.exp(-(e.deltaY||e.deltaX)*(e.ctrlKey?.01:.0016)),x,y);save()},{passive:false});
co.addEventListener('contextmenu',e=>e.preventDefault());for(const t of['gesturestart','gesturechange'])document.addEventListener(t,e=>e.preventDefault());
stage.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
const undo=()=>{if(hist.length){fut.push(snapS());rest(hist.pop())}},redo=()=>{if(fut.length){hist.push(snapS());rest(fut.pop())}};
addEventListener('keyup',e=>{if(e.key==='Shift')setShift(false)});addEventListener('blur',()=>setShift(false));document.addEventListener('visibilitychange',()=>document.hidden&&setShift(false));
addEventListener('keydown',e=>{if(e.target.matches?.('input'))return;if(e.key==='Shift')setShift(true);if(e.key==='Escape'){shut();if(!cur.length&&(tool==='edit'||tool==='hole'))modeOff();else cancel()}else if((e.key==='Delete'||e.key==='Backspace')&&tool==='edit'&&hp){e.preventDefault();delPt()}else if(e.key==='Enter'&&!e.target.matches('button')){if(!cur.length&&(tool==='edit'||tool==='hole'))modeOff();else finish()}else if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}});

/* ---- ボタン ---- */
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;cal=null;if(lev)return levSkip(true);cur=[];hov=null;sel=-1;ask=null;ui();if(tool==='sum'&&ms.filter(m=>m.k==='area').length<2)toast('先に「面積」で2か所以上を測ってください',3500)});
const sw=(k)=>{opt[k]=!opt[k];ls.set('opt',opt);ui();draw()};$('tsnap').onclick=()=>{sw('snap');toast(opt.snap?'端点や交点に吸着します':'吸着しません')};$('tortho').onclick=()=>{sw('ortho');toast(opt.ortho?'水平・垂直の寸法だけを測ります':'斜めも測ります')};
$('lp').onclick=levPick;$('lx').onclick=()=>levSkip();$('la').onclick=()=>level((D.rot||0)+lev.a);$('lv2').onclick=()=>{lev=null;levPick();const N=D;N.tilt().then(t=>{if(D===N&&lev&&!lev.ask&&Math.abs(t.a)>2e-3&&(t.sure||t.v>0)){lev.a=t.a;levBar()}}).catch(()=>{})};$('lv0').onclick=()=>level(0);
$('cok').onclick=calOk;$('cv').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)calOk()};$('cno').onclick=closeCal;$('cpick').onclick=()=>{closeCal();scalePop();$('pscale').hidden=false};$('cal2').onclick=()=>openCal(false);
$('sy').onclick=sumYes;$('sn').onclick=()=>{if(ask)ask=null;else sel=-1;ui()};$('twall').onclick=wallBtn;$('wed').onclick=()=>{tool=tool==='wall'?'dist':'wall';cur=[];hov=null;sel=-1;ui()};
$('wth').onclick=()=>{shut('pwall');$('w0').value=wl.t0;$('w1').value=wl.t1;const w=$('pwall'),r=$('wbar').getBoundingClientRect();w.hidden=!w.hidden;w.style.right='auto';w.style.left=Math.max(12,Math.min(r.left,innerWidth-12-w.offsetWidth))+'px';w.style.top=r.bottom+8+'px';w.style.maxHeight=`calc(100% - ${Math.round(r.bottom+20)}px)`}; // 壁芯のバーのすぐ下に出す
$('wgo').onclick=()=>{const a=num($('w0').value),b=num($('w1').value);if(!(a>=10&&b>a&&b<=1000))return toast('厚さは 10〜1000 mm で、小さい方から入れてください');shut();wallScan(a,b)};
const umsg=()=>toast(opt.au===1?'面積を坪で表示します（1坪＝3.3058㎡）':opt.au===2?`面積を畳で表示します（1畳＝${AU().d}㎡・${(TJ[opt.tj]||TJ[0])[1]}）`:'面積を平米（㎡）で表示します',3200);
$('tunit').onclick=()=>{opt.au=((opt.au||0)+1)%3;ls.set('opt',opt);ui();umsg()};
TJ.forEach((t,i)=>$('tj'+i).onchange=()=>{opt.tj=i;opt.au=2;ls.set('opt',opt);ui();umsg()});
const rmsg=()=>toast(!opt.round?'測ったままの寸法を表示します':D?.pdf&&!doc.factor?'縮尺を決めると、四捨五入した寸法で表示します':`寸法を${opt.ru||10}mm単位に四捨五入して表示します`);$('tround').onclick=()=>{sw('round');rmsg()};
for(const n of[10,5])$('ru'+n).onchange=()=>{opt.ru=n;opt.round=true;ls.set('opt',opt);ui();draw();rmsg()};
for(const[k,i]of[['d','kd'],['t','kt'],['f','kf'],['m','km']])$(i).onchange=()=>sw(k);
$('undo').onclick=undo;$('redo').onclick=redo;$('done').onclick=()=>{gone();finish()};$('cancel').onclick=()=>{gone();cancel()};$('back').onclick=()=>{if(cur.length<2&&!ra)gone();push();if(ra)ra=ra.m?{m:null}:null;else{cur.pop();while(cur.at(-1)?.[2])cur.pop()}ui();over()};$('rbtn').onclick=()=>{ra=ra?null:{m:null};ui();over()};
$('zin').onclick=()=>{if(D){zoom(1.5);save()}};$('zout').onclick=()=>{if(D){zoom(1/1.5);save()}};$('zfit').onclick=()=>{if(D){fit(D.box,.03);draw();save()}};
for(const b of document.querySelectorAll('.hlp'))b.onclick=()=>{shut('phelp');$('phelp').hidden=false;$('phelp').scrollTop=0;$('hx').focus({preventScroll:true})};$('hx').onclick=()=>shut();
// ポップアップの外をタップしたら、閉じるだけにする（点は打たない）。上のバーのボタンはそのまま効く。
// 押した指が離れるまでと、そのあとのクリックは図面に渡さない
{const eat=new Set;let ck=false;const stop=e=>{e.stopPropagation();e.preventDefault()};
function outside(t){const p=pops.map($).find(q=>!q.hidden);if(p){if(p.contains(t))return false;const b=t.closest?.('header button,#wth');return!(b&&!['phelp','pout','pclr','pwh','shot'].includes(p.id))}
  return innerWidth<=600&&!$('side').hidden&&!!t.closest?.('#stage')} // iPhoneの計測一覧も、横の図面をタップしたら閉じる
function closePop(){const p=pops.map($).find(q=>!q.hidden);if(!p)return side(false);if(p.id==='pout'){pon++;po=null}if(p.id==='pwh'&&wd)wd.keep=true;shut()}
addEventListener('pointerdown',e=>{ck=false;if(eat.size){eat.add(e.pointerId);return stop(e)}if(!outside(e.target))return;eat.add(e.pointerId);ck=true;stop(e);closePop()},true);
for(const t of['pointermove','pointerup','pointercancel'])addEventListener(t,e=>{if(!eat.has(e.pointerId))return;e.stopPropagation();if(t!=='pointermove'){eat.delete(e.pointerId);setTimeout(()=>ck=false,400)}},true);
addEventListener('click',e=>{if(!ck)return;ck=false;stop(e)},true)}
$('list').onclick=()=>side($('side').hidden);$('disp').onclick=()=>{if(!D)return;shut('pdisp');panel();$('pdisp').hidden=!$('pdisp').hidden};
$('scale').onclick=()=>{if(!D)return;shut('pscale');scalePop();$('pscale').hidden=!$('pscale').hidden};$('sfb').onclick=()=>{const v=num($('sfv').value);if(!(v>0))return toast('縮尺の分母を数字で入れてください');$('sfv').value='';setScale(v)};$('pp').onclick=()=>turn(doc.page-1);$('pn').onclick=()=>turn(doc.page+1);
$('open').onclick=()=>{shut('popen');recent();$('popen').hidden=!$('popen').hidden};$('pick').onclick=()=>$('file').click();$('file').onchange=e=>{take(e.target.files[0]);e.target.value=''};
$('epick').onclick=()=>$('file').click();$('mok').onclick=()=>$('msg').hidden=true;$('clear').onclick=()=>{shut('pclr');$('pcm').textContent=`${P?.n>1?'このページの':''}計測${ms.length}件をすべて消しますか？`;$('pclr').hidden=false;$('pcn').focus({preventScroll:true})};$('pcn').onclick=()=>shut();
$('pcy').onclick=()=>{shut();push();ms=[];cur=[];sel=-1;ui();save();toast('消しました。左上の「戻る」で元に戻せます',3500)};
const num=s=>parseFloat(s.replace(/[０-９．]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/[,，]/g,'').replace(/^\s*1\s*[\/／:：]\s*/,''));
$('calr').onclick=()=>{if(D.pdf||D.guess.lv&&!doc.auto)autoScale(D,doc);else{delete doc.factor;doc.auto=0}rewall();info();scalePop();ui();save()};
$('copy').onclick=async()=>{const R=rn(),hc=ms.some(m=>m.h?.length),hw=ms.some(m=>m.w)&&wok(),t=['名前\t種類\t値\t単位\t周長(m)'+(hc?'\t引いた面積(㎡)':'')+(hw?'\t壁面積(㎡)\t天井高(mm)\t開口(㎡)':'')+(opt.au?'\t㎡':'')+(R?'\t四捨五入前(mm)':''),...ms.map(m=>{const v=val(m);return[m.n.replace(/\s/g,' '),KN[m.k],v.n.replace(/,/g,''),v.u,m.k==='area'?m1(v.l).replace(/,/g,''):m.k==='sum'?v.P.toFixed(2):'',...(hc?[v.cut?v.cut.toFixed(2):'']:[]),...(hw?v.w?[v.w.A.toFixed(2),m.w.h,v.w.o.toFixed(2)]:['','','']:[]),...(opt.au?[m.k==='area'?aN(m).toFixed(2):m.k==='sum'?v.A.toFixed(2):'']:[]),...(R?[!('t' in v)?'':raw(v.l).replace(/,/g,'')]:[])].join('\t')})].join('\n');try{await navigator.clipboard.writeText(t);toast('コピーしました。Excelに貼り付けできます')}catch(e){toast('コピーできませんでした')}};
let shotB=null,dl=null;
$('img').onclick=async()=>{if(!D)return;const k=Math.max(2,2400/Math.max(W,H)),c=document.createElement('canvas');c.width=W*k;const LN=ms.flatMap(m=>{const v=val(m),o=[];if(m.k==='sum')o.push(`${m.n}　${v.n} ${v.u}${opt.au?` ＝ ${f2(v.A)} ㎡`:''}（${mem(m).map(z=>`${z.n} ${f2(aN(z))}`).join(' ＋ ')}${v.over?` − 重なり ${f2(v.over)}`:''}）`);if(v.w&&!grp(m)?.w)o.push(`${m.n}　${wtx(m,v.w)}`);return o});c.height=(H+34+LN.length*22)*k;const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);const h0=hov;hov=null;x.save();x.beginPath();x.rect(0,0,W,H);x.clip();const v0={...V};let pc=null;if(D.pdf){toast('画像を作っています…',60000);try{pc=await D.part(v0,W,H,k,hid,1)}catch(e){console.error(e)}$('toast').hidden=true}scene(x,V,W,H);if(pc){x.save();x.beginPath();x.rect(sx(0),sy(0),D.w*V.k,D.h*V.k);x.clip();x.drawImage(pc,0,0,W,H);x.restore()}const t0=tool;if(t0==='edit')tool='dist';marks(x);tool=t0;x.restore();hov=h0;x.fillStyle='#fff';x.fillRect(0,H,W,34+22*LN.length);x.strokeStyle='#15191b';x.beginPath();x.moveTo(0,H);x.lineTo(W,H);x.stroke();x.fillStyle='#15191b';x.font='13px '+FONT;x.textBaseline='middle';x.textAlign='left';const d=new Date;x.fillText(`${doc.name}　${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}　長さの単位 mm${opt.au===1?'　1坪＝3.3058㎡':opt.au===2?`　1畳＝${AU().d}㎡`:''}${rn()?`（${rn()}mm単位に四捨五入）`:''}${D.pdf&&doc.factor?'　縮尺 '+fr(doc.factor):''}`,12,H+18);x.font='700 13px '+FONT;LN.forEach((s,i)=>x.fillText(s,12,H+38+i*22,W-24));
  $('shi').src=c.toDataURL('image/png');c.toBlob(b=>shotB=b,'image/png');shut('shot');if(innerWidth<900)side(false);$('shot').hidden=false};
$('shx').onclick=()=>$('shot').hidden=true;
$('shs').onclick=async()=>{if(!shotB)return;try{const fn=doc.name.replace(/\.(dxf|pdf)$/i,'')+'_計測.png',sf=new File([shotB],fn,{type:'image/png'});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[sf]})){try{await navigator.share({files:[sf]})}catch(e){if(e.name!=='AbortError')throw e}return} // iPhone・iPadは共有メニューから保存
  const a=document.createElement('a');a.href=URL.createObjectURL(shotB);a.download=fn;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast('保存しました')}catch(e){if(e.code!=='declined')toast('保存できませんでした。画像を長押しして保存してください',4000)}};
$('shs').hidden=false;

/* ---- 起動 ---- */
/* ---- 計測図をPDFにする ---- */
const DEN=[1,2,5,10,20,30,50,60,100,150,200,250,300,400,500,600,1000,1500,2000,2500,3000,5000,10000];let po=null,pon=0,pall=true;
// 画面の代わりに紙（1単位＝px mm）へ向けて描く
function onPaper(v,w,h,f){const s=[V,W,H,hov,cur,sel,ask,cal,tool];V=v;W=w;H=h;hov=null;cur=[];sel=-1;ask=cal=null;try{return f()}finally{[V,W,H,hov,cur,sel,ask,cal,tool]=s}}
async function makePdf(all,me){const N=D,d=doc,own=N.pdf&&all,known=!N.pdf||!!d.factor;let w,h,s=1,den=N.pdf?d.factor:0,c;
  // 傾き補正が小さければ、広がった紙を元の用紙サイズに戻す（四隅の余白だけが落ちる）
  const back=own&&N.rot&&Math.abs(N.rot)<=.035;if(own){w=back?N.pw:N.w;h=back?N.ph:N.h;c=[0,0,w,h]}else{
    let b=all?[...N.box]:[wx(0),wy(H),wx(W),wy(0)];if(N.pdf)b=[Math.max(b[0],0),Math.max(b[1],-N.h),Math.min(b[2],N.w),Math.min(b[3],0)];if(!(b[2]>b[0]&&b[3]>b[1]))throw Error('OUT');
    const bw=b[2]-b[0],bh=b[3]-b[1];[w,h]=bw>=bh?[420,297]:[297,420];c=[10,10,w-20,h-28];s=Math.min(c[2]/bw,c[3]/bh);if(all)s*=.985;if(known){const r=u();den=DEN.find(q=>r/q<=s)||0;if(den)s=r/den}
    var mx=(b[0]+b[2])/2,my=(b[1]+b[3])/2}
  const v=own?{x:(N.w-w)/2,y:-(N.h-h)/2,k:1}:{x:mx-(c[0]+c[2]/2)/s,y:my+(c[1]+c[3]/2)/s,k:s},px=Math.max(.19,Math.max(w,h)/1900),vp={...v,k:s/px},o={w,h,title:d.name.replace(/\.(dxf|pdf)$/i,'')+' 計測図',draws:[]};
  const tm=new Date,foot=`${d.name}　${den?`縮尺 ${fr(den)}（A3）`:known?'縮尺なし':'縮尺 未設定'}　${tm.getFullYear()}/${tm.getMonth()+1}/${tm.getDate()}　長さの単位 mm${opt.au===1?'　1坪＝3.3058㎡':opt.au===2?`　1畳＝${AU().d}㎡`:''}${rn()?`（${rn()}mm単位に四捨五入）`:''}`;
  if(!N.pdf)o.draws.push({px:px/4,lw:.55/px,clip:c,f:x=>onPaper(v,w,h,()=>scene(x,{...v,k:s/px*4},w/px*4,h/px*4))});
  o.draws.push({px,clip:c,f:x=>onPaper(vp,w/px,h/px,()=>marks(x))});
  if(!own)o.draws.push({px,f:x=>{x.strokeStyle='#15191b';x.lineWidth=1;x.beginPath();x.rect(c[0]/px,c[1]/px,c[2]/px,c[3]/px);x.stroke();x.fillStyle='#15191b';x.font='13px '+FONT;x.textBaseline='middle';x.fillText(foot,c[0]/px,(h-11)/px,c[2]/px)}});
  const go=async vec=>{if(N.pdf){if(vec){const t=PDFOUT.PT*s;o.img=null;o.src={bytes:d.bytes,page:d.page||1,crop:N.crop,clip:[c[0],h-c[1]-c[3],c[2],c[3]],mat:PDFX.mul([t,0,0,t,-v.x*t,h*PDFOUT.PT-v.y*t],N.mat)}}
      else{const q=Math.min(300/25.4,Math.sqrt(15.5e6/(c[2]*c[3]))),cv=await N.part({x:v.x+c[0]/s,y:v.y-c[1]/s,k:s},c[2],c[3],q,hid,1),b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));cv.width=0;o.src=null;o.img={jpg:new Uint8Array(await b.arrayBuffer()),x:c[0],y:c[1],w:c[2],h:c[3]}}}
    if(me!==pon)return null;const bytes=await PDFOUT.make(o);if(me!==pon)return null;return{bytes,pic:await PDFX.peek(bytes,1400)}};
  // 元の線をそのまま使う。隠したレイヤや書き込みがあるPDF、読めないPDFは、見たままを画像（約300dpi）にして敷く
  let r;const vec=N.pdf&&!N.layers.some((l,i)=>l.id&&hid.has(i))&&!await N.notes().catch(()=>true);try{r=await go(vec)}catch(e){if(!vec||e.message==='NET')throw e;console.warn(e);r=await go(false)}
  return r&&{...r,name:o.title.replace(' 計測図','')+(d.page&&P?.n>1?`_${d.page}ページ`:'')+'_計測.pdf',info:(own?`${PDFX.paper(w,h)}（${N.rot&&!back?'傾き補正の分だけ大きい紙':'元の図面と同じ大きさ'}）`:w>h?'A3横':'A3縦')+(den?`　縮尺 ${fr(den)}`:N.pdf&&!d.factor?'　縮尺 未設定':'')}}
async function pdfPop(all=true){if(!D)return;pall=all;const me=++pon;po=null;shut('pout');if(innerWidth<900)side(false);$('pout').hidden=false;$('poa').setAttribute('aria-pressed',all);$('pov').setAttribute('aria-pressed',!all);$('pos').disabled=true;$('pot').textContent='PDFを作っています…';$('poi').style.opacity=.35;await new Promise(r=>setTimeout(r,40));
  try{const r=await makePdf(all,me);if(!r||me!==pon)return;const b=new Blob([r.bytes],{type:'application/pdf'});po={b,name:r.name};$('poi').src=r.pic.toDataURL('image/png');$('poi').style.opacity=1;$('poi').hidden=false;const kb=b.size/1024;$('pot').textContent=`${r.info}　${kb<1000?Math.max(1,Math.round(kb))+' KB':(kb/1024).toFixed(1)+' MB'}`;poReady()}
  catch(e){console.error(e);if(me===pon){$('poi').hidden=true;$('pot').textContent=e.message==='OUT'?'画面の中に図面がありません。図面が見える位置に動かしてください。':e.message==='NET'?'部品を読み込めませんでした。電波のある所でもう一度押してください。':'PDFを作れませんでした。「画像にする」を使ってください。'}}}
$('pdf').onclick=()=>pdfPop(true);$('poa').onclick=()=>pdfPop(true);$('pov').onclick=()=>pdfPop(false);$('pox').onclick=()=>{pon++;po=null;shut()};
function poReady(){$('pos').disabled=false;$('pos').textContent=matchMedia('(pointer:coarse)').matches&&navigator.canShare?'保存・送る':'PDFを保存'}
$('pos').onclick=async()=>{if(!po)return;try{const f=new File([po.b],po.name,{type:'application/pdf'});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')throw e}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(po.b);a.download=po.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);toast('保存しました')}catch(e){console.error(e);toast('保存できませんでした',4000)}};
function size(){const r=stage.getBoundingClientRect(),w=r.width||1,h=r.height||1;if(w===W&&h===H)return;if(D){const cx=V.x+W/2/V.k,cy=V.y-H/2/V.k;V.x=cx-w/2/V.k;V.y=cy+h/2/V.k}W=w;H=h;R=Math.min(3,devicePixelRatio||1);for(const c of[cb,co]){c.width=Math.round(W*R);c.height=Math.round(H*R)}if(D){bv=null;paint();over()}}
side(innerWidth>=900&&ls.get('side',true));size();const rz=new ResizeObserver(size);rz.observe(stage);ui();
(async()=>{const a=await docs();if(a[0]&&await load(a[0]))return;if(!document.documentElement.hasAttribute('data-sample')){$('finfo').textContent='図面が開かれていません';$('rs').textContent='図面を開くと測れます';$('empty').hidden=!!D;return}try{if(await load(await sample()))save(true)}catch(e){console.error(e);$('finfo').textContent='図面が開かれていません';$('rs').textContent='右上の「開く」からDXFを選んでください'}})();
/* ---- 電波のない所でも開けるようにする ---- */
if('serviceWorker'in navigator&&isSecureContext){const sw=navigator.serviceWorker,t0=Date.now(),had=!!sw.controller;let rl=0;
  sw.register('sw.js',{updateViaCache:'none'}).then(g=>{
    // 待機中の新しい版は、開いた直後だけ切り替える。作業中に見つかった分は次に開いたとき
    if(g.waiting&&had)g.waiting.postMessage('skip');
    g.addEventListener('updatefound',()=>{const w=g.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&had&&Date.now()-t0<8000&&!cur.length&&!hist.length)w.postMessage('skip');if(w.state==='activated'&&!had)setTimeout(()=>toast('保存しました。次からは電波がなくても開けます',4500),900)})})}).catch(e=>console.warn(e));
  sw.addEventListener('controllerchange',()=>{if(!had||rl)return;if(cur.length||hist.length)return;rl=1;try{sessionStorage.setItem('dxfm.up','1')}catch(e){}if(doc)save(true);setTimeout(()=>location.reload(),150)});
  try{if(sessionStorage.getItem('dxfm.up')){sessionStorage.removeItem('dxfm.up');setTimeout(()=>toast('新しい版に更新しました'),1200)}}catch(e){}
  sw.ready.then(g=>setTimeout(()=>g.active?.postMessage('ocr'),3000)).catch(()=>{}); // 画像のPDF用の部品も、落ち着いてから端末に保存
  navigator.storage?.persist?.().catch(()=>{})}
window.__t={get doc(){return doc},get hi(){return hi},get wl(){return wl},get D(){return D},get ms(){return ms},get V(){return V},sx,sy,wx,wy,val,fit,draw,snap,take,set(v){V=v;draw()}};
}
