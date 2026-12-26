// Imite les appels de stripe.js utilisés par site/paiement.js, pour « npm run essai ». Une carte qui finit par 0002 est refusée.
// « enregistre » : la case de Stripe pour garder sa carte, montrée seulement aux clients connectés.
window.Stripe = (cle) => ({
  initCheckoutElementsSdk({ clientSecret, defaultValues, elementsOptions }) {
    if (!cle || !clientSecret) throw new Error('clé ou session manquante');
    const id = clientSecret.replace(/_secret$/, ''), champs = {};
    let garde = null, d = null;
    const mail = () => champs.mail ? champs.mail.value : defaultValues?.email ?? '';
    const element = (nom, texte) => ({ async mount(q) { const l = document.createElement('label'), i = champs[nom] = document.createElement('input'); i.id = 'faux-' + nom; i.style.cssText = 'display:block;width:100%;min-height:46px;border:1px solid #d5d5dd;border-radius:8px;padding:0 12px;font:inherit;margin-top:6px'; if (nom === 'mail') i.value = defaultValues?.email ?? ''; l.append(texte, i); document.querySelector(q).append(l);
      if (nom === 'carte') { d ??= await lit(); if (d.garde && elementsOptions.savedPaymentMethod.enableRedisplay === 'never') { const c = document.createElement('label'); garde = document.createElement('input'); garde.type = 'checkbox'; garde.id = 'faux-garde'; garde.style.cssText = 'width:auto;min-height:0;display:inline;margin:0 8px 0 0'; c.append(garde, 'Enregistrer ma carte pour mes prochains achats (essai)'); l.after(c); } } } });
    const lit = async () => { const r = await fetch('/faux-session?id=' + id), x = await r.json(); return r.ok ? x : { erreur: x.erreur }; };
    let session, lu = false;
    return {
      createExpressCheckoutElement: () => ({ mount() {}, on() {} }),
      createContactDetailsElement: () => element('mail', 'E-mail (essai)'),
      createPaymentElement: () => element('carte', 'Carte (essai)'),
      on() {},
      async loadActions() {
        d ??= await lit();
        if (d.erreur) return { type: 'error', error: { message: d.erreur } };
        session = { savedPaymentMethods: d.cartes, get email() { return mail() || null; }, get total() { lu = true; return { total: { amount: (d.total / 100).toFixed(2).replace('.', ',') + '\u00a0€' } }; } };
        return { type: 'success', actions: {
          getSession: () => session,
          async confirm({ paymentMethod, email = mail(), redirect } = {}) {
            if (!d.ajout && !lu) throw new Error("le total n'est pas affiché");
            await new Promise((r) => setTimeout(r, 700));
            if (!email.includes('@')) return { type: 'error', error: { message: 'Ton adresse e-mail est incomplète.' } };
            const pm = paymentMethod && d.cartes.find((x) => x.id === paymentMethod);
            if (paymentMethod && !pm) throw new Error('carte inconnue');
            const fin = pm ? pm.card.last4 : champs.carte.value.slice(-4);
            if (!fin) return { type: 'error', error: { message: 'Ton numéro de carte est incomplet.' } };
            if (fin === '0002' || (pm && fin === '0341')) return { type: 'error', error: { message: 'Ta carte a été refusée.' } };
            await fetch('/faux-session?id=' + id, { method: 'POST', body: JSON.stringify({ email, garde: !pm && (d.ajout || !!garde?.checked) ? fin : null }) });
            if (redirect !== 'if_required') location.href = d.retour;
            return { type: 'success' };
          },
        } };
      },
    };
  },
});
