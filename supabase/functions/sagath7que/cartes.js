// Carte enregistrée dans l'espace client. Le numéro va du navigateur à Stripe : ici, on ne voit que la marque, les 4 derniers chiffres et la date.
// On ne s'en sert que quand la personne appuie elle-même sur « Payer ». Jamais de paiement sans elle.
import { Refus } from "./ventes.js";

const MAX = 5, ESSAIS = 8; // cartes par compte ; ajouts par heure et par visiteur, contre les essais de cartes volées
const refuse = (code, erreur) => { throw new Refus(code, { erreur }); };
const absent = (e) => /no such customer/i.test(e.message);

export function cartes({ db, stripe, sites, maintenant = () => Date.now() }) {
  // Le client Stripe de ce compte. Il est créé au premier besoin.
  // Son adresse est vidée à chaque fois : Stripe la reprend du paiement, et une adresse déjà remplie ne pourrait plus être corrigée au moment de payer.
  async function client(c) {
    const fiche = { name: c.prenom ?? "", description: `Compte Sagath7que : ${c.email}`, email: "" };
    if (c.stripe) try { return (await stripe.client(fiche, c.stripe)).id; } catch (e) { if (!absent(e)) throw e; }
    const x = await stripe.client({ ...fiche, metadata: { compte: c.id, site: "sagath7que" } });
    return (await db.lieStripe(c.id, x.id, c.stripe ?? null))?.stripe ?? x.id;
  }

  async function toutes(c) {
    if (!c.stripe || !stripe) return [];
    try { return await stripe.cartes(c.stripe); } catch (e) { if (absent(e)) return []; throw e; }
  }
  // La même carte enregistrée deux fois n'apparaît qu'une fois. La plus récente est la première.
  async function liste(c) {
    const vues = new Set(), l = [];
    for (const x of await toutes(c)) {
      const e = x.card.fingerprint ?? x.id;
      if (vues.has(e)) continue;
      vues.add(e);
      // ajoutée depuis « Ma carte » : la personne a demandé à la retrouver au moment de payer
      if (x.allow_redisplay === "unspecified") await stripe.montrable(x.id);
      l.push({ id: x.id, marque: x.card.display_brand ?? x.card.brand, fin: x.card.last4, mois: x.card.exp_month, an: x.card.exp_year });
    }
    return l;
  }

  // Un formulaire Stripe pour enregistrer une carte sans rien payer.
  async function ajoute(c, corps, empreinte) {
    if (!stripe) refuse(503, "Le paiement n'est pas encore ouvert.");
    let site;
    try { site = new URL(corps?.retour).origin; } catch { refuse(400, "Adresse de retour invalide."); }
    if (!sites.includes(site)) refuse(400, "Adresse de retour inconnue.");
    if (await db.essai(`carte-${empreinte}`) > ESSAIS) refuse(429, "Trop d'essais. Réessaie dans une heure.");
    if ((await liste(c)).length >= MAX) refuse(409, `Tu as déjà ${MAX} cartes. Retires-en une d'abord.`);
    const p = await stripe.enregistre({
      mode: "setup", ui_mode: "elements", customer: await client(c), currency: "eur",
      expires_at: Math.floor(maintenant() / 1000) + 31 * 60, return_url: `${site}/?carte=ok#compte`,
      metadata: { compte: c.id, site: "sagath7que" },
    });
    return { secret: p.client_secret, cle: stripe.clePublique };
  }

  async function retire(c, id) {
    const l = await toutes(c), x = l.find((y) => y.id === id);
    if (x) for (const y of l) if (y.id === id || (x.card.fingerprint && y.card.fingerprint === x.card.fingerprint)) await stripe.oublie(y.id);
    return liste(c);
  }

  return { client, liste, ajoute, retire };
}
