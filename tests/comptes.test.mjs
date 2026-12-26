// npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { monte } from './aide.mjs';

const refus = (code) => (e) => e.code === code;
const nums = (c) => c.commandes.flatMap((x) => x.articles.map((a) => a.i)).sort();

test('un compte retrouve tout ce qu\'il a acheté en étant connecté', async () => {
  const { cl, v, inscrit, achete, paie } = await monte();
  const lea = await inscrit('lea@exemple.fr'), qui = await cl.qui(lea);
  await achete([1, 4], {}, 'ip', qui); await achete([2], {}, 'ip', qui); await achete([3], {}, 'ip', qui);
  paie('cs_1'); paie('cs_2'); // la 3e n'est pas payée ; aucune des deux autres n'a encore été vérifiée
  const c = await cl.compte(lea, {});
  assert.deepEqual([c.email, c.prenom], ['lea@exemple.fr', 'Léa']);
  assert.deepEqual(c.commandes.map((x) => [x.statut, x.articles.length]), [['payee', 1], ['payee', 2]]);
  assert.deepEqual(nums(c), [1, 2, 4]);
  const o = await v.commande(c.commandes[0].jeton); assert.equal(o.statut, 'payee'); assert.equal(o.compte, true);
});
test('personne ne voit les commandes d\'un autre, même avec la même adresse au paiement', async () => {
  const { cl, inscrit, achete, paie } = await monte();
  const lea = await inscrit('lea@exemple.fr'), autre = await inscrit('client@exemple.fr');
  await achete([1], {}, 'ip', await cl.qui(lea)); await achete([2]);
  paie('cs_1'); paie('cs_2'); // les deux sont payées avec l'adresse client@exemple.fr
  assert.deepEqual(nums(await cl.compte(lea, {})), [1]);
  assert.deepEqual(nums(await cl.compte(autre, {})), []);
  for (const faux of [null, '', 'ey', 'eyfaux', lea.slice(0, -1) + 'x']) await assert.rejects(cl.compte(faux, {}), refus(401));
});
test('une commande passée sans compte s\'ajoute avec son code secret, une seule fois', async () => {
  const { cl, v, inscrit, achete, paie } = await monte();
  const { jeton } = await achete([1]); paie('cs_1');
  assert.equal((await v.commande(jeton)).compte, false);
  const lea = await inscrit('lea@exemple.fr'), autre = await inscrit('max@exemple.fr');
  for (const faux of [['a'.repeat(64)], ["x') or true--"], 'abc', [null, 12], [jeton.slice(1)]]) assert.deepEqual(nums(await cl.compte(lea, { jetons: faux })), []);
  assert.deepEqual(nums(await cl.compte(lea, { jetons: [jeton] })), [1]);
  assert.deepEqual(nums(await cl.compte(autre, { jetons: [jeton] })), []);
  assert.deepEqual(nums(await cl.compte(lea, {})), [1]);
});
test('créer un compte : adresse, mot de passe, compte déjà pris, trop d\'essais', async () => {
  const { cl, q } = await monte();
  const cree = (email, mdp = 'motdepasse', e = 'ip') => cl.inscription({ email, mdp }, e);
  for (const x of ['', 'lea', 'lea@exemple', 'lea@@exemple.fr', 'l ea@exemple.fr', '<b>@exemple.fr', 'a@b..fr', null]) await assert.rejects(cree(x), refus(400));
  for (const m of ['court', '', null, 12345678, 'é'.repeat(40)]) await assert.rejects(cree('lea@exemple.fr', m), refus(400));
  await cree('  Lea@Exemple.fr ');
  assert.equal((await q('select email from saga_clients'))[0].email, 'lea@exemple.fr');
  await assert.rejects(cree('lea@exemple.fr', 'autre-mot'), refus(409));
  assert.equal((await q('select mdp from auth.users'))[0].mdp, 'motdepasse');
  for (let k = 0; k < 8; k++) await cree(`c${k}@exemple.fr`);
  await assert.rejects(cree('trop@exemple.fr'), refus(429));
  await cree('ailleurs@exemple.fr', 'motdepasse', 'autre-ip');
  await q("update saga_essais set depuis=now()-interval '2 hours'"); await cree('plus-tard@exemple.fr');
});
test('la base clients réunit les comptes et les acheteurs sans compte, et le public n\'y a pas accès', async () => {
  const { cl, v, q, pg, inscrit, achete, paie } = await monte({ mode: 'live' });
  const lea = await inscrit('lea@exemple.fr'); await inscrit('visiteur@exemple.fr');
  const a = await achete([1, 4], {}, 'ip', await cl.qui(lea)), b = await achete([2]); await achete([3]);
  paie('cs_1'); paie('cs_2'); await v.commande(a.jeton); await v.commande(b.jeton);
  const l = await q('select * from saga_base_clients order by email');
  assert.deepEqual(l.map((x) => [x.email, x.a_un_compte, Number(x.commandes), Number(x.histoires), Number(x.total_euros)]),
    [['client@exemple.fr', false, 1, 1, 9.9], ['lea@exemple.fr', true, 1, 2, 29.8], ['visiteur@exemple.fr', true, 0, 0, 0]]);
  assert.equal(l[1].titres, 'Histoire 1, Histoire 4'); assert.equal(l[1].emails_paiement, 'client@exemple.fr');
  for (const role of ['anon', 'authenticated']) for (const t of ['saga_clients', 'saga_base_clients', 'saga_essais', 'saga_commandes'])
    await assert.rejects(pg.exec(`set role ${role}; select * from public.${t}`), /permission denied/).finally(() => pg.exec('reset role'));
});
test('effacer un compte garde la commande, sans son propriétaire', async () => {
  const { cl, v, q, inscrit, achete, paie } = await monte();
  const lea = await inscrit('lea@exemple.fr'), { jeton } = await achete([1], {}, 'ip', await cl.qui(lea)); paie('cs_1');
  await q('delete from auth.users');
  const c = await v.commande(jeton); assert.equal(c.statut, 'payee'); assert.equal(c.compte, false);
});

// ——— Favoris, suivi, carte enregistrée ———
test('les favoris se gardent dans le compte, et chacun ne touche que les siens', async () => {
  const { cl, inscrit } = await monte();
  const lea = await inscrit('lea@exemple.fr'), max = await inscrit('max@exemple.fr');
  assert.deepEqual((await cl.ranger(lea, { plus: [1, 4, 4] })).favoris.sort(), [1, 4]);
  await cl.ranger(lea, { plus: [1, 2, 999, '3', null, 1.5] }); await cl.ranger(max, { plus: [3], moins: [1, 2] });
  assert.deepEqual((await cl.compte(lea, {})).favoris.sort(), [1, 2, 4]);
  assert.deepEqual((await cl.compte(max, {})).favoris, [3]);
  assert.deepEqual((await cl.ranger(lea, { moins: [1, 4] })).favoris, [2]);
  for (const faux of [{}, { plus: 'x' }, { moins: {} }]) assert.deepEqual((await cl.ranger(lea, faux)).favoris, [2]);
  await assert.rejects(cl.ranger('eyfaux', { plus: [1] }), refus(401));
});
test('le suivi des épisodes : seulement ses histoires, jamais plus que le nombre d\'épisodes', async () => {
  const { cl, inscrit, achete, paie } = await monte();
  const lea = await inscrit('lea@exemple.fr'), max = await inscrit('max@exemple.fr');
  await achete([1, 4], {}, 'ip', await cl.qui(lea)); await achete([2], {}, 'ip', await cl.qui(lea)); paie('cs_1'); await cl.compte(lea, {});
  await cl.ranger(lea, { suivi: { i: 1, n: 5 } }); await cl.ranger(lea, { suivi: { i: 1, n: 6 } }); await cl.ranger(lea, { suivi: { i: 4, n: 1 } });
  assert.deepEqual((await cl.compte(lea, {})).suivi, { 1: 6, 4: 1 });
  for (const s of [{ i: 1, n: 16 }, { i: 1, n: -1 }, { i: 1, n: 1.5 }, { i: 1, n: '2' }, { i: 4, n: 2 }, { i: 999, n: 1 }]) await assert.rejects(cl.ranger(lea, { suivi: s }), refus(400));
  await assert.rejects(cl.ranger(lea, { suivi: { i: 2, n: 1 } }), refus(403)); // pas payée
  await assert.rejects(cl.ranger(max, { suivi: { i: 1, n: 1 } }), refus(403));
  assert.deepEqual((await cl.compte(max, {})).suivi, {});
});
test('le prénom et le nom de chaîne se corrigent', async () => {
  const { cl, inscrit } = await monte(), lea = await inscrit('lea@exemple.fr');
  await cl.ranger(lea, { fiche: { prenom: '  Léa   Marie ', chaine: 'Les Fruits de Léa ' + 'x'.repeat(60) } });
  let c = await cl.compte(lea, {}); assert.equal(c.prenom, 'Léa Marie'); assert.equal(c.chaine.length, 40);
  await cl.ranger(lea, { fiche: { prenom: '', chaine: null } });
  c = await cl.compte(lea, {}); assert.deepEqual([c.prenom, c.chaine, c.email], [null, null, 'lea@exemple.fr']);
});
test('la carte enregistrée est proposée à son propriétaire, et à personne d\'autre', async () => {
  const { cl, S, stripe, attache, inscrit, achete } = await monte();
  const lea = await inscrit('lea@exemple.fr'), max = await inscrit('max@exemple.fr'), retour = 'https://sagath7que.netlify.app/';
  assert.deepEqual((await cl.compte(lea, {})).cartes, []);
  const a = await cl.carte(lea, { retour }, 'ip'), s = S.get('cs_1').p;
  assert.equal(a.secret, 'cs_1_secret'); assert.deepEqual([s.mode, s.customer, s.line_items], ['setup', 'cus_1', undefined]);
  assert.equal(stripe.clients.get('cus_1').email, ''); // sinon l'adresse ne pourrait plus être corrigée au moment de payer
  const pm = attache('cus_1', '4242'), autre = attache('cus_1', '0005'), double = attache('cus_1', '4242');
  assert.deepEqual((await cl.compte(lea, {})).cartes.map((x) => [x.id, x.fin]), [[double, '4242'], [autre, '0005']]);
  assert.equal(stripe.pms.get(double).allow_redisplay, 'always');
  assert.deepEqual((await cl.compte(max, {})).cartes, []);
  await cl.carte(max, { retire: pm }); assert.equal(stripe.pms.size, 3); // la carte d'un autre ne bouge pas
  await achete([1], {}, 'ip', await cl.qui(lea));
  assert.deepEqual([S.get('cs_2').p.customer, S.get('cs_2').p.customer_creation, S.get('cs_2').p.saved_payment_method_options], ['cus_1', undefined, { payment_method_save: 'enabled' }]);
  assert.equal(stripe.clients.size, 1);
  await achete([2]); assert.deepEqual([S.get('cs_3').p.customer, S.get('cs_3').p.customer_creation], [undefined, 'always']);
  assert.deepEqual((await cl.carte(lea, { retire: double })).cartes.map((x) => x.fin), ['0005']); // les deux copies partent
  await assert.rejects(cl.carte(null, { retour }, 'ip'), refus(401));
  await assert.rejects(cl.carte(lea, { retour: 'https://autre.fr' }, 'ip'), refus(400));
  for (let k = 0; k < 7; k++) await cl.carte(lea, { retour }, 'ip');
  await assert.rejects(cl.carte(lea, { retour }, 'ip'), refus(429));
});
test('un souci avec la carte enregistrée ne bloque ni le compte ni l\'achat', async () => {
  const { cl, S, q, stripe, inscrit, achete } = await monte();
  const lea = await inscrit('lea@exemple.fr'), retour = 'https://sagath7que.netlify.app/';
  await cl.carte(lea, { retour }, 'ip');
  stripe.sansCarte = true;
  assert.equal((await cl.compte(lea, {})).cartes, null);
  const a = await achete([1], {}, 'ip', await cl.qui(lea)); assert.ok(a.secret); assert.equal(S.get('cs_2').p.customer_creation, 'always');
  stripe.sansCarte = false; stripe.clients.clear(); // le client a été effacé chez Stripe : on en recrée un
  assert.deepEqual((await cl.compte(lea, {})).cartes, []);
  await achete([2], {}, 'ip', await cl.qui(lea)); assert.equal(S.get('cs_3').p.customer, (await q('select stripe from saga_clients'))[0].stripe);
});
test('le public ne lit ni les favoris ni le suivi, et tout part avec le compte', async () => {
  const { cl, q, pg, inscrit, achete, paie } = await monte({ mode: 'live' });
  const lea = await inscrit('lea@exemple.fr'); await achete([1], {}, 'ip', await cl.qui(lea)); paie('cs_1'); await cl.compte(lea, {});
  await cl.ranger(lea, { plus: [2, 3], suivi: { i: 1, n: 2 }, fiche: { prenom: 'Léa', chaine: 'Ma chaîne' } });
  const [l] = await q('select * from saga_base_clients'); assert.deepEqual([l.chaine, Number(l.favoris), Number(l.commandes)], ['Ma chaîne', 2, 1]);
  for (const r of ['anon', 'authenticated']) for (const t of ['saga_favoris', 'saga_suivi', 'saga_clients', 'saga_base_clients']) {
    await pg.exec(`set role ${r}`); await assert.rejects(q(`select * from ${t}`), /permission denied/); await pg.exec('reset role');
  }
  await q('delete from auth.users'); assert.equal((await q('select * from saga_favoris')).length + (await q('select * from saga_suivi')).length, 0);
});
