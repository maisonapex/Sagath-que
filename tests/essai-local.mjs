// npm run essai : le site complet sur ton ordinateur, avec un faux formulaire Stripe. Rien n'est débité, rien n'est envoyé.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Refus } from '../supabase/functions/sagath7que/ventes.js';
import { monte } from './aide.mjs';

const PORT = +process.env.PORT || 8100, site = `http://127.0.0.1:${PORT}`, racine = process.env.SITE_DIR || fileURLToPath(new URL('../site/', import.meta.url));
const cat = new Map(JSON.parse(await readFile(join(racine, 'histoires.json'))).map((s) => [s.i, s]));
const pretes = process.env.PRETES === undefined ? null : process.env.PRETES.split(',').filter(Boolean).map(Number);
const { v, S, q, paie, cl, auth, stripe, attache } = await monte({ mode: process.env.MODE || 'test', site, cat, pretes });
await q('insert into saga_reglages values($1,$2)', ['pretes', pretes ? JSON.stringify(pretes) : 'toutes']);
// la même protection que sur le vrai site
const csp = (await readFile(new URL('../site/_headers', import.meta.url), 'utf8')).match(/Content-Security-Policy: (.*)/)[1];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const corps = async (r) => { let t = ''; for await (const c of r) t += c; return JSON.parse(t || '{}'); };

http.createServer(async (req, res) => {
  const u = new URL(req.url, site), rend = (d, s = 200, t = 'application/json') => { res.writeHead(s, { 'content-security-policy': csp, 'content-type': t + (/text|json/.test(t) ? '; charset=utf-8' : '') }); res.end(typeof d === 'string' || Buffer.isBuffer(d) ? d : JSON.stringify(d)); };
  try {
    if (u.pathname === '/config.js') return rend(`window.SAGA={image:s=>'couvertures/'+s.i+'.webp',api:'/api',direct:'/direct',panier:'/panier',stripe:'/faux-stripe.js',compte:'/auth',cle:'faux',paypal:true,delai:'3 jours',contact:'',mediateur:''};`, 200, 'text/javascript');
    if (u.pathname === '/api/etat') return rend(await v.etat());
    if (u.pathname === '/direct') return rend((await q('select saga_direct() r'))[0].r);
    if (u.pathname === '/panier') { const d = await corps(req); return rend((await q('select saga_panier($1,$2) r', [d.p_panier, d.p_ids]))[0].r); }
    // /faux-temps?s=240 : fait comme si 240 secondes venaient de passer pour les réservations
    if (u.pathname === '/faux-temps') { const s = +u.searchParams.get('s') || 0; await q("update saga_unites set jusqua=jusqua-$1*interval '1 second'", [s]); await q("update saga_commandes set cree_le=cree_le-$1*interval '1 second'", [s]); return rend({ ok: true }); }
    if (u.pathname === '/api/commande') return rend(await v.commande(u.searchParams.get('jeton')));
    const acces = /^Bearer (ey\S+)$/.exec(req.headers.authorization ?? '')?.[1] ?? null;
    if (u.pathname === '/api/achat') return rend(await v.achat(await corps(req), 'local', await cl.qui(acces)));
    if (u.pathname === '/api/inscription') return rend(await cl.inscription(await corps(req), 'local'));
    if (u.pathname === '/api/compte') return rend(await cl.compte(acces, await corps(req)));
    if (u.pathname === '/api/ranger') return rend(await cl.ranger(acces, await corps(req)));
    if (u.pathname === '/api/carte') return rend(await cl.carte(acces, await corps(req), 'local'));
    // faux Supabase Auth, avec les mêmes adresses et les mêmes réponses. DUREE : durée d'une connexion en secondes.
    if (u.pathname === '/auth/token') {
      const d = await corps(req), p = u.searchParams.get('grant_type') === 'password' ? await auth.entre(d.email, d.password) : await auth.qui(String(d.refresh_token).replace(/^r/, ''));
      return p ? rend({ access_token: 'ey' + p.id, refresh_token: 'rey' + p.id, expires_in: +process.env.DUREE || 3600 }) : rend({ error_code: 'invalid_credentials' }, 400);
    }
    if (u.pathname === '/auth/user') { const p = await auth.qui(acces), d = await corps(req); if (p) await q('update auth.users set mdp=$2 where id=$1', [p.id, d.password]); return p ? rend(p) : rend({}, 401); }
    if (u.pathname === '/auth/logout') { res.writeHead(204); return res.end(); }
    if (u.pathname === '/api/annuler') return rend(await v.annuler((await corps(req)).jeton));
    if (u.pathname === '/faux-stripe.js') return rend(await readFile(new URL('./faux-stripe.js', import.meta.url), 'utf8'), 200, 'text/javascript');
    if (u.pathname === '/faux-session') {
      const s = S.get(u.searchParams.get('id'));
      if (!s || s.status !== 'open') return rend({ erreur: 'Session expirée' }, 404);
      const ajout = s.p.mode === 'setup';
      if (req.method === 'POST') {
        const d = await corps(req);
        if (ajout) s.status = 'complete'; else paie(s.id).customer_details = { email: d.email };
        if (d.garde) attache(s.p.customer, d.garde, ajout ? 'unspecified' : 'always');
      }
      // comme Stripe : seulement les cartes que la personne a demandé à revoir
      const cartes = s.p.customer ? (await stripe.cartes(s.p.customer)).filter((x) => x.allow_redisplay === 'always').map((x) => ({ id: x.id, type: 'card', card: { brand: x.card.brand, last4: x.card.last4, expMonth: '12', expYear: '2030' } })) : [];
      return rend({ total: s.amount_total, retour: s.p.return_url, ajout, cartes, garde: s.p.saved_payment_method_options?.payment_method_save === 'enabled' });
    }
    const f = normalize(join(racine, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)));
    if (!f.startsWith(normalize(racine))) return rend('', 403, 'text/plain');
    rend(await readFile(f), 200, TYPES[extname(f)] || 'application/octet-stream');
  } catch (e) {
    if (e instanceof Refus) return rend(e.corps, e.code);
    if (e.code !== 'ENOENT') console.error(e);
    rend('Introuvable', e.code === 'ENOENT' ? 404 : 500, 'text/plain');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Ouvre ${site}`));
