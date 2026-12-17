// 画像のPDFから、寸法線と寸法の数字を拾う（別スレッドで動く）。文字の読み取りは Tesseract（Apache-2.0）
let api=null,M=null;
async function boot(){if(api)return;importScripts('ocrcore.js');const r=await fetch('ocrdata.json');if(!r.ok)throw Error('ocrdata');const z=atob((await r.json())[0]),u=new Uint8Array(z.length);for(let i=0;i<z.length;i++)u[i]=z.charCodeAt(i);
  const d=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  M=await TesseractCore({print(){},printErr(){}});M.FS.writeFile('eng.traineddata',d);const a=new M.TessBaseAPI();if(a.Init(null,'eng',1)!==0)throw Error('init');
  a.SetVariable('tessedit_char_whitelist','0123456789,.');a.SetVariable('user_defined_dpi','300');a.SetPageSegMode(7);api=a}
// 紙の地色を64px角ごとに調べて白黒に分ける
function bin(g,w,h){const b=new Uint8Array(w*h),T=64,H=new Uint32Array(256);for(let y0=0;y0<h;y0+=T)for(let x0=0;x0<w;x0+=T){H.fill(0);const y1=Math.min(h,y0+T),x1=Math.min(w,x0+T);let n=0;for(let y=y0;y<y1;y++)for(let i=y*w+x0,e=y*w+x1;i<e;i++){H[g[i]]++;n++}
    let c=0,v=255;for(;v>0;v--){c+=H[v];if(c>n*.3)break}const t=v-Math.max(38,v*.24);if(v<70)continue;for(let y=y0;y<y1;y++)for(let i=y*w+x0,e=y*w+x1;i<e;i++)if(g[i]<t)b[i]=1}return b}
const flip=(b,w,h)=>{const o=new Uint8Array(w*h);for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32)for(let j=y,je=Math.min(h,y+32);j<je;j++)for(let i=x,ie=Math.min(w,x+32);i<ie;i++)o[i*h+j]=b[j*w+i];return o};
const find=(P,i)=>{while(P[i]!==i){P[i]=P[P[i]];i=P[i]}return i};
// 横の線：長い黒の連なりを行から行へつなぐ（少しの傾きは許す）。見つけた画素は m に印を付ける
function hlines(b,w,h,mm,m){const mr=Math.round(2.4*mm),R=[],P=[];let pv=[],cu=[];
  for(let y=0;y<h;y++){cu=[];let x=0,o=y*w;while(x<w){if(!b[o+x]){x++;continue}let s=x,gap=0,l=x;while(x<w&&gap<=1){if(b[o+x]){gap=0;l=x}else gap++;x++}if(l-s+1>=mr){const id=R.length;R.push([y,s,l]);P.push(id);cu.push(id);for(const q of pv)if(R[q][1]<=l+3&&R[q][2]>=s-3){const a=find(P,q),c=find(P,id);if(a!==c)P[c]=a}}}pv=cu}
  const G=new Map;R.forEach((r,i)=>{const k=find(P,i);let g=G.get(k);if(!g)G.set(k,g={x0:1e9,x1:-1,n:0,r:[]});g.x0=Math.min(g.x0,r[1]);g.x1=Math.max(g.x1,r[2]);g.n+=r[2]-r[1]+1;g.r.push(r)});
  const L=[];for(const g of G.values()){const len=g.x1-g.x0+1;if(len<3.5*mm||g.n/len>1.3*mm)continue;const e=Math.max(6,len*.04),q=(a,c)=>{let s=0,n=0;for(const[y,u,v]of g.r){const k=Math.min(v,c)-Math.max(u,a)+1;if(k>0){s+=y*k;n+=k}}return n?s/n:g.r[0][0]};
    const ya=q(g.x0,g.x0+e),yb=q(g.x1-e,g.x1);if(Math.abs(yb-ya)>len*.035)continue;L.push([g.x0,ya,g.x1,yb]);for(const[y,u,v]of g.r)for(let j=Math.max(0,y-1);j<=Math.min(h-1,y+1);j++)for(let i=u;i<=v;i++)m[j*w+i]=1}
  return L}
// 寸法線の上にある短い刻み・斜線・黒丸（線の両側に墨があるもの）の位置
function ticks(b,w,h,L,mm){const O=[],a=Math.max(2,Math.round(.35*mm)),z=Math.round(.8*mm),G=Math.max(2,Math.round(.25*mm));for(const[x0,y0,x1,y1]of L){if(x1-x0<6*mm)continue;const s=Math.max(0,Math.round(x0-mm)),e=Math.min(w-1,Math.round(x1+mm));let c=null,n=0;
    const end=()=>{if(c&&c.e-c.s<=2.4*mm&&c.u&&c.d&&Math.max(c.u,c.d)<=4*Math.min(c.u,c.d)&&n<80){n++;const x=c.m/c.w,y=y0+(y1-y0)*(x-x0)/(x1-x0);O.push([x,y-mm,x,y+mm])}c=null};
    for(let x=s;x<=e;x++){const y=Math.round(y0+(y1-y0)*(x-x0)/(x1-x0));if(y-z<0||y+z>=h)continue;let u=0,d=0;for(let k=a;k<=z;k++){u+=b[(y-k)*w+x];d+=b[(y+k)*w+x]}if(u+d){if(!c)c={s:x,e:x,u:0,d:0,m:0,w:0};c.e=x;c.u+=u;c.d+=d;c.m+=x*(u+d);c.w+=u+d}else if(c&&x-c.e>G)end()}end()}return O}
// つながった黒のかたまりの枠
function blobs(b,w,h){const B=[],P=[];let pv=[];for(let y=0;y<h;y++){const cu=[],o=y*w;let x=0,k=0;while(x<w){if(!b[o+x]){x++;continue}const s=x;while(x<w&&b[o+x])x++;const id=B.length;B.push([s,y,x-1,y,x-s]);P.push(id);cu.push([s,x-1,id]);while(k<pv.length&&pv[k][1]<s-1)k++;for(let j=k;j<pv.length&&pv[j][0]<=x;j++){const a=find(P,pv[j][2]),c=find(P,id);if(a!==c)P[c]=a}}pv=cu}
  const O=new Map;B.forEach((r,i)=>{const k=find(P,i),g=O.get(k);if(!g)O.set(k,[...r]);else{if(r[0]<g[0])g[0]=r[0];if(r[1]<g[1])g[1]=r[1];if(r[2]>g[2])g[2]=r[2];if(r[3]>g[3])g[3]=r[3];g[4]+=r[4]}});return[...O.values()]}
// 並んだ文字を1つの数字の列にまとめ、すぐ脇に平行な線があるものだけ残す
function words(B,L,mm){const S=B.filter(c=>{const h=c[3]-c[1]+1,w=c[2]-c[0]+1;return h<1.3*mm&&w<1.1*mm&&c[4]>=3&&h>=2});const C=B.filter(c=>{const h=c[3]-c[1]+1,w=c[2]-c[0]+1;return h>=1.1*mm&&h<=7*mm&&w<=20*mm&&w<h*9&&c[4]>h*1.2}).sort((a,b)=>a[0]-b[0]),cell=8*mm,K=new Map,W=[];
  C.forEach((c,i)=>{const k=Math.floor((c[1]+c[3])/2/cell);for(const d of[k-1,k,k+1]){if(!K.has(d))K.set(d,[]);K.get(d).push(i)}});const used=new Uint8Array(C.length);
  C.forEach((c,i)=>{if(used[i])return;used[i]=1;const g=[...c],A=K.get(Math.floor((c[1]+c[3])/2/cell))||[];let n=1,H=c[3]-c[1]+1;
    for(let a=A.indexOf(i)+1;a<A.length;a++){const j=A[a],z=C[j];if(used[j])continue;const gp=z[0]-g[2];if(gp>H*2)break;if(gp>H*.95&&!S.some(q=>q[0]>g[2]&&q[2]<z[0]&&q[1]>g[1]+H*.55&&q[1]<g[3]+H*.2&&q[3]<g[3]+H*.5))continue;const h=z[3]-z[1]+1,ov=Math.min(g[3],z[3])-Math.max(g[1],z[1])+1;if(z[0]<g[0]||h<H*.68||h>H*1.45||ov<Math.min(H,h)*.72)continue;used[j]=1;n++;g[2]=Math.max(g[2],z[2]);g[1]=Math.min(g[1],z[1]);g[3]=Math.max(g[3],z[3])}
    const w=g[2]-g[0]+1,h=g[3]-g[1]+1;if(w<h*.85||w>h*9||n>9)return;const cx=(g[0]+g[2])/2;let d=1e9;for(const l of L){if(l[0]>cx+w||l[2]<cx-w)continue;const y=l[1]+(l[3]-l[1])*(cx-l[0])/(l[2]-l[0]||1),e=y<g[1]?g[1]-y:y>g[3]?y-g[3]:0;if(e<d)d=e}
    if(d<=h*1.6)W.push({b:g,h,d:d/h,n})});return W}
async function run({g,w,h,mm,max}){const t0=performance.now();postMessage({p:'線を探しています'});
  const b=bin(g,w,h),m=new Uint8Array(w*h),Hl=hlines(b,w,h,mm,m);let bt=flip(b,w,h);const mt=new Uint8Array(w*h),Vl=hlines(bt,h,w,mm,mt),Ht=ticks(b,w,h,Hl,mm),Vt=ticks(bt,h,w,Vl,mm);
  for(let i=0;i<w*h;i++)if(m[i])b[i]=0;for(let y=0;y<h;y++)for(let x=0,i=y*w;x<w;x++,i++)if(mt[x*h+y]){b[i]=0;m[i]=1}bt=null;
  const B=blobs(b,w,h),T=B.map(c=>[c[1],c[0],c[3],c[2],c[4]]);
  const Q=[...words(B,Hl,mm).map(q=>({...q,v:0})),...words(T,Vl,mm).map(q=>({...q,v:1}))].sort((a,c)=>a.d-c.d||c.n-a.n).slice(0,max||170);
  const L=[...Hl.map(l=>[l[0],l[1],l[2]+1,l[3]]),...Vl.map(l=>[l[1],l[0],l[3],l[2]+1]),...Ht,...Vt.map(l=>[l[1],l[0],l[3],l[2]])],t1=performance.now();
  if(!Q.length)return{L,T:[],ms:[t1-t0]};
  // 数字の高さを40pxにそろえて縦に並べる。縦書きの寸法は起こす
  const Z=40,pad=14,CW=Math.max(...Q.map(q=>Math.ceil((q.b[2]-q.b[0]+1)/q.h*Z)))+pad*2,RH=Z+pad*2,IW=CW,IH=RH*Q.length,I=new Uint8Array(IW*IH).fill(255);
  Q.forEach((q,i)=>{const s=q.h/Z,[x0,y0,x1]=q.b,W=Math.min(CW,Math.ceil((x1-x0+1)/s)+pad*2);for(let y=0;y<RH;y++)for(let x=0;x<W;x++){const u=x0+(x-pad)*s,v=y0+(y-pad)*s;let a=0,n=0;const k=Math.max(1,Math.round(s));for(let j=0;j<k;j++)for(let e=0;e<k;e++){const U=Math.round(u+e*s/k),V=Math.round(v+j*s/k);let X=U,Y=V;if(q.v){X=V;Y=x0+x1-U}if(X<0||Y<0||X>=w||Y>=h){a+=255;n++;continue}const o=Y*w+X;a+=m[o]?255:g[o];n++}I[(i*RH+y)*IW+x]=a/n}});
  postMessage({p:'寸法の数字を読んでいます'});await boot();
  const R=[];Q.forEach((q,i)=>{const W=Math.min(CW,Math.ceil((q.b[2]-q.b[0]+1)/q.h*Z)+pad*2),hd=new TextEncoder().encode(`P5\n${W} ${RH}\n255\n`),f=new Uint8Array(hd.length+W*RH);f.set(hd);for(let y=0;y<RH;y++)f.set(I.subarray((i*RH+y)*IW,(i*RH+y)*IW+W),hd.length+y*W);
    M.FS.writeFile('/input',f);api.SetImageFile(1,0);const s=(api.GetUTF8Text()||'').trim().replace(/\s+/g,''),c=api.MeanTextConf();if(i%20===19)postMessage({p:`寸法の数字を読んでいます ${Math.round((i+1)/Q.length*100)}%`});if(!/^[\d,.]{2,8}$/.test(s)||c<55)return;
    const[a,e,z,k]=q.b,x=q.v?(e+k)/2:(a+z)/2,y=q.v?(a+z)/2:(e+k)/2;R.push({s:s.replace(/^[.,]+|[.,]+$/g,''),c,x,y,h:q.h,w:z-a+1,v:q.v})});
  return{L,T:R,ms:[t1-t0,performance.now()-t1],q:Q.length}}
// 傾き：黒い点を各角度で水平・垂直に寄せ、最もまとまる角度を探す（±12度）
function tilt({g,w,h,mm}){const b=bin(g,w,h);let n=0;for(let i=0;i<b.length;i++)n+=b[i];const st=Math.max(1,Math.floor(n/160000)),X=[],Y=[];let k=0;for(let y=0;y<h;y++)for(let x=0,i=y*w;x<w;x++,i++)if(b[i]&&k++%st===0){X.push(x-w/2);Y.push(y-h/2)}
  if(X.length<400)return{a:0,sure:false};const R=Math.ceil(Math.hypot(w,h)/2)+2,H=new Uint32Array(2*R+1),m=X.length;
  const sc=a=>{const c=Math.cos(a),s=Math.sin(a);let t=0;for(const q of[0,1]){H.fill(0);for(let i=0;i<m;i++)H[((q?X[i]*c+Y[i]*s:Y[i]*c-X[i]*s)+R)|0]++;for(let i=0;i<H.length;i++)t+=H[i]*H[i]}return t};
  const D=Math.PI/180,S=[];let a=0,v=0;for(let i=-60;i<=60;i++){const s=sc(i*.2*D);S.push(s);if(s>v){v=s;a=i*.2}}for(const z of[.05,.01]){const c=a;for(let i=-5;i<=5;i++){const s=sc((c+i*z)*D);if(s>v){v=s;a=c+i*z}}}
  const md=[...S].sort((p,q)=>p-q)[60],z=Math.max(sc(0),sc(.08*D),sc(-.08*D));return{a:a*D,sure:Math.abs(a)>=.4&&Math.abs(a)<11.5&&v>md*1.35&&(z-md)<(v-md)*.5,v:v/md,z:z/md}}
onmessage=async e=>{try{postMessage({r:e.data.job==='tilt'?tilt(e.data):await run(e.data)})}catch(x){postMessage({e:String(x&&x.message||x)})}};
