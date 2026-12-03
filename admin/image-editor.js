/* RAAS admin – built-in image editor (crop, zoom, drag, rotate 90° / free, reset, live preview).
   Self-contained: no libraries, no server changes. Used by admin/index.html for product + colour images.

   RaasImageEditor.open(source, opts) -> Promise<File|null>
     source : a File (new upload) or an image URL (re-edit an image that is already uploaded)
     opts   : {title, counter:"2 of 3"}
   Resolves with a new File (the edited image, original resolution kept) or the untouched original File
   when nothing was changed; resolves null when the user presses Cancel.

   Model: the crop frame is a rectangle in the editing window. The image is drawn rotated by `rot` and
   scaled by `s` (window px per image px) so that image point (u,v) (relative to the image centre, in
   original pixels) sits at the frame centre. The image always covers the whole frame, so the saved
   picture never has empty corners and is never stretched (one scale factor for both axes). */
(function(){
"use strict";
const CSS=`
.rie{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.72);display:grid;place-items:center;padding:16px;font:14px/1.4 Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#ffffff;color-scheme:dark}
.rie *{box-sizing:border-box}
.rie-box{background:#080b2b;border:1px solid #242424;border-radius:12px;width:min(1120px,100%);height:min(800px,100%);display:grid;grid-template-rows:auto 1fr auto auto;overflow:hidden;box-shadow:0 30px 90px -20px rgba(0,0,0,.9)}
.rie-hd{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #242424}
.rie-hd h2{font-size:16px;margin:0;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rie-hd small{color:#b5b5b5;font-size:12px;white-space:nowrap}
.rie-x{background:none;border:0;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px;color:#b5b5b5}.rie-x:hover{color:#fff}
.rie-main{display:grid;grid-template-columns:1fr 250px;min-height:0}
.rie-stage{position:relative;background:#1b1b1b;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;min-height:0}
.rie-stage.drag{cursor:grabbing}
.rie-cv{position:absolute;inset:0;width:100%;height:100%;display:block}
.rie-fr{position:absolute;box-shadow:0 0 0 9999px rgba(0,0,0,.58);outline:1px solid rgba(255,255,255,.95);pointer-events:none}
.rie-fr i.g{position:absolute;background:rgba(255,255,255,.35)}
.rie-fr i.g1{left:33.33%;top:0;bottom:0;width:1px}.rie-fr i.g2{left:66.66%;top:0;bottom:0;width:1px}
.rie-fr i.g3{top:33.33%;left:0;right:0;height:1px}.rie-fr i.g4{top:66.66%;left:0;right:0;height:1px}
.rie-fr b{position:absolute;width:30px;height:30px;pointer-events:auto;touch-action:none}
.rie-fr b::after{content:"";position:absolute;width:14px;height:14px;border:3px solid #fff}
.rie-fr b[data-h=nw]{left:-15px;top:-15px;cursor:nwse-resize}.rie-fr b[data-h=nw]::after{left:12px;top:12px;border-right:0;border-bottom:0}
.rie-fr b[data-h=ne]{right:-15px;top:-15px;cursor:nesw-resize}.rie-fr b[data-h=ne]::after{right:12px;top:12px;border-left:0;border-bottom:0}
.rie-fr b[data-h=sw]{left:-15px;bottom:-15px;cursor:nesw-resize}.rie-fr b[data-h=sw]::after{left:12px;bottom:12px;border-right:0;border-top:0}
.rie-fr b[data-h=se]{right:-15px;bottom:-15px;cursor:nwse-resize}.rie-fr b[data-h=se]::after{right:12px;bottom:12px;border-left:0;border-top:0}
.rie-fr b[data-h=n],.rie-fr b[data-h=s]{left:50%;margin-left:-15px;cursor:ns-resize}.rie-fr b[data-h=n]{top:-15px}.rie-fr b[data-h=s]{bottom:-15px}
.rie-fr b[data-h=e],.rie-fr b[data-h=w]{top:50%;margin-top:-15px;cursor:ew-resize}.rie-fr b[data-h=w]{left:-15px}.rie-fr b[data-h=e]{right:-15px}
.rie-fr b[data-h=n]::after,.rie-fr b[data-h=s]::after{width:20px;height:0;left:5px;border-width:3px 0 0}.rie-fr b[data-h=n]::after{top:13px}.rie-fr b[data-h=s]::after{bottom:13px}
.rie-fr b[data-h=e]::after,.rie-fr b[data-h=w]::after{height:20px;width:0;top:5px;border-width:0 0 0 3px}.rie-fr b[data-h=w]::after{left:13px}.rie-fr b[data-h=e]::after{right:13px}
.rie-msg{position:absolute;inset:0;display:grid;place-items:center;color:#ddd;font-size:14px;text-align:center;padding:20px}
.rie-side{border-left:1px solid #242424;padding:14px;overflow:auto;display:flex;flex-direction:column;gap:10px;background:#05071f}
.rie-side h4{margin:0;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#b5b5b5;font-weight:600}
.rie-pv{width:100%;aspect-ratio:1;background:repeating-conic-gradient(#ececec 0 25%,#fff 0 50%) 0 0/16px 16px;border:1px solid #242424;border-radius:6px;display:grid;place-items:center;overflow:hidden}
.rie-pv canvas{max-width:100%;max-height:100%;display:block}
.rie-mk{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rie-mk figure{margin:0;display:grid;gap:4px}.rie-mk figcaption{font-size:11px;color:#b5b5b5;text-align:center}
.rie-mk canvas{width:100%;display:block;border-radius:6px;border:1px solid #242424;background:#04061a}
.rie-dim{font-size:12px;color:#b5b5b5}
.rie-tl{border-top:1px solid #242424;padding:10px 14px;display:grid;gap:8px}
.rie-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.rie-row>span{font-size:12px;color:#b5b5b5;min-width:64px;font-weight:600}
.rie-b{display:inline-flex;align-items:center;gap:6px;background:transparent;color:#fff;border:1px solid #363636;border-radius:999px;padding:7px 13px;transition:background .2s,border-color .2s;cursor:pointer;font:inherit;font-size:13px;font-weight:500;min-height:36px;white-space:nowrap}
.rie-b:hover{background:rgba(48,59,255,.14);border-color:#303bff}.rie-b svg{width:17px;height:17px;flex:none}
.rie-b.on{background:#303bff;color:#fff;border-color:#303bff}
.rie-b.pri{background:#303bff;color:#fff;border-color:#303bff}.rie-b.pri:hover{background:#4650ff;border-color:#4650ff}
.rie-b[disabled]{opacity:.45;pointer-events:none}
.rie-rg{flex:1;min-width:120px;max-width:260px;accent-color:#303bff}
.rie-val{font-size:12px;color:#b5b5b5;min-width:44px;text-align:right;font-variant-numeric:tabular-nums}
.rie-ft{display:flex;gap:8px;justify-content:space-between;align-items:center;padding:10px 14px;border-top:1px solid #242424;flex-wrap:wrap}
.rie-ft p{margin:0;font-size:12px;color:#b5b5b5;flex:1;min-width:180px}
.rie-ft div{display:flex;gap:8px;margin-left:auto}
@media(max-width:760px){
 .rie{padding:0}
 .rie-box{width:100%;height:100%;border-radius:0;grid-template-rows:auto minmax(0,1fr) auto auto}
 .rie-main{grid-template-columns:1fr;grid-template-rows:minmax(220px,1fr) auto}
 .rie-side{border-left:0;border-top:1px solid #242424;flex-direction:row;align-items:center;padding:8px 10px;gap:10px;overflow-x:auto}
 .rie-side h4,.rie-dim{display:none}
 .rie-pv{width:84px;flex:none}.rie-mk{grid-template-columns:62px 76px;flex:none}.rie-mk figcaption{font-size:10px}
 .rie-tl{padding:8px 10px;gap:6px}.rie-row{flex-wrap:nowrap;overflow-x:auto}.rie-row>span{display:none}.rie-rg{min-width:90px}
 .rie-b{padding:6px 9px;font-size:12px;min-height:38px}.rie-b .t{display:none}.rie-b.keep .t{display:inline}
 .rie-ft{padding:8px 10px}.rie-ft p{display:none}.rie-ft div{width:100%}.rie-ft .rie-b{flex:1;justify-content:center}
}`;
const I={
  rl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  rr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
  zi:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>',
  zo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/></svg>',
  rs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.7 9.7 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>'

};
/* crop shapes; 4:5 = product cards on the shop, 1:1 = product page gallery */
const ASPECTS=[["free","Free",0],["orig","Original",-1],["1:1","1:1 Square",1],["4:5","4:5 Card",4/5],["3:4","3:4",3/4],["16:9","16:9",16/9]];
const OK_TYPES=/^image\/(jpe?g|png|webp)$/i,OK_EXT=/\.(jpe?g|png|webp)$/i;
const MAX_SIDE=6000,MAX_AREA=24e6,MAXZ=10;
let cssDone=false;
const css=()=>{if(cssDone)return;cssDone=true;const s=document.createElement("style");s.textContent=CSS;document.head.appendChild(s)};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const extOf=t=>t==="image/png"?"png":t==="image/webp"?"webp":"jpg";
const baseName=n=>String(n||"image").replace(/\.[^.]+$/,"").replace(/-edited(-\d+)?$/,"").replace(/[^\w.-]+/g,"-").slice(0,60)||"image";

function loadImage(src){
  return new Promise((res,rej)=>{const im=new Image();im.decoding="async";im.onload=()=>res(im);im.onerror=()=>rej(new Error("This image could not be opened. Please use a JPG, PNG or WEBP file."));im.src=src});
}
async function getSource(source){
  if(source instanceof Blob){
    if(source.type&&!OK_TYPES.test(source.type)&&!OK_EXT.test(source.name||""))throw new Error("Please choose a JPG, JPEG, PNG or WEBP image.");
    return {blob:source,name:source.name||"image",type:source.type||"image/jpeg",file:source};
  }
  /* an already-uploaded image: download it (Supabase public storage allows this) so the edited copy can be saved */
  let r;try{r=await fetch(source,{mode:"cors",cache:"no-store"})}catch(e){throw new Error("Could not download this image for editing (network / CORS).")}
  if(!r.ok)throw new Error("Could not download this image for editing ("+r.status+").");
  const blob=await r.blob(),name=decodeURIComponent(String(source).split("?")[0].split("/").pop()||"image");
  let type=blob.type;if(!OK_TYPES.test(type))type=/\.png$/i.test(name)?"image/png":/\.webp$/i.test(name)?"image/webp":"image/jpeg";
  return {blob,name,type,file:null};
}
function toBlob(cv,type,q){return new Promise(r=>cv.toBlob(b=>r(b),type,q))}

function open(source,opts){
  opts=opts||{};css();
  return new Promise(resolve=>{
    const root=document.createElement("div");root.className="rie";root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-label","Edit image");
    root.innerHTML=`<div class="rie-box">
      <div class="rie-hd"><h2>${opts.title?String(opts.title).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])):"Edit image"}</h2>${opts.counter?`<small>Image ${opts.counter}</small>`:""}<button class="rie-x" type="button" data-k="cancel" title="Cancel" aria-label="Cancel">×</button></div>
      <div class="rie-main">
        <div class="rie-stage"><canvas class="rie-cv"></canvas><div class="rie-fr" hidden><i class="g g1"></i><i class="g g2"></i><i class="g g3"></i><i class="g g4"></i>${["nw","n","ne","e","se","s","sw","w"].map(h=>`<b data-h="${h}"></b>`).join("")}</div><div class="rie-msg">Loading image…</div></div>
        <div class="rie-side"><h4>Live preview (final image)</h4><div class="rie-pv"><canvas class="rie-out"></canvas></div><div class="rie-dim"></div>
          <h4>On the website</h4><div class="rie-mk"><figure><canvas class="rie-mc" data-a="0.8" width="160" height="200"></canvas><figcaption>Product card</figcaption></figure><figure><canvas class="rie-mc" data-a="1" width="200" height="200"></canvas><figcaption>Product page</figcaption></figure></div></div>
      </div>
      <div class="rie-tl">
        <div class="rie-row"><span>Crop</span>${ASPECTS.map(a=>`<button class="rie-b keep" type="button" data-asp="${a[0]}"><span class="t">${a[1]}</span></button>`).join("")}</div>
        <div class="rie-row"><span>Rotate</span>
          <button class="rie-b" type="button" data-k="rl" title="Rotate left 90°">${I.rl}<span class="t">Rotate Left</span></button>
          <button class="rie-b" type="button" data-k="rr" title="Rotate right 90°">${I.rr}<span class="t">Rotate Right</span></button>
          <input class="rie-rg rie-fine" type="range" min="-45" max="45" step="0.5" value="0" aria-label="Free rotation (degrees)" title="Free rotation"><span class="rie-val rie-fv">0°</span></div>
        <div class="rie-row"><span>Zoom</span>
          <button class="rie-b" type="button" data-k="zo" title="Zoom out">${I.zo}<span class="t">Zoom Out</span></button>
          <input class="rie-rg rie-zoom" type="range" min="0" max="1000" step="1" value="0" aria-label="Zoom">
          <button class="rie-b" type="button" data-k="zi" title="Zoom in">${I.zi}<span class="t">Zoom In</span></button><span class="rie-val rie-zv">100%</span>
          <button class="rie-b keep" type="button" data-k="reset" title="Undo all changes">${I.rs}<span class="t">Reset</span></button></div>
      </div>
      <div class="rie-ft"><p>Drag the picture to move it, drag the white corners/edges to crop, pinch or scroll to zoom.</p><div><button class="rie-b keep" type="button" data-k="cancel"><span class="t">Cancel</span></button><button class="rie-b pri keep" type="button" data-k="save" disabled><span class="t">Save / Apply</span></button></div></div>
    </div>`;
    const prevOverflow=document.body.style.overflow;document.body.style.overflow="hidden";
    document.body.appendChild(root);
    const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
    const stage=$(".rie-stage"),cv=$(".rie-cv"),ctx=cv.getContext("2d"),fr=$(".rie-fr"),msg=$(".rie-msg"),out=$(".rie-out"),octx=out.getContext("2d");
    const fine=$(".rie-fine"),zoom=$(".rie-zoom"),saveB=$('[data-k="save"]');
    let img=null,src=null,url=null,W=0,H=0,done=false,raf=0,ro=null;
    const S={q:0,fine:0,s:1,u:0,v:0,fx:0,fy:0,fw:100,fh:100,asp:"free"};

    function finish(v){if(done)return;done=true;cancelAnimationFrame(raf);ro&&ro.disconnect();document.removeEventListener("keydown",onKey,true);
      root.remove();document.body.style.overflow=prevOverflow;if(url)URL.revokeObjectURL(url);resolve(v)}
    function onKey(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();finish(null)}}
    document.addEventListener("keydown",onKey,true);

    /* ---------- geometry ---------- */
    const theta=()=>(S.q*90+S.fine)*Math.PI/180;
    const vw=()=>stage.clientWidth,vh=()=>stage.clientHeight;
    const pad=()=>vw()<500?18:34;
    const cs=()=>{const t=theta();return [Math.abs(Math.cos(t)),Math.abs(Math.sin(t))]};
    /* smallest scale at which the rotated image still covers a fw×fh frame */
    const minS=(fw,fh)=>{const [c,s]=cs();return Math.max((fw*c+fh*s)/W,(fw*s+fh*c)/H)};
    /* view vector -> image-local vector (undo rotation + scale) */
    const toImg=(dx,dy,s)=>{const t=-theta(),c=Math.cos(t),n=Math.sin(t);return [(dx*c-dy*n)/s,(dx*n+dy*c)/s]};
    function clampAll(){
      const m=minS(S.fw,S.fh);S.s=clamp(S.s,m,m*MAXZ);
      const [c,s]=cs(),ex=(S.fw*c+S.fh*s)/(2*S.s),ey=(S.fw*s+S.fh*c)/(2*S.s),mx=Math.max(0,W/2-ex),my=Math.max(0,H/2-ey);
      S.u=clamp(S.u,-mx,mx);S.v=clamp(S.v,-my,my);
    }
    const covers=(fw,fh,s,u,v)=>{const [c,n]=cs(),ex=(fw*c+fh*n)/(2*s),ey=(fw*n+fh*c)/(2*s);return ex<=W/2+1e-6&&ey<=H/2+1e-6&&Math.abs(u)<=W/2-ex+1e-6&&Math.abs(v)<=H/2-ey+1e-6};
    /* largest frame of the current shape that fits the window, centred; the picture is scaled with it so the crop stays the same */
    function fitFrame(){
      const aw=Math.max(40,vw()-2*pad()),ah=Math.max(40,vh()-2*pad()),k=Math.min(aw/S.fw,ah/S.fh);
      S.fw*=k;S.fh*=k;S.s*=k;S.fx=(vw()-S.fw)/2;S.fy=(vh()-S.fh)/2;clampAll();
    }
    function ratio(){const a=ASPECTS.find(x=>x[0]===S.asp);if(!a||!a[2])return 0;if(a[2]===-1)return S.q%2?H/W:W/H;return a[2]}
    function shapeFrame(r){
      /* new crop shape: the biggest frame of that shape, picture zoomed just enough to fill it */
      const aw=Math.max(40,vw()-2*pad()),ah=Math.max(40,vh()-2*pad());
      if(!r){const iw=S.q%2?H:W,ih=S.q%2?W:H;r=iw/ih}
      let fw=aw,fh=fw/r;if(fh>ah){fh=ah;fw=fh*r}
      S.fw=fw;S.fh=fh;S.fx=(vw()-fw)/2;S.fy=(vh()-fh)/2;S.s=minS(fw,fh);clampAll();
    }
    function reset(){S.q=0;S.fine=0;S.u=0;S.v=0;S.asp="free";S.fw=W;S.fh=H;S.s=1;fitFrame();S.s=minS(S.fw,S.fh);sync()}
    function zoomAt(px,py,k){
      const cx=S.fx+S.fw/2,cy=S.fy+S.fh/2,[a,b]=toImg(px-cx,py-cy,S.s),pu=S.u+a,pv=S.v+b;
      const m=minS(S.fw,S.fh);S.s=clamp(S.s*k,m,m*MAXZ);
      const [a2,b2]=toImg(px-cx,py-cy,S.s);S.u=pu-a2;S.v=pv-b2;clampAll();
    }

    /* ---------- drawing ---------- */
    function draw(){
      raf=0;if(!img)return;
      const d=window.devicePixelRatio||1,w=vw(),h=vh();
      if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
      ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#1b1b1b";ctx.fillRect(0,0,cv.width,cv.height);
      ctx.setTransform(d,0,0,d,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
      ctx.translate(S.fx+S.fw/2,S.fy+S.fh/2);ctx.rotate(theta());ctx.scale(S.s,S.s);ctx.drawImage(img,-W/2-S.u,-H/2-S.v);
      Object.assign(fr.style,{left:S.fx+"px",top:S.fy+"px",width:S.fw+"px",height:S.fh+"px"});
      /* live preview of the final picture */
      const [ow,oh]=outSize(),pk=Math.min(1,480/Math.max(ow,oh)),pw=Math.max(1,Math.round(ow*pk)),ph=Math.max(1,Math.round(oh*pk));
      if(out.width!==pw||out.height!==ph){out.width=pw;out.height=ph}
      render(octx,pw,ph,pw/(S.fw/S.s));
      $$(".rie-mc").forEach(m=>{const g=m.getContext("2d"),mw=m.width,mh=m.height,k=Math.max(mw/pw,mh/ph);
        g.fillStyle="#04061a";g.fillRect(0,0,mw,mh);g.imageSmoothingQuality="high";g.drawImage(out,(mw-pw*k)/2,(mh-ph*k)/2,pw*k,ph*k)});
      $(".rie-dim").textContent=`Final size: ${ow} × ${oh} px`+(S.fine||S.q%4?` · rotated ${((S.q%4+4)%4)*90+S.fine}°`:"");
      $(".rie-fv").textContent=(S.fine>0?"+":"")+S.fine+"°";fine.value=S.fine;
      const z=S.s/minS(S.fw,S.fh);zoom.value=Math.round(Math.log(z)/Math.log(MAXZ)*1000);$(".rie-zv").textContent=Math.round(z*100)+"%";
      $$("[data-asp]").forEach(b=>b.classList.toggle("on",b.dataset.asp===S.asp));
    }
    const sync=()=>{if(!raf)raf=requestAnimationFrame(draw)};
    /* exact output size in original pixels (resolution kept; only capped for browser canvas limits) */
    function outSize(){let w=S.fw/S.s,h=S.fh/S.s;const k=Math.min(1,MAX_SIDE/Math.max(w,h),Math.sqrt(MAX_AREA/(w*h)));return [Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))]}
    /* draw the cropped/rotated picture into a w×h canvas; q = output px per image px */
    function render(g,w,h,q){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
      g.translate(w/2,h/2);g.rotate(theta());g.scale(q,q);g.drawImage(img,-W/2-S.u,-H/2-S.v);g.setTransform(1,0,0,1,0,0)}
    const untouched=()=>S.q%4===0&&S.fine===0&&Math.abs(S.fw/S.s-W)<1&&Math.abs(S.fh/S.s-H)<1&&Math.abs(S.u)<.5&&Math.abs(S.v)<.5;

    /* ---------- pointer: drag picture, pinch zoom, crop handles ---------- */
    const P=new Map();let mode=null,st=null;
    const pos=e=>{const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
    stage.addEventListener("pointerdown",e=>{
      if(!img||e.button>0)return;e.preventDefault();
      try{stage.setPointerCapture(e.pointerId)}catch(_){}
      P.set(e.pointerId,pos(e));
      const h=e.target.closest&&e.target.closest("[data-h]");
      if(P.size===1&&h){mode="crop";st={h:h.dataset.h,p:pos(e),fx:S.fx,fy:S.fy,fw:S.fw,fh:S.fh,u:S.u,v:S.v}}
      else if(P.size===1){mode="pan";st={p:pos(e)}}
      else if(P.size===2){mode="pinch";const [a,b]=[...P.values()];st={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}}
      stage.classList.add("drag");
    });
    stage.addEventListener("pointermove",e=>{
      if(!P.has(e.pointerId))return;const p=pos(e);P.set(e.pointerId,p);
      if(mode==="pan"){const [a,b]=toImg(p[0]-st.p[0],p[1]-st.p[1],S.s);S.u-=a;S.v-=b;st.p=p;clampAll();sync()}
      else if(mode==="pinch"&&P.size>=2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        if(st.d>0)zoomAt(m[0],m[1],d/st.d);const [x,y]=toImg(m[0]-st.m[0],m[1]-st.m[1],S.s);S.u-=x;S.v-=y;clampAll();st.d=d;st.m=m;sync()}
      else if(mode==="crop")cropMove(p);
    });
    const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);
      if(mode==="crop"&&!P.size){fitFrame();sync()}
      if(!P.size){mode=null;stage.classList.remove("drag")}
      else if(P.size===1){mode="pan";st={p:[...P.values()][0]}}};
    stage.addEventListener("pointerup",up);stage.addEventListener("pointercancel",up);
    stage.addEventListener("wheel",e=>{if(!img)return;e.preventDefault();const [x,y]=pos(e);zoomAt(x,y,Math.exp(-clamp(e.deltaY,-120,120)*.0018));sync()},{passive:false});

    function cropMove(p){
      const h=st.h,dx=p[0]-st.p[0],dy=p[1]-st.p[1],r=ratio(),min=Math.min(48,st.fw,st.fh);
      let L=st.fx,T=st.fy,R=st.fx+st.fw,B=st.fy+st.fh;
      if(h.includes("w"))L=Math.min(L+dx,R-min);if(h.includes("e"))R=Math.max(R+dx,L+min);
      if(h.includes("n"))T=Math.min(T+dy,B-min);if(h.includes("s"))B=Math.max(B+dy,T+min);
      L=Math.max(L,0);T=Math.max(T,0);R=Math.min(R,vw());B=Math.min(B,vh());
      if(r){ /* keep the chosen shape */
        let w=R-L,hh=B-T;
        if(h.length===2){if(w/hh>r)w=hh*r;else hh=w/r;if(h.includes("w"))L=R-w;else R=L+w;if(h.includes("n"))T=B-hh;else B=T+hh}
        else if(h==="e"||h==="w"){hh=w/r;const cy=st.fy+st.fh/2;T=cy-hh/2;B=cy+hh/2}
        else{w=hh*r;const cx=st.fx+st.fw/2;L=cx-w/2;R=cx+w/2}
        if(L<0||T<0||R>vw()||B>vh())return;
      }
      /* the picture stays where it is on screen; only the frame moves. Find how far the frame may go while still fully on the picture */
      const tryF=t=>{const fx=st.fx+(L-st.fx)*t,fy=st.fy+(T-st.fy)*t,fw=st.fw+((R-L)-st.fw)*t,fh=st.fh+((B-T)-st.fh)*t;
        const [a,b]=toImg(fx+fw/2-(st.fx+st.fw/2),fy+fh/2-(st.fy+st.fh/2),S.s);return {fx,fy,fw,fh,u:st.u+a,v:st.v+b}};
      let f=tryF(1);
      if(!covers(f.fw,f.fh,S.s,f.u,f.v)){let lo=0,hi=1;for(let i=0;i<14;i++){const m=(lo+hi)/2,g=tryF(m);covers(g.fw,g.fh,S.s,g.u,g.v)?lo=m:hi=m}f=tryF(lo)}
      Object.assign(S,f);sync();
    }

    /* ---------- buttons ---------- */
    root.addEventListener("click",async e=>{
      const b=e.target.closest("button");if(!b||!root.contains(b))return;
      const k=b.dataset.k;
      if(k==="cancel")return finish(null);
      if(!img)return;
      if(b.dataset.asp){S.asp=b.dataset.asp;if(S.asp!=="free")shapeFrame(ratio());sync();return}
      const cx=S.fx+S.fw/2,cy=S.fy+S.fh/2;
      if(k==="rl"||k==="rr"){
        S.q+=k==="rr"?1:-1;
        if(S.asp==="free"||S.asp==="orig"){const w=S.fw;S.fw=S.fh;S.fh=w;fitFrame()}   // the crop turns with the picture
        else shapeFrame(ratio());                                                     // fixed shape (e.g. 4:5) stays upright
        sync();
      }
      else if(k==="zi"){zoomAt(cx,cy,1.25);sync()}
      else if(k==="zo"){zoomAt(cx,cy,1/1.25);sync()}
      else if(k==="reset")reset();
      else if(k==="save")save(b);
    });
    fine.addEventListener("input",()=>{S.fine=+fine.value;clampAll();sync()});
    zoom.addEventListener("input",()=>{const z=Math.pow(MAXZ,+zoom.value/1000),k=z*minS(S.fw,S.fh)/S.s;zoomAt(S.fx+S.fw/2,S.fy+S.fh/2,k);sync()});

    async function save(b){
      b.disabled=true;const t=b.querySelector(".t"),old=t.textContent;t.textContent="Saving…";
      try{
        if(untouched()&&src.file)return finish(src.file);   // nothing changed: keep the original file byte-for-byte
        const [w,h]=outSize(),c=document.createElement("canvas");c.width=w;c.height=h;
        render(c.getContext("2d"),w,h,w/(S.fw/S.s));
        let type=src.type==="image/png"?"image/png":src.type==="image/webp"?"image/webp":"image/jpeg";
        let blob=await toBlob(c,type,.95);
        if(!blob||blob.type!==type){type=type==="image/webp"?"image/jpeg":type;blob=await toBlob(c,type,.95)}   // older Safari cannot write WEBP
        if(!blob)throw new Error("The edited image could not be created.");
        finish(new File([blob],`${baseName(src.name)}-edited.${extOf(type)}`,{type,lastModified:Date.now()}));
      }catch(err){t.textContent=old;b.disabled=false;alert(err.message||String(err))}
    }

    /* ---------- load ---------- */
    (async()=>{
      try{
        src=await getSource(source);url=URL.createObjectURL(src.blob);img=await loadImage(url);if(done)return;
        W=img.naturalWidth;H=img.naturalHeight;if(!W||!H)throw new Error("This image is empty.");
        msg.remove();fr.hidden=false;saveB.disabled=false;reset();
        ro=new ResizeObserver(()=>{if(img){fitFrame();sync()}});ro.observe(stage);
      }catch(err){if(done)return;msg.textContent=err.message||String(err)}
    })();
  });
}
window.RaasImageEditor={open,isImage:f=>!!f&&(OK_TYPES.test(f.type||"")||(!f.type&&OK_EXT.test(f.name||"")))};
})();
