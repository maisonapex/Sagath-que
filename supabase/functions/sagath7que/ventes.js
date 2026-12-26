// Règles de vente de Sagath7que. Ce fichier ne connaît ni Supabase ni Stripe : on lui donne db, stripe et le catalogue.
// En centimes. Un Short coûte selon son nombre d'épisodes : [à partir de, prix]. La même grille est dans site/app.js.
export const PRIX = { long: 1990, kit: 490, short: [[20, 1390], [17, 1190], [14, 990], [0, 790]] };
export const CADEAU = 5, MAX = 20;
// Remise sur le total : [à partir de, pour cent].
export const LOTS = [[15, 15], [10, 10]];
export const prix = (s) => s.f === "long" ? PRIX.long : PRIX.short.find(([e]) => s.e >= e)[1];
// Chaque acheteur a 5 minutes pour payer, puis les histoires passent à la personne suivante.
// Si sa banque est en train de valider le paiement à ce moment-là, il a 2 minutes de plus, une seule fois.
export const MINUTES = 5;
const BANQUE = 2, ESSAIS = 6;
const PAGE = 31; // Stripe refuse une page de paiement de moins de 30 minutes : c'est « ferme » qui l'arrête plus tôt
const TYPES = { short: "Histoire Short", long: "Vidéo longue" };

export class Refus extends Error {
  constructor(code, corps) { super(corps.erreur); this.code = code; this.corps = corps; }
}
const refuse = (code, erreur, plus = {}) => { throw new Refus(code, { erreur, ...plus }); };
const entier = (x) => Number.isInteger(x) && x > 0;
export const vraiJeton = (j) => typeof j === "string" && /^[0-9a-f]{64}$/.test(j);

// En vrai paiement, seules les histoires de db.pretes() se vendent (null = toutes). Les vidéos partent par e-mail après l'achat.
// clientStripe : rend le client Stripe d'un compte, pour lui proposer sa carte enregistrée.
export function ventes({ db, stripe, catalogue, sites, urlApi, clientStripe = async () => null, enFond = () => {}, maintenant = () => Date.now() }) {
  const mode = stripe?.mode ?? null, aVendre = async () => mode === "live" ? db.pretes() : null;

  const reste = (jusqua) => Math.ceil((new Date(jusqua) - maintenant()) / 1000); // en secondes

  async function etat() {
    const [unites, pretes] = await Promise.all([db.unites(), aVendre()]);
    const reservees = unites.filter((u) => u.statut === "reservee" && reste(u.jusqua) > 0);
    return {
      ouvert: !!stripe, mode,
      vendues: unites.filter((u) => u.statut === "vendue").map((u) => u.i),
      reservees: reservees.map((u) => u.i),
      delais: Object.fromEntries(reservees.map((u) => [u.i, reste(u.jusqua)])),
      pretes,
    };
  }

  // client : le compte de l'acheteur, s'il est connecté.
  async function achat(corps, empreinte, client = null) {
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
    const prets = await aVendre();
    if (prets) {
      const pas = ids.filter((i) => !prets.includes(i));
      if (pas.length) refuse(409, "Une histoire n'est pas encore en vente.", { pasprets: pas });
    }
    if (vraiJeton(corps.ancien)) await annuler(corps.ancien).catch(() => {});
    if (await db.essais(empreinte, new Date(maintenant() - 30 * 6e4)) >= ESSAIS) refuse(429, "Trop d'essais. Attends quelques minutes.");

    const offert = lignes.length >= CADEAU;
    const kits = offert ? 0 : lignes.filter((l) => l.kit).length;
    const taux = LOTS.find(([n]) => lignes.length >= n)?.[1] ?? 0;
    // la remise se calcule histoire par histoire, arrondie en faveur du client
    const net = (s) => Math.floor(prix(s) * (100 - taux) / 100);
    const montant = lignes.reduce((t, l) => t + net(l.s), 0) + kits * PRIX.kit;
    // un souci avec la carte enregistrée n'empêche jamais d'acheter
    const sans = (e) => (console.error("client", e.message), null);
    const acheteur = client ? clientStripe(client).catch(sans) : null;
    const articles = lignes.map((l) => ({ i: l.s.i, t: l.s.t, f: l.s.f, kit: offert || l.kit, prix: net(l.s) }));
    await cede(ids);
    const c = await db.nouvelle({ articles, montant, mode, empreinte, client: client?.id ?? null });
    const debut = maintenant(), fin = new Date(debut + MINUTES * 6e4);
    const pris = await db.reserver(ids, c.id, fin);
    if (pris.length) { await db.liberer(c.id); refuse(409, "Une histoire vient d'être prise.", { pris }); }
    try {
      const page = `${site}/?commande=${c.jeton}#merci`;
      // ui_mode « elements » : le formulaire de paiement s'affiche dans notre page, la carte va directement à Stripe
      const demande = {
        mode: "payment", ui_mode: "elements", expires_at: Math.floor(debut / 1000) + PAGE * 60, client_reference_id: c.id,
        return_url: page,
        metadata: { commande: c.id, site: "sagath7que" },
        payment_intent_data: { description: `Sagath7que, commande ${c.numero} : ${articles.map((a) => a.t + (a.kit ? " (avec kit)" : "")).join(", ").slice(0, 600)}. Ta page d'achat : ${page}`, metadata: { commande: c.id, site: "sagath7que" } },
        line_items: [
          ...lignes.map((l) => ({
            quantity: 1,
            price_data: {
              currency: "eur", unit_amount: net(l.s),
              product_data: { name: l.s.t.slice(0, 240), description: `${TYPES[l.s.f]}, ${l.s.f === "short" ? l.s.e + " épisodes" : "environ 30 minutes"}, exemplaire unique${offert ? ", kit de publication offert" : ""}${taux ? `, remise de ${taux} % incluse` : ""}` },
            },
          })),
          ...(kits ? [{ quantity: kits, price_data: { currency: "eur", unit_amount: PRIX.kit, product_data: { name: "Kit de publication", description: "Titres, descriptions, hashtags et couvertures" } } }] : []),
        ],
      };
      const cus = await acheteur;
      const p = (cus && await stripe.session({ ...demande, customer: cus, saved_payment_method_options: { payment_method_save: "enabled" } }).catch(sans))
        ?? await stripe.session({ ...demande, customer_creation: "always" }); // chaque acheteur apparaît dans les clients de Stripe
      await db.session(c.id, p.id);
      enFond(stripe.prepare?.(`${urlApi}/stripe`, new URL(site).hostname, db).catch((e) => console.error("réglage", e.message)));
      return { secret: p.client_secret, cle: stripe.clePublique, jeton: c.jeton, fin: +fin, reste: reste(fin), montant, moyens: p.payment_method_types ?? ["card"] };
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
      numero: v.numero, statut: v.statut, montant: v.montant, mode: v.mode, date: v.paye_le, email: payee ? v.email : null, compte: !!v.client,
      articles: v.articles.map((a) => ({ ...a, lien: liens.get(a.i)?.lien ?? null, lien_kit: a.kit ? liens.get(a.i)?.lien_kit ?? null : null })),
    };
  }

  async function annuler(jeton) {
    const c = vraiJeton(jeton) && await db.parJeton(jeton);
    if (!c || c.statut !== "attente") return { ok: true, statut: c?.statut };
    return { ok: true, statut: await ferme(c) };
  }

  // Ferme la page de paiement chez Stripe, puis rend les histoires. Dans cet ordre, deux personnes ne peuvent pas payer la même.
  async function ferme(c) {
    if (c.session_id && stripe && c.mode === mode) {
      let p = await stripe.lire(c.session_id);
      if (p.status === "open") {
        try { await stripe.expirer(c.session_id); } catch (e) { // payée à cet instant ?
          p = await stripe.lire(c.session_id);
          if (p.status === "open") throw e;
        }
      }
      if (p.status === "complete") return (await verifie(c)).statut;
    }
    await db.liberer(c.id);
    return "annulee";
  }

  const enValidation = async (c) => {
    const pi = c.session_id && (await stripe.lire(c.session_id)).payment_intent;
    return !!pi && ["requires_action", "processing"].includes((await stripe.paiement(pi)).status);
  };

  // Les réservations terminées de ces histoires s'arrêtent, pour laisser la place à la personne suivante.
  async function cede(ids) {
    const finies = (await db.unites()).filter((u) => ids.includes(u.i) && u.statut === "reservee" && reste(u.jusqua) <= 0);
    for (const id of new Set(finies.map((u) => u.commande))) {
      try {
        const c = await db.parId(id), limite = new Date(+new Date(c.cree_le) + (MINUTES + BANQUE) * 6e4);
        if (c.mode === mode && reste(limite) > 0 && await enValidation(c)) await db.prolonger(id, limite);
        else await ferme(c);
      } catch (e) { console.error("réservation", e.message); } // elle reste prise : mieux vaut attendre que vendre deux fois
    }
  }

  async function evenement(e) {
    const id = e?.data?.object?.id;
    if (typeof id !== "string" || !/^cs_[A-Za-z0-9_]+$/.test(id)) return { ok: true };
    const c = await db.parSession(id);
    if (c) await verifie(c);
    return { ok: true };
  }

  return { etat, achat, commande, annuler, evenement, verifie };
}
