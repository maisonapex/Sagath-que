// Espace client de Sagath7que. Ce fichier ne connaît pas Supabase : on lui donne db, auth et la vérification des paiements.
// L'adresse e-mail d'un compte n'est pas vérifiée : une commande n'y entre que si elle est passée depuis le compte,
// ou si la personne a son code secret (le jeton du lien de commande). Jamais parce que l'adresse est la même.
import { Refus, vraiJeton } from "./ventes.js";

export const MDP = 8, ESSAIS = 10; // caractères au minimum ; créations de compte par heure et par visiteur
const refuse = (code, erreur) => { throw new Refus(code, { erreur }); };
const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;.]+(\.[^\s@<>"',;.]+)*\.[^\s@<>"',;.]{2,}$/;

export function comptes({ db, auth, verifie }) {
  // La personne connectée, ou null. Sa fiche client est créée ou remise à jour au passage.
  async function qui(acces) {
    const u = acces ? await auth.qui(acces) : null;
    return u && db.client({ id: u.id, email: u.email, vu_le: new Date().toISOString() });
  }

  async function inscription(corps, empreinte) {
    const email = String(corps?.email ?? "").trim().toLowerCase(), mdp = corps?.mdp;
    const prenom = String(corps?.prenom ?? "").replace(/\s+/g, " ").trim().slice(0, 40) || null;
    if (email.length > 200 || !EMAIL.test(email)) refuse(400, "Cette adresse e-mail n'est pas complète.");
    if (typeof mdp !== "string" || mdp.length < MDP) refuse(400, `Choisis un mot de passe d'au moins ${MDP} caractères.`);
    if (new TextEncoder().encode(mdp).length > 72) refuse(400, "Ce mot de passe est trop long : 72 caractères au maximum.");
    if (await db.essai(empreinte) > ESSAIS) refuse(429, "Trop d'essais. Réessaie dans une heure.");
    const u = await auth.cree(email, mdp);
    if (u === false) refuse(400, "Cette adresse e-mail n'est pas acceptée. Vérifie-la.");
    if (!u) refuse(409, "Un compte existe déjà avec cette adresse. Connecte-toi.");
    await db.client({ id: u.id, email, prenom });
    return { ok: true };
  }

  // Le compte et ses commandes. « jetons » : les codes secrets des commandes à y ranger, si elles n'ont pas encore de compte.
  async function compte(acces, corps) {
    const c = await qui(acces);
    if (!c) refuse(401, "Reconnecte-toi pour voir ton compte.");
    const jetons = (Array.isArray(corps?.jetons) ? corps.jetons : []).filter(vraiJeton).slice(0, 60);
    if (jetons.length) await db.rattacher(c.id, jetons);
    let l = await db.commandesDe(c.id);
    // un paiement tout juste terminé peut ne pas être encore noté : on demande à Stripe
    const doute = l.filter((x) => x.statut === "attente").slice(0, 5);
    if (doute.length) {
      const vus = new Map((await Promise.all(doute.map((x) => verifie(x).catch(() => x)))).map((x) => [x.id, x]));
      l = l.map((x) => vus.get(x.id) ?? x);
    }
    return {
      email: c.email, prenom: c.prenom, depuis: c.cree_le,
      commandes: l.filter((x) => x.statut === "payee" || x.statut === "remboursee").map((x) => ({
        jeton: x.jeton, numero: x.numero, statut: x.statut, montant: x.montant, date: x.paye_le ?? x.cree_le,
        articles: x.articles.map(({ i, t, f, kit }) => ({ i, t, f, kit })),
      })),
    };
  }

  return { qui, inscription, compte };
}
