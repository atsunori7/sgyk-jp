// CADから書き出したPDFを読み、線の座標を取り出す。表示は pdf.js（Apache-2.0）に任せる
const PDFX=(()=>{
const K=25.4/72;let lib=null;
function need(){return lib||(lib=new Promise((ok,ng)=>{const s=document.createElement('script');s.src='pdflib.js';s.onload=()=>{const L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc='pdfworker.js';ok(L)};s.onerror=()=>{lib=null;ng(Error('NET'))};document.head.append(s)}))}
let cm=null;class CMaps{constructor(){}async fetch({name}){cm=cm||fetch('cmaps.json').then(r=>r.json()).then(a=>a[0]);const b=atob((await cm)[name]||'');if(!b)throw Error('cmap '+name);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return{cMapData:u,compressionType:1}}}
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const box=p=>{let a=1/0,b=1/0,c=-1/0,d=-1/0;for(let i=0;i<p.length;i+=2){if(p[i]<a)a=p[i];if(p[i]>c)c=p[i];if(p[i+1]<b)b=p[i+1];if(p[i+1]>d)d=p[i+1]}return[a,b,c,d]};
const inR=(p,x,y)=>{let c=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c^=1;return c};
// 切り抜きの内側か（端の線も含める）
function inClip(c,x,y,e=.02){for(;c;c=c.up){const b=c.b;if(x<b[0]-e||x>b[2]+e||y<b[1]-e||y>b[3]+e)return false;if(!c.rect){let n=0;for(const p of c.p)n^=inR(p,x,y);if(!n&&!c.p.some(p=>onEdge(p,x,y,e)))return false}}return true}
function onEdge(p,x,y,e){for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length,dx=p[j]-p[i],dy=p[j+1]-p[i+1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((x-p[i])*dx+(y-p[i+1])*dy)/q)):0;if(Math.hypot(x-p[i]-t*dx,y-p[i+1]-t*dy)<=e)return true}return false}
const isRect=p=>{if(p.length!==8&&!(p.length===10&&p[0]===p[8]&&p[1]===p[9]))return false;const b=box(p);for(let i=0;i<8;i+=2)if(Math.min(Math.abs(p[i]-b[0]),Math.abs(p[i]-b[2]))>1e-3||Math.min(Math.abs(p[i+1]-b[1]),Math.abs(p[i+1]-b[3]))>1e-3)return false;return true};
function circ(p){ // 点列が1つの円・円弧に乗るなら中心を返す
  const n=p.length/2;if(n<9)return null;const A=[p[0],p[1]],B=[p[2*(n/3|0)],p[2*(n/3|0)+1]],C=[p[2*(2*n/3|0)],p[2*(2*n/3|0)+1]],d=2*(A[0]*(B[1]-C[1])+B[0]*(C[1]-A[1])+C[0]*(A[1]-B[1]));if(Math.abs(d)<1e-6)return null;
  const q=v=>v[0]*v[0]+v[1]*v[1],x=(q(A)*(B[1]-C[1])+q(B)*(C[1]-A[1])+q(C)*(A[1]-B[1]))/d,y=(q(A)*(C[0]-B[0])+q(B)*(A[0]-C[0])+q(C)*(B[0]-A[0]))/d,r=Math.hypot(A[0]-x,A[1]-y);if(r>3000)return null;
  for(let i=0;i<n;i++)if(Math.abs(Math.hypot(p[2*i]-x,p[2*i+1]-y)-r)>r*.004+.004)return null;return[x,y]}

// できあがったPDFを開いて1ページ目を描く（確認の絵。開けなければ失敗とわかる）
async function peek(bytes,w){const L=await need(),d=await L.getDocument({data:bytes.slice(0),isEvalSupported:false,CMapReaderFactory:CMaps,useWorkerFetch:false,verbosity:0}).promise,p=await d.getPage(1),v=p.getViewport({scale:1}),vp=p.getViewport({scale:w/Math.max(v.width,v.height)}),c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);await p.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:vp}).promise;d.destroy();return c}
async function open(bytes){const L=await need();let doc;try{doc=await L.getDocument({data:new Uint8Array(bytes.slice(0)),isEvalSupported:false,CMapReaderFactory:CMaps,useWorkerFetch:false,verbosity:0}).promise}catch(e){throw Error(e.name==='PasswordException'?'PASS':'BADPDF')}
  return{n:doc.numPages,page:(n,rot)=>read(L,doc,n,rot||0),close:()=>doc.destroy()}}

async function read(L,doc,no,rot){
  const O=L.OPS,pg=await doc.getPage(no),U=K*(pg.userUnit||1),vp=pg.getViewport({scale:1}),oc=await doc.getOptionalContentConfig();
  // 傾き補正：紙の中心で回し、はみ出さないよう紙を広げる（rot は左回りが正、ラジアン）
  const geo=a=>{const c=Math.cos(a),n=-Math.sin(a),w=vp.width,h=vp.height,w2=w*Math.abs(c)+h*Math.abs(n),h2=w*Math.abs(n)+h*Math.abs(c);return{rot:a,w:w2,h:h2,R:[c,n,-n,c,w2/2-c*w/2+n*h/2,h2/2-n*w/2-c*h/2]}},G0=geo(rot);
  const M0=mul([U,0,0,-U,0,0],mul(G0.R,vp.transform)),W=G0.w*U,H=G0.h*U;
  const ol=await pg.getOperatorList({annotationMode:0}),F=ol.fnArray,A=ol.argsArray;
  const layers=[{name:'（レイヤなし）',on:true,n:0,id:null}],li=new Map,gs=oc.getGroups()||{};for(const id in gs){li.set(id,layers.length);layers.push({name:gs[id].name||id,on:oc.isVisible({type:'OCG',id}),n:0,id})}
  const D={L:[],F:[],T:[],pdf:true,layers,unit:1,unitKnown:true,box:[0,-H,W,0],skipped:{},w:W,h:H,pw:vp.width*U,ph:vp.height*U,rot,img:0};
  let m=M0,st=[],col='#000',fil='#000',clip=null,cur=[],pend=0,lay=[0],pts=0,tm=0;
  const ap=(x,y,o)=>o.push(m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]);
  const pushClip=(subs)=>{const P=subs.map(s=>s.p).filter(p=>p.length>=6);const b=P.length?box(P.flat()):[0,0,0,0];clip={up:clip,p:P,b,rect:P.length===1&&isRect(P[0])}};
  const cover=(b)=>{let c=clip;const keep=[];for(;c;c=c.up){const q=c.b;if(b[2]<q[0]||b[0]>q[2]||b[3]<q[1]||b[1]>q[3])return undefined;if(!(c.rect&&b[0]>=q[0]-.01&&b[1]>=q[1]-.01&&b[2]<=q[2]+.01&&b[3]<=q[3]+.01))keep.push(c)}
    let r=null;for(const k of keep.reverse())r={up:r,p:k.p,b:k.b,rect:k.rect};return r};
  const emit=(stroke,fill)=>{const l=lay[lay.length-1];
    if(stroke)for(const s of cur){let p=s.p,k=s.k,c=s.c;if(p.length<4)continue;const n=p.length;if(!c&&n>=8&&Math.hypot(p[0]-p[n-2],p[1]-p[n-1])<1e-4)c=true;if(c&&n>4&&Math.hypot(p[0]-p[n-2],p[1]-p[n-1])<1e-4){p=p.slice(0,-2);k=k.slice(0,-1)}
      const b=box(p);if(b[2]-b[0]<1e-5&&b[3]-b[1]<1e-5)continue;const cl=cover(b);if(cl===undefined)continue;pts+=p.length;layers[l].n++;const ce=s.crv?circ(p):null;D.L.push({p,c,k:k.every(Boolean)?null:k,l,col,d:0,b,cen:ce,crv:s.crv===s.ops,clip:cl})}
    if(fill){const P=cur.map(s=>s.p).filter(p=>p.length>=6);if(P.length&&P.length<200){const b=box(P.flat());const cl=cover(b);if(cl!==undefined&&(b[2]-b[0])*(b[3]-b[1])<W*H*.98){layers[l].n++;D.F.push({p:P,l,col:fil,b,solid:1,d:0,clip:cl})}}}
  };
  const done=()=>{if(pend){pushClip(cur);pend=0}cur=[]};
  const save=()=>st.push([m,col,fil,clip]),rest=()=>{const s=st.pop();if(s)[m,col,fil,clip]=s};
  let sub=null,cx=0,cy=0,sx=0,sy=0;
  for(let i=0;i<F.length;i++){const a=A[i];if(pts>4e6)break;if((i&4095)===4095&&performance.now()-tm>40){await new Promise(r=>setTimeout(r));tm=performance.now()}
    switch(F[i]){
    case O.save:save();break;case O.restore:rest();break;case O.transform:m=mul(m,a);break;
    case O.paintFormXObjectBegin:save();if(a[0])m=mul(m,a[0]);if(a[1]){const[x0,y0,x1,y1]=a[1],p=[];ap(x0,y0,p);ap(x1,y0,p);ap(x1,y1,p);ap(x0,y1,p);pushClip([{p}])}break;
    case O.paintFormXObjectEnd:rest();break;
    case O.beginGroup:save();if(a[0]?.matrix)m=mul(m,a[0].matrix);if(a[0]?.bbox){const[x0,y0,x1,y1]=a[0].bbox,p=[];ap(x0,y0,p);ap(x1,y0,p);ap(x1,y1,p);ap(x0,y1,p);pushClip([{p}])}break;
    case O.endGroup:rest();break;
    case O.setStrokeRGBColor:col=dark(a);break;case O.setFillRGBColor:fil=`rgb(${a[0]},${a[1]},${a[2]})`;break;
    case O.beginMarkedContentProps:{const g=a[0]==='OC'?a[1]:null,id=g?.type==='OCG'?g.id:g?.ids?.[0];lay.push(li.get(id)??lay[lay.length-1]);break}
    case O.beginMarkedContent:lay.push(lay[lay.length-1]);break;case O.endMarkedContent:if(lay.length>1)lay.pop();break;
    case O.constructPath:{const ops=a[0],v=a[1];let j=0;
      const line=(x,y)=>{if(!sub)return;ap(x,y,sub.p);sub.k.push(1);sub.ops++;cx=x;cy=y};
      const curve=(x1,y1,x2,y2,x3,y3)=>{if(!sub)return;const n=20;for(let q=1;q<=n;q++){const t=q/n,s=1-t,a=s*s*s,b=3*s*s*t,c=3*s*t*t,d=t*t*t;ap(a*cx+b*x1+c*x2+d*x3,a*cy+b*y1+c*y2+d*y3,sub.p);sub.k.push(q===n?1:0)}sub.crv++;sub.ops++;cx=x3;cy=y3};
      const start=(x,y)=>{sub={p:[],k:[1],c:false,crv:0,ops:0};cur.push(sub);ap(x,y,sub.p);cx=sx=x;cy=sy=y};
      for(const o of ops){
        if(o===O.moveTo){start(v[j],v[j+1]);j+=2}else if(o===O.lineTo){if(!sub)start(cx,cy);line(v[j],v[j+1]);j+=2}
        else if(o===O.curveTo){if(!sub)start(cx,cy);curve(v[j],v[j+1],v[j+2],v[j+3],v[j+4],v[j+5]);j+=6}
        else if(o===O.curveTo2){if(!sub)start(cx,cy);curve(cx,cy,v[j],v[j+1],v[j+2],v[j+3]);j+=4}
        else if(o===O.curveTo3){if(!sub)start(cx,cy);curve(v[j],v[j+1],v[j+2],v[j+3],v[j+2],v[j+3]);j+=4}
        else if(o===O.rectangle){const x=v[j],y=v[j+1],w=v[j+2],h=v[j+3];j+=4;start(x,y);if(w&&h){line(x+w,y);line(x+w,y+h);line(x,y+h);sub.c=true}else line(x+w,y+h);sub=null;cx=x;cy=y}
        else if(o===O.closePath){if(sub)sub.c=sub.p.length>4;cx=sx;cy=sy;sub=null}}
      break}
    case O.closeStroke:if(cur.length)cur[cur.length-1].c=true;
    case O.stroke:emit(1,0);done();sub=null;break;
    case O.fill:case O.eoFill:emit(0,1);done();sub=null;break;
    case O.closeFillStroke:case O.closeEOFillStroke:if(cur.length)cur[cur.length-1].c=true;
    case O.fillStroke:case O.eoFillStroke:emit(1,1);done();sub=null;break;
    case O.clip:case O.eoClip:pend=1;break;case O.endPath:done();sub=null;break;
    case O.paintImageXObject:case O.paintInlineImageXObject:case O.paintImageMaskXObject:case O.paintImageXObjectRepeat:case O.paintJpegXObject:{const s=Math.abs(m[0]*m[3]-m[1]*m[2]);D.img=Math.min(1,D.img+s/(W*H))}
    }}
  D.L=dashes(D.L);
  const tc=await pg.getTextContent();
  for(const t of tc.items){const s=(t.str||'').trim();if(!s)continue;const q=mul(M0,t.transform),r=Math.atan2(q[1],q[0]),w=t.width*U,h=Math.hypot(q[2],q[3]);D.T.push({x:q[4],y:q[5],h,r,s:[s],w,cx:q[4]+Math.cos(r)*w/2-Math.sin(r)*h*.36,cy:q[5]+Math.sin(r)*w/2+Math.cos(r)*h*.36})}
  D.layers.forEach((l,i)=>{if(!i&&li.size&&!l.n)l.hide=1;if(i&&!l.n)l.hide=0});
  const fs=Math.min(4,2800/Math.max(G0.w,G0.h));
  // S倍・ずらし(ox,oy)で描く。傾き補正は、描いた結果をまるごと回して行う
  const run=(cv,S,ox,oy,hid,G=G0)=>{for(const[id,i]of li)oc.setVisibility(id,!hid.has(i));const x=cv.getContext('2d',{alpha:false});x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);const o={canvasContext:x,viewport:pg.getViewport({scale:S,offsetX:ox,offsetY:oy}),optionalContentConfigPromise:Promise.resolve(oc)};
    if(G.rot){const c=Math.cos(G.rot),n=-Math.sin(G.rot),X=S*vp.width/2+ox,Y=S*vp.height/2+oy;o.transform=[c,n,-n,c,S*G.w/2+ox-c*X+n*Y,S*G.h/2+oy-n*X-c*Y]}return pg.render(o)};
  D.mat=M0;D.crop=pg.view;D.notes=async()=>(await pg.getAnnotations()).some(a=>a.subtype!=='Link'&&a.subtype!=='Popup'&&!a.hidden);
  let task=null;
  D.full=async hid=>{const c=document.createElement('canvas');c.width=Math.round(G0.w*fs);c.height=Math.round(G0.h*fs);await run(c,fs,0,0,hid).promise;return c};
  // 今見えている範囲だけを画面の解像度で描く
  D.part=async(V,w,h,R,hid,keep)=>{if(task&&!keep){task.cancel();task=null}const c=document.createElement('canvas');c.width=Math.round(w*R);c.height=Math.round(h*R);const t=run(c,U*V.k*R,-V.x*V.k*R,V.y*V.k*R,hid);if(!keep)task=t;try{await t.promise;return c}catch(e){if(e.name==='RenderingCancelledException')return null;throw e}finally{if(task===t)task=null}};
  // 画像のPDF：紙面を約250dpiの白黒濃淡にして、別スレッドで寸法線と数字を読み取り、縮尺を割り出す
  const gray=async(px,G)=>{const c=document.createElement('canvas'),w=c.width=Math.round(G.w*U*px),h=c.height=Math.round(G.h*U*px);await run(c,U*px,0,0,new Set,G).promise;
    const g=new Uint8Array(w*h),x=c.getContext('2d');for(let y=0;y<h;y+=256){const k=Math.min(256,h-y),d=x.getImageData(0,y,w,k).data;for(let i=0,o=y*w,n=w*k;i<n;i++)g[o+i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;await new Promise(r=>setTimeout(r))}c.width=c.height=0;return{g,w,h,mm:px}};
  const work=(m,tell,sig,ms)=>new Promise((ok,ng)=>{const k=new Worker('ocr.js'),end=f=>v=>{clearTimeout(t);k.terminate();f(v)},t=setTimeout(()=>end(ng)(Error('time')),ms);if(sig)sig.stop=()=>end(ng)(Error('stop'));k.onerror=e=>end(ng)(Error(e.message||'worker'));k.onmessage=e=>{const d=e.data;if(d.p)tell?.(d.p);else if(d.e)end(ng)(Error(d.e));else end(ok)(d.r)};k.postMessage(m,[m.g.buffer])});
  // 図面の傾き。水平・垂直の線がそろう角度を探す。{a:補正に必要な回転, sure:はっきりしているか}
  D.tilt=async sig=>{if(D.L.length>=20)return vtilt(D.L);const m=await gray(Math.min(4,Math.sqrt(4e6/(W*H))),G0);m.job='tilt';return work(m,null,sig,20000)};
  D.ocr=async(tell,sig,ex)=>{const V0=D.L.length>=20,GE=geo(rot+(V0?0:ex||0)),px=Math.min(10,Math.sqrt(15e6/(GE.w*GE.h*U*U))),R=await work(await gray(px,GE),tell,sig,90000);
    const q=R.L.map(l=>({p:[l[0]/px,-l[1]/px,l[2]/px,-l[3]/px],c:false})),V=V0?D.L:q;
    // 紙の傾き（長い線の向き）を数字の向きにもあてる
    const a=R.L.map(l=>{const dx=l[2]-l[0],dy=l[3]-l[1],n=Math.hypot(dx,dy);return Math.abs(dx)>Math.abs(dy)?[-dy/n,n]:[dx/n,n]}).sort((p,q)=>p[0]-q[0]);let t=0,z=a.reduce((s,v)=>s+v[1],0)/2,sk=0;for(const v of a){t+=v[1];if(t>=z){sk=v[0];break}}
    const T=R.T.map(t=>({s:[t.s],w:t.w/px,h:t.h/px*1.35,r:(t.v?Math.PI/2:0)+sk,cx:t.x/px,cy:-t.y/px,x:0,y:0})),G=guess({L:V,T,w:W,h:H,pdf:true});
    const ok=G.sure&&G.n>=3&&(G.n>=4||G.std)&&G.n>=G.of*.2;return{...G,lv:ok?2:0,sure:ok,ocr:true,read:T.length,lines:q.length,ms:R.ms,cand:R.q,sk}};
  D.guess=guess(D);return D}
// 破線・一点鎖線が1本ずつに分かれているとき、続きの短線を1本の線に戻す（途中の切れ目に吸着しないように）
function dashes(L){const o=[];for(let i=0;i<L.length;){const a=L[i];let j=i;
    if(a.p.length===4&&!a.crv){const dx=a.p[2]-a.p[0],dy=a.p[3]-a.p[1],n=Math.hypot(dx,dy),ux=dx/n,uy=dy/n,off=(x,y)=>Math.abs((x-a.p[0])*uy-(y-a.p[1])*ux);let ex=a.p[2],ey=a.p[3];
      if(n<15)while(j+1<L.length){const b=L[j+1];if(b.p.length!==4||b.col!==a.col||b.l!==a.l)break;const g=(b.p[0]-ex)*ux+(b.p[1]-ey)*uy,q=(b.p[2]-b.p[0])*ux+(b.p[3]-b.p[1])*uy;if(g<.03||g>5||q<=0||q>15||off(b.p[0],b.p[1])>.03||off(b.p[2],b.p[3])>.03)break;ex=b.p[2];ey=b.p[3];j++}
      if(j-i>=3){const p=[a.p[0],a.p[1],ex,ey];o.push({...a,p,b:box(p)});i=j+1;continue}}
    for(;i<=j;i++)o.push(L[i])}
  return o}
// 線のデータから傾きを求める：長さの重みで、最も多い向き（90度ごと）を探す
function vtilt(L){const B=new Float64Array(9000);let T=0;for(const l of L){if(l.crv)continue;const p=l.p,n=p.length,e=l.c?n:n-2;if(n>60)continue;for(let i=0;i<e;i+=2){const j=(i+2)%n,x=p[j]-p[i],y=p[j+1]-p[i+1],d=Math.hypot(x,y);if(d<2)continue;let a=Math.atan2(y,x)*180/Math.PI;a-=Math.round(a/90)*90;B[Math.min(8999,Math.floor((a+45)*100))]+=d;T+=d}}
  const sum=(c,r)=>{let s=0;for(let i=Math.max(0,c-r);i<=Math.min(8999,c+r);i++)s+=B[i];return s};let b=0,m=0;for(let c=3000;c<=6000;c++){const s=sum(c,4);if(s>m){m=s;b=c}}let w=0,q=0;for(let i=b-4;i<=b+4;i++){w+=B[i]*((i+.5)/100-45);q+=B[i]}const a=q?w/q:0;
  return{a:-a*Math.PI/180,sure:Math.abs(a)>=.4&&m>T*.35&&sum(4500,10)<m*.25}}
function dark(a){const l=(.3*a[0]+.59*a[1]+.11*a[2])/255,f=l>.72?.62/l:1;return`rgb(${[...a].slice(0,3).map(x=>Math.round(x*f))})`}

/* 縮尺の判定：寸法値（数字）と、その文字に沿う線・両脇の引出線の間隔を比べて多数決 */
const STD=[1,2,3,5,10,15,20,25,30,40,50,60,75,100,120,125,150,200,250,300,400,500,600,750,1000,1200,1500,2000,2500,3000,5000];
const nk=s=>s.normalize('NFKC').replace(/[，、]/g,',');
// 1文字ずつ、または桁区切りで分かれた数字を1つの寸法値につなぐ
function nums(T){const P=[],O=[];for(const t of T){const s=nk(t.s[0]).replace(/\s/g,'');if(/^[(（]?[WHDLＬ@=φ]{0,2}[\d,.]+(mm)?[)）]?$/i.test(s))P.push({...t,q:s,c:Math.cos(t.r),n:Math.sin(t.r)})}
  if(P.length<4000)for(const t of P){if(t.u)continue;t.u=1;let q=t.q,x0=-t.w/2,x1=t.w/2,go=1;while(go){go=0;for(const z of P){if(z.u||Math.abs(z.h-t.h)>t.h*.2||Math.abs(Math.sin(z.r-t.r))>.02||Math.cos(z.r-t.r)<0)continue;const dx=z.cx-t.cx,dy=z.cy-t.cy,a=dx*t.c+dy*t.n,b=-dx*t.n+dy*t.c;if(Math.abs(b)>t.h*.25)continue;const l=a-z.w/2,e=a+z.w/2;if(l>=x1-t.h*.3&&l<=x1+t.h*.45){q+=z.q;x1=e}else if(e<=x0+t.h*.3&&e>=x0-t.h*.45){q=z.q+q;x0=l}else continue;z.u=1;go=1}}
      const m=(x0+x1)/2;O.push({...t,q,cx:t.cx+m*t.c,cy:t.cy+m*t.n})}
  return O.map(t=>{const v=/^[(（]?[WHDL@=φ]{0,2}(\d{1,3}(?:,\d{3})+|\d{2,6})(\.\d+)?(?:mm)?[)）]?$/i.exec(t.q);return v?{...t,v:+(v[1].replace(/,/g,'')+(v[2]||''))}:null}).filter(t=>t&&t.v>=50&&t.v<=300000).slice(0,400)}
// 図面の縮尺表記。「1/50(A1)　1/100(A3)」は、このPDFの用紙に合う方を使う。勾配の 1/100 などは除く
function note(D){const P=D.pdf?paper(D.pw||D.w,D.ph||D.h).slice(0,2):'',side=n=>ISO.find(q=>q[0]===n)?.[1],W=new Map;let hit=0;
  for(const t of D.T){const s=nk(t.s[0]);if(/勾配|スロープ|水平|以上|以下|i\s*=/.test(s))continue;
    const sc=[...s.matchAll(/(?:^|[^\d\/.])1\s*[\/:]\s*(\d{1,4})(?![\d\/.])/g)].map(m=>+m[1]).filter(v=>v>1&&STD.includes(v));if(!sc.length)continue;
    const pp=[...s.matchAll(/[AB][0-4](?!\d)/g)].map(m=>m[0]);
    if(pp.length===sc.length&&P&&side(P)){const i=pp.indexOf(P);if(i>=0)hit=hit||sc[i];else if(side(pp[0]))hit=hit||+(sc[0]*side(pp[0])/side(P)).toFixed(2);continue}
    const w=/縮尺|S\s*[=:]|scale/i.test(s)?3:1;W.set(sc[0],(W.get(sc[0])||0)+w)}
  if(hit){const z=STD.find(x=>Math.abs(x/hit-1)<.01);return z||hit}
  return[...W].sort((a,b)=>b[1]-a[1])[0]?.[0]||0}
function guess(D){
  const N=nums(D.T),wr=note(D);
  const S=[];for(const l of D.L){if(l.crv)continue;const p=l.p,n=p.length,e=l.c?n:n-2;if(n>40)continue;for(let i=0;i<e;i+=2){const j=(i+2)%n,dx=p[j]-p[i],dy=p[j+1]-p[i+1],L=Math.hypot(dx,dy);if(L>.3)S.push([p[i],p[i+1],p[j],p[j+1],dx/L,dy/L])}if(S.length>60000)break}
  const votes=[];
  for(const t of N){const c=Math.cos(t.r),s=Math.sin(t.r),h=t.h||2,par=[],per=[];
    for(const q of S){const cr=Math.abs(q[4]*s-q[5]*c);if(cr>.02&&cr<.9998)continue;const a=(q[0]-t.cx)*c+(q[1]-t.cy)*s,b=(q[2]-t.cx)*c+(q[3]-t.cy)*s,e=-(q[0]-t.cx)*s+(q[1]-t.cy)*c,f=-(q[2]-t.cx)*s+(q[3]-t.cy)*c;
      if(cr<=.02){if(Math.abs(e)<h*2.2)par.push([Math.min(a,b),Math.max(a,b),e])}else if(Math.min(e,f)<h*2.2&&Math.max(e,f)>-h*2.2)per.push(a)}
    const R=[],ad=l=>{if(l>.5)R.push([t.v/l,l])};
    const ov=par.filter(p=>p[0]<=.5&&p[1]>=-.5);ov.forEach(p=>ad(p[1]-p[0]));
    const l=par.filter(p=>p[1]<0).sort((a,b)=>b[1]-a[1])[0],r=par.filter(p=>p[0]>0).sort((a,b)=>a[0]-b[0])[0];if(l&&r&&Math.abs(l[2]-r[2])<.1)ad(r[1]-l[0]);
    const uq=a=>{const o=[];for(const v of a)if(!o.length||Math.abs(v-o[o.length-1])>.05)o.push(v);return o};
    const A=uq(per.filter(v=>v<0).sort((a,b)=>b-a)).slice(0,3),B=uq(per.filter(v=>v>0).sort((a,b)=>a-b)).slice(0,3);for(const a of A)for(const b of B)ad(b-a);
    votes.push(R)}
  const all=votes.flatMap((v,i)=>v.filter(r=>r[0]>.8&&r[0]<6000).map(r=>[r[0],i,r[1]])).sort((a,b)=>a[0]-b[0]);
  const cl=[];for(let i=0;i<all.length;i++){const ids=new Set,rs=[],lg=[];for(let j=i;j<all.length&&all[j][0]<=all[i][0]*1.006;j++){ids.add(all[j][1]);rs.push(all[j][0]);if(all[j][2]>20)lg.push(all[j][0])}cl.push({n:ids.size,r:rs[rs.length>>1],lg})}
  cl.sort((a,b)=>b.n-a.n);const b=cl[0];if(!b)return{wr,n:0,of:N.length,r:wr,lv:wr?1:0};const s2=cl.find(c=>Math.abs(c.r/b.r-1)>.02);
  const sd=STD.find(x=>Math.abs(x/b.r-1)<.006),own=wr&&cl.find(c=>Math.abs(c.r/wr-1)<.006),sure=b.n>=3&&b.n>=1.6*(s2?.n||0)&&(sd||b.n>=6||b.n>=4&&b.n>=N.length*.6&&b.n>=2*(s2?.n||0));
  // 長い寸法（紙の上で20mm超）がそろってわずかにずれているなら、書き出し時の伸び縮みとして補正する
  const g=b.lg,q=f=>g[Math.min(g.length-1,Math.floor(g.length*f))];let fit=0;if(g.length>=5){const md=q(.5),sp=(q(.75)-q(.25))/md;if(sp<.0006)fit=md}
  let R0=sd||fit||b.r,adj=0;if(sd&&fit&&Math.abs(fit/sd-1)>.00025){R0=fit;adj=fit/sd-1}
  if(sure)return{wr,n:b.n,of:N.length,r:+R0.toFixed(4),std:!!sd,sure:true,adj,lv:2};
  // 一致が少ないときは、表記と合う寸法があれば確定、なければ表記か、いちばん合う一般的な縮尺で推定
  if(own&&own.n>=2&&own.n>=b.n*.6)return{wr,n:own.n,of:N.length,r:wr,std:true,sure:true,adj:0,lv:2};
  if(wr)return{wr,n:0,of:N.length,r:wr,adj:0,lv:1};
  const c=cl.find(c=>c.n>=2&&c.n>=b.n*.8&&STD.some(x=>x>=10&&Math.abs(x/c.r-1)<.006));
  return c?{wr,n:c.n,of:N.length,r:STD.find(x=>Math.abs(x/c.r-1)<.006),adj:0,lv:1}:{wr,n:0,of:N.length,r:0,adj:0,lv:0}}
// DXFは実寸が基本。寸法値が線の長さとそろって食い違うときだけ倍率を返す
function dxfScale(N){const D={L:N.L,T:N.T.filter(t=>t.s.length===1).map(t=>{const w=[...t.s[0]].reduce((a,c)=>a+(c.charCodeAt(0)<256?.62:1.1),0)*t.h,c=Math.cos(t.r),s=Math.sin(t.r),a=(.5-t.ax)*w,b=(t.ay-.5)*t.h;return{...t,w,cx:t.x+a*c-b*s,cy:t.y+a*s+b*c}})};
  const g=guess(D);if(!g.sure||g.n<5)return{...g,lv:0};const z=g.adj?STD.find(x=>Math.abs(x/g.r-1)<.006):g.r;return Math.abs(z/N.unit-1)>.02?{...g,r:z,adj:0}:{...g,lv:0,ok:1}}
const ISO=[['A0',1189,841],['A1',841,594],['A2',594,420],['A3',420,297],['A4',297,210],['B1',1030,728],['B2',728,515],['B3',515,364],['B4',364,257]];
const paper=(w,h)=>{const a=Math.max(w,h),b=Math.min(w,h),q=ISO.find(q=>Math.abs(q[1]-a)<4&&Math.abs(q[2]-b)<4);return q?q[0]+(w>h?'横':'縦'):`${Math.round(w)}×${Math.round(h)}mm`};
const isPdf=b=>new TextDecoder('latin1').decode(new Uint8Array(b.slice(0,1024))).includes('%PDF-');
// 寸法値に沿う線（寸法線）を、壁の認識から外すために集める
function dimSegs(D){const R=new Set,N=nums(D.T);if(!N.length)return R;D.L.forEach((l,li)=>{if(l.crv)return;const p=l.p,n=p.length,e=l.c?n:n-2;if(n>40)return;for(let i=0;i<e;i+=2){const j=(i+2)%n,dx=p[j]-p[i],dy=p[j+1]-p[i+1],L=Math.hypot(dx,dy);if(L<.5)continue;
    for(const t of N){const c=Math.cos(t.r),s=Math.sin(t.r);if(Math.abs(dx*s-dy*c)>L*.02)continue;const a=(p[i]-t.cx)*c+(p[i+1]-t.cy)*s,b=(p[j]-t.cx)*c+(p[j+1]-t.cy)*s,o=-(p[i]-t.cx)*s+(p[i+1]-t.cy)*c;if(Math.abs(o)<t.h*1.8&&Math.min(a,b)<t.w*.7&&Math.max(a,b)>-t.w*.7){R.add(li+':'+i);break}}}});return R}
return{open,peek,mul,dimSegs,dxfScale,inClip,paper,isPdf,STD}})();
