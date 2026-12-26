// Appels à Stripe, sans bibliothèque.
const encode = (o, p = "", r = new URLSearchParams()) => {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    const n = p ? `${p}[${k}]` : k;
    typeof v === "object" ? encode(v, n, r) : r.append(n, String(v));
  }
  return r;
};

const VERSION = "2026-12-16.endive"; // version de l'API Stripe, à garder avec la version de stripe.js du site

export function creeStripe(cle, clePublique, base = "https://api.stripe.com/v1") {
  const appel = async (methode, chemin, corps, cleUnique) => {
    const r = await fetch(base + chemin, {
      method: methode,
      headers: { authorization: `Bearer ${cle}`, "stripe-version": VERSION, "content-type": "application/x-www-form-urlencoded", ...(cleUnique ? { "idempotency-key": cleUnique } : {}) },
      body: corps ? encode(corps) : undefined,
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error?.message ?? `Stripe ${r.status}`);
    return d;
  };
  const mode = /^(sk|rk)_live_/.test(cle) ? "live" : "test";
  return {
    mode, clePublique,
    // Carte, Apple Pay, Google Pay, Link et PayPal, selon ce qui est activé dans le tableau de bord de Stripe.
    // « customer » : le client connecté, qui retrouve sa carte et peut l'enregistrer.
    async session(p) {
      const cree = (moyens, n) => appel("POST", "/checkout/sessions", { ...p, ...moyens }, `saga-${p.client_reference_id}-${n}${p.customer ? "-client" : ""}`);
      try { return await cree({ allowed_payment_method_types: ["card", "link", "paypal"] }, 1); } catch (e) {
        if (!/payment.method/i.test(e.message)) throw e;
        return await cree({ payment_method_types: ["card"] }, 2);
      }
    },
    // L'espace client : le client chez Stripe, ses cartes, et le formulaire pour en enregistrer une.
    client: (p, id) => appel("POST", `/customers${id ? `/${id}` : ""}`, p),
    cartes: async (id) => (await appel("GET", `/customers/${id}/payment_methods?type=card&limit=20`)).data,
    montrable: (id) => appel("POST", `/payment_methods/${id}`, { allow_redisplay: "always" }),
    oublie: (id) => appel("POST", `/payment_methods/${id}/detach`),
    enregistre: (p) => appel("POST", "/checkout/sessions", { ...p, allowed_payment_method_types: ["card"] }),
    lire: (id) => appel("GET", `/checkout/sessions/${id}`),
    paiement: (id) => appel("GET", `/payment_intents/${id}`),
    expirer: (id) => appel("POST", `/checkout/sessions/${id}/expire`),
    rembourser: (pi, commande) => appel("POST", "/refunds", { payment_intent: pi, metadata: { commande } }, `saga-remb-${commande}`),
    // Fait une seule fois par mode et par adresse : Stripe prévient cette fonction, et le site a le droit d'afficher Apple Pay et Google Pay.
    async prepare(url, domaine, db) {
      const w = `webhook_${mode}`, d = `domaine_${mode}_${domaine}`;
      if (!await db.reglage(w)) {
        const x = await appel("POST", "/webhook_endpoints", { url, enabled_events: ["checkout.session.completed", "checkout.session.expired"], description: "Sagath7que" });
        await db.regler(w, x.id);
      }
      if (!await db.reglage(d)) {
        const x = await appel("POST", "/payment_method_domains", { domain_name: domaine });
        await db.regler(d, x.id);
      }
    },
  };
}
