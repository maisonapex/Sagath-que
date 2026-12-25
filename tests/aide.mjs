// Pour les essais : vraie base Postgres en mémoire (PGlite) et faux Stripe.
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { ventes } from '../supabase/functions/sagath7que/ventes.js';

export const SITE = 'https://sagath7que.netlify.app';
const CAT = new Map([[1, 'short'], [2, 'short'], [3, 'short'], [4, 'long'], [5, 'long'], [6, 'short'], [7, 'short']].map(([i, f]) => [i, { i, f, t: 'Histoire ' + i, e: 15, ...(i === 7 ? { v: 1 } : {}) }]));
export async function monte({ mode = 'test', site = SITE, cat = CAT, pretes = null } = {}) {
  const pg = new PGlite();
  await pg.exec('create role anon; create role authenticated; create role service_role;');
  const dos = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dos).sort()) await pg.exec(readFileSync(new URL(f, dos), 'utf8'));
  const q = async (s, p) => (await pg.query(s, p)).rows, un = async (s, p) => (await q(s, p))[0] ?? null;
  const c = (r) => r && { ...r, numero: Number(r.numero) };
  const db = {
    pretes: async () => pretes,
    unites: () => q('select i,commande,statut,jusqua from saga_unites'),
    fichiers: (ids) => ids ? q('select * from saga_fichiers where i=any($1)', [ids]) : q('select * from saga_fichiers'),
    nouvelle: async (x) => c(await un('insert into saga_commandes(articles,montant,mode,empreinte) values($1,$2,$3,$4) returning *', [JSON.stringify(x.articles), x.montant, x.mode, x.empreinte])),
    essais: async (e, d) => Number((await un("select count(*) n from saga_commandes where empreinte=$1 and statut in ('attente','annulee') and cree_le>=$2", [e, d])).n),
    reserver: async (ids, id, j) => (await un('select saga_reserver($1,$2,$3) r', [ids, id, j])).r,
    finaliser: async (id, m) => (await un('select saga_finaliser($1,$2) r', [id, m])).r,
    prolonger: (id, j) => q("update saga_unites set jusqua=$2 where commande=$1 and statut='reservee'", [id, j]),
    liberer: (id) => q('select saga_liberer($1)', [id]),
    session: (id, s) => q('update saga_commandes set session_id=$2 where id=$1', [id, s]),
    statut: (id, s) => q('update saga_commandes set statut=$2 where id=$1', [id, s]),
    parId: async (id) => c(await un('select * from saga_commandes where id=$1', [id])),
    parJeton: async (j) => c(await un('select * from saga_commandes where jeton=$1', [j])),
    parSession: async (s) => c(await un('select * from saga_commandes where session_id=$1', [s])),
  };
  const S = new Map(), remb = []; let n = 0;
  const stripe = {
    mode, S, remb, casse: false, clePublique: 'pk_faux',
    async session(p) { if (stripe.casse) throw new Error('panne'); const id = 'cs_' + ++n; S.set(id, { id, client_secret: id + '_secret', status: 'open', payment_status: 'unpaid', metadata: p.metadata, currency: 'eur', amount_total: p.line_items.reduce((t, l) => t + l.quantity * l.price_data.unit_amount, 0), p }); return S.get(id); },
    async lire(id) { return S.get(id); },
    async expirer(id) { if (S.get(id).status !== 'open') throw new Error('session fermée'); S.get(id).status = 'expired'; },
    async paiement(id) { return { id, status: stripe.banque ?? 'requires_payment_method' }; },
    async rembourser(pi) { remb.push(pi); },
  };
  const paie = (id) => Object.assign(S.get(id), { status: 'complete', payment_status: 'paid', payment_intent: 'pi_' + id, customer_details: { email: 'client@exemple.fr' } });
  const v = ventes({ db, stripe, catalogue: async () => cat, sites: [site], urlApi: 'x' });
  const achete = (ids, plus = {}, e = 'ip') => v.achat({ accord: true, retour: site + '/', articles: ids.map((i) => ({ i })), ...plus }, e);
  return { pg, q, db, stripe, paie, v, achete, S };
}
