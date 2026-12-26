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
