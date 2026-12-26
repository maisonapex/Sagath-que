// Ventes de Sagath7que. Adresses : GET /etat, POST /achat, GET /commande?jeton=, POST /annuler, POST /stripe,
// POST /inscription, et avec le jeton d'accès du compte : POST /compte, POST /ranger, POST /carte
import { Refus, ventes } from "./ventes.js";
import { creeStripe } from "./stripe.js";
import { creeAuth, creeBase } from "./base.js";
import { comptes } from "./comptes.js";
import { cartes } from "./cartes.js";

const SITE = "https://sagath7que.netlify.app";
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const cleBase = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
const db = creeBase(URL_BASE, cleBase);
// Les adresses où le site a le droit de vendre : réglage « adresses », par exemple ["https://exemple.fr"]. Lu au démarrage.
const SITES: string[] = [SITE, ...JSON.parse((await db.reglage("adresses").catch(() => null)) ?? "[]")];

// Les clés sont reconnues à leur début (sk_, rk_ ou pk_), même collées sous un autre nom ou avec un texte autour.
// La clé publique n'est pas un secret : elle peut aussi être dans saga_reglages, sous le nom « cle_publique ».
const secrets = Object.entries(Deno.env.toObject()).filter(([n]) => /stripe|saga|^(sk|rk|pk)_/i.test(n));
const lire = (v: string) => /(sk|rk|pk)_(live|test)_[A-Za-z0-9]{20,}/.exec(v)?.[0] ?? "";
const trouvees = [...secrets.map(([, v]) => v), (await db.reglage("cle_publique").catch(() => null)) ?? ""].map(lire);
const reel = (c: string) => c.includes("_live_");
const secretes = trouvees.filter((c) => /^(sk|rk)_/.test(c));
const cleStripe = secretes.find(reel) ?? secretes[0];
const clePublique = cleStripe && trouvees.find((c) => c.startsWith("pk_") && reel(c) === reel(cleStripe));
const relie = !!cleStripe && !!clePublique;
// Dans le journal : le nom et la forme de chaque secret, jamais sa valeur.
const forme = (v: string) => {
  if (lire(v)) return lire(v).slice(0, 8);
  const genre = /^mk_/.test(v) ? "identifiant mk_" : /^whsec_/.test(v) ? "secret de webhook" : /^sk_org_/.test(v) ? "clé d'organisation"
    : /^(sk|rk|pk)_/.test(v) ? "clé coupée ou masquée" : /saga|stripe/i.test(v) ? "un nom" : /\s/.test(v) ? "du texte" : "autre";
  return `pas une clé : ${genre}, ${v.length} caractères`;
};
if (!relie) console.warn("Stripe pas relié.", secrets.map(([n, v]) => `${lire(n) ? "(clé mise dans Name)" : n} = ${forme(v)}`).join(" ; ") || "aucun secret");

// Le catalogue fait foi pour les titres et les prix. Il vient du dépôt, sinon de la dernière copie gardée en base.
type Histoire = { i: number; t: string; f: string; e: number; v?: number };
const SOURCE = "https://raw.githubusercontent.com/maisonapex/Sagath-que/main/site/histoires.json";
let memo: { t: number; m: Map<number, Histoire> } | null = null;
async function catalogue() {
  if (memo && Date.now() - memo.t < 3e5) return memo.m;
  let liste: Histoire[] | null = await fetch(SOURCE).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (liste?.length) await db.regler("catalogue", JSON.stringify(liste.map(({ i, t, f, e, v }) => ({ i, t, f, e, v }))));
  else liste = JSON.parse((await db.reglage("catalogue")) ?? "null");
  if (!liste) throw new Error("catalogue introuvable");
  memo = { t: Date.now(), m: new Map(liste.map((s) => [s.i, s])) };
  return memo.m;
}
// Laisse finir un travail après l'envoi de la réponse.
// deno-lint-ignore no-explicit-any
const enFond = (p: Promise<unknown>) => (globalThis as any).EdgeRuntime?.waitUntil(p);
const stripe = relie ? creeStripe(cleStripe, clePublique) : null;
const ca = cartes({ db, stripe, sites: SITES });
const v = ventes({ db, stripe, catalogue, sites: SITES, urlApi: `${URL_BASE}/functions/v1/sagath7que`, clientStripe: ca.client, enFond });
const cl = comptes({ db, auth: creeAuth(URL_BASE, cleBase), verifie: v.verifie, cartes: ca, catalogue });
// deno-lint-ignore no-explicit-any
const rien = (e: any) => (console.error("compte", e.message), null);

async function empreinte(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + cleBase));
  return [...new Uint8Array(h)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const o = req.headers.get("origin") ?? "";
  const entetes = { "access-control-allow-origin": SITES.includes(o) ? o : SITE, "access-control-allow-headers": "content-type,authorization", "access-control-allow-methods": "GET,POST,OPTIONS", vary: "origin", "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };
  const rend = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: entetes });
  if (req.method === "OPTIONS") return new Response(null, { headers: entetes });
  const u = new URL(req.url), route = `${req.method} ${u.pathname.split("/").pop()}`;
  try {
    if (route === "GET etat") {
      enFond(catalogue().catch((e) => console.error(e.message))); // prêt avant le premier achat
      return rend(await v.etat());
    }
    if (route === "GET commande") return rend(await v.commande(u.searchParams.get("jeton")));
    if (req.method === "POST") {
      const t = await req.text();
      if (t.length > 200000) return rend({ erreur: "Trop long." }, 413);
      let corps;
      try { corps = JSON.parse(t); } catch { return rend({ erreur: "Demande illisible." }, 400); }
      const acces = /^Bearer (ey\S+)$/.exec(req.headers.get("authorization") ?? "")?.[1] ?? null;
      // un souci avec le compte n'empêche jamais d'acheter
      if (route === "POST achat") return rend(await v.achat(corps, await empreinte(req), await cl.qui(acces).catch(rien)));
      if (route === "POST inscription") return rend(await cl.inscription(corps, await empreinte(req)));
      if (route === "POST compte") return rend(await cl.compte(acces, corps));
      if (route === "POST ranger") return rend(await cl.ranger(acces, corps));
      if (route === "POST carte") return rend(await cl.carte(acces, corps, await empreinte(req)));
      if (route === "POST annuler") return rend(await v.annuler(corps?.jeton));
      if (route === "POST stripe") return rend(await v.evenement(corps));
    }
    return rend({ erreur: "Adresse inconnue." }, 404);
  } catch (e) {
    if (e instanceof Refus) return rend(e.corps, e.code);
    console.error(e);
    return rend({ erreur: /compte|inscription|ranger|carte/.test(route) ? "Une erreur est survenue. Réessaie dans un instant." : "Une erreur est survenue. Rien n'a été débité." }, 500);
  }
});
