// Ventes de Sagath7que. Adresses : GET /etat, POST /achat, GET /commande?jeton=, POST /annuler, POST /stripe
import { Refus, ventes } from "./ventes.js";
import { creeStripe } from "./stripe.js";
import { creeBase } from "./base.js";

const SITE = "https://sagath7que.netlify.app";
const SITES = [SITE];
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const cleBase = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
const db = creeBase(URL_BASE, cleBase);

// Les clés sont reconnues à leur début (sk_ ou pk_), même collées l'une à la place de l'autre. Elles doivent être du même mode, test ou réel.
// La clé publique n'est pas un secret : elle peut aussi être dans saga_reglages, sous le nom « cle_publique ».
const cles = ["SAGATH7QUE_STRIPE_KEY", "SAGATH7QUE_STRIPE_PUBLIC"].map((n) => Deno.env.get(n)?.trim() ?? "");
cles.push((await db.reglage("cle_publique").catch(() => null))?.trim() ?? "");
const reel = (c: string) => c.includes("_live_");
const cleStripe = cles.find((c) => /^(sk|rk)_/.test(c)), clePublique = cleStripe && cles.find((c) => c.startsWith("pk_") && reel(c) === reel(cleStripe));
const relie = !!cleStripe && !!clePublique;
if (!relie) console.warn("Stripe pas relié. Clés :", cles.map((c) => /^[a-z]{2}_(live|test)_/.exec(c)?.[0] ?? (c ? "autre" : "absente")).join(", "));

// Le catalogue fait foi pour les titres et les prix. Il vient du site, sinon du dépôt, sinon de la dernière copie gardée en base.
type Histoire = { i: number; t: string; f: string; e: number; v?: number };
const SOURCES = [`${SITE}/histoires.json`, "https://raw.githubusercontent.com/maisonapex/Sagath-que/main/site/histoires.json"];
let memo: { t: number; m: Map<number, Histoire> } | null = null;
async function catalogue() {
  if (memo && Date.now() - memo.t < 3e5) return memo.m;
  let liste: Histoire[] | null = null;
  for (const s of SOURCES) {
    const d = await fetch(s, { redirect: "manual" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (Array.isArray(d) && d.length) { liste = d; break; }
  }
  if (liste) await db.regler("catalogue", JSON.stringify(liste.map(({ i, t, f, e, v }) => ({ i, t, f, e, v }))));
  else liste = JSON.parse((await db.reglage("catalogue")) ?? "null");
  if (!liste) throw new Error("catalogue introuvable");
  memo = { t: Date.now(), m: new Map(liste.map((s) => [s.i, s])) };
  return memo.m;
}
// Laisse finir un travail après l'envoi de la réponse.
// deno-lint-ignore no-explicit-any
const enFond = (p: Promise<unknown>) => (globalThis as any).EdgeRuntime?.waitUntil(p);
const v = ventes({ db, stripe: relie ? creeStripe(cleStripe, clePublique) : null, catalogue, sites: SITES, urlApi: `${URL_BASE}/functions/v1/sagath7que`, enFond });

async function empreinte(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + cleBase));
  return [...new Uint8Array(h)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const o = req.headers.get("origin") ?? "";
  const entetes = { "access-control-allow-origin": SITES.includes(o) ? o : SITE, "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST,OPTIONS", vary: "origin", "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };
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
      if (route === "POST achat") return rend(await v.achat(corps, await empreinte(req)));
      if (route === "POST annuler") return rend(await v.annuler(corps?.jeton));
      if (route === "POST stripe") return rend(await v.evenement(corps));
    }
    return rend({ erreur: "Adresse inconnue." }, 404);
  } catch (e) {
    if (e instanceof Refus) return rend(e.corps, e.code);
    console.error(e);
    return rend({ erreur: "Une erreur est survenue. Rien n'a été débité." }, 500);
  }
});
