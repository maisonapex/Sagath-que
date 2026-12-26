// Accès aux tables saga_ par l'API de Supabase, avec la clé de service (jamais envoyée au site).
export function creeBase(url, cle) {
  const appel = async (methode, chemin, corps, prefer) => {
    const r = await fetch(`${url}/rest/v1/${chemin}`, {
      method: methode,
      headers: { apikey: cle, authorization: `Bearer ${cle}`, "content-type": "application/json", ...(prefer ? { prefer } : {}) },
      body: corps === undefined ? undefined : JSON.stringify(corps),
    });
    const t = await r.text();
    if (!r.ok) throw new Error(`base ${r.status} ${t.slice(0, 200)}`);
    return t ? JSON.parse(t) : null;
  };
  const un = async (filtre) => (await appel("GET", `saga_commandes?${filtre}&limit=1`))[0] ?? null;
  const reglage = async (c) => (await appel("GET", `saga_reglages?cle=eq.${c}`))[0]?.valeur ?? null;
  return {
    reglage,
    // réglage « pretes » : « toutes », ou la liste des numéros en vente, par exemple [12,45]
    pretes: async () => { const v = await reglage("pretes"); return v === "toutes" ? null : JSON.parse(v ?? "[]"); },
    unites: () => appel("GET", "saga_unites?select=i,commande,statut,jusqua"),
    fichiers: (ids) => appel("GET", `saga_fichiers?select=i,lien,lien_kit${ids ? `&i=in.(${ids.join(",")})` : ""}`),
    nouvelle: async (c) => (await appel("POST", "saga_commandes", c, "return=representation"))[0],
    essais: async (e, depuis) => (await appel("GET", `saga_commandes?select=id&empreinte=eq.${e}&statut=in.(attente,annulee)&cree_le=gte.${depuis.toISOString()}`)).length,
    reserver: (ids, id, jusqua) => appel("POST", "rpc/saga_reserver", { p_ids: ids, p_commande: id, p_jusqua: jusqua.toISOString() }),
    finaliser: (id, email) => appel("POST", "rpc/saga_finaliser", { p_commande: id, p_email: email }),
    prolonger: (id, jusqua) => appel("PATCH", `saga_unites?commande=eq.${id}&statut=eq.reservee`, { jusqua: jusqua.toISOString() }),
    liberer: (id) => appel("POST", "rpc/saga_liberer", { p_commande: id }),
    session: (id, s) => appel("PATCH", `saga_commandes?id=eq.${id}`, { session_id: s }),
    statut: (id, statut) => appel("PATCH", `saga_commandes?id=eq.${id}`, { statut }),
    parId: (id) => un(`id=eq.${id}`),
    parJeton: (j) => un(`jeton=eq.${j}`),
    parSession: (s) => un(`session_id=eq.${s}`),
    client: async (c) => (await appel("POST", "saga_clients?on_conflict=id", c, "resolution=merge-duplicates,return=representation"))[0],
    commandesDe: (id) => appel("GET", `saga_commandes?client=eq.${id}&statut=in.(payee,remboursee,attente)&order=numero.desc&limit=200`),
    rattacher: (id, jetons) => appel("PATCH", `saga_commandes?jeton=in.(${jetons.join(",")})&client=is.null`, { client: id }),
    essai: (e) => appel("POST", "rpc/saga_essai", { p_empreinte: e }),
    fiche: async (id, f) => (await appel("PATCH", `saga_clients?id=eq.${id}`, f, "return=representation"))[0],
    // garde le numéro de client Stripe, sauf si une autre demande vient de le faire
    lieStripe: async (id, s, avant) => (await appel("PATCH", `saga_clients?id=eq.${id}&stripe=${avant ? `eq.${avant}` : "is.null"}`, { stripe: s }, "return=representation"))[0]
      ?? (await appel("GET", `saga_clients?id=eq.${id}`))[0],
    favoris: async (id) => (await appel("GET", `saga_favoris?select=i&client=eq.${id}&order=cree_le.desc,i.desc`)).map((x) => x.i),
    aimer: (id, l) => appel("POST", "saga_favoris?on_conflict=client,i", l.map((i) => ({ client: id, i })), "resolution=ignore-duplicates"),
    plusAimer: (id, l) => appel("DELETE", `saga_favoris?client=eq.${id}&i=in.(${l.join(",")})`),
    suivi: async (id) => Object.fromEntries((await appel("GET", `saga_suivi?select=i,publies&client=eq.${id}`)).map((x) => [x.i, x.publies])),
    suivre: (id, i, n) => appel("POST", "saga_suivi?on_conflict=client,i", { client: id, i, publies: n, maj_le: new Date().toISOString() }, "resolution=merge-duplicates"),
    regler: (cle2, valeur) => appel("POST", "saga_reglages", { cle: cle2, valeur }, "resolution=merge-duplicates"),
  };
}

// Les comptes, chez Supabase Auth. Les mots de passe y sont hachés, nous ne les gardons pas.
export function creeAuth(url, cle) {
  return {
    // null si l'adresse a déjà un compte, false si elle est refusée. email_confirm : sans envoi d'e-mail, le compte s'ouvre tout de suite.
    async cree(email, password) {
      const r = await fetch(`${url}/auth/v1/admin/users`, {
        method: "POST", headers: { apikey: cle, authorization: `Bearer ${cle}`, "content-type": "application/json" },
        body: JSON.stringify({ email, password, email_confirm: true }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) return d;
      if (d.error_code === "email_exists" || d.error_code === "user_already_exists") return null;
      if (r.status === 400 || r.status === 422) return false;
      throw new Error(`compte ${r.status} ${d.error_code ?? ""}`);
    },
    // La personne à qui appartient ce jeton d'accès, ou null s'il n'est plus bon.
    async qui(acces) {
      const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: cle, authorization: `Bearer ${acces}` }, signal: AbortSignal.timeout(5000) });
      if (r.ok) return r.json();
      if (r.status < 500) return null;
      throw new Error(`compte ${r.status}`);
    },
  };
}
