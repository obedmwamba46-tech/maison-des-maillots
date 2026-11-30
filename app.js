/* À PERSONNALISER AVANT LA MISE EN LIGNE : whatsapp, gaId (facultatif), adresse, photos.
   Aucune clé secrète n'est nécessaire dans ce fichier. L'identifiant GA4 (G-…) est public par nature. */
const CONFIG={
  storeName:"Mokili Store",
  whatsapp:"243979442948", // numéro réel, indicatif inclus, sans + ni espaces
  currency:"$",
  address:"Kinshasa, RDC",
  gaId:"" // ex. "G-ABC123DEF4" ; laissé vide = aucune mesure d'audience
};
// Force HTTPS (en plus de la règle serveur .htaccess)
if(location.protocol==="http:"&&!/^(localhost|127\.|\[::1\])/.test(location.hostname))location.replace("https:"+location.href.substring(location.protocol.length));

// Photos : déposez-les dans images/ (WebP ou JPG compressé, ~800 px de large, < 120 Ko). Sans photo : illustration provisoire.
const PRODUCTS=[
{id:"arsenal-home",name:"Arsenal",category:"club",group:"Premier League",edition:"Domicile",price:25,image:"images/arsenal-domicile.jpg",color:"#d71920"},
{id:"chelsea-home",name:"Chelsea",category:"club",group:"Premier League",edition:"Domicile",price:25,image:"images/chelsea-domicile.jpg",color:"#1745a5"},
{id:"liverpool-home",name:"Liverpool",category:"club",group:"Premier League",edition:"Domicile",price:25,image:"images/liverpool-domicile.jpg",color:"#c8102e"},
{id:"man-city-home",name:"Manchester City",category:"club",group:"Premier League",edition:"Domicile",price:25,image:"images/man-city-domicile.jpg",color:"#6caddf"},
{id:"man-utd-home",name:"Manchester United",category:"club",group:"Premier League",edition:"Domicile",price:25,image:"images/man-utd-domicile.jpg",color:"#da291c"},
{id:"real-home",name:"Real Madrid",category:"club",group:"La Liga",edition:"Domicile",price:25,image:"images/real-madrid-domicile.jpg",color:"#cfcab8"},
{id:"barca-home",name:"FC Barcelone",category:"club",group:"La Liga",edition:"Domicile",price:25,image:"images/barcelone-domicile.jpg",color:"#a50044"},
{id:"atletico-home",name:"Atlético de Madrid",category:"club",group:"La Liga",edition:"Domicile",price:25,image:"images/atletico-domicile.jpg",color:"#c83232"},
{id:"inter-home",name:"Inter Milan",category:"club",group:"Serie A",edition:"Domicile",price:25,image:"images/inter-domicile.jpg",color:"#064b9b"},
{id:"milan-home",name:"AC Milan",category:"club",group:"Serie A",edition:"Domicile",price:25,image:"images/ac-milan-domicile.jpg",color:"#c8102e"},
{id:"bayern-home",name:"Bayern Munich",category:"club",group:"Bundesliga",edition:"Domicile",price:25,image:"images/bayern-domicile.jpg",color:"#dc052d"},
{id:"psg-home",name:"Paris Saint-Germain",category:"club",group:"Ligue 1",edition:"Domicile",price:25,image:"images/psg-domicile.jpg",color:"#102a56"},
{id:"rdc-home",name:"République démocratique du Congo",category:"national",group:"Afrique",edition:"Sélection",price:25,image:"images/rdc-domicile.jpg",color:"#007fff"},
{id:"france-home",name:"France",category:"national",group:"Europe",edition:"Sélection",price:25,image:"images/france-domicile.jpg",color:"#17428c"},
{id:"brasil-home",name:"Brésil",category:"national",group:"Amérique",edition:"Sélection",price:25,image:"images/bresil-domicile.jpg",color:"#e9d51a"},
{id:"argentina-home",name:"Argentine",category:"national",group:"Amérique",edition:"Sélection",price:25,image:"images/argentine-domicile.jpg",color:"#8dc8e8"},
{id:"portugal-home",name:"Portugal",category:"national",group:"Europe",edition:"Sélection",price:25,image:"images/portugal-domicile.jpg",color:"#c51e35"},
{id:"maroc-home",name:"Maroc",category:"national",group:"Afrique",edition:"Sélection",price:25,image:"images/maroc-domicile.jpg",color:"#c82032"},
{id:"senegal-home",name:"Sénégal",category:"national",group:"Afrique",edition:"Sélection",price:25,image:"images/senegal-domicile.jpg",color:"#168447"},
{id:"special-black",name:"Édition spéciale noire",category:"special",group:"Éditions spéciales",edition:"Spécial",price:30,image:"images/special-noir.jpg",color:"#24212b"},
{id:"special-gold",name:"Édition spéciale dorée",category:"special",group:"Éditions spéciales",edition:"Spécial",price:30,image:"images/special-dore.jpg",color:"#b18b32"},
{id:"special-retro",name:"Collection rétro",category:"special",group:"Éditions spéciales",edition:"Rétro",price:30,image:"images/special-retro.jpg",color:"#42715e"}
];
const SIZES=["M","L","XL","XXL"];
const labels={club:"Maillots des clubs",national:"Sélections nationales",special:"Maillots spéciaux"};
let activeCategory="all",activeGroup="all",cart=[];
const $=id=>document.getElementById(id);
const money=n=>CONFIG.currency+Number(n).toFixed(2);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clean=(s,max)=>String(s).replace(/[\u0000-\u001f\u007f<>]/g," ").replace(/\s+/g," ").trim().slice(0,max);
const waReady=()=>/^\d{8,15}$/.test(CONFIG.whatsapp)&&CONFIG.whatsapp!=="243979442948";
const waLink=t=>`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`;
function toast(t){const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),4500)}

function jerseySVG(color){
 return "data:image/svg+xml;charset=UTF-8,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#3b0a52"/></linearGradient></defs><rect width="300" height="300" fill="#f1e4fb"/><path d="M105 48 65 65 25 130l48 28 20-30v125h114V128l20 30 48-28-40-65-40-17c-10 22-80 22-90 0Z" fill="url(#g)" stroke="#fff" stroke-width="5"/><path d="M105 48c10 22 80 22 90 0" fill="none" stroke="#fff" stroke-width="8"/><text x="150" y="190" text-anchor="middle" font-family="Arial" font-size="17" font-weight="bold" fill="#ffffffcc">MOKILI</text></svg>`);
}
const imageHTML=(p,cls="")=>`<img class="${cls}" src="${esc(p.image)}" data-fallback="${esc(p.color)}" alt="Maillot ${esc(p.name)} ${esc(p.edition.toLowerCase())}" width="400" height="400" loading="lazy" decoding="async">`;
document.addEventListener("error",e=>{const t=e.target;if(t.tagName==="IMG"&&t.dataset.fallback){const c=t.dataset.fallback;delete t.dataset.fallback;t.src=jerseySVG(c)}},true);

function renderFilters(){
 const list=activeCategory==="all"?PRODUCTS:PRODUCTS.filter(p=>p.category===activeCategory);
 const groups=[...new Set(list.map(p=>p.group))];
 $("filters").innerHTML=`<button class="filter ${activeGroup==="all"?"active":""}" data-group="all">Tout</button>`+groups.map(g=>`<button class="filter ${activeGroup===g?"active":""}" data-group="${esc(g)}">${esc(g)}</button>`).join("");
}
function renderProducts(){
 const q=$("search").value.trim().toLowerCase();
 const list=PRODUCTS.filter(p=>(activeCategory==="all"||p.category===activeCategory)&&(activeGroup==="all"||p.group===activeGroup)&&`${p.name} ${p.group} ${p.edition}`.toLowerCase().includes(q));
 if($("sort").value==="asc")list.sort((a,b)=>a.price-b.price);
 if($("sort").value==="desc")list.sort((a,b)=>b.price-a.price);
 $("products").innerHTML=list.length?list.map(p=>`<article class="product"><div class="product-image"><span class="tag">${labels[p.category]}</span>${imageHTML(p)}</div><div class="product-info"><h3>${esc(p.name)}</h3><p class="meta">${esc(p.group)} · ${esc(p.edition)}</p><div class="price">${money(p.price)}</div><div class="product-controls"><select aria-label="Taille ${esc(p.name)}" id="size-${p.id}">${SIZES.map(s=>`<option>${s}</option>`).join("")}</select><button class="btn sm outline" data-add="${p.id}" aria-label="Ajouter ${esc(p.name)} au panier">Ajouter</button></div></div></article>`).join(""):`<div class="empty">Aucun maillot ne correspond à votre recherche.</div>`;
}
function setCategory(c){activeCategory=c;activeGroup="all";$("shopSubtitle").textContent=labels[c]+". Choisissez votre modèle et votre taille.";renderFilters();renderProducts()}
const total=()=>cart.reduce((n,x)=>n+PRODUCTS.find(p=>p.id===x.id).price*x.qty,0);
function renderCart(){
 $("cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);$("cartTotal").textContent=money(total());
 $("cartItems").innerHTML=cart.length?cart.map(x=>{const p=PRODUCTS.find(p=>p.id===x.id);return `<div class="cart-item">${imageHTML(p,"cart-thumb")}<div><h3>${esc(p.name)}</h3><p>Taille : ${x.size} · ${money(p.price)}</p><div class="qty"><button aria-label="Diminuer" data-qty="${x.id}|${x.size}|-1">−</button><strong>${x.qty}</strong><button aria-label="Augmenter" data-qty="${x.id}|${x.size}|1">+</button></div><button class="remove" data-remove="${x.id}|${x.size}">Retirer</button></div><strong>${money(p.price*x.qty)}</strong></div>`}).join(""):`<div class="empty">Votre panier est vide pour le moment.</div>`;
 $("checkout").disabled=!cart.length;
}
function openCart(){$("overlay").classList.add("open");$("drawer").classList.add("open");$("closeCart").focus()}
function closeCart(){$("overlay").classList.remove("open");$("drawer").classList.remove("open");$("openCart").focus()}

// Formulaire de commande : validation + anti-spam (champ piège, délai minimum, pause entre deux envois)
const pageLoaded=Date.now();
function setErr(id,fieldId,msg){$(id).textContent=msg;$(fieldId).setAttribute("aria-invalid",msg?"true":"false");return !msg}
function validate(){
 const name=clean($("oName").value,60),phone=$("oPhone").value.replace(/[\s.\-()]/g,""),addr=clean($("oAddr").value,100);
 const a=setErr("eName","oName",name.length<2||!/\p{L}/u.test(name)?"Indiquez votre nom (2 caractères minimum).":"");
 const b=setErr("ePhone","oPhone",/^\+?\d{8,15}$/.test(phone)?"":"Numéro invalide : 8 à 15 chiffres, avec ou sans +.");
 const c=setErr("eAddr","oAddr",addr.length<3?"Indiquez votre commune ou quartier.":"");
 return a&&b&&c?{name,phone,addr}:null;
}
$("order").addEventListener("submit",e=>{
 e.preventDefault();
 if(!cart.length)return;
 const v=validate();if(!v){document.querySelector('.order [aria-invalid="true"]').focus();return}
 if($("oWeb").value)return; // un robot a rempli le champ piège
 if(Date.now()-pageLoaded<3000){toast("Merci de patienter une seconde, puis réessayez.");return}
 let last=0;try{last=Number(localStorage.getItem("mokili_last_order")||0)}catch(_){}
 if(Date.now()-last<30000){toast("Commande déjà envoyée à l'instant. Patientez quelques secondes.");return}
 if(!waReady()){toast("Le numéro WhatsApp de la boutique n'est pas encore configuré.");return}
 const lines=cart.map(x=>{const p=PRODUCTS.find(p=>p.id===x.id);return `• ${p.name} — taille ${x.size} — quantité ${x.qty} — ${money(p.price*x.qty)}`});
 const msg=`Bonjour ${CONFIG.storeName}, je souhaite commander :\n${lines.join("\n")}\n\nTotal : ${money(total())}\nNom : ${v.name}\nTéléphone : ${v.phone}\nLivraison : ${v.addr}\nMerci de me confirmer la disponibilité.`;
 try{localStorage.setItem("mokili_last_order",String(Date.now()))}catch(_){}
 track("begin_checkout");
 window.open(waLink(msg),"_blank","noopener");
});
["oName","oPhone","oAddr"].forEach(id=>$(id).addEventListener("blur",validate));

// Cookies + analytics (GA4 chargé seulement après consentement)
function consent(){try{return localStorage.getItem("mokili_consent")}catch(_){return null}}
function setConsent(v){try{localStorage.setItem("mokili_consent",v)}catch(_){}$("consent").hidden=true;if(v==="yes")loadAnalytics()}
function loadAnalytics(){
 if(!/^G-[A-Z0-9]{6,}$/.test(CONFIG.gaId)||window.gtag)return;
 window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
 gtag("js",new Date());gtag("config",CONFIG.gaId,{anonymize_ip:true});
 const s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+CONFIG.gaId;document.head.appendChild(s);
}
function track(name){if(window.gtag)gtag("event",name)}
$("accept").onclick=()=>setConsent("yes");$("refuse").onclick=()=>setConsent("no");
$("manageCookies").onclick=()=>{$("consent").hidden=false};
if(consent()===null)$("consent").hidden=false;else if(consent()==="yes")loadAnalytics();

document.addEventListener("click",e=>{
 const cat=e.target.closest("[data-category]");if(cat){setCategory(cat.dataset.category);return}
 const g=e.target.closest("[data-group]");if(g){activeGroup=g.dataset.group;renderFilters();renderProducts();return}
 const add=e.target.closest("[data-add]");if(add){const id=add.dataset.add,size=$("size-"+id).value,f=cart.find(x=>x.id===id&&x.size===size);f?f.qty++:cart.push({id,size,qty:1});track("add_to_cart");renderCart();openCart();return}
 const q=e.target.closest("[data-qty]");if(q){const [id,size,d]=q.dataset.qty.split("|"),it=cart.find(x=>x.id===id&&x.size===size);if(it){it.qty+=Number(d);if(it.qty<=0)cart=cart.filter(x=>x!==it)}renderCart();return}
 const r=e.target.closest("[data-remove]");if(r){const [id,size]=r.dataset.remove.split("|");cart=cart.filter(x=>!(x.id===id&&x.size===size));renderCart()}
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("drawer").classList.contains("open"))closeCart()});
$("search").addEventListener("input",renderProducts);$("sort").addEventListener("change",renderProducts);
$("openCart").onclick=openCart;$("closeCart").onclick=closeCart;$("overlay").onclick=closeCart;

// Bouton d'appel à l'action unique : ouvre WhatsApp ; contact en bas de page
function openWA(e){if(!waReady()){return}e.preventDefault();track("contact_whatsapp");window.open(waLink(`Bonjour ${CONFIG.storeName}, je souhaite commander un maillot.`),"_blank","noopener")}
$("cta").addEventListener("click",openWA);$("contactLink").addEventListener("click",openWA);
$("address").textContent=CONFIG.address;$("year").textContent=new Date().getFullYear();
renderFilters();renderProducts();renderCart();
