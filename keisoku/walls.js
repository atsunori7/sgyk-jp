// 壁の認識：平行な線の束（厚さが壁の範囲に入るもの）を探し、両面の中央に芯を引く
const WALLS=(()=>{
// 図面の線を向きごとにまとめ、同じ直線上の線分をつなぐ。長さは実寸mm（u=図面単位→mm）
function prep(D,vis,u,skip){
  const ox=(D.box[0]+D.box[2])/2,oy=(D.box[1]+D.box[3])/2,S=[];
  D.L.forEach((l,li)=>{if(l.d||l.crv||!vis(l))return;const p=l.p,n=p.length,e=l.c?n:n-2;if(l.k&&n>200)return;
    for(let i=0;i<e;i+=2){const j=(i+2)%n;if(l.k&&!(l.k[i/2]&&l.k[j/2]))continue;let a=(p[i]-ox)*u,b=(p[i+1]-oy)*u,c=(p[j]-ox)*u,d=(p[j+1]-oy)*u;const L=Math.hypot(c-a,d-b);if(L<80||skip&&skip.has(li+':'+i))continue;
      let t=Math.atan2(d-b,c-a);if(t<-1e-4)t+=Math.PI;if(t>Math.PI-1e-4)t-=Math.PI;S.push({a,b,c,d,L,t})}});
  if(S.length>30000){S.sort((a,b)=>b.L-a.L);S.length=30000}
  S.sort((a,b)=>a.t-b.t);const F=[];
  for(const s of S){let f=F[F.length-1];if(!f||s.t-f.hi>.0012||s.t-f.lo>.004){f={lo:s.t,hi:s.t,S:[]};F.push(f)}f.hi=s.t;f.S.push(s)}
  const out=[];for(const f of F){if(f.S.length<2)continue;const w=f.S.reduce((m,s)=>s.L>m.L?s:m),cx=Math.cos(w.t),sn=Math.sin(w.t);
    const q=f.S.map(s=>{const o=((-s.a*sn+s.b*cx)+(-s.c*sn+s.d*cx))/2,x=s.a*cx+s.b*sn,y=s.c*cx+s.d*sn;return{o,s:Math.min(x,y),e:Math.max(x,y)}}).sort((a,b)=>a.o-b.o);
    const R=[];for(const s of q){let r=R[R.length-1];if(!r||s.o-r.o>.8){r={o:s.o,iv:[]};R.push(r)}r.iv.push([s.s,s.e])}
    for(const r of R){r.iv.sort((a,b)=>a[0]-b[0]);const v=[];for(const i of r.iv){const z=v[v.length-1];if(z&&i[0]<=z[1]+2)z[1]=Math.max(z[1],i[1]);else v.push([...i])}r.iv=v}
    out.push({c:cx,s:sn,R})}
  return{F:out,ox,oy,u}}
// ある位置で切った断面に並ぶ線の位置 O（昇順）から、壁とみなす束 [下端,上端] を返す
function bands(O,t0,t1){const out=[];let i=0;while(i<O.length){let j=i;while(j+1<O.length&&O[j+1]-O[j]<=t1)j++;cut(i,j,0);i=j+1}
  function cut(a,b,g0){if(b<=a)return;const T=O[b]-O[a];let m=a,g=0;for(let k=a;k<b;k++)if(O[k+1]-O[k]>g){g=O[k+1]-O[k];m=k}
    const solo=(x,y)=>y-x>=2&&O[y]-O[x]>=t0;
    if(T<=t1&&!(g>1.5*(T-g)&&(solo(a,m)||solo(m+1,b)))){if(T>=t0&&!(g0&&g*1.3>g0))out.push(core(a,b,T));return}
    if(b-a<2)return;cut(a,m,g);cut(m+1,b,g)}
  // 中央に線のある壁（面・芯・面）が含まれ、脇に余分な線があるときは、その壁だけを採る
  function core(a,b,T){const c=(O[a]+O[b])/2;let sym=true;for(let k=a;k<=b;k++){const m=2*c-O[k];let ok=false;for(let q=a;q<=b;q++)if(Math.abs(O[q]-m)<.8)ok=true;if(!ok){sym=false;break}}
    if(sym)return[O[a],O[b]];let w=0,v=null;for(let i=a;i<b;i++)for(let j=b;j>i+1;j--){const z=O[j]-O[i];if(z<t0||z<T*.4||z<=w)continue;for(let k=i+1;k<j;k++)if(Math.abs(O[k]-(O[i]+O[j])/2)<.8){w=z;v=[O[i],O[j]];break}}
    return v||[O[a],O[b]]}
  return out}
function find(P,t0,t1){const L=[];
  P.F.forEach((f,fi)=>{const ev=[];f.R.forEach((r,i)=>r.iv.forEach(v=>{ev.push([v[0],1,i],[v[1],0,i])}));ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const act=new Set,pc=[];let x=ev.length?ev[0][0]:0,chg=1,B=[];
    for(const[v,on,i]of ev){if(v-x>1){if(chg){B=bands([...act].sort((a,b)=>a-b).map(i=>f.R[i].o),t0,t1);chg=0}for(const[a,b]of B)pc.push({o:(a+b)/2,t:b-a,s:x,e:v});x=v}else if(v>x)x=v;on?act.add(i):act.delete(i);chg=1}
    // 芯がそろう断片をつなぐ（扉や窓の開口は1mまで通す）
    const T=[];for(const p of pc){let b=null;for(const t of T)if(Math.abs(t.o-p.o)<=8&&p.s-t.e<=1000&&p.s-t.e>-1&&(!b||Math.abs(t.o-p.o)<Math.abs(b.o-p.o)))b=t;
      if(b){b.e=Math.max(b.e,p.e);b.n+=p.e-p.s;b.q.push(p);let w=0,m=b.q[0];const h=new Map;for(const z of b.q){const k=Math.round(z.o*2);h.set(k,(h.get(k)||0)+z.e-z.s);if(h.get(k)>w){w=h.get(k);m=z}}b.o=m.o;b.t=m.t}else T.push({o:p.o,t:p.t,s:p.s,e:p.e,n:p.e-p.s,q:[p]})}
    for(const t of T)if(t.n>=Math.max(350,t.t*1.5)&&t.n>=(t.e-t.s)*.35)L.push({f:fi,c:f.c,n:f.s,o:t.o,t:t.t,s:t.s,e:t.e,len:t.n})});
  // 同じ向きで重なる芯は長い方を残す
  L.sort((a,b)=>b.len-a.len);const K=[];for(const l of L){if(K.some(k=>k.f===l.f&&Math.abs(k.o-l.o)<(k.t+l.t)/2&&Math.min(k.e,l.e)-Math.max(k.s,l.s)>.5*(l.e-l.s)))continue;K.push(l)}
  return join(K).filter(l=>l.hit||l.len>=1500)}
// 角やT字で、芯どうしが交わる所まで伸ばす（はみ出しは切る）
function join(K){const E=K.map(l=>({s:null,e:null}));
  K.forEach((a,i)=>K.forEach((b,j)=>{if(i===j)return;const d=a.c*b.n-a.n*b.c;if(Math.abs(d)<.17)return;
    // a: p = s*(c,n) + o*(-n,c)
    const s=(b.o-a.o*(a.c*b.c+a.n*b.n))/-d,x=s*a.c-a.o*a.n,y=s*a.n+a.o*a.c,r=x*b.c+y*b.n,ea=b.t+80,eb=a.t+80;
    if(Math.abs((-x*b.n+y*b.c)-b.o)>1)return;if(r<b.s-eb||r>b.e+eb||s<a.s-ea||s>a.e+ea)return;a.hit=1;
    for(const[k,v]of[['s',a.s],['e',a.e]]){const g=k==='s'?v-s:s-v;if(g>-(b.t/2+30)&&g<=ea&&(E[i][k]===null||Math.abs(E[i][k]-v)>Math.abs(s-v)))E[i][k]=s}}));
  K.forEach((l,i)=>{if(E[i].s!==null)l.s=E[i].s;if(E[i].e!==null)l.e=E[i].e});return K.filter(l=>l.e-l.s>50)}
const out=(P,l)=>{const q=s=>[(s*l.c-l.o*l.n)/P.u+P.ox,(s*l.n+l.o*l.c)/P.u+P.oy];return{a:q(l.s),b:q(l.e),t:+l.t.toFixed(1)}};
const back=(P,l)=>{const x=(l.a[0]-P.ox)*P.u,y=(l.a[1]-P.oy)*P.u,z=(l.b[0]-P.ox)*P.u,w=(l.b[1]-P.oy)*P.u,L=Math.hypot(z-x,w-y)||1,c=(z-x)/L,n=(w-y)/L;return{f:-1,c,n,o:-x*n+y*c,s:x*c+y*n,e:z*c+w*n,t:l.t,len:L}};
// タップした壁1つに芯を入れる。厚さの範囲は広めに見る
function at(P,X,Y,have){const x=(X-P.ox)*P.u,y=(Y-P.oy)*P.u;let best=null;
  P.F.forEach((f,fi)=>{const s=x*f.c+y*f.s,o=-x*f.s+y*f.c,R=f.R.filter(r=>Math.abs(r.o-o)<700&&r.iv.some(v=>v[0]-1<=s&&v[1]+1>=s)),O=R.map(r=>r.o);
    let B=bands(O,20,600).filter(b=>b[0]-15<=o&&b[1]+15>=o);if(!B.length){const a=O.filter(v=>v<=o).pop(),b=O.find(v=>v>o);if(a!=null&&b!=null&&b-a<=600&&b-a>=20)B=[[a,b]]}
    for(const[a,b]of B){const iv=[a,b].map(v=>f.R.filter(r=>Math.abs(r.o-v)<1).flatMap(r=>r.iv).sort((p,q)=>p[0]-q[0])).map(v=>{const i=v.findIndex(q=>q[0]-1<=s&&q[1]+1>=s);let[p,q]=v[i]||[s,s];for(let k=i-1;k>=0&&p-v[k][1]<=1000;k--)p=Math.min(p,v[k][0]);for(let k=i+1;k<v.length&&v[k][0]-q<=1000;k++)q=Math.max(q,v[k][1]);return[p,q]});
      const p=Math.max(iv[0][0],iv[1][0]),q=Math.min(iv[0][1],iv[1][1]);if(q-p<50)continue;const sc=(b-a)/Math.min(q-p,3000);if(!best||sc<best.sc)best={sc,f:fi,c:f.c,n:f.s,o:(a+b)/2,t:b-a,s:p,e:q,len:q-p}}});
  if(!best)return null;const K=[best,...have.map(l=>back(P,l))];join(K);return out(P,best)}
return{prep,find:(P,a,b)=>find(P,a,b).map(l=>out(P,l)),at}})();
if(typeof module!=='undefined')module.exports=WALLS;
