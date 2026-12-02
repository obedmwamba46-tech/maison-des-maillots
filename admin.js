"use strict";
/* Espace administrateur Mokili Store.
   - N'utilise QUE la clé publique (anon / publishable). Une clé secrète est refusée.
   - Les droits sont vérifiés par Supabase (RLS) : ce fichier ne fait qu'afficher ou masquer l'interface. */
(() => {
const $ = id => document.getElementById(id);
const cfg = window.SUPABASE || {};
const BUCKET = "product-photos";
const IDLE_MS = 30 * 60 * 1000;
let sb = null, items = [], editing = null, previewUrl = null, idleTimer = null, fails = 0, lockUntil = 0, busy = false, recovering = false;

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const say = (el, text, ok) => { el.textContent = text; el.classList.toggle("ok", !!ok); };
const view = v => { for (const id of ["setup", "loginView", "appView", "passwordView"]) $(id).hidden = id !== v; $("logout").hidden = v !== "appView"; };
const CATS = { club: "Club", national: "Sélection", special: "Spécial" };

function keyIsSecret(k) {
  if (/^sb_secret_/.test(k)) return true;
  try {
    const p = k.split(".")[1];
    if (!p) return false;
    return JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role";
  } catch (_) { return false; }
}
function setupProblem() {
  if (!cfg.url || !cfg.key) return "Ouvrez supabase-config.js et collez l’URL du projet ainsi que la clé publique de Supabase.";
  if (keyIsSecret(cfg.key)) return "Clé refusée : c’est une clé secrète (service_role). N’utilisez que la clé publique (anon ou publishable).";
  if (!/^https:\/\/[^\s/]+$/.test(cfg.url)) return "L’URL du projet doit commencer par https:// et ne pas finir par /.";
  if (!window.supabase || !window.supabase.createClient) return "La bibliothèque Supabase n’a pas pu se charger. Vérifiez votre connexion internet.";
  return "";
}

async function init() {
  const problem = setupProblem();
  if (problem) { say($("setupMsg"), problem); view("setup"); return; }
  sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  sb.auth.onAuthStateChange(ev => {
    if (ev === "PASSWORD_RECOVERY") { recovering = true; view("passwordView"); }
    if (ev === "SIGNED_OUT") { items = []; view("loginView"); }
  });
  const { data } = await sb.auth.getSession();
  if (recovering) view("passwordView");
  else data && data.session ? enter(data.session) : view("loginView");
}

// Seuls les comptes présents dans la table "admins" entrent (et Supabase le re-vérifie à chaque requête).
async function enter(session) {
  const { data, error } = await sb.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
  if (error || !data) { await sb.auth.signOut(); view("loginView"); say($("loginMsg"), "Ce compte n’a pas l’accès administrateur."); return; }
  view("appView"); armIdle(); load();
}

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("loginMsg"); say(msg, "");
  if (Date.now() < lockUntil) { say(msg, "Trop d’essais. Patientez " + Math.ceil((lockUntil - Date.now()) / 1000) + " secondes."); return; }
  const email = $("email").value.trim(), password = $("pwd").value;
  if (!/^\S+@\S+\.\S+$/.test(email) || !password) { say(msg, "Entrez votre email et votre mot de passe."); return; }
  $("loginBtn").disabled = true;
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  $("loginBtn").disabled = false;
  if (error || !data || !data.session) {
    if (++fails >= 5) { lockUntil = Date.now() + 60000; fails = 0; }
    say(msg, "Email ou mot de passe incorrect."); return;
  }
  fails = 0; $("pwd").value = ""; enter(data.session);
});
$("logout").addEventListener("click", () => sb.auth.signOut());

$("requestReset").addEventListener("click", async () => {
  const email = $("email").value.trim(), msg = $("loginMsg");
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    say(msg, "Entrez d’abord votre adresse e-mail.");
    return;
  }
  const btn = $("requestReset");
  btn.disabled = true;
  say(msg, "Envoi du lien en cours…", true);
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + "/admin.html"
  });
  btn.disabled = false;
  say(msg, error ? "Impossible d’envoyer le lien. Vérifiez l’adresse et réessayez." :
    "Si cette adresse est enregistrée, un lien de création de mot de passe vient d’être envoyé.", !error);
});

$("passwordForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("passwordMsg"), password = $("newPwd").value, confirm = $("confirmPwd").value;
  say(msg, "");
  if (password.length < 8) { say(msg, "Le mot de passe doit contenir au moins 8 caractères."); return; }
  if (password !== confirm) { say(msg, "Les deux mots de passe ne correspondent pas."); return; }
  const btn = $("passwordBtn");
  btn.disabled = true;
  const { error } = await sb.auth.updateUser({ password });
  btn.disabled = false;
  if (error) { say(msg, "Impossible d’enregistrer le mot de passe. Le lien a peut-être expiré."); return; }
  $("newPwd").value = "";
  $("confirmPwd").value = "";
  recovering = false;
  say(msg, "Mot de passe enregistré. Connexion à l’espace administrateur…", true);
  const { data } = await sb.auth.getSession();
  if (data && data.session) enter(data.session);
  else view("loginView");
});

function armIdle() {
  const reset = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => sb.auth.signOut(), IDLE_MS); };
  if (!armIdle.bound) { ["click", "keydown", "touchstart"].forEach(t => document.addEventListener(t, () => { if (sb && !$("appView").hidden) reset(); }, { passive: true })); armIdle.bound = true; }
  reset();
}

async function load() {
  say($("listMsg"), "Chargement…", true);
  const { data, error } = await sb.from("products").select("*").order("category").order("sort").order("created_at");
  if (error) { say($("listMsg"), "Impossible de charger les maillots. Vérifiez votre connexion."); return; }
  items = data || []; say($("listMsg"), ""); render();
}
function thumb(p) {
  if (p.image_url) return p.image_url;
  const c = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#a100d6";
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f1e4fb"/><path d="M20 12 10 16 3 30l10 6 4-6v26h30V30l4 6 10-6-7-14-10-4c-3 6-17 6-20 0Z" fill="${c}"/></svg>`);
}
function render() {
  const q = $("search").value.trim().toLowerCase(), cat = $("filterCat").value;
  const list = items.filter(p => (!cat || p.category === cat) && `${p.name} ${p.group_name} ${p.edition}`.toLowerCase().includes(q));
  $("total").textContent = "(" + items.length + ")";
  $("list").innerHTML = list.length ? list.map(p => `<div class="item"><img src="${esc(thumb(p))}" alt="Maillot ${esc(p.name)}" width="64" height="64"><div><h3>${esc(p.name)}</h3><p>${CATS[p.category] || ""} · ${esc(p.group_name)} · ${esc(p.edition)}</p><p><strong>$${Number(p.price).toFixed(2)}</strong><span class="badge ${p.active ? "" : "off"}">${p.active ? "Visible" : "Masqué"}</span></p></div><div class="acts"><button class="btn outline sm" type="button" data-edit="${esc(p.id)}">Modifier</button><button class="btn outline sm" type="button" data-toggle="${esc(p.id)}">${p.active ? "Masquer" : "Réactiver"}</button><button class="btn outline sm danger" type="button" data-del="${esc(p.id)}">Supprimer</button></div></div>`).join("") : `<div class="card">Aucun maillot à afficher.</div>`;
}
$("search").addEventListener("input", render); $("filterCat").addEventListener("change", render);

function fileFromUrl(url) {
  const m = "/storage/v1/object/public/" + BUCKET + "/", i = String(url || "").indexOf(m);
  return i < 0 ? null : decodeURIComponent(url.slice(i + m.length).split("?")[0]);
}
async function removeFile(url) { const f = fileFromUrl(url); if (f) { try { await sb.storage.from(BUCKET).remove([f]); } catch (_) {} } }

$("list").addEventListener("click", async e => {
  const ed = e.target.closest("[data-edit]"), tg = e.target.closest("[data-toggle]"), dl = e.target.closest("[data-del]");
  if (ed) { openForm(items.find(p => p.id === ed.dataset.edit)); return; }
  if (tg) {
    const p = items.find(x => x.id === tg.dataset.toggle); if (!p) return;
    const r = await sb.from("products").update({ active: !p.active }).eq("id", p.id).select("id");
    if (r.error || !r.data || !r.data.length) { say($("listMsg"), "Action refusée par la base de données."); return; }
    load();
  }
  if (dl) {
    const p = items.find(x => x.id === dl.dataset.del); if (!p) return;
    if (!confirm("Supprimer « " + p.name + " » définitivement ?")) return;
    const r = await sb.from("products").delete().eq("id", p.id).select("id");
    if (r.error || !r.data || !r.data.length) { say($("listMsg"), "Suppression refusée par la base de données."); return; }
    removeFile(p.image_url); load();
  }
});

function setPreview(src) {
  if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
  const img = $("fPreview");
  if (src) { img.src = src; img.hidden = false; } else { img.removeAttribute("src"); img.hidden = true; }
}
function openForm(p) {
  editing = p || null; say($("fMsg"), "");
  $("pTitle").textContent = p ? "Modifier le maillot" : "Ajouter un maillot";
  $("fName").value = p ? p.name : ""; $("fCat").value = p ? p.category : "club"; $("fPrice").value = p ? p.price : 25;
  $("fGroup").value = p ? p.group_name : ""; $("fEdition").value = p ? p.edition : ""; $("fDesc").value = p ? p.description : "";
  $("fColor").value = p && /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#a100d6"; $("fSort").value = p ? p.sort : 0;
  $("fActive").checked = p ? p.active : true; $("fImg").value = ""; $("fRemove").checked = false;
  $("removeRow").hidden = !(p && p.image_url); setPreview(p && p.image_url ? p.image_url : null);
  $("descCount").textContent = $("fDesc").value.length + "/500";
  $("panel").hidden = false; $("fName").focus();
}
function closeForm() { setPreview(null); $("panel").hidden = true; editing = null; }
$("newBtn").addEventListener("click", () => openForm(null));
$("cancelBtn").addEventListener("click", closeForm);
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("panel").hidden && !busy) closeForm(); });
$("fDesc").addEventListener("input", () => { $("descCount").textContent = $("fDesc").value.length + "/500"; });
$("fImg").addEventListener("change", () => {
  const f = $("fImg").files[0]; say($("fMsg"), "");
  if (!f) { setPreview(editing && editing.image_url && !$("fRemove").checked ? editing.image_url : null); return; }
  if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) { say($("fMsg"), "Photo : JPG, PNG ou WebP uniquement."); $("fImg").value = ""; return; }
  if (f.size > 12 * 1024 * 1024) { say($("fMsg"), "Photo trop lourde (12 Mo maximum avant compression)."); $("fImg").value = ""; return; }
  setPreview(null); previewUrl = URL.createObjectURL(f); $("fPreview").src = previewUrl; $("fPreview").hidden = false;
});

// Compression avant envoi : 900 px maximum, WebP, moins de 2 Mo (limite aussi imposée par le bucket)
async function compress(file) {
  const bmp = await createImageBitmap(file), r = Math.min(1, 900 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * r)); c.height = Math.max(1, Math.round(bmp.height * r));
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const enc = (type, q) => new Promise(res => c.toBlob(res, type, q));
  let b = await enc("image/webp", .82), ext = "webp";
  if (!b || b.type !== "image/webp") { b = await enc("image/jpeg", .82); ext = "jpg"; }
  if (b && b.size > 1.9 * 1024 * 1024) b = await enc(b.type, .6);
  if (!b || b.size > 2 * 1024 * 1024) throw new Error("trop lourde");
  return { blob: b, ext };
}

$("pform").addEventListener("submit", async e => {
  e.preventDefault(); if (busy) return;
  const msg = $("fMsg"); say(msg, "");
  const name = $("fName").value.replace(/\s+/g, " ").trim(), priceTxt = $("fPrice").value, price = Number(priceTxt), sort = Number($("fSort").value || 0);
  if (name.length < 2) { say(msg, "Entrez le nom du maillot (2 caractères minimum)."); return; }
  if (priceTxt === "" || !(price >= 0 && price <= 10000)) { say(msg, "Entrez un prix valide (0 à 10 000)."); return; }
  if (!Number.isInteger(sort) || sort < 0 || sort > 100000) { say(msg, "L’ordre doit être un nombre entier positif."); return; }
  const file = $("fImg").files[0];
  busy = true; $("saveBtn").disabled = true; say(msg, "Enregistrement…", true);
  let uploaded = null;
  try {
    let imageUrl = editing ? editing.image_url : null;
    if (file) {
      const { blob, ext } = await compress(file), path = crypto.randomUUID() + "." + ext;
      const up = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (up.error) throw up.error;
      uploaded = path; imageUrl = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    } else if ($("fRemove").checked) imageUrl = null;
    const row = { name, category: $("fCat").value, group_name: $("fGroup").value.trim(), edition: $("fEdition").value.trim(), description: $("fDesc").value.trim(), price, color: $("fColor").value, sort, image_url: imageUrl, active: $("fActive").checked };
    const r = editing ? await sb.from("products").update(row).eq("id", editing.id).select("id") : await sb.from("products").insert(row).select("id");
    if (r.error || !r.data || !r.data.length) throw r.error || new Error("refusé");
    if (editing && editing.image_url && imageUrl !== editing.image_url) removeFile(editing.image_url);
    closeForm(); load();
  } catch (_) {
    if (uploaded) { try { await sb.storage.from(BUCKET).remove([uploaded]); } catch (_) {} }
    say(msg, "Échec de l’enregistrement. Vérifiez votre connexion et vos droits d’administrateur.");
  } finally { busy = false; $("saveBtn").disabled = false; }
});

init();
})();
