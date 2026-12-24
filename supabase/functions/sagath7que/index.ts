// Ventes de Sagath7que. Adresses : GET /etat, POST /achat, GET /commande?jeton=, POST /annuler, POST /stripe
import { Refus, ventes } from "./ventes.js";
import { creeStripe } from "./stripe.js";
import { creeBase } from "./base.js";

const SITE = "https://sagath7que.netlify.app";
const SITES = [SITE];
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const cleBase = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
const cleStripe = Deno.env.get("SAGATH7QUE_STRIPE_KEY")?.trim(), clePublique = Deno.env.get("SAGATH7QUE_STRIPE_PUBLIC")?.trim();

// Le catalogue public du site fait foi pour les titres et les prix. Il est relu toutes les 5 minutes.
let memo: { t: number; m: Map<number, unknown> } | null = null;
async function catalogue() {
  if (!memo || Date.now() - memo.t > 3e5) {
    const r = await fetch(`${SITE}/histoires.json`);
    if (!r.ok) throw new Error(`catalogue ${r.status}`);
    memo = { t: Date.now(), m: new Map((await r.json()).map((s: { i: number }) => [s.i, s])) };
  }
  return memo.m;
}
const v = ventes({ db: creeBase(URL_BASE, cleBase), stripe: cleStripe && clePublique ? creeStripe(cleStripe, clePublique) : null, catalogue, sites: SITES, urlApi: `${URL_BASE}/functions/v1/sagath7que` });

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
    if (route === "GET etat") return rend(await v.etat());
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
