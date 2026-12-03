/* RAAS extras: per-element typography, extra colours, wallet 360 video playback, branding extras.
   Loaded by BOTH the storefront (index.html) and the admin (admin/index.html).
   - In the admin it only provides the element list + helpers (no storefront hooks run).
   - In the storefront it layers on top of the existing code; nothing existing is replaced on disk.
   All settings live inside the existing site_config row (key "ext"), so no database change is needed. */
(function(){
"use strict";

/* ---------- every editable text element (also used by the admin Visual Editor) ----------
   id: stable key saved in the database | sel: where it is on the page | text: config path of its wording (or null) */
const EL=[
 {id:"announce",g:"Header",l:"Announcement bar",sel:".announce",text:"announcement.items",kind:"list"},
 {id:"logo",g:"Header",l:"Header logo / brand name",sel:"#logo",text:"brand.name",kind:"text"},
 {id:"navHome",g:"Header",l:"Menu: Home",sel:"nav a[data-t=navHome]",text:"text.navHome",kind:"text"},
 {id:"navShop",g:"Header",l:"Menu: Shop",sel:"nav a[data-t=navShop]",text:"text.navShop",kind:"text"},
 {id:"navAbout",g:"Header",l:"Menu: About us",sel:"nav a[data-t=navAbout]",text:"text.navAbout",kind:"text"},
 {id:"navContact",g:"Header",l:"Menu: Contact",sel:"nav a[data-t=navContact]",text:"text.navContact",kind:"text"},
 {id:"search",g:"Header",l:"Search button",sel:"#sbtn",text:"text.search",kind:"text"},
 {id:"cart",g:"Header",l:"Cart button",sel:"#cbtn",text:"text.cart",kind:"text"},
 {id:"heroTitle",g:"Homepage",l:"Hero heading",sel:"#hTitle",text:"hero.title",kind:"text"},
 {id:"heroDesc",g:"Homepage",l:"Hero description",sel:"#hDesc",text:"hero.desc",kind:"textarea"},
 {id:"heroBtn",g:"Homepage",l:"Hero button",sel:"#hBtn",text:"hero.btnText",kind:"text"},
 {id:"ticker",g:"Homepage",l:"Moving text band",sel:".ticker",text:"ticker.words",kind:"list"},
 {id:"saleTitle",g:"Homepage",l:"Sale strip heading",sel:".sale h3",text:"sale.label",kind:"text"},
 {id:"bannerTitle",g:"Homepage",l:"Motion banner heading",sel:".btxt h2",text:"banner.title",kind:"text"},
 {id:"bannerText",g:"Homepage",l:"Motion banner text",sel:".btxt p",text:"banner.text",kind:"textarea"},
 {id:"homeTitles",g:"Homepage",l:"Homepage section headings (Shop by Category, New Arrivals...)",sel:".hs-head h2",text:null,note:"Wording: Website > All website texts."},
 {id:"collTitle",g:"Products",l:"Products section heading",sel:"#shop .head h2",text:"text.collectionTitle",kind:"text"},
 {id:"cardName",g:"Products",l:"Product name (cards)",sel:".pc h3",text:null,note:"Product names are edited under Products."},
 {id:"cardCat",g:"Products",l:"Product category (cards)",sel:".pc .cat",text:null,note:"Categories are edited under Categories."},
 {id:"cardPrice",g:"Products",l:"Product price (cards)",sel:".pc .pr",text:null,note:"Prices are edited under Products."},
 {id:"pdpTitle",g:"Product page",l:"Product page title",sel:"#pbody .info h1",text:null,note:"Open a product in the preview to see it."},
 {id:"pdpPrice",g:"Product page",l:"Product page price",sel:"#pbody .info .price",text:null,note:"Open a product in the preview to see it."},
 {id:"pdpDesc",g:"Product page",l:"Product page description",sel:"#pbody .info > p",text:null,note:"Open a product in the preview to see it."},
 {id:"aboutTitle",g:"About",l:"About heading",sel:".about h2",text:"text.aboutTitle",kind:"text"},
 {id:"aboutText",g:"About",l:"About description",sel:"#aboutTxt",text:"about.text",kind:"textarea"},
 {id:"contactInfo",g:"About",l:"Contact line (About section)",sel:"#contact",text:null,note:"Edit email / phone / address under \u201cMore content\u201d below."},
 {id:"footAbout",g:"Footer",l:"Footer text",sel:"#fAbout",text:"footer.about",kind:"textarea"},
 {id:"footHead",g:"Footer",l:"Footer column headings",sel:"footer h4",text:null,note:"Wording: Website > All website texts."},
 {id:"footLinks",g:"Footer",l:"Footer links",sel:"footer li",text:null,note:"Wording: Website > All website texts."},
 {id:"copyright",g:"Footer",l:"Copyright line",sel:".copy",text:"text.copyright",kind:"text"},
 {id:"btn",g:"Buttons",l:"All buttons (every button on the site)",sel:".btn",text:null,note:"Applies to every button. The hero button can also be styled on its own."}
];
/* order used when the visitor clicks inside the preview: most specific first */
const PICK_ORDER=["homeTitles","heroBtn","navHome","navShop","navAbout","navContact","search","cart","logo","heroTitle","heroDesc","saleTitle","bannerTitle","bannerText","collTitle","cardName","cardCat","cardPrice","pdpTitle","pdpPrice","pdpDesc","aboutTitle","aboutText","contactInfo","footAbout","footHead","footLinks","copyright","ticker","announce","btn"];

const EXT_DEFAULTS={
  /* bgMode: auto = detect transparency / solid background automatically, none = show the file exactly as it is,
     key = always remove the solid background colour, panel = never remove it: show the video on a panel of its own
     background colour (safest for dark clothes filmed on black). tolerance = how strongly the background colour is removed.
     hevc = optional transparent HEVC (.mov/.mp4) copy for Safari / iPhone, which cannot show WebM transparency. */
  wallet:{enabled:true,autoplay:true,loop:true,speed:1,bgMode:"auto",tolerance:18,hevc:""},
  styles:{},
  colors:{soft:"",muted:"",heading:"",nav:"",cardBg:"",border:"",navHover:"",linkHover:"",btnHoverBg:"",btnHoverText:""},
  brand:{favicon:"",tagline:"",description:"",syncName:true}
};
const SERIF=["Cormorant Garamond","Playfair Display","Cinzel","DM Serif Display","Libre Baskerville"];

function clone(o){return JSON.parse(JSON.stringify(o))}
function mergeExt(saved){
  const o=clone(EXT_DEFAULTS),s=saved&&typeof saved==="object"?saved:{};
  for(const k of Object.keys(o)){if(s[k]&&typeof s[k]==="object")Object.assign(o[k],s[k])}
  return o;
}
const cssStr=v=>String(v).replace(/[^a-zA-Z0-9#%.,() \-]/g,"");
function decl(s,withSize){
  const d=[];
  if(withSize&&+s.size>0)d.push(`font-size:${+s.size}px`);
  if(s.family)d.push(`font-family:'${cssStr(s.family)}',${SERIF.includes(s.family)?"Georgia,serif":"system-ui,sans-serif"}`);
  if(s.weight)d.push(`font-weight:${+s.weight||400}`);
  if(s.color&&/^#[0-9a-f]{3,8}$/i.test(s.color))d.push(`color:${s.color}`);
  if(s.align&&/^(left|center|right|justify)$/.test(s.align))d.push(`text-align:${s.align}`);
  if(s.lh!==""&&s.lh!=null&&+s.lh>0)d.push(`line-height:${+s.lh}`);
  if(s.ls!==""&&s.ls!=null&&!isNaN(+s.ls))d.push(`letter-spacing:${+s.ls}px`);
  return d;
}
/* the stylesheet that implements every saved style + extra colour; !important so it always wins over the base design */
function genCSS(ext){
  ext=mergeExt(ext);const out=[];
  for(const id in ext.styles){
    const el=EL.find(e=>e.id===id)||(id==="heroBtn"?{sel:"#hBtn"}:null),s=ext.styles[id];if(!el||!s)continue;
    const base="html body "+el.sel,notHover=id==="btn"||id==="heroBtn";
    const main=decl(s,true).map(x=>x+"!important").join(";");
    if(main){
      if(notHover&&s.color){
        const c=decl({...s,color:""},true).map(x=>x+"!important").join(";");
        if(c)out.push(`${base}{${c}}`);
        out.push(`${base}:not(:hover){color:${s.color}!important}`);
      }else out.push(`${base}{${main}}`);
    }
    if(+s.sizeT>0)out.push(`@media(max-width:1024px){${base}{font-size:${+s.sizeT}px!important}}`);
    if(+s.sizeM>0)out.push(`@media(max-width:600px){${base}{font-size:${+s.sizeM}px!important}}`);
  }
  /* the old detailed colour overrides (ext.colors) are replaced by the 4 simple website colours (look.*),
     so they are intentionally no longer applied here */
  return out.join("\n");
}
function fontsUsed(ext){
  const s=new Set();for(const id in (ext.styles||{})){const f=ext.styles[id]&&ext.styles[id].family;if(f)s.add(f)}return [...s];
}

/* ---------- wallet video transparency: analysis (used by the storefront AND the admin) ----------
   Looks at the outer edge of a video frame:
   - edge pixels are transparent            -> "alpha"  (real transparent video, e.g. WebM VP9 with alpha in Chrome/Firefox/Edge)
   - edge pixels are one solid colour       -> "solid"  (background removed but exported to MP4/WebM without alpha,
                                                         or a WebM-alpha file in Safari which ignores alpha)
   - edge pixels vary (a real scene)        -> "scene"  */
function edgeStats(d,w,h){
  const px=[];let low=0,n=0;
  const add=(x,y)=>{const i=(y*w+x)*4;n++;if(d[i+3]<200)low++;else px.push(i)};
  for(let x=0;x<w;x++){add(x,0);add(x,1);add(x,h-1);add(x,h-2)}
  for(let y=2;y<h-2;y++){add(0,y);add(1,y);add(w-1,y);add(w-2,y)}
  if(low/n>.25)return {kind:"alpha"};
  const med=c=>{const a=px.map(i=>d[i+c]).sort((x,y)=>x-y);return a[a.length>>1]||0};
  const key=[med(0),med(1),med(2)];
  const near=px.filter(i=>Math.hypot(d[i]-key[0],d[i+1]-key[1],d[i+2]-key[2])<42).length/Math.max(1,px.length);
  return {kind:near>.72?"solid":"scene",key,near};
}
const hex2=k=>"#"+k.map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
function analyzeVideo(src){
  return new Promise(res=>{
    const v=document.createElement("video");let done=false;
    const fin=r=>{if(done)return;done=true;clearTimeout(tm);try{v.removeAttribute("src");v.load()}catch(e){}res(r)};
    const tm=setTimeout(()=>fin({kind:"unknown"}),15000);
    if(!/^blob:/.test(src))v.crossOrigin="anonymous";
    v.muted=true;v.playsInline=true;v.preload="auto";
    v.onerror=()=>fin({kind:"error"});
    v.onloadeddata=()=>{const t=Math.min(.25,(v.duration||1)/3);if(Math.abs(v.currentTime-t)<.01)grab();else{v.onseeked=grab;v.currentTime=t}};
    function grab(){
      try{const c=document.createElement("canvas");c.width=96;c.height=96;const x=c.getContext("2d",{willReadFrequently:true});
        x.drawImage(v,0,0,96,96);const r=edgeStats(x.getImageData(0,0,96,96).data,96,96);if(r.key)r.hex=hex2(r.key);
        r.w=v.videoWidth;r.h=v.videoHeight;fin(r)}
      catch(e){fin({kind:"blocked"})}
    }
    v.src=src;
  });
}
window.RAAS_analyzeVideo=analyzeVideo;

window.RAAS_ELEMENTS=EL;window.RAAS_EXT_DEFAULTS=EXT_DEFAULTS;window.RAAS_extMerge=mergeExt;window.RAAS_genCSS=genCSS;

/* ---------- hero video renderer (used by the storefront AND by the admin "On the website" preview) ----------
   - real alpha video (WebM VP9 alpha / HEVC alpha): the <video> itself is shown, its transparency is kept.
   - solid background (e.g. MP4, which can never carry transparency): every frame is drawn on a WebGL canvas.
     The background is found by a flood fill from the frame edge using a TIGHT threshold that is measured from the
     video's own background noise, so dark fabric is never mistaken for background. Inside the garment the picture is
     fully opaque and shows the video's own colours (nothing of the page shines through, so nothing is bleached).
     Only the thin outline is blended (anti-aliased), with the background colour un-mixed from those edge pixels.
   - panel: no removal; the video is shown on a panel of its own background colour (safe fallback).
   Dec 2026 - 360 video white flashes / lag: "Automatic" no longer removes the background. A black suit filmed on black
   is almost the same colour as its background, so the flood fill ate into the fabric and the white page showed through
   (a different hole every frame = white flashes), and building that mask on every frame on the main thread made the
   playback stutter. Automatic now shows the video on a solid panel of its own background colour (#000 for this clip)
   from the very first paint: no white layer, no opacity fade, no per-frame work. Real transparent videos (alpha) are
   still shown transparent, and "Always remove the background" still keys (only when chosen in the admin).
   Dec 2026 (2) - ONLY THE GARMENT: a video exported on black (MP4 cannot store transparency) is drawn with
   mix-blend-mode:screen. Screen with pure black changes nothing, so the black background disappears completely
   into whatever is behind it (page colour, blue glow) while the garment keeps every pixel - no cut-out, no holes,
   no per-frame work. Used automatically for dark solid backgrounds; light backgrounds are still removed by keying.
   Why the old version washed the garment out: it treated every pixel within ~25% of black as "background"
   (threshold 64/255) and made it transparent. A black / charcoal suit is mostly darker than that, so the flood fill ran
   straight into the fabric and the white page showed through: only the bright highlights were left. */
const VS="attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FS="precision mediump float;varying vec2 u;uniform sampler2D v;uniform sampler2D m;uniform vec3 k;uniform float t;uniform float s;uniform float dk;"+
  "void main(){vec4 c=texture2D(v,u);float ca=smoothstep(t,t+s,distance(c.rgb,k));"+
  "float fg=1.-texture2D(m,u).r;"+                                                   // 1 = garment, 0 = background, smooth across the outline
  "float a=mix(max(smoothstep(.6,.95,fg),ca*smoothstep(.05,.5,fg)),ca,dk);"+         // garment = exactly opaque; outline = by colour
  "vec3 f=(a>.02&&a<.999)?clamp((c.rgb-k*(1.-a))/a,0.,1.):c.rgb;gl_FragColor=vec4(f*a,a);}";
function makeGL(cv){
  const gl=cv.getContext("webgl",{premultipliedAlpha:true,alpha:true,antialias:false,preserveDrawingBuffer:false});if(!gl)return null;
  const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,"p");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const tex=i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
    [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(p=>gl.texParameteri(gl.TEXTURE_2D,p[0],p[1]));return t};
  const tv=tex(0),tm=tex(1);gl.uniform1i(gl.getUniformLocation(pr,"v"),0);gl.uniform1i(gl.getUniformLocation(pr,"m"),1);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.clearColor(0,0,0,0);
  return {gl,tv,tm,uk:gl.getUniformLocation(pr,"k"),ut:gl.getUniformLocation(pr,"t"),us:gl.getUniformLocation(pr,"s"),ud:gl.getUniformLocation(pr,"dk")};
}
/* binary dilation with a (2r+1)x(2r+1) square, separable: dst[i]=1 when any src pixel within r is 1 */
function dilate(src,dst,tmp,w,h,r){
  for(let y=0;y<h;y++){const o=y*w;for(let x=0;x<w;x++){let v=0;for(let k=Math.max(0,x-r),e=Math.min(w-1,x+r);k<=e;k++)if(src[o+k]){v=1;break}tmp[o+x]=v}}
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){let v=0;for(let k=Math.max(0,y-r),e=Math.min(h-1,y+r);k<=e;k++)if(tmp[k*w+x]){v=1;break}dst[y*w+x]=v}
}
function initWallet(box){
  if(box._on)return;box._on=1;
  const v=box.querySelector("video"),cv=box.querySelector("canvas"),wantAuto=box.dataset.auto==="1";
  let mode=box.dataset.mode||"auto",G=null,key=null,dark=false,mw=0,mh=0,sx=null,sctx=null,fr=null,fctx=null,mask=null,bg=null,near=null,q=null,t1=null,t2=null,decided=false,lim=16,first=true;
  const tol=Math.min(60,Math.max(2,+box.dataset.tol||18));
  const set=st=>{box.classList.remove("native","key","plain","panel","blend");box.classList.add(st);box.classList.add("ok")};
  /* panel = the box itself is painted in the video's own background colour (black until known), so a frame that is not
     decoded yet, a loop restart or a seek can never show the white page */
  const panel=()=>{const c=key?hex2(key):"#000000";box.style.backgroundColor=c;v.style.backgroundColor="transparent";set("panel")};
  if(mode==="none"){set("native");decided=true}
  else if(mode==="panel"){box.classList.add("panel","ok")}          // panel: solid panel from the first paint
  /* screen-blending a black background only hides it on a DARK page; on a light page it would also wash out the garment,
     so a light website colour falls back to the solid black panel */
  const pageDark=(()=>{const pc=box.dataset.page||getComputedStyle(document.documentElement).getPropertyValue("--bg")||"",m=/#([0-9a-f]{6})/i.exec(pc);
    if(!m)return true;const n=parseInt(m[1],16);return (.2126*(n>>16)+.7152*(n>>8&255)+.0722*(n&255))/255<.35})();
  if(mode==="auto"){box.classList.add(pageDark?"blend":"panel","ok")}   // auto: black background assumed from the first paint
  const blend=()=>{box.style.backgroundColor="";if(pageDark)set("blend");else{box.style.backgroundColor="#000000";set("panel")}};
  const failsafe=setTimeout(()=>{if(!decided){decided=true;mode==="key"?set("plain"):mode==="auto"?blend():panel()}},7000);
  function decide(){
    if(decided||v.readyState<2)return;
    if(box.dataset.nocors==="1"){decided=true;clearTimeout(failsafe);mode==="key"?set("plain"):mode==="auto"?blend():panel();return}   // cannot read pixels: keep blend (black background convention)
    let r;try{const c=document.createElement("canvas");c.width=c.height=96;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(v,0,0,96,96);r=edgeStats(x.getImageData(0,0,96,96).data,96,96)}
    catch(e){r={kind:"blocked"}}
    decided=true;clearTimeout(failsafe);
    if(r.kind==="alpha"&&mode!=="key"){box.style.backgroundColor="";set("native");return}   // real transparent video
    if(r.key&&r.kind==="solid")key=r.key;
    if(mode==="panel"){panel();return}
    if(mode==="auto"){
      if(r.kind==="blocked"||!r.key||(r.kind==="solid"&&Math.max(...r.key)<=48)){blend();return}   // black / very dark background: blend it away
      if(r.kind!=="solid"){panel();return}                             // a real scene: nothing to remove, show it on a panel
      key=r.key;startKey();return                                      // light / coloured studio background: remove it
    }
    if(r.kind==="blocked"||!r.key){set("plain");return}
    key=r.key;startKey();
  }
  function startKey(){
    try{G=makeGL(cv)}catch(e){console.warn("RAAS hero video: WebGL unavailable",e);G=null}
    if(!G){panel();return}
    const vw=v.videoWidth||720,vh=v.videoHeight||720,sc=Math.min(1,1600/Math.max(vw,vh));
    cv.width=Math.round(vw*sc);cv.height=Math.round(vh*sc);G.gl.viewport(0,0,cv.width,cv.height);
    fr=document.createElement("canvas");fr.width=cv.width;fr.height=cv.height;fctx=fr.getContext("2d");   // one frozen frame feeds BOTH the mask and the picture
    const ms=Math.min(1,400/Math.max(vw,vh));mw=Math.max(16,Math.round(vw*ms));mh=Math.max(16,Math.round(vh*ms));
    sx=document.createElement("canvas");sx.width=mw;sx.height=mh;sctx=sx.getContext("2d",{willReadFrequently:true});
    const n=mw*mh;mask=new Uint8Array(n);bg=new Uint8Array(n);near=new Uint8Array(n);q=new Int32Array(n);t1=new Uint8Array(n);t2=new Uint8Array(n);
    /* Dark video background + dark website background: black melts into the page colour, so a per-colour blend is used. */
    const pc=box.dataset.page||getComputedStyle(document.documentElement).getPropertyValue("--bg")||"",pb=/#([0-9a-f]{6})/i.exec(pc),pn=pb?parseInt(pb[1],16):0;
    const pageL=pb?(.2126*(pn>>16)+.7152*(pn>>8&255)+.0722*(pn&255))/255:1;
    dark=Math.max(key[0],key[1],key[2])<=48&&pageL<.25;
    G.gl.uniform3f(G.uk,key[0]/255,key[1]/255,key[2]/255);G.gl.uniform1f(G.ud,dark?1:0);
    if(dark){G.gl.uniform1f(G.ut,.03);G.gl.uniform1f(G.us,.06+tol/500);mask.fill(255);upMask()}
    draw();
    if(!G)return;
    if(!dark&&box.dataset.mode!=="key"){            // safe fallback: the removal would leave (almost) nothing, or nothing to remove
      let f=0;for(let i=0;i<mask.length;i++)if(mask[i]<128)f++;f/=mask.length;
      if(f<.02){G=null;panel();return}
      if(f>.985){G=null;set("plain");return}
    }
    set("key");loop();
  }
  /* background noise of THIS video: how far real background pixels at the frame edge stray from the key colour */
  function measure(d){
    const ds=[],add=i=>{const j=i*4,x=Math.hypot(d[j]-key[0],d[j+1]-key[1],d[j+2]-key[2]);if(x<60)ds.push(x)};
    for(let x=0;x<mw;x++){add(x);add(mw+x);add((mh-1)*mw+x);add((mh-2)*mw+x)}for(let y=2;y<mh-2;y++){add(y*mw);add(y*mw+1);add(y*mw+mw-1);add(y*mw+mw-2)}
    ds.sort((a,b)=>a-b);const p95=ds.length?ds[Math.floor(ds.length*.95)]:4;
    lim=Math.min(70,Math.max(6,p95+3+tol*.5));     // default strength 18 -> about 12-18 levels above the background noise
    G.gl.uniform1f(G.ut,lim/255);G.gl.uniform1f(G.us,Math.max(10,lim)/255);
  }
  function buildMask(){
    sctx.clearRect(0,0,mw,mh);sctx.drawImage(fr,0,0,mw,mh);const d=sctx.getImageData(0,0,mw,mh).data,n=mw*mh;
    if(first)measure(d);
    const l2=lim*lim;
    for(let i=0,j=0;i<n;i++,j+=4){const a=d[j]-key[0],b=d[j+1]-key[1],c=d[j+2]-key[2];near[i]=a*a+b*b+c*c<l2?1:0}
    /* background = near-key pixels CONNECTED to the frame edge (dark parts enclosed by the garment are kept) */
    bg.fill(0);let h=0,t=0;const push=i=>{if(near[i]&&!bg[i]){bg[i]=1;q[t++]=i}};
    for(let x=0;x<mw;x++){push(x);push((mh-1)*mw+x)}for(let y=0;y<mh;y++){push(y*mw);push(y*mw+mw-1)}
    while(h<t){const i=q[h++],x=i%mw;if(x>0)push(i-1);if(x<mw-1)push(i+1);if(i>=mw)push(i-mw);if(i<n-mw)push(i+mw)}
    /* close small notches that a black shadow on the outline would cut into the garment:
       garment grown by R then shrunk by R (background is never added, only tiny gaps are filled) */
    const R=Math.max(1,Math.round(Math.max(mw,mh)/220));
    for(let i=0;i<n;i++)t2[i]=bg[i]?0:1;
    dilate(t2,near,t1,mw,mh,R);                     // near = garment grown
    for(let i=0;i<n;i++)t2[i]=near[i]?0:1;
    dilate(t2,near,t1,mw,mh,R);                     // near = background of the closed garment
    for(let i=0;i<n;i++){const m=near[i]&&bg[i]?255:0;mask[i]=first?m:(mask[i]+m*2)/3|0}   // light smoothing over time: no flicker on the outline
    first=false;
  }
  function upMask(){const gl=G.gl;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,G.tm);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,mw,mh,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,mask)}
  function draw(){
    if(!G||v.readyState<2)return;
    try{fctx.clearRect(0,0,fr.width,fr.height);fctx.drawImage(v,0,0,fr.width,fr.height);if(!dark){buildMask();upMask()}}
    catch(e){console.warn("RAAS hero video",e);G=null;panel();return}
    const gl=G.gl;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,G.tv);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fr);
    gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  let last=-1;
  function loop(){
    if(!box.isConnected||!G)return;
    if(v.requestVideoFrameCallback){v.requestVideoFrameCallback(()=>{draw();loop()});return}
    requestAnimationFrame(()=>{if(v.currentTime!==last){last=v.currentTime;draw()}loop()});
  }
  v.addEventListener("loadeddata",()=>{decide();if(G)draw()});
  v.addEventListener("seeked",()=>{if(G)draw()});
  if(v.readyState>=2)decide();
  let inView=true;
  if(wantAuto){const kick=()=>{if(box.isConnected&&v.paused&&inView&&!document.hidden){const p=v.play();if(p&&p.catch)p.catch(()=>{})}};v.addEventListener("canplay",kick);kick();
    /* save CPU / battery: pause while the hero is scrolled away or the tab is hidden */
    if("IntersectionObserver" in window){const io=new IntersectionObserver(es=>{inView=es[es.length-1].isIntersecting;if(!box.isConnected){io.disconnect();return}inView?kick():v.pause()},{threshold:0});io.observe(box)}
    document.addEventListener("visibilitychange",()=>{if(!box.isConnected)return;document.hidden?v.pause():kick()})}
  box.addEventListener("click",()=>{if(v.paused){const p=v.play();if(p&&p.catch)p.catch(()=>{})}else if(!wantAuto)v.pause()});
}
window.RAAS_initWallet=initWallet;

/* ===================== storefront-only hooks ===================== */
if(!document.getElementById("stage")||typeof applyAll!=="function")return;   // not the storefront: stop here

const wal=()=>Object.assign({},EXT_DEFAULTS.wallet,(CFG.ext&&CFG.ext.wallet)||{});

/* 1) Hero wallet video: honours enable/disable, autoplay, loop and speed; falls back to the fallback image */
const _mediaList=mediaList;
mediaList=function(){
  const w=wal(),m=HERO_MEDIA,keep=m.type,has=m.video||m.videoMobile;
  try{
    if(w.enabled===false&&keep==="video")m.type=(m.image||(SETTINGS.hero&&SETTINGS.hero.image))?"image":"products";
    else if(w.enabled!==false&&has&&keep!=="video")m.type="video";            // an uploaded wallet video always shows
    return _mediaList();
  }finally{m.type=keep}
};
/* The wallet video is drawn as an isolated object: no rectangle, no frame.
   No poster image is used on purpose: a poster is a flat rectangle and would show before the first frame. */
const UA=navigator.userAgent,APPLE_WEBKIT=(/AppleWebKit/.test(UA)&&!/Chrome|Chromium|Edg|Android|OPR/.test(UA))||/CriOS|FxiOS|EdgiOS/.test(UA);
const _mvHTML=mvHTML;
mvHTML=function(v){
  if(v.kind!=="video")return _mvHTML(v);
  const w=wal(),auto=w.autoplay!==false&&!RM.matches,loop=w.loop!==false,rate=Math.min(4,Math.max(.1,+w.speed||1));
  const hevc=APPLE_WEBKIT&&w.hevc&&!mq.matches?w.hevc:"",src=hevc||v.src;     // Safari / iPhone: real transparent HEVC copy if uploaded
  return `<div class="fl"><div class="wv ${hevc?"native":""}" data-mode="${hevc?"none":esc(w.bgMode||"auto")}" data-tol="${+w.tolerance||18}" data-auto="${auto?1:0}">`+
    `<video src="${esc(src)}" crossorigin="anonymous" data-cors="1" muted playsinline preload="auto" ${loop?"loop":""} ${auto?"autoplay":""} disablepictureinpicture disableremoteplayback data-rate="${rate}"></video><canvas aria-hidden="true"></canvas></div></div>`;
};
document.addEventListener("loadedmetadata",e=>{const v=e.target;if(v&&v.tagName==="VIDEO"&&v.dataset.rate)v.playbackRate=+v.dataset.rate},true);
document.addEventListener("error",e=>{                                         // broken video file -> show the fallback image / built-in wallet
  const v=e.target;if(!v||v.tagName!=="VIDEO"||!v.closest("#media"))return;
  if(v.dataset.cors==="1"){                                                     // storage without CORS headers: retry plainly (no pixel processing possible)
    v.dataset.cors="0";v.removeAttribute("crossorigin");const s=v.getAttribute("src");v.removeAttribute("src");v.load();v.setAttribute("src",s);v.load();
    const b=v.closest(".wv");if(b)b.dataset.nocors="1";return;
  }
  const img=HERO_MEDIA.image||(SETTINGS.hero&&SETTINGS.hero.image),fl=v.closest(".fl");
  if(fl)fl.outerHTML=img?`<div class="fl"><img src="${esc(img)}" alt="" decoding="async"></div>`:mvHTML({kind:"products"});
},true);
/* do not restart the hero media while only unrelated settings change (keeps the video smooth during live editing) */
const _buildMedia=buildMedia;let sig="";
buildMedia=function(){
  /* the signature uses the files that will actually be shown (not the screen size), so rotating a phone / resizing across
     the tablet breakpoint keeps the same <video> playing instead of re-creating it */
  const h=CFG.hero,s=JSON.stringify([h.mediaType,h.image,h.imageMobile,h.video,h.videoMobile,h.poster,h.views,h.viewInterval,h.sampleText,wal(),mediaList().map(x=>x.kind+":"+(x.src||"")),APPLE_WEBKIT&&!mq.matches]);
  if(s===sig&&$("#media").children.length)return;
  sig=s;_buildMedia();
};

new MutationObserver(()=>document.querySelectorAll("#media .wv").forEach(initWallet)).observe(document.getElementById("media"),{childList:true,subtree:true});

/* 2) wrap applyAll: derive brand-name sync before drawing, then apply extras after */
const _applyAll=applyAll;
applyAll=function(){
  try{deriveBrand()}catch(e){console.warn("RAAS extras (brand)",e)}
  _applyAll.apply(this,arguments);
  try{applyExt()}catch(e){console.warn("RAAS extras",e)}
};
const DT=window.RAAS_DEFAULTS.text;
function deriveBrand(){
  const x=mergeExt(CFG.ext),n=(CFG.brand&&CFG.brand.name)||"RAAS";
  if(!x.brand.syncName||n==="RAAS")return;
  if(CFG.motion.loaderText==="RAAS")CFG.motion.loaderText=n;
  if(CFG.hero.sampleText==="RAAS")CFG.hero.sampleText=n;
  if(CFG.text.copyright===DT.copyright)CFG.text.copyright="\u00a9 "+n+". All rights reserved.";
  if(CFG.text.aboutTitle===DT.aboutTitle)CFG.text.aboutTitle="About "+n;
}
const loaded=new Set();
function loadFamilies(list){list.forEach(n=>{if(loaded.has(n))return;loaded.add(n);const l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family="+encodeURIComponent(n).replace(/%20/g,"+")+":wght@400;500;600;700&display=swap";document.head.appendChild(l)})}
function setHead(sel,make,attr,val){let e=document.head.querySelector(sel);if(!val){if(e&&e.dataset.raas)e.remove();return}if(!e){e=make();e.dataset.raas="1";document.head.appendChild(e)}e.setAttribute(attr,val)}
let HI=null;
function applyExt(){
  const x=mergeExt(CFG.ext);
  let st=document.getElementById("raas-ext");if(!st){st=document.createElement("style");st.id="raas-ext";document.head.appendChild(st)}
  st.textContent=genCSS(x);
  loadFamilies(fontsUsed(x));
  const n=(CFG.brand&&CFG.brand.name)||"RAAS",b=x.brand;
  if(b.tagline)document.title=n+" \u2014 "+b.tagline;   // SEO: otherwise keep the <title> written in index.html
  setHead('link[rel~="icon"]',()=>{const l=document.createElement("link");l.rel="icon";return l},"href",b.favicon);
  const desc=b.description||"";   // SEO: only override the meta description when set in Admin > Branding
  let md=document.head.querySelector('meta[name="description"]');if(md&&desc)md.setAttribute("content",desc);
  const fl=document.getElementById("flogo");
  let tg=document.getElementById("raas-tagline");
  if(b.tagline&&fl){if(!tg){tg=document.createElement("p");tg.id="raas-tagline";tg.style.cssText="margin-top:10px;font-size:13px;letter-spacing:.12em;opacity:.8";fl.after(tg)}tg.textContent=b.tagline}else if(tg)tg.remove();
  const fa=document.getElementById("fAbout");if(fa&&!(CFG.footer&&CFG.footer.about)&&b.description)fa.textContent=b.description;
  if(PREVIEW)mark();
}

/* 3) preview-only helpers: click an element in the preview to select it in the admin editor */
if(PREVIEW){
  const s=document.createElement("style");
  s.textContent="[data-raas-hi]{outline:2px solid #2f7bff!important;outline-offset:3px}[data-raas-hv]{outline:1px dashed #2f7bff!important;outline-offset:3px}"+
   "body .hero h1 .w i{animation:none!important;transform:none!important}body .hero p,body .hero .btn{animation:none!important}body .hero .btn{opacity:1!important}body .mv.first{animation:none!important}";
  document.head.appendChild(s);
  let sel=true;
  const byId=id=>(EL.find(e=>e.id===id)||{}).sel;
  const pickAt=t=>{if(!t||!t.closest)return null;for(const id of PICK_ORDER){const q=byId(id);if(q&&t.closest(q))return id}return null};
  window.mark=function mark(){
    document.querySelectorAll("[data-raas-hi]").forEach(e=>e.removeAttribute("data-raas-hi"));
    if(HI){const q=byId(HI);if(q)document.querySelectorAll(q).forEach(e=>e.setAttribute("data-raas-hi",""))}
  };
  addEventListener("click",e=>{
    if(!sel)return;const id=pickAt(e.target);if(!id)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    parent.postMessage({raasSelect:id},"*");
  },true);
  addEventListener("mouseover",e=>{
    document.querySelectorAll("[data-raas-hv]").forEach(x=>x.removeAttribute("data-raas-hv"));
    if(!sel)return;const id=pickAt(e.target);if(!id)return;const q=byId(id),el=e.target.closest(q);if(el)el.setAttribute("data-raas-hv","")
  });
  addEventListener("message",e=>{
    if(e.source!==window.parent||!e.data)return;
    if("raasMode" in e.data)sel=!!e.data.raasMode.select;
    if("raasHi" in e.data){
      HI=e.data.raasHi;mark();
      const q=HI&&byId(HI),el=q&&document.querySelector(q);
      if(el&&el.offsetParent){const r=el.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)el.scrollIntoView({behavior:"smooth",block:"center"})}
    }
    if("raasStyle" in e.data){                                              // admin asks for the real computed style of an element
      const q=byId(e.data.raasStyle),el=q&&document.querySelector(q);
      if(el){const c=getComputedStyle(el);parent.postMessage({raasStyleInfo:{id:e.data.raasStyle,size:parseFloat(c.fontSize),family:c.fontFamily,weight:c.fontWeight,color:c.color,align:c.textAlign,lh:c.lineHeight,ls:c.letterSpacing,fs:parseFloat(c.fontSize)}},"*")}
    }
  });
}else window.mark=function(){};

/* if the page already finished its first draw before this file loaded, apply once now */
if(document.body.classList.contains("ready")||document.querySelector("#hTitle .w")){try{applyExt();buildMedia()}catch(e){}}
document.querySelectorAll("#media .wv").forEach(initWallet);

/* ---------- SEO (storefront only): dynamic image alt text, product structured data, ?q= search link ---------- */
(function seo(){
  if(!document.getElementById("grid")||!document.getElementById("hTitle"))return;   // not the storefront
  const SITE="https://raas25.netlify.app/",BRAND="RAAS";
  const txt=s=>{const t=document.createElement("textarea");t.innerHTML=String(s==null?"":s);return t.value.replace(/\s+/g," ").trim()};
  const one=(el,sel)=>{const x=el.querySelector(sel);return x?txt(x.textContent):""};

  /* 1. descriptive alt text for images that are created from database products */
  function fixAlts(){
    document.querySelectorAll("#grid .pc").forEach(pc=>{
      const name=one(pc,"h3"),cat=one(pc,".cat");
      if(!name)return;
      const base=name+(cat?" – "+cat:"")+" | "+BRAND;
      pc.querySelectorAll("img").forEach((im,i)=>{if(!im.getAttribute("alt")||im.dataset.seoAlt){im.alt=base+(i?" (alternate view)":"");im.dataset.seoAlt="1"}});
      pc.querySelectorAll("svg.garment").forEach(sv=>{if(!sv.hasAttribute("role")){sv.setAttribute("role","img");sv.setAttribute("aria-label",base)}});
    });
    const info=document.querySelector("#pbody .info");
    if(info){
      const name=one(info,"h1"),cat=info.firstElementChild?txt(info.firstElementChild.textContent):"";
      if(name){
        const base=name+(cat&&cat!==name?" – "+cat:"")+" | "+BRAND;
        document.querySelectorAll("#pbody img").forEach((im,i)=>{if(!im.getAttribute("alt")||im.dataset.seoAlt){im.alt=base+" – photo "+(i+1);im.dataset.seoAlt="1"}});
      }
    }
    document.querySelectorAll("#media img").forEach(im=>{
      const a=im.getAttribute("alt")||"";
      if(im.closest(".collage"))return;   // hero collage: the product name is already the alt text
      if(!a||im.dataset.seoAlt||/^RAAS\b/.test(a)&&!/kids/.test(a)){
        const label=a.replace(/^RAAS\s*/,"").trim();
        im.alt=BRAND+" – "+(label?label+" view":"premium kids clothing for boys and girls");im.dataset.seoAlt="1";
      }
    });
  }

  /* 2. Product / ItemList structured data built from the products loaded from the database;
        also adds social links, phone and email (from Admin > Contact) to the brand schema */
  let lastLD="";
  function buildLD(){
    try{
      const P=(typeof PRODUCTS!=="undefined"&&PRODUCTS)||[];
      if(P.length){
        const catName=id=>{const c=(typeof SETTINGS!=="undefined"&&SETTINGS.categories||[]).find(x=>x.id===id);return c?txt(c.name):""};
        const items=P.slice(0,50).map((p,i)=>{
          const img=[p.image,...(p.colours||[]).flatMap(c=>c.images||[])].find(u=>u&&/^https?:/i.test(u));
          const price=typeof eff==="function"?eff(p):p.price;
          const prod={"@type":"Product","name":txt(p.name),"brand":{"@type":"Brand","name":"RAAS"}};
          const d=txt(p.description).slice(0,300);if(d)prod.description=d;
          if(p.sku)prod.sku=txt(p.sku);
          const c=catName(p.category);if(c)prod.category=c;
          if(img)prod.image=img;
          prod.url=SITE+"#p/"+p.id;
          if(price!=null&&!isNaN(price))prod.offers={"@type":"Offer","url":SITE+"#p/"+p.id,"priceCurrency":"PKR","price":String(price),
            "itemCondition":"https://schema.org/NewCondition",
            "availability":(p.colours||[]).some(x=>x.inStock)?"https://schema.org/InStock":"https://schema.org/OutOfStock"};
          return {"@type":"ListItem","position":i+1,"item":prod};
        });
        const json=JSON.stringify({"@context":"https://schema.org","@type":"ItemList","name":"RAAS – All Products","url":SITE+"#c/all","itemListElement":items});
        if(json!==lastLD){
          lastLD=json;
          let el=document.getElementById("raas-ld-products");
          if(!el){el=document.createElement("script");el.type="application/ld+json";el.id="raas-ld-products";document.head.appendChild(el)}
          el.textContent=json;
        }
      }
      const org=document.getElementById("raas-ld-org");
      if(org&&typeof CFG!=="undefined"&&CFG.contact&&!org.dataset.done){
        const c=CFG.contact,data=JSON.parse(org.textContent),node=data["@graph"][0];
        const same=[c.instagram,c.facebook,c.tiktok,c.youtube].filter(u=>/^https?:\/\//i.test(u||""));
        if(same.length)node.sameAs=same;
        if(c.phone)node.telephone=String(c.phone);
        if(c.email)node.email=String(c.email);
        if(same.length||c.phone||c.email){org.textContent=JSON.stringify(data);org.dataset.done="1"}
      }
    }catch(e){}
  }

  let raf=0,tm=0;
  new MutationObserver(()=>{
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;fixAlts()});
    clearTimeout(tm);tm=setTimeout(buildLD,400);
  }).observe(document.body,{childList:true,subtree:true});
  fixAlts();setTimeout(buildLD,1500);

  /* 3. makes the schema's search URL (https://raas25.netlify.app/?q=suits) work: fills the search box and shows results */
  const q0=new URLSearchParams(location.search).get("q");
  if(q0){
    let tries=0;const iv=setInterval(()=>{
      const ready=typeof PRODUCTS!=="undefined"&&PRODUCTS.length;
      if(ready||++tries>40){
        clearInterval(iv);
        const i=document.getElementById("q");
        if(i){i.value=q0;i.dispatchEvent(new Event("input"));const b=document.getElementById("search");if(b)b.classList.add("on");
          const sh=document.getElementById("shop");if(sh)sh.scrollIntoView()}
      }
    },250);
  }
})();
})();
