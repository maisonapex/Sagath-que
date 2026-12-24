// Règles de vente de Sagath7que. Ce fichier ne connaît ni Supabase ni Stripe : on lui donne db, stripe et le catalogue.
// En centimes. Un Short coûte selon son nombre d'épisodes : [à partir de, prix]. La même grille est dans site/app.js.
// PRIX : prix de Noël. APRES : prix qui prennent la suite tout seuls à la date FIN.
export const PRIX = { long: 1990, kit: 490, short: [[60, 1390], [50, 1190], [40, 990], [0, 790]] };
export const APRES = { long: 4990, kit: 1290, short: [[60, 3490], [50, 2990], [40, 2490], [0, 1990]] };
export const FIN = Date.parse("2027-01-07T00:00:00+01:00"), CADEAU = 5, LOT = 10, REMISE = 15, MAX = 20;
export const grille = (t) => t < FIN ? PRIX : APRES;
export const prix = (s, g) => s.f === "long" ? g.long : g.short.find(([e]) => s.e >= e)[1];
const MINUTES = 31, GRACE = 10, ESSAIS = 6; // Stripe refuse une page de paiement de moins de 30 minutes
const TYPES = { short: "Histoire Short", long: "Vidéo longue" };

export class Refus extends Error {
  constructor(code, corps) { super(corps.erreur); this.code = code; this.corps = corps; }
}
const refuse = (code, erreur, plus = {}) => { throw new Refus(code, { erreur, ...plus }); };
const entier = (x) => Number.isInteger(x) && x > 0;
const vraiJeton = (j) => typeof j === "string" && /^[0-9a-f]{64}$/.test(j);

// parMail : les vidéos partent par e-mail après l'achat, donc une histoire se vend même sans lien dans saga_fichiers.
export function ventes({ db, stripe, catalogue, sites, urlApi, parMail = false, enFond = () => {}, maintenant = () => Date.now() }) {
  const mode = stripe?.mode ?? null, exigeLien = mode === "live" && !parMail;

  async function etat() {
    const [unites, fichiers] = await Promise.all([db.unites(), db.fichiers()]);
    const t = maintenant();
    return {
      ouvert: !!stripe, mode,
      vendues: unites.filter((u) => u.statut === "vendue").map((u) => u.i),
      reservees: unites.filter((u) => u.statut === "reservee" && new Date(u.jusqua) > t).map((u) => u.i),
      // en mode test, tout peut être acheté pour vérifier le parcours
      pretes: exigeLien ? fichiers.map((f) => f.i) : null,
    };
  }

  async function achat(corps, empreinte) {
    if (!stripe) refuse(503, "Le paiement n'est pas encore ouvert.");
    if (corps?.accord !== true) refuse(400, "Il faut accepter les conditions de vente.");
    let site;
    try { site = new URL(corps.retour).origin; } catch { refuse(400, "Adresse de retour invalide."); }
    if (!sites.includes(site)) refuse(400, "Adresse de retour inconnue.");
    const demandes = Array.isArray(corps.articles) ? corps.articles : [];
    const ids = demandes.map((a) => a?.i);
    if (!ids.length || ids.length > MAX || !ids.every(entier) || new Set(ids).size !== ids.length) refuse(400, "Panier invalide.");
    const cat = await catalogue();
    const lignes = demandes.map((a) => ({ s: cat.get(a.i), kit: a.kit === true }));
    if (lignes.some((l) => !l.s || l.s.v)) refuse(400, "Une histoire du panier n'est pas à vendre.");
    if (exigeLien) {
      const prets = new Set((await db.fichiers()).map((f) => f.i)), pas = ids.filter((i) => !prets.has(i));
      if (pas.length) refuse(409, "Une histoire n'est pas encore en vente.", { pasprets: pas });
    }
    if (vraiJeton(corps.ancien)) await annuler(corps.ancien).catch(() => {});
    if (await db.essais(empreinte, new Date(maintenant() - 30 * 6e4)) >= ESSAIS) refuse(429, "Trop d'essais. Attends quelques minutes.");

    const offert = lignes.length >= CADEAU;
    const kits = offert ? 0 : lignes.filter((l) => l.kit).length;
    const g = grille(maintenant()), lot = lignes.length >= LOT;
    // la remise se calcule histoire par histoire, arrondie en faveur du client
    const net = (s) => lot ? Math.floor(prix(s, g) * (100 - REMISE) / 100) : prix(s, g);
    const montant = lignes.reduce((t, l) => t + net(l.s), 0) + kits * g.kit;
    const articles = lignes.map((l) => ({ i: l.s.i, t: l.s.t, f: l.s.f, kit: offert || l.kit, prix: net(l.s) }));
    const c = await db.nouvelle({ articles, montant, mode, empreinte });
    const fin = Math.floor(maintenant() / 1000) + MINUTES * 60;
    const pris = await db.reserver(ids, c.id, new Date((fin + GRACE * 60) * 1000));
    if (pris.length) { await db.liberer(c.id); refuse(409, "Une histoire vient d'être prise.", { pris }); }
    try {
      const page = `${site}/?commande=${c.jeton}#merci`;
      // ui_mode « elements » : le formulaire de paiement s'affiche dans notre page, la carte va directement à Stripe
      const p = await stripe.session({
        mode: "payment", ui_mode: "elements", expires_at: fin, client_reference_id: c.id,
        return_url: page,
        metadata: { commande: c.id, site: "sagath7que" },
        payment_intent_data: { description: `Sagath7que, commande ${c.numero} : ${articles.map((a) => a.t + (a.kit ? " (avec kit)" : "")).join(", ").slice(0, 600)}. Ta page d'achat : ${page}`, metadata: { commande: c.id, site: "sagath7que" } },
        line_items: [
          ...lignes.map((l) => ({
            quantity: 1,
            price_data: {
              currency: "eur", unit_amount: net(l.s),
              product_data: { name: l.s.t.slice(0, 240), description: `${TYPES[l.s.f]}, ${l.s.f === "short" ? l.s.e + " épisodes" : "environ 50 minutes"}, exemplaire unique${offert ? ", kit de publication offert" : ""}${lot ? `, remise de ${REMISE} % incluse` : ""}` },
            },
          })),
          ...(kits ? [{ quantity: kits, price_data: { currency: "eur", unit_amount: g.kit, product_data: { name: "Kit de publication", description: "Titres, descriptions, hashtags et couvertures" } } }] : []),
        ],
      });
      await db.session(c.id, p.id);
      enFond(stripe.prepare?.(`${urlApi}/stripe`, new URL(site).hostname, db).catch((e) => console.error("réglage", e.message)));
      return { secret: p.client_secret, cle: stripe.clePublique, jeton: c.jeton, fin: fin * 1000, montant, moyens: p.payment_method_types ?? ["card"] };
    } catch (e) {
      await db.liberer(c.id);
      console.error("stripe", e.message);
      refuse(502, "Le paiement ne répond pas. Rien n'a été débité.");
    }
  }

  // Demande toujours à Stripe si la commande est payée : on ne croit ni le navigateur, ni le message reçu.
  async function verifie(c) {
    if (c.statut !== "attente" || !c.session_id || !stripe || c.mode !== mode) return c;
    const p = await stripe.lire(c.session_id);
    if (p.payment_status === "paid" && p.metadata?.commande === c.id && p.amount_total === c.montant && p.currency === "eur") {
      const perdus = await db.finaliser(c.id, p.customer_details?.email ?? null);
      if (perdus.length) { await stripe.rembourser(p.payment_intent, c.id); await db.statut(c.id, "remboursee"); }
    } else if (p.status === "expired") await db.liberer(c.id);
    return await db.parId(c.id);
  }

  async function commande(jeton) {
    const c = vraiJeton(jeton) && await db.parJeton(jeton);
    if (!c) refuse(404, "Cette commande n'existe pas.");
    const v = await verifie(c), payee = v.statut === "payee";
    const liens = payee ? new Map((await db.fichiers(v.articles.map((a) => a.i))).map((f) => [f.i, f])) : new Map();
    return {
      numero: v.numero, statut: v.statut, montant: v.montant, mode: v.mode, date: v.paye_le, email: payee ? v.email : null,
      articles: v.articles.map((a) => ({ ...a, lien: liens.get(a.i)?.lien ?? null, lien_kit: a.kit ? liens.get(a.i)?.lien_kit ?? null : null })),
    };
  }

  async function annuler(jeton) {
    const c = vraiJeton(jeton) && await db.parJeton(jeton);
    if (!c || c.statut !== "attente") return { ok: true, statut: c?.statut };
    if (c.session_id && stripe && c.mode === mode) {
      const p = await stripe.lire(c.session_id);
      if (p.status === "complete") return { ok: true, statut: (await verifie(c)).statut };
      if (p.status === "open") await stripe.expirer(c.session_id);
    }
    await db.liberer(c.id);
    return { ok: true, statut: "annulee" };
  }

  async function evenement(e) {
    const id = e?.data?.object?.id;
    if (typeof id !== "string" || !/^cs_[A-Za-z0-9_]+$/.test(id)) return { ok: true };
    const c = await db.parSession(id);
    if (c) await verifie(c);
    return { ok: true };
  }

  return { etat, achat, commande, annuler, evenement };
}
