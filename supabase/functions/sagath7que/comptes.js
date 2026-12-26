// Espace client de Sagath7que. Ce fichier ne connaît pas Supabase : on lui donne db, auth et la vérification des paiements.
// L'adresse e-mail d'un compte n'est pas vérifiée : une commande n'y entre que si elle est passée depuis le compte,
// ou si la personne a son code secret (le jeton du lien de commande). Jamais parce que l'adresse est la même.
import { Refus, vraiJeton } from "./ventes.js";

export const MDP = 8, ESSAIS = 10; // caractères au minimum ; créations de compte par heure et par visiteur
const refuse = (code, erreur) => { throw new Refus(code, { erreur }); };
const nom = (x) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, 40) || null;
const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;.]+(\.[^\s@<>"',;.]+)*\.[^\s@<>"',;.]{2,}$/;

export function comptes({ db, auth, verifie, cartes, catalogue }) {
  // La personne connectée, ou null. Sa fiche client est créée ou remise à jour au passage.
  async function qui(acces) {
    const u = acces ? await auth.qui(acces) : null;
    return u && db.client({ id: u.id, email: u.email, vu_le: new Date().toISOString() });
  }

  async function inscription(corps, empreinte) {
    const email = String(corps?.email ?? "").trim().toLowerCase(), mdp = corps?.mdp;
    const prenom = nom(corps?.prenom);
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

  async function connecte(acces) {
    const c = await qui(acces);
    if (!c) refuse(401, "Reconnecte-toi pour voir ton compte.");
    return c;
  }

  // Le compte et tout ce qu'il contient. « jetons » : les codes secrets des commandes à y ranger, si elles n'ont pas encore de compte.
  async function compte(acces, corps) {
    const c = await connecte(acces);
    const jetons = (Array.isArray(corps?.jetons) ? corps.jetons : []).filter(vraiJeton).slice(0, 60);
    if (jetons.length) await db.rattacher(c.id, jetons);
    const sans = (e) => (console.error("cartes", e.message), null);
    let [l, favoris, suivi, mesCartes] = await Promise.all([db.commandesDe(c.id), db.favoris(c.id), db.suivi(c.id), cartes.liste(c).catch(sans)]);
    // un paiement tout juste terminé peut ne pas être encore noté : on demande à Stripe
    const doute = l.filter((x) => x.statut === "attente").slice(0, 5);
    if (doute.length) {
      const vus = new Map((await Promise.all(doute.map((x) => verifie(x).catch(() => x)))).map((x) => [x.id, x]));
      l = l.map((x) => vus.get(x.id) ?? x);
    }
    return {
      // cartes : null si Stripe ne répond pas
      email: c.email, prenom: c.prenom, chaine: c.chaine, depuis: c.cree_le, favoris, suivi, cartes: mesCartes,
      commandes: l.filter((x) => x.statut === "payee" || x.statut === "remboursee").map((x) => ({
        jeton: x.jeton, numero: x.numero, statut: x.statut, montant: x.montant, date: x.paye_le ?? x.cree_le,
        articles: x.articles.map(({ i, t, f, kit }) => ({ i, t, f, kit })),
      })),
    };
  }

  // Les petits changements du compte : favoris ajoutés ou retirés, épisodes publiés, prénom et nom de chaîne.
  async function ranger(acces, corps) {
    const c = await connecte(acces), cat = await catalogue();
    const connues = (l) => [...new Set(Array.isArray(l) ? l : [])].filter((i) => Number.isInteger(i) && cat.has(i)).slice(0, 1000);
    const plus = connues(corps?.plus), moins = connues(corps?.moins), s = corps?.suivi;
    if (plus.length) await db.aimer(c.id, plus);
    if (moins.length) await db.plusAimer(c.id, moins);
    if (s) {
      const h = cat.get(s.i), max = h?.f === "short" ? h.e : 1;
      if (!h || !Number.isInteger(s.n) || s.n < 0 || s.n > max) refuse(400, "Demande illisible.");
      if (!(await db.commandesDe(c.id)).some((x) => x.statut === "payee" && x.articles.some((a) => a.i === s.i))) refuse(403, "Cette histoire n'est pas dans ton compte.");
      await db.suivre(c.id, s.i, s.n);
    }
    if (corps?.fiche) await db.fiche(c.id, { prenom: nom(corps.fiche.prenom), chaine: nom(corps.fiche.chaine) });
    return { ok: true, favoris: await db.favoris(c.id) };
  }

  // La carte enregistrée : { retire: id } ou { retour: adresse } pour en ajouter une.
  async function carte(acces, corps, empreinte) {
    const c = await connecte(acces);
    return corps?.retire ? { cartes: await cartes.retire(c, corps.retire) } : cartes.ajoute(c, corps, empreinte);
  }

  return { qui, inscription, compte, ranger, carte };
}
