/* Synchronisation du catalogue public avec Supabase (optionnel, à activer avec votre accord).
   Chargé APRÈS app.js. Il remplace la liste de maillots intégrée par celle de la base de données,
   sans modifier app.js ni le design. Si Supabase est injoignable ou non configuré : la liste intégrée reste affichée.
   Si la base répond (même vide), la base fait foi : un maillot masqué dans l'admin disparaît du site. */
(() => {
  const s = window.SUPABASE || {};
  if (!s.url || !s.key || typeof PRODUCTS === "undefined") return;
  const cols = "id,name,category,group_name,edition,description,price,color,image_url";
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
  fetch(`${s.url}/rest/v1/products?select=${cols}&active=eq.true&order=sort.asc,created_at.asc`, {
    headers: { apikey: s.key, Authorization: "Bearer " + s.key }, cache: "no-store", signal: ctl.signal
  }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(rows => {
    clearTimeout(timer);
    if (!Array.isArray(rows)) return;
    const cats = ["club", "national", "special"];
    const mapped = rows.filter(x => cats.includes(x.category)).map(x => {
      const color = /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : "#a100d6";
      return { id: String(x.id), name: String(x.name), category: x.category, group: x.group_name || "Autres", edition: x.edition || "",
               description: x.description || "", price: Number(x.price),
               image: /^https:\/\//.test(x.image_url || "") ? x.image_url : jerseySVG(color), color };
    });
    PRODUCTS.length = 0; PRODUCTS.push(...mapped);
    cart = cart.filter(c => PRODUCTS.some(p => p.id === c.id));
    activeGroup = "all"; renderFilters(); renderProducts(); renderCart();
  }).catch(() => { clearTimeout(timer); /* on garde la liste intégrée */ });
})();
