/* RAAS shared configuration: defaults + the schema the Admin uses to build its forms.
   Every value below can be changed from Admin > Website. Saved values (Supabase table
   site_config) are merged over these defaults, so a missing value never breaks the site. */
(function(){
const D={
  /* the 4 simple website colours + fonts. Defaults: black & white (#FFFFFF / #F8F8F8 surfaces, #1A1A1A text, #000000 buttons, #666666 secondary text), elegant serif headings. */
  look:{bg:"#000000",section:"#080b2b",text:"#ffffff",accent:"#303bff",headFont:"Cormorant Garamond",bodyFont:"Jost",radius:4},
  brand:{name:"RAAS",logoUrl:"",logoHeight:30,footerLogoUrl:"",footerLogoHeight:26},
  theme:{primary:"#000000",secondary:"#ffffff",bg:"#ffffff",text:"#0a0a0a",btn:"#000000",btnText:"#ffffff",header:"#ffffff",footer:"#000000",accent:"#000000",
         headFont:"Cormorant Garamond",bodyFont:"Inter",headSize:100,bodySize:15,radius:0,spacing:100,columns:4},
  announcement:{enabled:true,items:["Free delivery on all products","Cash on Delivery across Pakistan"]},
  hero:{title:"Little Styles. *Big Personalities.*",desc:"Premium clothing for little ones, thoughtfully designed for comfort, quality and everyday style.",btnText:"SHOP COLLECTION",btnLink:"#c/all",
        btn2Text:"EXPLORE RAAS",btn2Link:"#about",stats:["Free Delivery|On all products","Cash on Delivery|Across Pakistan"],
        /* products = a collage of your own product photos (featured first). image / video = your own upload. 3d = drawn sample garment */
        mediaType:"products",image:"",imageMobile:"",video:"",videoMobile:"",poster:"",views:[],viewInterval:4800,sampleText:"RAAS",bgVideo:"",bgImage:"",bgOpacity:40,layers:[]},
  motion:{loader:false,loaderText:"RAAS",loaderImage:"",loaderMs:1200,reveal:true,mask:true,cardReveal:false,cursor:false,magnetic:false,shine:false,float:false,parallax:false,glow:false,ticker:true,speed:1},
  ticker:{words:["New Arrivals","Tracksuits","Frock Sets","Hoodies","Everyday Essentials"]},
  /* homepage order. The sale campaign banner is always shown at the very top while a campaign is live (Admin > Sale & Campaigns). */
  /* "Shop by Category", "Shop by Age" and "Best Sellers" were removed from the homepage (Dec 2026); saved settings that still list them are cleaned in RAAS_merge. */
  sections:[{id:"newArrivals",show:false},{id:"sale",show:true},{id:"shop",show:true},
    {id:"why",show:true},{id:"reviews",show:true},{id:"instagram",show:true},{id:"about",show:true},{id:"newsletter",show:true},{id:"ticker",show:false},{id:"banner",show:false}],
  /* Age groups for the "Age Group" filter on product listings: a product is in a group when one of its "Age Group / Kids Size" values falls inside from..to (years). */
  ageGroups:[{label:"0–2 Years",from:0,to:2,image:""},{label:"4–6 Years",from:4,to:6,image:""},{label:"6–8 Years",from:6,to:8,image:""},{label:"8–12 Years",from:8,to:12,image:""}],
  /* Why Choose RAAS: list ONLY what RAAS really offers. icon: quality | fabric | style | delivery | cod | secure | returns | heart */
  why:[{icon:"quality",title:"Quality Clothing",text:"Pieces chosen for quality, neat finishing and lasting wear."},
       {icon:"fabric",title:"Comfortable Fabrics",text:"Soft, comfortable fabrics made for busy little days."},
       {icon:"style",title:"Carefully Selected Styles",text:"Clean, modern designs for boys and girls."},
       {icon:"delivery",title:"Free Delivery",text:"Free delivery on all products."},
       {icon:"cod",title:"Cash on Delivery",text:"Pay when your order arrives, anywhere in Pakistan."}],
  /* Instagram / social gallery: your real posts only (image + link). Empty = section hidden. */
  instagram:{handle:"",items:[]},
  /* Size guide (product page). Each chart: name, target (all or cat:<slug>), table = one row per line, cells separated by | (first line = headings).
     Use your own verified measurements. No chart = the Size Guide link is hidden. */
  sizeGuide:{note:"",charts:[]},
  banner:{media:"",poster:"",height:60,overlay:40,title:"",text:"",btnText:"",btnLink:"#shop",textColor:"#ffffff"},
  secColors:{headText:"#0a0a0a",annBg:"#000000",annText:"#ffffff",heroBg:"#000000",heroText:"#ffffff",tickBg:"#ffffff",tickText:"#0a0a0a",saleBg:"#f4f4f4",saleText:"#0a0a0a",shopBg:"#ffffff",shopText:"#0a0a0a",aboutBg:"#f4f4f4",aboutText:"#0a0a0a",footText:"#ffffff",pdpBg:"#ffffff"},
  sizes:{heroTitle:100,heroDesc:100,sectionTitle:100,nav:100,button:100,announce:100,ticker:100,cardName:100,cardPrice:100,pdpTitle:100,pdpPrice:100,about:100,footer:100},
  sale:{enabled:false,label:"Sale",percent:10,endsAt:""},
  about:{text:"RAAS is a premium kids clothing brand for boys and girls. We bring together comfortable fabrics, clean designs and an easy fit, so little ones can look their best every day."},
  contact:{email:"",phone:"",whatsapp:"",instagram:"",facebook:"",tiktok:"",youtube:"",address:""},
  delivery:{charge:0,freeAbove:"",info:"Free delivery on all products. Cash on Delivery across Pakistan."},
  policies:{privacy:"",returns:""},
  footer:{about:"Premium, minimal clothing for boys and girls."},
  text:{navHome:"HOME",navShop:"SHOP",navAbout:"ABOUT US",navContact:"CONTACT",search:"SEARCH",searchPlaceholder:"Search kids clothing",cart:"CART",menu:"MENU",
    collectionTitle:"All Products",emptyShop:"No products here yet.",sizes:"Sizes",fitDetails:"PRODUCT DETAILS",sortNew:"Newest First",sortLo:"Price: Low to High",sortHi:"Price: High to Low",sortPop:"Popularity",availAll:"All availability",availIn:"In stock",
    aboutTitle:"About RAAS",shopSale:"SHOP THE SALE",featured:"FEATURED",soldOut:"SOLD OUT",inStock:"In stock",outStock:"Out of stock",
    colour:"COLOUR",addToCart:"ADD TO CART",buyNow:"BUY NOW",deliveryTitle:"DELIVERY",specsTitle:"PRODUCT DETAILS",offerEnds:"Offer ends in",zoom:"ZOOM",
    closeBtn:"CLOSE ✕",yourCart:"YOUR CART",emptyCart:"Your cart is empty.",remove:"Remove",subtotal:"Subtotal",delivery:"Delivery",total:"Total",
    atCheckout:"Set at checkout",free:"Free",checkout:"CHECKOUT",placeOrder:"PLACE ORDER",fullName:"Full name",phone:"Phone number (03XX XXXXXXX)",address:"Complete address",city:"City",
    coupon:"Enter discount code",cod:"Cash on Delivery",couponNote:"The discount code is checked when you place the order.",
    haveCode:"Have a discount code?",couponApply:"APPLY",couponRemove:"Remove",couponApplied:"applied",couponLbl:"Coupon",discountLbl:"Discount",
    couponEmpty:"Please enter a discount code.",couponSaved:"You save PKR {n} on this order.",couponRemoved:"Code {c} was removed:",couponCheckTotal:"Your discount has been applied. Please check the new total, then press Place order.",couponNetErr:"Could not check the code right now. Please try again.",
    footShop:"SHOP",footFollow:"FOLLOW",footPolicies:"POLICIES",privacy:"Privacy Policy",returns:"Return and Exchange Policy",copyright:"© RAAS. All rights reserved.",
    instagram:"Instagram",whatsapp:"WhatsApp",facebook:"Facebook",tiktok:"TikTok",youtube:"YouTube",days:"Days",hours:"Hours",min:"Min",sec:"Sec",priceTbd:"Price to be set",pctOff:"{n}% OFF",saveAmt:"SAVE PKR {n}",saleLine:"flat {n}% off",video:"VIDEO",cartColour:"Colour",cartQty:"Qty",
    sizeSelect:"SELECT SIZE",sizeRequired:"Please select your size.",sizeChoose:"Select size",cartSize:"Size",
    colourRequired:"Please select your colour.",
    ageSelect:"AGE GROUP / KIDS SIZE",ageRequired:"Please select the age group.",ageChoose:"Select age group",cartAge:"Age",
    noBackend:"Ordering is not available yet.",orderDone:"Order {n} received. We will call you to confirm it.",
    newTitle:"New Arrivals",bestTitle:"Best Sellers",whyTitle:"Why Choose RAAS",reviewsTitle:"What Parents Say",
    instaTitle:"Follow Us",newsTitle:"Join the RAAS Family",newsText:"New arrivals and sale news, straight to your inbox.",newsPlaceholder:"Your email address",newsBtn:"SUBSCRIBE",newsOk:"Thank you for subscribing!",
    viewAll:"VIEW ALL",quickView:"QUICK VIEW",viewDetails:"View full details",filters:"FILTERS",clearAll:"Clear all",showResults:"SHOW {n} PRODUCTS",results:"{n} products",noResults:"No products match these filters.",
    fGender:"Boys / Girls",fAge:"Age Group",fCat:"Category",fSize:"Size",fColour:"Colour",fPrice:"Price Range",fAvail:"Availability",fInStock:"In stock only",priceMin:"Min",priceMax:"Max",
    boys:"Boys",girls:"Girls",unisex:"Unisex",allProducts:"All Products",newBadge:"NEW",saleBadge:"SALE",sale:"SALE",
    saleTitle:"Sale",saleEnded:"This sale has ended. Original prices are back.",saleEnds:"Sale ends in",
    sizeGuide:"Size Guide",related:"You May Also Like",fabric:"Fabric",prevImg:"Previous image",nextImg:"Next image",home:"Home",
    previewNote:"Campaign preview: this is how the sale will look. It is not live and ordering is switched off here.",pricesUpdated:"Prices were updated to the latest prices."}
};
function merge(a,b){
  if(Array.isArray(a)||typeof a!=="object"||a===null)return b===undefined?a:b;
  const o={};for(const k in a)o[k]=merge(a[k],b&&typeof b==="object"?b[k]:undefined);
  if(b&&typeof b==="object")for(const k in b)if(!(k in o))o[k]=b[k];
  return o;
}
const FONTS=["Plus Jakarta Sans","Inter Tight","Manrope","DM Sans","Urbanist","Outfit","Sora","Cormorant Garamond","Playfair Display","Cinzel","DM Serif Display","Libre Baskerville","Inter","Poppins","Montserrat","Manrope","Jost","Work Sans"];
const col=(k,l)=>({k:"theme."+k,l,t:"color"});
const tg=(k,l)=>({k:"motion."+k,l,t:"toggle"});
const S=[
 {id:"brand",title:"Brand & logo",fields:[
  {k:"brand.name",l:"Brand name",t:"text"},{k:"brand.logoUrl",l:"Header logo",t:"image"},{k:"brand.logoHeight",l:"Header logo height (px)",t:"range",min:16,max:80,step:1},
  {k:"brand.footerLogoUrl",l:"Footer logo (empty = header logo)",t:"image"},{k:"brand.footerLogoHeight",l:"Footer logo height (px)",t:"range",min:16,max:80,step:1}]},
 {id:"colours",title:"Website colours",fields:[
  {k:"look.bg",l:"Primary background (header, hero, products, footer)",t:"color"},
  {k:"look.section",l:"Secondary / section background (announcement, about, sale strip, cart)",t:"color"},
  {k:"look.text",l:"Main text colour",t:"color"},
  {k:"look.accent",l:"Accent / button colour",t:"color"}]},
 {id:"sizes",title:"Text sizes",fields:[{k:"sizes.heroTitle",l:"Hero headline size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.heroDesc",l:"Hero description size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.sectionTitle",l:"Section headings size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.nav",l:"Menu / header links size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.button",l:"Buttons size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.announce",l:"Announcement bar size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.ticker",l:"Moving band text size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.cardName",l:"Product name (cards) size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.cardPrice",l:"Product price (cards) size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.pdpTitle",l:"Product page title size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.pdpPrice",l:"Product page price size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.about",l:"About paragraph size (%)",t:"range",min:50,max:200,step:5},{k:"sizes.footer",l:"Footer text size (%)",t:"range",min:50,max:200,step:5}]},
 {id:"type",title:"Typography & layout",fields:[
  {k:"look.headFont",l:"Heading font",t:"select",opts:FONTS},{k:"look.bodyFont",l:"Body font",t:"select",opts:FONTS},
  {k:"theme.headSize",l:"Heading size (%)",t:"range",min:60,max:140,step:5},{k:"theme.bodySize",l:"Body text size (px)",t:"range",min:13,max:18,step:1},
  {k:"look.radius",l:"Corner roundness (px)",t:"range",min:0,max:24,step:1},{k:"theme.spacing",l:"Section spacing (%)",t:"range",min:50,max:160,step:5},
  {k:"theme.columns",l:"Products per row (desktop)",t:"select",opts:[3,4]}]},
 {id:"announcement",title:"Announcement bar",fields:[{k:"announcement.enabled",l:"Show the bar",t:"toggle"},{k:"announcement.items",l:"Messages (one per line)",t:"list"}]},
 {id:"hero",title:"Hero",fields:[
  {k:"hero.title",l:"Headline (put *stars* around words to show them in light italic)",t:"text"},{k:"hero.desc",l:"Description",t:"textarea"},{k:"hero.btnText",l:"Button text",t:"text"},{k:"hero.btnLink",l:"Button link",t:"text"},
  {k:"hero.btn2Text",l:"Second button text (empty = hidden)",t:"text"},{k:"hero.btn2Link",l:"Second button link",t:"text"},
  {k:"hero.stats",l:"Highlights under the buttons, one per line: big text|small text (empty = hidden)",t:"list"},
  {k:"hero.mediaType",l:"Hero media (products = collage of your product photos, image / video = your upload, 3d = drawn sample garment)",t:"select",opts:["products","image","video","3d"]},
  {k:"hero.sampleText",l:"Text on the sample garment",t:"text"},
  {k:"hero.image",l:"Hero image (PNG/WebP, transparent best)",t:"image"},{k:"hero.imageMobile",l:"Hero image for phones (optional)",t:"image"},
  {k:"hero.video",l:"Hero video (MP4/WebM)",t:"video"},{k:"hero.videoMobile",l:"Hero video for phones (optional)",t:"video"},{k:"hero.poster",l:"Video poster image (optional)",t:"image"},
  {k:"hero.views",l:"Extra views (back, detail...): hero fades through them",t:"views"},{k:"hero.viewInterval",l:"Time per view (ms)",t:"range",min:2000,max:10000,step:200}]},
 {id:"layers",title:"Extra motion graphics (add your own)",fields:[
  {k:"hero.bgVideo",l:"Hero background video (loops behind everything)",t:"video"},{k:"hero.bgImage",l:"Hero background image (used if no video)",t:"image"},{k:"hero.bgOpacity",l:"Background strength (%)",t:"range",min:0,max:100,step:5},
  {k:"hero.layers",l:"Floating layers: any image, GIF, WebP or video placed on the hero",t:"layers"}]},
 {id:"motion",title:"Motion graphics",fields:[
  tg("loader","Opening curtain with brand name"),{k:"motion.loaderText",l:"Curtain text",t:"text"},{k:"motion.loaderImage",l:"Curtain logo/image instead of text (optional)",t:"image"},{k:"motion.loaderMs",l:"Curtain duration (ms)",t:"range",min:300,max:4000,step:100},
  tg("reveal","Scroll reveal of blocks"),tg("mask","Headline mask reveal"),tg("cardReveal","Product image reveal"),tg("cursor","Custom cursor (desktop)"),tg("magnetic","Magnetic buttons"),
  tg("shine","Button shine sweep"),tg("float","Gentle floating of the hero image"),tg("parallax","Pointer and scroll depth"),tg("glow","Soft ambient light in the hero background"),tg("ticker","Moving text bands"),
  {k:"motion.speed",l:"Overall speed (1 = normal, 2 = twice as fast)",t:"range",min:.5,max:2,step:.1}]},
 {id:"banner",title:"Motion banner (turn on in Homepage sections)",fields:[
  {k:"banner.media",l:"Banner video or image",t:"media"},{k:"banner.poster",l:"Video poster (optional)",t:"image"},{k:"banner.height",l:"Height (% of screen)",t:"range",min:30,max:100,step:5},{k:"banner.overlay",l:"Dark overlay (%)",t:"range",min:0,max:90,step:5},
  {k:"banner.title",l:"Title",t:"text"},{k:"banner.text",l:"Text",t:"textarea"},{k:"banner.btnText",l:"Button text",t:"text"},{k:"banner.btnLink",l:"Button link",t:"text"},{k:"banner.textColor",l:"Text colour",t:"color"}]},
 {id:"ticker",title:"Moving text band",fields:[{k:"ticker.words",l:"Words (one per line)",t:"list"}]},
 {id:"sections",title:"Homepage sections",fields:[{k:"sections",l:"Order and visibility",t:"sections"}]},
 {id:"ages",title:"Age groups (product filter)",fields:[{k:"ageGroups",l:"Age groups for the Age Group filter on product listings. A product appears in a group when one of its Age Group / Kids Size values falls between From and To (years).",t:"rows",
   cols:[{k:"label",l:"Label",t:"text"},{k:"from",l:"From (years)",t:"number"},{k:"to",l:"To (years)",t:"number"},{k:"image",l:"Image (optional)",t:"image"}],blank:{label:"",from:0,to:2,image:""}}]},
 {id:"why",title:"Why choose RAAS",fields:[{k:"why",l:"Points. Only list services and promises RAAS really offers.",t:"rows",
   cols:[{k:"icon",l:"Icon",t:"select",opts:["quality","fabric","style","delivery","cod","secure","returns","heart"]},{k:"title",l:"Title",t:"text"},{k:"text",l:"Text",t:"text"}],blank:{icon:"heart",title:"",text:""}}]},
 {id:"instagram",title:"Instagram / social gallery",fields:[{k:"instagram.handle",l:"Handle shown above the gallery (e.g. @raas.kids)",t:"text"},
   {k:"instagram.items",l:"Your real posts: image + link to the post. Empty = section hidden.",t:"rows",cols:[{k:"image",l:"Image",t:"image"},{k:"link",l:"Post link",t:"text"}],blank:{image:"",link:""}}]},
 {id:"sizeguide",title:"Size guide",fields:[{k:"sizeGuide.charts",l:"Charts. Table: one row per line, cells separated by | (first line = headings). Use your own verified measurements.",t:"rows",
   cols:[{k:"name",l:"Chart name",t:"text"},{k:"target",l:"Used for",t:"target",only:"cat"},{k:"table",l:"Table",t:"textarea"}],blank:{name:"",target:"all",table:"Size | Age | Chest | Length"}},
   {k:"sizeGuide.note",l:"Note under every chart (e.g. how to measure)",t:"textarea"}]},
 {id:"sale",title:"Store-wide sale (old; use Sale & Campaigns instead)",fields:[{k:"sale.enabled",l:"Sale active",t:"toggle"},{k:"sale.label",l:"Sale name",t:"text"},{k:"sale.percent",l:"Discount (%)",t:"range",min:1,max:90,step:1},{k:"sale.endsAt",l:"Ends at (empty = no countdown)",t:"datetime"}]},
 {id:"about",title:"About",fields:[{k:"about.text",l:"About text",t:"textarea"}]},
 {id:"contact",title:"Contact & social",fields:[{k:"contact.email",l:"Email",t:"text"},{k:"contact.phone",l:"Phone",t:"text"},{k:"contact.whatsapp",l:"WhatsApp number (with country code)",t:"text"},{k:"contact.instagram",l:"Instagram URL",t:"text"},{k:"contact.facebook",l:"Facebook URL",t:"text"},{k:"contact.tiktok",l:"TikTok URL",t:"text"},{k:"contact.youtube",l:"YouTube URL",t:"text"},{k:"contact.address",l:"Store address",t:"text"}]},
 {id:"delivery",title:"Delivery",fields:[{k:"delivery.charge",l:"Delivery charge (PKR)",t:"number"},{k:"delivery.freeAbove",l:"Free delivery above (PKR, empty = never)",t:"number"},{k:"delivery.info",l:"Delivery information on product pages",t:"textarea"}]},
 {id:"policies",title:"Policies",fields:[{k:"policies.privacy",l:"Privacy Policy",t:"textarea"},{k:"policies.returns",l:"Return and Exchange Policy",t:"textarea"}]},
 {id:"footer",title:"Footer",fields:[{k:"footer.about",l:"Footer text",t:"textarea"}]},
 {id:"text",title:"All website texts",fields:Object.keys(D.text).map(k=>({k:"text."+k,l:k.replace(/([A-Z])/g," $1").toLowerCase(),t:"text"}))}
];
/* One-time layout update (Dec 2026), applied to the saved settings when they are loaded:
   - "2–4 Years" removed from Shop by Age (tiles that pointed to a later age group are re-numbered)
   - "New Arrivals" removed from Shop by Category and the New Arrivals product row switched off
   - black & white theme: coloured website colours / text colours become their black-white-grey equivalent
   It runs only on settings saved before this update (no "rev" yet). The next Publish saves rev:2, so afterwards
   everything stays editable in the admin (you can add an age group or switch a section on again). */
/* rev 3 (Dec 2026): unified black & white palette. Saved website colours are set once to #FFFFFF / #F8F8F8 / #1A1A1A / #000000
   and any coloured extra colour / text colour becomes its grey equivalent. After the next Publish they are editable again. */
/* rev 4 (Dec 2026, 2nd update): blue & black. Saved website colours become black / navy-black / white / blue once,
   saved extra colours and per-text colours are cleared (dark grey text from the white theme would be invisible on black),
   and the hero video goes back to Automatic (= only the garment is shown). After the next Publish all is editable again. */
/* rev 5 (Dec 2026, official RAAS palette): the 4 saved website colours become #000000 / #080B2B / #FFFFFF / #303BFF once,
   so the live store picks up the brand palette without re-publishing. After the next Publish they are editable again. */
D.rev=5;
const hx=c=>/^#[0-9a-f]{6}$/i.test(c||"")?[1,3,5].map(i=>parseInt(c.substr(i,2),16)):null;
const isGrey=c=>{const v=hx(c);return !v||Math.max(...v)-Math.min(...v)<=3};
const toGrey=c=>{const v=hx(c);if(!v)return c;const y=Math.round(.2126*v[0]+.7152*v[1]+.0722*v[2]).toString(16).padStart(2,"0");return "#"+y+y+y};
function upgrade(b){
  if(!b||typeof b!=="object"||+b.rev>=5)return b;
  b=JSON.parse(JSON.stringify(b));
  if(!(+b.rev>=4))upgrade4(b);
  b.look=Object.assign({},b.look&&typeof b.look==="object"?b.look:{});["bg","section","text","accent"].forEach(k=>b.look[k]=D.look[k]);
  b.rev=5;return b;
}
function upgrade4(b){
  if(!(+b.rev>=3))upgrade3(b);
  b.look=Object.assign({},b.look&&typeof b.look==="object"?b.look:{});["bg","section","text","accent"].forEach(k=>b.look[k]=D.look[k]);
  if(b.ext&&typeof b.ext==="object"){
    if(b.ext.colors&&typeof b.ext.colors==="object")Object.keys(b.ext.colors).forEach(k=>b.ext.colors[k]="");
    if(b.ext.styles&&typeof b.ext.styles==="object")Object.values(b.ext.styles).forEach(x=>{if(x&&x.color)delete x.color});
    const w=b.ext.wallet;if(w&&typeof w==="object"&&(w.bgMode==="panel"||w.bgMode==="key"))w.bgMode="auto";
  }
  b.rev=4;
}
function upgrade3(b){
  if(!(+b.rev>=2))upgrade2(b);   // also for settings saved before "rev" existed
  b.look=Object.assign({},b.look&&typeof b.look==="object"?b.look:{});["bg","section","text","accent"].forEach(k=>b.look[k]=D.look[k]);
  const ec=b.ext&&b.ext.colors;if(ec&&typeof ec==="object")Object.keys(ec).forEach(k=>{if(ec[k]&&!isGrey(ec[k]))ec[k]=toGrey(ec[k])});
  const st=b.ext&&b.ext.styles;if(st&&typeof st==="object")Object.values(st).forEach(x=>{if(x&&x.color&&!isGrey(x.color))x.color=toGrey(x.color)});
  /* 360 hero video: "always remove the background" cut holes into the black suit (white flashes); back to Automatic = solid black panel */
  const w=b.ext&&b.ext.wallet;if(w&&typeof w==="object"&&w.bgMode==="key")w.bgMode="auto";
  b.rev=3;
}
function upgrade2(b){
  if(Array.isArray(b.ageGroups)){
    const gone=b.ageGroups.findIndex(g=>g&&+g.from===2&&+g.to===4);
    if(gone>=0){b.ageGroups.splice(gone,1);
      if(Array.isArray(b.catTiles))b.catTiles=b.catTiles.filter(t=>!(t&&t.target==="age:"+gone)).map(t=>{const m=t&&/^age:(\d+)$/.exec(t.target||"");return m&&+m[1]>gone?{...t,target:"age:"+(+m[1]-1)}:t})}
  }
  if(Array.isArray(b.catTiles))b.catTiles=b.catTiles.filter(t=>!(t&&t.target==="new"));
  if(Array.isArray(b.sections))b.sections=b.sections.map(x=>x&&x.id==="newArrivals"?{...x,show:false}:x);
  if(b.look&&typeof b.look==="object"){const L=b.look;["bg","section","text","accent"].forEach(k=>{if(L[k]!=null&&!isGrey(L[k]))L[k]=D.look[k]})}
  b.rev=2;
}
window.RAAS_DEFAULTS=D;window.RAAS_SCHEMA=S;
const GONE_SECTIONS=["categories","ages","bestSellers"];   // removed homepage sections (Dec 2026)
window.RAAS_merge=(a,b)=>{if(a===D)b=upgrade(b);if(b&&Array.isArray(b.sections))b={...b,sections:b.sections.map(x=>x&&x.id==="wallets"?{...x,id:"shop"}:x).filter(x=>!(x&&GONE_SECTIONS.includes(x.id)))};const o=merge(a,b);if(a===D&&o.sections)D.sections.forEach(d=>{if(!o.sections.some(x=>x.id===d.id))o.sections.push({...d})});return o};
})();
