// 計測図をPDFにする。線・塗り・文字を、canvas と同じ命令で受けてPDFの命令に書き換える（拡大しても荒れない）。
// PDFの組み立ては pdf-lib（MIT）に任せる。文字は端末の書体で描いた型（600dpi相当の1色）として入れる
const PDFOUT=(()=>{
const PT=72/25.4;let lib=null;
function need(){return lib||(lib=new Promise((ok,ng)=>{const s=document.createElement('script');s.src='pdfwrite.js';s.onload=()=>ok(window.PDFLib);s.onerror=()=>{lib=null;s.remove();ng(Error('NET'))};document.head.append(s)}))}
const n=v=>{const r=Math.round(v*1e3)/1e3;return Object.is(r,-0)||!isFinite(r)?'0':String(r)};
class Rec{ // px：1単位が紙の何mmか、lw：線の太さの倍率
  constructor(px,lw=1){this.o=[];this.px=px;this.lw=lw;this.gs=new Map;this.im=new Map;this.p='';this.st=[];this.s={strokeStyle:'#000',fillStyle:'#000',lineWidth:1,lineJoin:'miter',globalAlpha:1,font:'10px sans-serif',textAlign:'left',textBaseline:'alphabetic',dash:[]};
    this.c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});this.col=new Map;
    for(const k in this.s)Object.defineProperty(this,k,{get:()=>this.s[k],set:v=>{this.s[k]=v}})}
  rgb(v){let r=this.col.get(v);if(!r){this.c.fillStyle='#000';this.c.fillStyle=v;const t=this.c.fillStyle;if(t[0]==='#')r=[1,3,5].map(i=>parseInt(t.slice(i,i+2),16)/255).concat(1);else{const a=t.match(/[\d.]+/g).map(Number);r=[a[0]/255,a[1]/255,a[2]/255,a[3]??1]}this.col.set(v,r)}return r}
  alpha(a){a=Math.round(Math.min(1,a)*100)/100;let g=this.gs.get(a);if(!g)this.gs.set(a,g='G'+this.gs.size);this.o.push('/'+g+' gs')}
  fil(){const c=this.rgb(this.s.fillStyle);this.alpha(c[3]*this.s.globalAlpha);this.o.push(`${n(c[0])} ${n(c[1])} ${n(c[2])} rg`)}
  save(){this.st.push({...this.s});this.o.push('q')}restore(){if(this.st.length){this.s=this.st.pop();this.o.push('Q')}}
  translate(x,y){this.o.push(`1 0 0 1 ${n(x)} ${n(y)} cm`)}rotate(a){const c=Math.cos(a).toFixed(6),s=Math.sin(a).toFixed(6);this.o.push(`${c} ${s} ${-s} ${c} 0 0 cm`)}
  beginPath(){this.p=''}moveTo(x,y){this.p+=`${n(x)} ${n(y)} m\n`}lineTo(x,y){this.p+=this.p?`${n(x)} ${n(y)} l\n`:`${n(x)} ${n(y)} m\n`}closePath(){if(this.p)this.p+='h\n'}
  rect(x,y,w,h){this.p+=`${n(x)} ${n(y)} ${n(w)} ${n(h)} re\n`}
  arc(x,y,r){const k=r*.5523,c=(...a)=>a.map(n).join(' ')+' c\n';this.p+=`${n(x+r)} ${n(y)} m\n`+c(x+r,y+k,x+k,y+r,x,y+r)+c(x-k,y+r,x-r,y+k,x-r,y)+c(x-r,y-k,x-k,y-r,x,y-r)+c(x+k,y-r,x+r,y-k,x+r,y)+'h\n'} // 円だけを使う
  roundRect(x,y,w,h,r){const k=r*.4477,X=x+w,Y=y+h,c=(...a)=>a.map(n).join(' ')+' c\n',l=(a,b)=>`${n(a)} ${n(b)} l\n`;this.p+=`${n(x+r)} ${n(y)} m\n`+l(X-r,y)+c(X-k,y,X,y+k,X,y+r)+l(X,Y-r)+c(X,Y-k,X-k,Y,X-r,Y)+l(x+r,Y)+c(x+k,Y,x,Y-k,x,Y-r)+l(x,y+r)+c(x,y+k,x+k,y,x+r,y)+'h\n'}
  setLineDash(d){this.s.dash=d}
  stroke(){if(!this.p)return;const c=this.rgb(this.s.strokeStyle);this.alpha(c[3]*this.s.globalAlpha);this.o.push(`${n(c[0])} ${n(c[1])} ${n(c[2])} RG ${n(this.s.lineWidth*this.lw)} w ${this.s.lineJoin==='round'?1:0} j [${this.s.dash.map(n).join(' ')}] 0 d`,this.p+'S')}
  fill(r){if(!this.p)return;this.fil();this.o.push(this.p+(r==='evenodd'?'f*':'f'))}
  clip(r){this.o.push((this.p||'0 0 0 0 re\n')+(r==='evenodd'?'W* n':'W n'))}
  fillRect(x,y,w,h){this.fil();this.o.push(`${n(x)} ${n(y)} ${n(w)} ${n(h)} re f`)}
  measureText(t){this.c.font=this.s.font;return this.c.measureText(t)}
  // 文字：1色の型にして、塗り色で刷る
  fillText(t,x,y,mw){if(!String(t).trim())return;const m=this.s.font.match(/([\d.]+)px/),fs=+m[1],w0=this.measureText(t).width,al=this.s.textAlign;let em=Math.min(150,Math.max(28,fs*this.px*24));em=Math.min(em,8000/Math.max(1,w0/fs));
    const q=em/fs,key=this.s.font.replace(/[\d.]+px/,em.toFixed(1)+'px')+'|'+this.s.textBaseline+'|'+t;let g=this.im.get(key);
    if(!g){const pad=Math.ceil(em*.15),w=Math.ceil(w0*q)+pad*2,h=Math.ceil(em*1.7),c=this.c.canvas;c.width=w;c.height=h;const x=this.c;x.font=this.s.font.replace(/[\d.]+px/,em+'px');x.textAlign='left';x.textBaseline=this.s.textBaseline;const b=this.s.textBaseline==='middle'?h/2:Math.round(em*1.2);x.fillStyle='#000';x.fillText(t,pad,b);
      const d=x.getImageData(0,0,w,h).data,rb=(w+7)>>3,u=new Uint8Array(rb*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>110)u[j*rb+(i>>3)]|=128>>(i&7);g={id:'T'+this.im.size,w,h,u,pad,b};this.im.set(key,g)}
    const k=mw&&w0>mw?mw/w0:1,X=x-(al==='center'?w0*k/2:al==='right'?w0*k:0)-g.pad/q*k,Y=y-g.b/q;this.fil();this.o.push(`q ${n(g.w/q*k)} 0 0 ${n(-g.h/q)} ${n(X)} ${n(Y+g.h/q)} cm /${g.id} Do Q`)}
}
// o：{w,h（紙mm）, px, title, draws:[{px,lw,clip:[x,y,w,h]mm,ox,oy,f}], src:{bytes,page,crop,mat}, img:{jpg,x,y,w,h}}
async function make(o){const L=await need(),{PDFDocument,PDFName}=L,out=await PDFDocument.create(),cx=out.context,W=o.w*PT,H=o.h*PT,pg=out.addPage([W,H]),X={},G={};let body='';
  const A=m=>m.map(v=>Number(v.toFixed(6))).join(' ');
  if(o.src){const s=await PDFDocument.load(o.src.bytes,{updateMetadata:false}),[l,b,r,t]=o.src.crop,e=await out.embedPage(s.getPage(o.src.page-1),{left:l,bottom:b,right:r,top:t},o.src.mat);await out.flush();X.Src=e.ref;const c=o.src.clip;body+=`q ${c.map(v=>n(v*PT)).join(' ')} re W n /Src Do Q\n`}
  if(o.img){const e=await out.embedJpg(o.img.jpg);await out.flush();X.Img=e.ref;body+=`q ${n(o.img.w*PT)} 0 0 ${n(o.img.h*PT)} ${n(o.img.x*PT)} ${n((o.h-o.img.y-o.img.h)*PT)} cm /Img Do Q\n`}
  o.draws.forEach((d,i)=>{const r=new Rec(d.px,d.lw);d.f(r);const k=d.px*PT;let s=r.o.join('\n');
    for(const[a,g]of r.gs){G[g+'_'+i]=cx.obj({Type:'ExtGState',ca:a,CA:a});}
    for(const g of r.im.values())X[g.id+'_'+i]=cx.register(cx.flateStream(g.u,{Type:'XObject',Subtype:'Image',Width:g.w,Height:g.h,ImageMask:true,BitsPerComponent:1,Decode:[1,0],Interpolate:true}));
    s=s.replace(/^\/(G\d+) gs$/gm,`/$1_${i} gs`).replace(/ \/(T\d+) Do Q$/gm,` /$1_${i} Do Q`);while(r.st.length){r.st.pop();s+='\nQ'}
    const c=d.clip;body+='q '+(c?`${n(c[0]*PT)} ${n((o.h-c[1]-c[3])*PT)} ${n(c[2]*PT)} ${n(c[3]*PT)} re W n `:'')+`${A([k,0,0,-k,(d.ox||0)*PT,H-(d.oy||0)*PT])} cm 1 J\n${s}\nQ\n`});
  pg.node.set(PDFName.of('Resources'),cx.obj({XObject:X,ExtGState:G}));pg.node.set(PDFName.of('Contents'),cx.register(cx.flateStream(body)));
  out.setTitle(o.title,{showInWindowTitleBar:true});out.setCreator('Sunp（図面計測アプリ）');out.setProducer('pdf-lib');return out.save()}
return{make,PT}})();
