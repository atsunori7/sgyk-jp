// DXF（ASCII・バイナリ）を読み、図面の線・塗り・文字をワールド座標の配列に展開する
const DXF=(()=>{
const D2R=Math.PI/180;
function typ(c){ // バイナリDXFの値の型
  if(c<10)return's';if(c<60)return'd';if(c<80)return'h';if(c<90)return's';if(c<100)return'i';if(c<110)return's';if(c<150)return'd';
  if(c>=160&&c<170)return'q';if(c>=170&&c<180)return'h';if(c>=210&&c<240)return'd';if(c>=270&&c<290)return'h';if(c>=290&&c<300)return'b';
  if(c>=310&&c<320||c===1004)return'x';if(c<370)return's';if(c<390)return'h';if(c<400)return's';if(c<410)return'h';if(c<420)return's';if(c<430)return'i';if(c<440)return's';if(c<460)return'i';if(c<470)return'd';
  if(c<1010)return's';if(c<1060)return'd';if(c<1071)return'h';if(c===1071)return'i';return's'}
function decoder(u8){
  const head=new TextDecoder('latin1').decode(u8.subarray(0,6000));
  const v=+(/AC(10\d\d)/.exec(head)||[0,1032])[1];
  if(v>=1021){try{new TextDecoder('utf-8',{fatal:true}).decode(u8.subarray(0,0))}catch(e){}return new TextDecoder('utf-8')}
  const cp=(/ANSI_(\d+)/.exec(head)||[0,'932'])[1];
  try{return new TextDecoder(cp==='932'?'shift_jis':cp==='936'?'gbk':cp==='949'?'euc-kr':'windows-'+cp)}catch(e){return new TextDecoder('shift_jis')}}
function tags(buf){
  const u8=new Uint8Array(buf),C=[],V=[],sig='AutoCAD Binary DXF',h=String.fromCharCode(...u8.subarray(0,18));
  if(/^AC10\d\d/.test(h))throw Error('DWG');
  if(h.startsWith('PK')||h.startsWith('%PDF'))throw Error('NOTDXF');
  const dec=decoder(u8);
  if(h===sig){
    const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),n=u8.length;let p=22;
    while(p+2<=n){const c=dv.getUint16(p,true);p+=2;let v;
      switch(typ(c)){
        case's':{let e=p,hi=0;while(e<n&&u8[e]){if(u8[e]>127)hi=1;e++}
          if(hi)v=dec.decode(u8.subarray(p,e));else{v='';for(let i=p;i<e;i++)v+=String.fromCharCode(u8[i])}p=e+1;break}
        case'd':v=dv.getFloat64(p,true);p+=8;break;case'h':v=dv.getInt16(p,true);p+=2;break;case'i':v=dv.getInt32(p,true);p+=4;break;
        case'q':v=0;p+=8;break;case'b':v=u8[p++];break;case'x':p+=1+u8[p];v='';break}
      C.push(c);V.push(v);if(c===0&&v==='EOF')break}
  }else{
    const L=dec.decode(u8).split(/\r\n|\n|\r/);
    for(let i=0;i+1<L.length;i+=2){const c=parseInt(L[i],10);if(isNaN(c)){if(i<4)throw Error('NOTDXF');break}
      const t=typ(c);C.push(c);V.push(t==='s'||t==='x'?(c<10&&c!==0&&c!==2?L[i+1]:L[i+1].trim()):parseFloat(L[i+1]));}
  }
  if(!V.includes('SECTION'))throw Error('NOTDXF');
  return[C,V]}
// 色番号
const ACI=(()=>{const a=[[0,0,0],[255,0,0],[255,255,0],[0,255,0],[0,255,255],[0,0,255],[255,0,255],[0,0,0],[128,128,128],[192,192,192]];
  const lv=[1,.65,.5,.3,.15];
  for(let i=10;i<250;i++){const H=((i/10|0)-1)*15,v=lv[(i%10)>>1],s=i%2?.5:1,f=n=>{const k=(n+H/60)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))))};a[i]=[f(5),f(3),f(1)]}
  [51,91,132,173,214,255].forEach((g,i)=>a[250+i]=[g,g,g]);return a})();
const css=(c)=>'rgb('+c.join()+')';
function lineCol(c){const l=(.3*c[0]+.59*c[1]+.11*c[2])/255;return l>.72?css(c.map(x=>Math.round(x*.62/l))):css(c)}
// 行列 [a,b,c,d,e,f]
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const STEP=Math.PI/90;
function arc(out,cx,cy,r,a,b){const n=Math.max(2,Math.ceil(Math.abs(b-a)/STEP));for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;out.push(cx+r*Math.cos(t),cy+r*Math.sin(t))}}
function ell(out,cx,cy,mx,my,k,a,b){const n=Math.max(2,Math.ceil(Math.abs(b-a)/STEP));for(let i=0;i<=n;i++){const t=a+(b-a)*i/n,c=Math.cos(t),s=Math.sin(t)*k;out.push(cx+mx*c-my*s,cy+my*c+mx*s)}}
function bulge(V,closed){ // V:[x,y,bulge][] → 点列と「角」の目印
  const p=[],k=[];const n=V.length;if(!n)return{p,k};p.push(V[0][0],V[0][1]);k.push(1);
  for(let i=0;i<(closed?n:n-1);i++){const A=V[i],B=V[(i+1)%n],g=A[2]||0;
    if(Math.abs(g)>1e-9){const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy);
      if(d>1e-12){const th=4*Math.atan(g),r=d/2/Math.sin(th/2),h=r*Math.cos(th/2),cx=A[0]+dx/2-dy/d*h,cy=A[1]+dy/2+dx/d*h,a0=Math.atan2(A[1]-cy,A[0]-cx),q=[];arc(q,cx,cy,Math.abs(r),a0,a0+th);for(let j=2;j<q.length-2;j+=2){p.push(q[j],q[j+1]);k.push(0)}}}
    if(closed&&i===n-1)break;p.push(B[0],B[1]);k.push(1)}
  return{p,k}}
function spline(deg,kn,ct,w,n){const out=[],N=ct.length;if(N<2)return out;if(kn.length<N+deg+1){for(const c of ct)out.push(c[0],c[1]);return out}
  const a=kn[deg],b=kn[N];n=n||Math.min(600,Math.max(16,(N-deg)*14));
  for(let i=0;i<=n;i++){const u=a+(b-a)*i/n;let s=deg;while(s<N-1&&u>=kn[s+1])s++;
    const d=[];for(let j=0;j<=deg;j++){const q=s-deg+j,c=ct[q],W=w[q]??1;d.push([c[0]*W,c[1]*W,W])}
    for(let r=1;r<=deg;r++)for(let j=deg;j>=r;j--){const l=kn[j+s-deg],h=kn[j+1+s-r],t=h>l?(u-l)/(h-l):0;d[j]=d[j].map((v,q)=>(1-t)*d[j-1][q]+t*v)}
    out.push(d[deg][0]/d[deg][2],d[deg][1]/d[deg][2])}return out}
const uni=s=>s.replace(/\\U\+([0-9A-Fa-f]{4})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
const txt=s=>uni(s).replace(/%%[cC]/g,'φ').replace(/%%[dD]/g,'°').replace(/%%[pP]/g,'±').replace(/%%[uoUO]/g,'');
function mtxt(s){s=uni(s);let o='';for(let i=0;i<s.length;i++){const c=s[i];
    if(c==='\\'){const n=s[++i];if(n==='P'||n==='N')o+='\n';else if(n==='~')o+=' ';else if('\\{}'.includes(n))o+=n;else if('LlOoKk'.includes(n));
      else if(n==='S'){let e=s.indexOf(';',i);if(e<0)e=s.length;o+=s.slice(i+1,e).replace(/[#^]/,'/');i=e}
      else if('ACcfFHTQWp'.includes(n)){const e=s.indexOf(';',i);if(e>=0)i=e}else o+=n??''}
    else if(c==='{'||c==='}');else if(c==='^'&&'JIM'.includes(s[i+1])){o+=s[++i]==='J'?'\n':' '}else o+=c}
  return txt(o)}

function read(buf){
  const[C,V]=tags(buf),hd={},blocks=new Map,layers=new Map,skipped={};let ents=[],paper=[];
  function ent(i){const e={t:V[i],c:[],v:[]};i++;let stop=0;while(i<C.length&&C[i]!==0){if(C[i]===101)stop=1;if(!stop&&C[i]<1000){e.c.push(C[i]);e.v.push(V[i])}i++}return[e,i]}
  const g=(e,c,d)=>{const i=e.c.indexOf(c);return i<0?d:e.v[i]};
  function list(i,end,into){let cur=null;
    while(i<C.length&&!(C[i]===0&&end.includes(V[i]))){const[e,n]=ent(i);i=n;
      if(e.t==='VERTEX'||e.t==='ATTRIB'){if(cur)cur.sub.push(e);continue}if(e.t==='SEQEND'){cur=null;continue}
      if(e.t==='POLYLINE'||e.t==='INSERT'){e.sub=[];cur=e}else cur=null;into(e)}
    return i}
  for(let i=0;i<C.length;){
    if(!(C[i]===0&&V[i]==='SECTION')){i++;continue}
    const nm=V[i+1];i+=2;
    if(nm==='HEADER'){let k='';while(C[i]!==0){if(C[i]===9)k=V[i];else if(!(k in hd))hd[k]=V[i];i++}}
    else if(nm==='TABLES'){while(i<C.length&&!(C[i]===0&&V[i]==='ENDSEC')){if(C[i]===0&&V[i]==='LAYER'){const[e,n]=ent(i);i=n;const c=g(e,62,7);layers.set(g(e,2,'0'),{name:g(e,2,'0'),col:g(e,420)!=null?rgb(g(e,420)):ACI[Math.abs(c)]||ACI[7],on:c>=0&&!(g(e,70,0)&1),n:0})}else i++}}
    else if(nm==='BLOCKS'){while(i<C.length&&!(C[i]===0&&V[i]==='ENDSEC')){if(C[i]===0&&V[i]==='BLOCK'){const[b,n]=ent(i);const B={x:g(b,10,0),y:g(b,20,0),e:[]};blocks.set(g(b,2,''),B);i=list(n,['ENDBLK','ENDSEC'],e=>B.e.push(e))}else i++}}
    else if(nm==='ENTITIES'){i=list(i,['ENDSEC'],e=>(g(e,67,0)===1?paper:ents).push(e))}
  }
  if(!ents.some(e=>e.t!=='VIEWPORT'))ents=paper;
  const L=[],F=[],T=[],LN=[],LI=new Map;let pts=0;
  function lay(n){let i=LI.get(n);if(i==null){i=LN.length;LI.set(n,i);const l=layers.get(n)||{name:n,col:ACI[7],on:true,n:0};LN.push(l)}LN[i].n++;return i}
  function rgb(v){return[v>>16&255,v>>8&255,v&255]}
  const ap=(m,p)=>{const o=new Array(p.length);for(let i=0;i<p.length;i+=2){o[i]=m[0]*p[i]+m[2]*p[i+1]+m[4];o[i+1]=m[1]*p[i]+m[3]*p[i+1]+m[5]}return o};
  const box=p=>{let a=1/0,b=1/0,c=-1/0,d=-1/0;for(let i=0;i<p.length;i+=2){if(p[i]<a)a=p[i];if(p[i]>c)c=p[i];if(p[i+1]<b)b=p[i+1];if(p[i+1]>d)d=p[i+1]}return[a,b,c,d]};
  function emit(E,M,ctx,dep){for(const e of E){
    if(pts>3e6)return;if(g(e,60,0)===1)continue;
    let ln=g(e,8,'0');if(ln==='0'&&ctx.lay!=null)ln=ctx.lay;
    const mir=g(e,230,1)<0,m=mir?mul(M,[-1,0,0,1,0,0]):M;
    const tc=g(e,420),ci=g(e,62,256);
    const col=()=>tc!=null?rgb(tc):ci===256?(layers.get(ln)?.col||ACI[7]):ci===0?(ctx.col||ACI[7]):ACI[Math.abs(ci)]||ACI[7];
    const line=(p,closed,k,o)=>{if(p.length<4)return;p=ap(o?.w?M:m,p);if(p.some(v=>!isFinite(v)))return;pts+=p.length;L.push({p,c:!!closed,k:k||null,l:lay(ln),col:lineCol(col()),d:ctx.dim?1:0,b:box(p),cen:o?.cen?ap(m,o.cen):null,crv:!!o?.crv})};
    const text=(s,x,y,h,rot,ax,ay,o)=>{s=s.replace(/\s+$/,'');if(!s)return;const w=o?.w?M:m,[X,Y]=ap(w,[x,y]),q=[w[0]*Math.cos(rot)+w[2]*Math.sin(rot),w[1]*Math.cos(rot)+w[3]*Math.sin(rot)],sc=Math.sqrt(Math.abs(w[0]*w[3]-w[1]*w[2]))||1;
      T.push({x:X,y:Y,h:h*sc,r:Math.atan2(q[1],q[0]),s:s.split('\n'),ax,ay,wd:(o?.wd||0)*sc,ls:o?.ls||1,l:lay(ln),col:lineCol(col()),d:ctx.dim?1:0})};
    switch(e.t){
    case'LINE':line([g(e,10,0),g(e,20,0),g(e,11,0),g(e,21,0)],0,null,{w:1});break;
    case'LWPOLYLINE':{const P=[];let q=null;e.c.forEach((c,i)=>{const v=e.v[i];if(c===10)P.push(q=[v,0,0]);else if(q){if(c===20)q[1]=v;else if(c===42)q[2]=v}});const cl=g(e,70,0)&1,b=bulge(P,cl);line(b.p,cl,b.k);break}
    case'POLYLINE':{const f=g(e,70,0),S=e.sub;
      if(f&64){const P=S.filter(v=>g(v,70,0)&64).map(v=>[g(v,10,0),g(v,20,0)]);for(const v of S){if(g(v,70,0)&64)continue;const id=[71,72,73,74].map(c=>Math.abs(g(v,c,0))).filter(Boolean);const q=id.flatMap(i=>P[i-1]||[]);line(q,1,null,{w:1})}break}
      if(f&16){const a=g(e,71,0),b=g(e,72,0),P=S.map(v=>[g(v,10,0),g(v,20,0)]);for(let i=0;i<a;i++)line(P.slice(i*b,i*b+b).flat(),0,null,{w:1});for(let j=0;j<b;j++)line(P.filter((_,i)=>i%b===j).flat(),0,null,{w:1});break}
      const b=bulge(S.filter(v=>!(g(v,70,0)&16)).map(v=>[g(v,10,0),g(v,20,0),g(v,42,0)]),f&1);line(b.p,f&1,b.k,{w:f&8});break}
    case'CIRCLE':{const p=[],x=g(e,10,0),y=g(e,20,0);arc(p,x,y,g(e,40,0),0,2*Math.PI);p.length-=2;line(p,1,p.filter((_,i)=>i%2).map((_,i)=>i%45===0?1:0),{cen:[x,y],crv:1});break}
    case'ARC':{const p=[],x=g(e,10,0),y=g(e,20,0),a=g(e,50,0)*D2R;let b=g(e,51,0)*D2R;while(b<=a)b+=2*Math.PI;arc(p,x,y,g(e,40,0),a,b);const n=p.length/2;line(p,0,Array.from({length:n},(_,i)=>i===0||i===n-1?1:0),{cen:[x,y],crv:1});break}
    case'ELLIPSE':{const p=[],x=g(e,10,0),y=g(e,20,0),a=g(e,41,0);let b=g(e,42,2*Math.PI);if(b<=a)b+=2*Math.PI;const full=b-a>2*Math.PI-1e-6;ell(p,x,y,g(e,11,1),g(e,21,0),g(e,40,1)*(mir?-1:1),a,b);if(full)p.length-=2;const n=p.length/2;line(p,full,Array.from({length:n},(_,i)=>!full&&(i===0||i===n-1)?1:0),{w:1,crv:1});if(L.length)L[L.length-1].cen=ap(M,[x,y]);break}
    case'SPLINE':{const kn=[],w=[],ct=[],ft=[];e.c.forEach((c,i)=>{const v=e.v[i];if(c===40)kn.push(v);else if(c===41)w.push(v);else if(c===10)ct.push([v,0]);else if(c===20&&ct.length)ct[ct.length-1][1]=v;else if(c===11)ft.push([v,0]);else if(c===21&&ft.length)ft[ft.length-1][1]=v});
      const p=ct.length?spline(g(e,71,3),kn,ct,w):ft.flat(),n=p.length/2;line(p,0,Array.from({length:n},(_,i)=>i===0||i===n-1?1:0),{w:1,crv:1});break}
    case'3DFACE':line([10,11,12,13].flatMap(c=>g(e,c)!=null?[g(e,c),g(e,c+10)]:[]),1,null,{w:1});break;
    case'LEADER':{const p=[];e.c.forEach((c,i)=>{if(c===10||c===20)p.push(e.v[i])});line(p,0,null,{w:1});break}
    case'SOLID':case'TRACE':{const q=[10,11,13,12].flatMap(c=>g(e,c)!=null?[g(e,c),g(e,c+10)]:[]),p=ap(m,q);F.push({p:[p],l:lay(ln),col:css(col()),b:box(p),solid:1,d:ctx.dim?1:0});break}
    case'HATCH':{const P=hatch(e).map(p=>ap(m,p)).filter(p=>p.length>5);if(P.length){pts+=P.reduce((s,p)=>s+p.length,0);F.push({p:P,l:lay(ln),col:css(col()),b:box(P.flat()),solid:g(e,70,0),d:ctx.dim?1:0})}break}
    case'TEXT':case'ATTRIB':{if(e.t==='ATTRIB'&&g(e,70,0)&1)break;const h=g(e,72,0),v=g(e,73,0),al=(h||v)&&g(e,11)!=null&&h!==3&&h!==5;text(txt(g(e,1,'')),al?g(e,11):g(e,10,0),al?g(e,21):g(e,20,0),g(e,40,1),g(e,50,0)*D2R,h===4||h===1?.5:h===2?1:0,h===4?.5:v===3?0:v===2?.5:1);break}
    case'MTEXT':{let s='';e.c.forEach((c,i)=>{if(c===3)s+=e.v[i]});s+=g(e,1,'');const a=g(e,71,1)-1,dx=g(e,11);text(mtxt(s),g(e,10,0),g(e,20,0),g(e,40,1),dx!=null?Math.atan2(g(e,21,0),dx):g(e,50,0)*D2R,a%3/2,(a/3|0)/2,{w:1,wd:g(e,41,0),ls:g(e,44,1)});break}
    case'INSERT':{const b=blocks.get(g(e,2,''));if(!b||dep>12)break;const r=g(e,50,0)*D2R,c=Math.cos(r),s=Math.sin(r),sx=g(e,41,1)||1,sy=g(e,42,1)||1,nc=Math.max(1,g(e,70,1)),nr=Math.max(1,g(e,71,1));
      const cx={lay:ln,col:col(),dim:ctx.dim};
      for(let i=0;i<nc&&i<200;i++)for(let j=0;j<nr&&j<200;j++){const ox=i*g(e,44,0),oy=j*g(e,45,0);let t=mul(m,[c,s,-s,c,g(e,10,0)+ox*c-oy*s,g(e,20,0)+ox*s+oy*c]);t=mul(t,[sx,0,0,sy,0,0]);t=mul(t,[1,0,0,1,-b.x,-b.y]);emit(b.e,t,cx,dep+1)}
      if(e.sub.length)emit(e.sub,M,cx,dep+1);break}
    case'DIMENSION':{const b=blocks.get(g(e,2,''));const cx={lay:ln,col:col(),dim:1};
      if(b)emit(b.e,M,cx,dep+1);else if(g(e,13)!=null){ctx={...ctx,dim:1};line([g(e,13),g(e,23),g(e,14,0),g(e,24,0)],0,null,{w:1})}break}
    case'POINT':case'VIEWPORT':case'ATTDEF':break;
    default:skipped[e.t]=(skipped[e.t]||0)+1}
  }}
  function hatch(e){const c=e.c,v=e.v,R=[];let i=c.indexOf(91);if(i<0)return R;const N=v[i++];const nx=k=>{while(i<c.length&&c[i]!==k)i++;return v[i++]};
    for(let a=0;a<N&&i<c.length;a++){const f=nx(92),p=[];
      if(f&2){const hb=nx(72);nx(73);const n=nx(93),P=[];for(let j=0;j<n;j++){const q=[nx(10),nx(20),0];if(hb&&c[i]===42)q[2]=v[i++];P.push(q)}p.push(...bulge(P,1).p)}
      else{const n=nx(93);for(let j=0;j<n;j++){const t=nx(72);
        if(t===1)p.push(nx(10),nx(20),nx(11),nx(21));
        else if(t===2||t===3){const x=nx(10),y=nx(20);let mx,my,k=1;if(t===3){mx=nx(11);my=nx(21)}const r=nx(40);let s=nx(50)*D2R,q=nx(51)*D2R;const cc=nx(73);if(!cc){s=-s;q=-q;while(q>=s)q-=2*Math.PI}else while(q<=s)q+=2*Math.PI;t===2?arc(p,x,y,r,s,q):ell(p,x,y,mx,my,r,s,q)}
        else if(t===4){const dg=nx(94),ra=nx(73);nx(74);const nk=nx(95),nc=nx(96),kn=[],ct=[],w=[];for(let z=0;z<nk;z++)kn.push(nx(40));for(let z=0;z<nc;z++){ct.push([nx(10),nx(20)]);if(ra&&c[i]===42)w.push(v[i++])}p.push(...spline(dg,kn,ct,w))}}}
      const o=[];for(let j=0;j<p.length;j+=2){const z=o.length;if(z&&Math.abs(o[z-2]-p[j])<1e-7&&Math.abs(o[z-1]-p[j+1])<1e-7)continue;o.push(p[j],p[j+1])}R.push(o)}
    return R}
  emit(ents,[1,0,0,1,0,0],{},0);
  const U={1:25.4,2:304.8,4:1,5:10,6:1000,8:.0000254,9:.0254,14:100}[hd.$INSUNITS]||1;
  let B=[1/0,1/0,-1/0,-1/0];const gr=q=>{B=[Math.min(B[0],q[0]),Math.min(B[1],q[1]),Math.max(B[2],q[2]),Math.max(B[3],q[3])]};
  L.forEach(l=>gr(l.b));F.forEach(l=>gr(l.b));if(!isFinite(B[0]))T.forEach(t=>gr([t.x,t.y,t.x,t.y]));
  if(!isFinite(B[0]))throw Error('EMPTY');
  return{L,F,T,layers:LN,unit:U,unitKnown:!!hd.$INSUNITS,box:B,skipped}}
return{read}})();
if(typeof module!=='undefined')module.exports=DXF;
