// Imite les appels de stripe.js utilisés par site/paiement.js, pour « npm run essai ». Une carte qui finit par 0002 est refusée.
window.Stripe = (cle) => ({
  initCheckoutElementsSdk({ clientSecret }) {
    if (!cle || !clientSecret) throw new Error('clé ou session manquante');
    const id = clientSecret.replace(/_secret$/, ''), champs = {};
    const element = (nom, texte) => ({ mount(q) { const l = document.createElement('label'), i = champs[nom] = document.createElement('input'); i.id = 'faux-' + nom; i.style.cssText = 'display:block;width:100%;min-height:46px;border:1px solid #d5d5dd;border-radius:8px;padding:0 12px;font:inherit;margin-top:6px'; l.append(texte, i); document.querySelector(q).append(l); } });
    let session, lu = false;
    return {
      createExpressCheckoutElement: () => ({ mount() {}, on() {} }),
      createContactDetailsElement: () => element('mail', 'E-mail (essai)'),
      createPaymentElement: () => element('carte', 'Carte (essai)'),
      on() {},
      async loadActions() {
        const r = await fetch('/faux-session?id=' + id), d = await r.json();
        if (!r.ok) return { type: 'error', error: { message: d.erreur } };
        session = { get total() { lu = true; return { total: { amount: (d.total / 100).toFixed(2).replace('.', ',') + '\u00a0€' } }; } };
        return { type: 'success', actions: {
          getSession: () => session,
          async confirm() {
            if (!lu) throw new Error("le total n'est pas affiché");
            if (!champs.mail.value.includes('@')) return { type: 'error', error: { message: 'Ton adresse e-mail est incomplète.' } };
            if (champs.carte.value.endsWith('0002')) return { type: 'error', error: { message: 'Ta carte a été refusée.' } };
            await fetch('/faux-session?id=' + id, { method: 'POST' });
            location.href = d.retour;
            return { type: 'success' };
          },
        } };
      },
    };
  },
});
