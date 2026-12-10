/* ================== RÉGLAGES THERMAZ ==================
   Tout ce que tu peux modifier sans toucher au reste.            */
const THERMAZ = {
  phone: "06 51 10 64 35",
  phoneLink: "+33651106435",
  email: "thermaz.fr@gmail.com",
  // Adresse du CRM (script Google lié au tableau « CRM Thermaz ») : chaque demande y est
  // enregistrée et envoyée par mail, sans filtre anti-spam.
  // Vide = le formulaire ouvre l'appli mail du client (moins fiable).
  leadEndpoint: "https://script.google.com/macros/s/AKfycbyhc5wNrMwAWh3cvH-ejnONlpkP_lPJBzYbbrn8TDiZkBD-S_YtRor8i6HEEthsb3fdpA/exec",
  // Ton identifiant de fiche Google (commence par ChIJ...). Sert au bouton "Laisser un avis".
  googlePlaceId: "",
  // Lien vers ta fiche Google (copie l'adresse de ta fiche depuis Google Maps).
  googleProfileUrl: "https://share.google/W5HG0BT9uZtVYETqS"
  // Les avis Google se mettent à jour tout seuls chaque nuit (fichier data/avis-google.json,
  // rempli par le robot GitHub). Aucun chiffre écrit à la main ici.
};
/* ====================================================== */

(function () {
  /* ---- Toujours arriver en haut d'une nouvelle page ----
     (sauf lien vers une section précise, ou retour arrière du navigateur) */
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    const back = nav && nav.type === "back_forward";
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (!back && !target) {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      window.addEventListener("load", () => window.scrollTo(0, 0));
    }
  } catch {}

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const euro = n => n.toLocaleString("fr-FR").replace(/[  ]/g, " ") + " €";
  // Zone de déplacement (entretien) d'une commune saisie : « salon », « Aix » ou « Lançon-Provence »
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  function zoneOf(E, commune) {
    const n = norm(commune), zs = (E && E.zones) || [];
    if (n.length < 3) return null;
    const hit = f => zs.filter(z => z.communes.some(c => f(norm(c))));
    const exact = hit(c => c === n);
    if (exact.length) return exact[0];
    const pre = hit(c => c.startsWith(n));
    return pre.length === 1 ? pre[0] : null;
  }
  const entPrice = (E, contrat, n) => (contrat ? E.contrat : E.nettoyage) + (Math.max(1, n) - 1) * (E.extra || 0);
  const zoneFee = (z, contrat) => contrat && z.fee_contrat !== undefined ? z.fee_contrat : z.fee;
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }
  };

  /* ---- Mesure : événements de navigation (appels, e-mails, devis) dans le dataLayer ---- */
  window.dataLayer = window.dataLayer || [];
  function track(event, params) { window.dataLayer.push(Object.assign({ event: event }, params || {})); }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="tel:"]');
    if (a) { const zone = a.closest("header,footer,.callbar,.h-hero,.h-final"); track("phone_click", { emplacement: zone ? zone.className.split(" ")[0] : "page" });
      // Conversion Google Ads secondaire « Clic numero site » (mesure seule, sans effet sur les enchères)
      if (typeof window.gtag === "function") window.gtag("event", "conversion", { send_to: "AW-18453499766/tm33CPuL8p4dEPaeqN9E" });
    }
    const m = e.target.closest('a[href^="mailto:"]');
    if (m) track("email_click");
  });

  /* ---- Appels depuis le site : numéro de transfert Google pour les visiteurs venus d'une annonce ---- */
  // Google ne donne ce numéro qu'aux visiteurs arrivés par une annonce ; il sonne sur le 06 51 10 64 35
  // et compte l'appel (plus de 60 s) dans la conversion « Appel depuis le site ». Texte ET liens tel: sont remplacés.
  if (typeof window.gtag === "function") window.gtag("config", "AW-18453499766/1Iu9CKmW0KkdEPaeqN9E", {
    phone_conversion_number: "06 51 10 64 35",
    phone_conversion_callback: (formatted, mobile) => {
      if (!formatted || !mobile) return;
      document.querySelectorAll('a[href="tel:+33651106435"]').forEach(a => a.setAttribute("href", "tel:" + mobile));
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) if (n.nodeValue.includes("06 51 10 64 35")) n.nodeValue = n.nodeValue.split("06 51 10 64 35").join(formatted);
    }
  });

  /* ---- Photos de chantier en fond (pages Ads) : la 1re s'affiche tout de suite,
     les autres ne se chargent qu'après la page, puis le défilement démarre ---- */
  (function heroPhotos() {
    const bg = document.querySelector(".ph-bg");
    if (!bg || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Téléphone (< 600 px) : pas de photo de fond du tout (fond en CSS), donc rien à charger.
    // Si l'écran s'élargit ensuite (téléphone tourné), on charge les photos à ce moment-là.
    const phone = matchMedia("(max-width: 599px)");
    let started = false;
    const start = () => {
      if (started || phone.matches) return;
      started = true;
      const rest = Array.from(bg.querySelectorAll("img[data-src]"));
      let left = rest.length;
      const ready = () => { if (--left <= 0) bg.classList.add("ph-run"); };
      rest.forEach(im => {
        im.addEventListener("load", ready, { once: true });
        im.addEventListener("error", ready, { once: true });
        im.srcset = im.dataset.srcset; im.src = im.dataset.src;
      });
      if (!left) bg.classList.add("ph-run");
    };
    const later = () => ("requestIdleCallback" in window) ? requestIdleCallback(start, { timeout: 3000 }) : setTimeout(start, 1500);
    if (phone.addEventListener) phone.addEventListener("change", () => { if (!phone.matches && document.readyState === "complete") later(); });
    if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });
  })();

  /* ---- Bandeau cookies : rien n'est mesuré sans accord ---- */
  (function consent() {
    let choice = null;
    try { choice = localStorage.getItem("thz_consent"); } catch {}
    // Microsoft Clarity (enregistrements anonymes des visites) : chargé seulement après « Accepter »
    const clarity = () => {
      if (window.__thzClarity) return; window.__thzClarity = true;
      (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, "clarity", "script", "zcpnfpj4x3");
      window.clarity("consent");
    };
    if (choice === "granted") clarity();
    const set = v => {
      try { localStorage.setItem("thz_consent", v); } catch {}
      const g = v === "granted" ? "granted" : "denied";
      if (typeof window.gtag === "function") window.gtag("consent", "update", { ad_storage: g, ad_user_data: g, ad_personalization: g, analytics_storage: g });
      if (g === "granted") clarity(); else if (typeof window.clarity === "function") window.clarity("consent", false);
      track("consent_" + v);
    };
    window.thermazCookies = () => { const b = document.querySelector(".consent"); if (b) { b.hidden = false; document.body.classList.add("ck-open"); } else show(); };
    document.addEventListener("click", e => { if (e.target.closest("[data-cookies-reset]")) window.thermazCookies(); });
    function show() {
      const b = document.createElement("div");
      b.className = "consent"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Cookies de mesure");
      b.innerHTML = '<p><span class="c-long">Cookies de mesure (Google, Microsoft Clarity), seulement si vous acceptez.</span><span class="c-short">Cookies de mesure</span> <a href="mentions-legales.html#cookies">Détails</a></p><div class="consent-btns"><button type="button" class="btn btn-line btn-sm" data-c="denied">Refuser</button><button type="button" class="btn btn-ink btn-sm" data-c="granted">Accepter</button></div>';
      b.addEventListener("click", e => { const btn = e.target.closest("[data-c]"); if (!btn) return; set(btn.dataset.c); b.hidden = true; document.body.classList.remove("ck-open"); });
      document.body.appendChild(b);
      document.body.classList.add("ck-open");
    }
    // Le bandeau attend le 2e défilement (ou 15 s) pour ne pas gêner le haut de page ; rien n'est mesuré avant l'accord.
    // Un « défilement » = une série d'événements scroll rapprochés ; une pause de plus de 600 ms en commence un nouveau.
    if (choice !== "granted" && choice !== "denied") {
      let shown = false, n = 0, last = 0;
      const onScroll = () => { const t = Date.now(); if (t - last > 600) n++; last = t; if (n >= 2) go(); };
      const go = () => { if (shown) return; shown = true; removeEventListener("scroll", onScroll); show(); };
      addEventListener("scroll", onScroll, { passive: true });
      setTimeout(go, 15000);
    }
  })();

  /* ---- Menu mobile + menus déroulants ---- */
  const hdr = $(".hdr"), burger = $(".burger"), nav = $(".nav");
  const menu = open => {
    hdr.classList.toggle("menu-open", open);
    document.documentElement.classList.toggle("menu-lock", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  };
  if (burger && nav) {
    // Bas du menu mobile : appel et devis, repris des boutons de l'en-tête
    const cta = document.createElement("div"), tel = $(".hdr-tel"), dv = $(".hdr-cta .btn");
    cta.className = "nav-cta";
    if (tel) { const a = tel.cloneNode(true); a.className = "btn btn-line"; a.textContent = "Appeler Andy au " + tel.textContent.trim(); cta.appendChild(a); }
    if (dv) { const a = dv.cloneNode(true); a.classList.remove("btn-sm"); cta.appendChild(a); }
    nav.appendChild(cta);
    burger.addEventListener("click", () => menu(!hdr.classList.contains("menu-open")));
    nav.addEventListener("click", e => { if (e.target.closest("a")) menu(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && hdr.classList.contains("menu-open")) { menu(false); burger.focus(); } });
  }
  $$(".dd>button").forEach(b => b.addEventListener("click", e => {
    e.stopPropagation();
    const dd = b.parentElement, was = dd.classList.contains("open");
    $$(".dd.open").forEach(d => { d.classList.remove("open"); d.firstElementChild.setAttribute("aria-expanded", "false"); });
    if (!was) { dd.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
  }));
  document.addEventListener("click", () => $$(".dd.open").forEach(d => d.classList.remove("open")));
  document.addEventListener("keydown", e => { if (e.key === "Escape") $$(".dd.open").forEach(d => d.classList.remove("open")); });

  /* ---- Photos manquantes : on affiche un fond propre ---- */
  $$("img[data-photo]").forEach(img => {
    const fail = () => img.parentElement.classList.add("noimg");
    img.addEventListener("error", fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* ---- Lien avis Google ---- */
  $$("[data-review-link]").forEach(a => {
    a.href = THERMAZ.googlePlaceId
      ? "https://search.google.com/local/writereview?placeid=" + THERMAZ.googlePlaceId
      : THERMAZ.googleProfileUrl;
  });
  $$("[data-profile-link]").forEach(a => a.href = THERMAZ.googleProfileUrl);

  /* ---- Avis Google (mis à jour automatiquement) ---- */
  // Le nombre d'avis ne s'affiche qu'à partir de 30 avis ; avant, la note seule.
  const MIN_AVIS_AFFICHES = 30;
  function showRating(rating, count) {
    $$("[data-rating]").forEach(el => {
      if (!rating) { el.textContent = "Avis Google"; return; }
      const short = rating.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      // Badge du haut de l'accueil : la note seule, à côté du logo Google et des étoiles
      if (el.dataset.rating === "note") { el.textContent = short; el.closest("a").setAttribute("aria-label", "Note Google : " + short + " sur 5, voir les avis"); return; }
      // Badge du haut des autres pages : la note, et le nombre d'avis seulement à partir de 30 (règle d'Andy, rappelée le 19/11)
      const assez = count >= MIN_AVIS_AFFICHES;
      if (el.dataset.rating === "note-avis") { el.textContent = assez ? short + " · " + count + " avis" : short; el.closest("a").setAttribute("aria-label", "Note Google : " + short + " sur 5" + (assez ? ", " + count + " avis" : "") + ", voir les avis"); return; }
      if (el.dataset.rating === "avis") { el.textContent = short + "/5" + (assez ? " · " + count + " avis Google" : " sur Google"); return; }
      const note = rating.toLocaleString("fr-FR", { minimumFractionDigits: 1 }) + "/5";
      el.textContent = count >= MIN_AVIS_AFFICHES ? note + " · " + count + " avis Google" : note + " sur Google";
    });
  }
  function showReviews(list) {
    const box = $("#reviews");
    if (!box || !list.length) return;
    box.className = "reviews";
    box.innerHTML = "";
    list.slice(0, Number(box.dataset.max) || list.length).forEach(r => {
      const el = document.createElement("article");
      el.className = "rev";
      el.innerHTML = '<div class="stars"></div><p></p><div class="who"></div>';
      const st = $(".stars", el);
      st.textContent = "★".repeat(r.stars) + "☆".repeat(5 - r.stars);
      st.setAttribute("aria-label", r.stars + " étoiles sur 5");
      const txt = r.text.length > 320 ? r.text.slice(0, 300).replace(/\s+\S*$/, "") + "…" : r.text;
      $("p", el).textContent = "« " + txt + " »";
      $(".who", el).innerHTML = "<span></span>";
      $(".who", el).prepend(document.createTextNode(r.name));
      $(".who span", el).textContent = r.when ? " · " + r.when : "";
      box.appendChild(el);
    });
  }
  if ($("[data-rating]") || $("#reviews")) {
    fetch("data/avis-google.json", { cache: "no-cache" })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => {
        if (d.url) { THERMAZ.googleProfileUrl = d.url; $$("[data-profile-link]").forEach(a => a.href = d.url); }
        if (d.placeId) $$("[data-review-link]").forEach(a => a.href = "https://search.google.com/local/writereview?placeid=" + d.placeId);
        showRating(d.rating, d.count);
        showReviews((d.reviews || []).filter(r => r.text && !["theo danti", "ugodako"].includes((r.name || "").trim().toLowerCase())));
      })
      .catch(() => {});
  }

  /* ---- Onglets ---- */
  $$("[data-tabs]").forEach(group => {
    const btns = $$('[role="tab"]', group);
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => { x.setAttribute("aria-selected", x === b); $("#" + x.getAttribute("aria-controls")).hidden = x !== b; });
    }));
  });

  /* ---- Provenance du visiteur (Google Ads, etc.) ---- */
  // RGPD : l'identifiant de clic Google (gclid) n'est gardé et transmis qu'avec l'accord cookies du visiteur.
  const q = new URLSearchParams(location.search);
  const accordMesure = () => { try { return localStorage.getItem("thz_consent") === "granted"; } catch { return false; } };
  let gclidPage = q.get("gclid") || "";
  ["gclid", "utm_source", "utm_medium", "utm_campaign", "utm_term"].forEach(k => { if (q.get(k) && (k !== "gclid" || accordMesure())) store.set("thz_" + k, q.get(k)); });
  if (!store.get("thz_landing")) store.set("thz_landing", location.pathname);
  function attribution() {
    const a = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "landing"].forEach(k => { const v = store.get("thz_" + k); if (v) a[k] = v; });
    if (accordMesure()) { const g = store.get("thz_gclid") || gclidPage; if (g) a.gclid = g; }
    if (!a.utm_source && a.gclid) a.utm_source = "google-ads";
    return a;
  }

  // Codes postaux de la zone : « 13300 » devient « 13300 Salon-de-Provence » (zone de déplacement, note A/B/C)
  const CP_COMMUNE = { "13300": "Salon-de-Provence", "13330": "Pélissanne", "13450": "Grans", "13680": "Lançon-Provence", "13140": "Miramas", "13800": "Istres",
    "13250": "Saint-Chamas", "13430": "Eyguières", "13560": "Sénas", "13113": "Lamanon", "13980": "Alleins", "13370": "Mallemort", "13410": "Lambesc",
    "13760": "Saint-Cannat", "13350": "Charleval", "13116": "Vernègues", "13121": "Aurons", "13510": "Éguilles", "13122": "Ventabren", "13111": "Coudoux",
    "13880": "Velaux", "13340": "Rognac", "13130": "Berre-l'Étang", "13580": "La Fare-les-Oliviers", "13127": "Vitrolles", "13700": "Marignane",
    "13500": "Martigues", "13090": "Aix-en-Provence", "13100": "Aix-en-Provence", "13080": "Aix-en-Provence", "13290": "Aix-en-Provence", "13540": "Aix-en-Provence" };

  /* ---- Envoi d'une demande ---- */
  async function sendLead(fields, statusEl) {
    // On garde la classe « qw-status » du devis rapide : sans elle, le formulaire ne se réaffiche plus après un envoi raté.
    const base = statusEl.classList.contains("qw-status") ? "status qw-status" : "status";
    const data = Object.assign({}, fields, attribution());
    const subject = "Demande Thermaz : " + (data.prestation || "devis") + " à " + (data.commune || "?");
    const body = Object.entries(data).filter(([, v]) => v).map(([k, v]) => k + " : " + v).join("\n");
    if (!THERMAZ.leadEndpoint) {
      location.href = "mailto:" + THERMAZ.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      statusEl.className = base + "";
      statusEl.textContent = "Votre application mail s'ouvre avec la demande prête. Si rien ne s'ouvre, appelez le " + THERMAZ.phone + ".";
      return true;
    }
    statusEl.className = base + ""; statusEl.textContent = "Envoi en cours…";
    try {
      // Envoi « simple » (sans pré-vérification CORS) : Google ne renvoie pas de réponse lisible,
      // seule une panne réseau fait échouer l'envoi.
      await fetch(THERMAZ.leadEndpoint, {
        method: "POST",
        mode: "no-cors",
        body: new URLSearchParams({ payload: JSON.stringify(data) })
      });
      statusEl.className = base + " ok"; statusEl.textContent = "Demande envoyée. Je vous rappelle dans la journée.";
      track("generate_lead", { prestation: data.prestation || "", commune: data.commune || "", estimation: data.estimation || "" });
      if (window.thermazVisite) window.thermazVisite("en");
      // Page de remerciement : sert aussi de page de conversion pour Google Ads
      store.set("thz_lead", JSON.stringify({ nom: (data.nom || "").split(" ")[0], telephone: data.telephone || "", prestation: data.prestation || "", estimation: data.estimation || "" }));
      setTimeout(() => { location.href = "merci.html"; }, 1200);
      return true;
    } catch {
      statusEl.className = base + " err";
      statusEl.textContent = "L'envoi n'a pas fonctionné. Appelez Andy au " + THERMAZ.phone + ", c'est le plus rapide.";
      return false;
    }
  }
  // Utilisé par le configurateur de clim (assets/configurateur.js)
  window.thermazSendLead = sendLead;

  /* ---- RGPD : mention d'information sous chaque formulaire de demande ---- */
  // 24/11/2026 (Andy) : phrase choisie par Andy, à la place de la case « mesure Google ».
  // Donc AUCUNE coordonnée n'est envoyée à Google (pas de conversions améliorées) : la phrase doit rester vraie.
  $$(".qw-status, form[data-lead] .status").forEach(st => {
    if (st.parentElement.querySelector(".rgpd-note")) return;
    const p = document.createElement("p");
    p.className = "hint rgpd-note"; p.style.cssText = "font-size:12.5px;margin-top:8px";
    p.innerHTML = 'Les données transmises sont utilisées uniquement pour répondre à votre demande, conformément au RGPD. <a href="mentions-legales.html#donnees">Vos données</a>';
    st.after(p);
  });

  /* ---- Formulaires simples ---- */
  $$("form[data-lead]").forEach(f => f.addEventListener("submit", async e => {
    e.preventDefault();
    const st = $(".status", f), d = Object.fromEntries(new FormData(f));
    if (!d.nom || !d.telephone || !d.commune) { st.className = "status err"; st.textContent = "Indiquez votre nom, votre téléphone et votre commune pour que je puisse vous rappeler."; return; }
    if (await sendLead(d, st) && THERMAZ.leadEndpoint) f.reset();
  }));

  /* ---- Barre d'appel du bas : masquée tant que le haut de page (avec ses boutons) est visible ---- */
  (function callbarHero() {
    const bar = $(".callbar"), hero = $(".phero");
    if (!bar || !hero || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(([en]) => {
      bar.classList.toggle("cb-off", en.isIntersecting);
      document.body.classList.toggle("cb-hidden", en.isIntersecting);
    }, { rootMargin: "0px 0px -35% 0px" }).observe(hero);
  })();
  document.addEventListener("click", e => {
    if (!e.target.closest('a[href="#rappel"]')) return;
    const i = $("#rp-prenom"); if (i) setTimeout(() => i.focus({ preventScroll: true }), 400);
  });
  /* ---- Rappel en 2 cases (prénom + téléphone), haut des pages Ads ---- */
  // Commune : case facultative ajoutée ici (sans toucher aux pages), sur la ligne du bouton, envoyée avec la demande
  $$("form[data-callback] .rappel-btn").forEach(b => b.insertAdjacentHTML("beforebegin",
    '<span aria-hidden="true" style="flex-basis:100%;height:0;margin-top:-8px"></span><label class="rappel-sr" for="rp-commune">Commune (facultatif)</label><input id="rp-commune" name="commune" autocomplete="address-level2" placeholder="Commune (facultatif)" maxlength="60">'));
  $$("form[data-callback]").forEach(f => f.addEventListener("submit", async e => {
    e.preventDefault();
    const st = $(".status", f), d = Object.fromEntries(new FormData(f));
    const prenom = String(d.prenom || "").trim(), tel = String(d.telephone || "").trim();
    if (prenom.length < 2 || tel.replace(/\D/g, "").length < 10) { st.className = "status err"; st.textContent = "Indiquez votre prénom et un numéro de téléphone complet."; return; }
    const btn = $("button", f); if (btn) btn.disabled = true;
    const ok = await sendLead({ nom: prenom, telephone: tel, commune: String(d.commune || "").trim(), prestation: f.dataset.callback, message: "Demande de rappel (formulaire 2 cases, page " + location.pathname + ")" }, st);
    if (!ok && btn) btn.disabled = false;
  }));

  /* ---- Calculateur de prix (page installation) ---- */
  const calc = $("#calc");
  if (calc) {
    const P = JSON.parse(calc.dataset.prices);
    const kw = m2 => m2 <= 25 ? "2.5" : m2 <= 35 ? "3.5" : m2 <= 50 ? "5" : "big";
    const lab = { "2.5": "2,5 kW", "3.5": "3,5 kW", "5": "5 kW" };
    function upd() {
      const rooms = $('input[name=rooms]:checked', calc).value;
      const g = $('input[name=gamme]:checked', calc).value;
      const m2 = +$("#surf").value;
      const gt = g === "pre" ? "gamme premium" : "gamme essentielle";
      $("#surfOut").textContent = m2 + " m²";
      $("#surfBox").hidden = rooms !== "1";
      let what, price, detail;
      if (rooms === "1") {
        const p = kw(m2);
        if (p === "big") { $("#kwHint").textContent = "Au-delà de 50 m² : souvent deux unités ou un gainable."; what = "Grande pièce, " + gt; price = null; detail = "Je vous propose la meilleure solution après visite."; }
        else { $("#kwHint").textContent = "Puissance conseillée : " + lab[p]; what = "Monosplit " + lab[p] + ", " + gt; price = P[g][p]; detail = "Unité murale + groupe extérieur, mise en service comprise."; }
      } else if (rooms === "2") { what = "Bisplit 2 pièces, " + gt; price = P[g].bi; detail = "Un seul groupe extérieur pour deux unités intérieures."; }
      else { what = "3 pièces ou plus, " + gt; price = null; detail = "Trisplit, quadrisplit ou gainable : devis précis sous 24h."; }
      $("#tWhat").textContent = what;
      $("#tPrice").innerHTML = price ? "dès " + euro(price) + "<small> posé</small>" : "Sur devis";
      $("#tDetail").textContent = detail;
      $("#tCta").href = "devis.html#" + (rooms === "1" ? "murale" : "multi");
    }
    $$("input", calc).forEach(i => i.addEventListener("input", upd));
    upd();
  }

  /* ---- Calcul de puissance ---- */
  const pc = $("#pcalc");
  if (pc) {
    const sizes = [2.0, 2.5, 3.5, 4.2, 5.0, 6.0, 7.1];
    function upd() {
      const m2 = +$("#pc-m2").value, h = +$("#pc-h").value;
      const c = +$('input[name=iso]:checked', pc).value;
      let w = m2 * h * c;
      if ($("#pc-sud").checked) w *= 1.1;
      if ($("#pc-top").checked) w *= 1.15;
      const kw = w / 1000;
      const rec = sizes.find(s => s >= kw);
      $("#pc-m2-out").textContent = m2 + " m²";
      $("#pc-res").textContent = kw.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " kW";
      $("#pc-btu").textContent = "soit environ " + Math.round(kw * 3412.14 / 100) * 100 + " BTU/h";
      $("#pc-rec").textContent = rec ? "Modèle conseillé : " + rec.toLocaleString("fr-FR") + " kW" : "Au-delà de 7 kW : plusieurs unités ou un gainable, à voir sur place.";
    }
    $$("input", pc).forEach(i => i.addEventListener("input", upd));
    upd();
  }

  /* ---- Convertisseur BTU / kW ---- */
  const cv = $("#conv");
  if (cv) {
    const btu = $("#cv-btu"), kw = $("#cv-kw"), K = 3412.14;
    const fmt = (n, d) => (Math.round(n * 10 ** d) / 10 ** d).toString().replace(".", ",");
    const num = v => parseFloat(String(v).replace(",", "."));
    btu.addEventListener("input", () => { const v = num(btu.value); kw.value = isNaN(v) ? "" : fmt(v / K, 2); });
    kw.addEventListener("input", () => { const v = num(kw.value); btu.value = isNaN(v) ? "" : fmt(v * K, 0); });
    $$("[data-btu]").forEach(b => b.addEventListener("click", () => { btu.value = b.dataset.btu; btu.dispatchEvent(new Event("input")); }));
  }

  /* ---- Devis en 5 étapes ---- */
  const wiz = $("#wiz");
  if (wiz) {
    const P = JSON.parse(wiz.dataset.prices);
    const steps = $$(".wiz-step", wiz);
    let i = 0;
    const val = n => { const el = $('input[name="' + n + '"]:checked', wiz); return el ? el.value : ""; };
    const labelOf = n => { const el = $('input[name="' + n + '"]:checked', wiz); return el ? el.dataset.label : ""; };
    const preset = location.hash.replace("#", "");
    if (preset) { const el = $('input[value="' + preset + '"]', wiz); if (el) { el.checked = true; if (el.name === "type") { const p = $('input[name=prestation][value=installation]', wiz); if (p) p.checked = true; } } }

    function estimate() {
      if (val("prestation") !== "installation") return null;
      const t = val("type"), rooms = val("pieces"), m2 = +$("#w-m2").value;
      if (t !== "murale" && t !== "multi" && t !== "conseil") return null;
      const kw = s => s <= 25 ? "2.5" : s <= 35 ? "3.5" : s <= 50 ? "5" : null;
      if (rooms === "1") { const k = kw(m2); return k ? P.ess[k] : null; }
      // Deux muraux = deux monosplits (chacun son groupe dehors), pas un bi-split : deux fois le prix d'un mural
      if (rooms === "2" && t === "murale") { const k = kw(m2 / 2); return k ? 2 * P.ess[k] : null; }
      if (rooms === "2") return P.ess.bi;
      return null;
    }
    function recap() {
      $("#r-presta").textContent = labelOf("prestation") || "À choisir";
      $("#r-type").textContent = labelOf("type") || "–";
      const rooms = labelOf("pieces");
      $("#r-pieces").textContent = rooms ? rooms + " · " + $("#w-m2").value + " m²" : "–";
      $("#r-bien").textContent = [labelOf("bien"), $("#w-commune").value].filter(Boolean).join(" · ") || "–";
      $("#w-m2-out").textContent = $("#w-m2").value + " m²";
      const e = estimate();
      // Le prix exact n'est donné qu'après l'envoi des coordonnées (page merci)
      $("#r-est").innerHTML = e ? "Après la visite gratuite" : "Sur devis";
    }
    function needsType() { return val("prestation") === "installation"; }
    function show(n) {
      // Les étapes 2 et 3 ne servent qu'à une installation
      if (!needsType() && (n === 1 || n === 2)) n = n > i ? 3 : 0;
      i = n;
      steps.forEach((s, k) => s.hidden = k !== i);
      $("#w-count").textContent = "Étape " + (i + 1) + " / " + steps.length;
      $("#w-name").textContent = steps[i].dataset.name;
      $(".bar i", wiz).style.width = ((i + 1) / steps.length * 100) + "%";
      $("#w-prev").hidden = i === 0;
      $("#w-next").hidden = i === steps.length - 1;
      $("#w-send").hidden = i !== steps.length - 1;
      $("#w-err").textContent = "";
      const q = $("#w-qualif"); if (q) q.hidden = !needsType();
      recap();
    }
    function valid() {
      const s = steps[i], need = s.dataset.require;
      if (need && !val(need)) { $("#w-err").textContent = "Choisissez une réponse pour continuer."; return false; }
      if (i === 3 && !$("#w-commune").value.trim()) { $("#w-err").textContent = "Indiquez votre commune."; return false; }
      // Préqualification : le délai pour tous ; pour une installation, déjà une clim, propriétaire ou locataire, et le budget.
      if (i === 3 && !$("#w-delai").value) { $("#w-err").textContent = "Indiquez pour quand vous le souhaitez."; return false; }
      if (i === 3 && needsType() && !($("#w-deja").value && $("#w-occupant").value && $("#w-budget").value)) { $("#w-err").textContent = "Répondez aux trois questions sur votre projet."; return false; }
      return true;
    }
    $("#w-next").addEventListener("click", () => { if (valid()) show(i + 1); });
    $("#w-prev").addEventListener("click", () => show(i - 1));
    $$("input,select", wiz).forEach(el => el.addEventListener("input", recap));
    $$('.opt input[type=radio]', wiz).forEach(el => el.addEventListener("change", () => {
      if (i < 3) setTimeout(() => { if (valid()) show(i + 1); }, 180);
    }));
    wiz.addEventListener("submit", async e => {
      e.preventDefault();
      const st = $("#w-status");
      const d = {
        prestation: labelOf("prestation"), type: labelOf("type"), pieces: labelOf("pieces"),
        surface: needsType() ? $("#w-m2").value + " m²" : "", bien: labelOf("bien"),
        commune: $("#w-commune").value, delai: $("#w-delai").value,
        deja_clim: needsType() ? $("#w-deja").value : "", occupant: needsType() ? $("#w-occupant").value : "", budget: needsType() ? $("#w-budget").value : "",
        nom: $("#w-nom").value, telephone: $("#w-tel").value, email: $("#w-mail").value,
        source: $("#w-source").value, message: $("#w-msg").value,
        // 30/11/2026 : plus de prix d'installation envoyé (prix fixé à la visite gratuite)
        estimation: needsType() ? "Visite à prévoir (sans prix)" : "Sur devis"
      };
      if (!d.nom || !d.telephone) { st.className = "status err"; st.textContent = "Indiquez votre nom et votre téléphone pour que je puisse vous rappeler."; return; }
      await sendLead(d, st);
    });
    show(0);
  }

  /* ---- Sélecteur de climatiseurs (onglets + carrousel) ---- */
  $$("[data-pds]").forEach(box => {
    const tabs = $$('.pd-tabs [role="tab"]', box);
    function setupPane(pane) {
      if (pane.dataset.ready) return; pane.dataset.ready = 1;
      const track = $(".pd-track", pane), cards = $$(".pd", track), dots = $(".pd-dots", pane);
      cards.forEach((c, i) => { const d = document.createElement("button"); d.type = "button"; d.setAttribute("aria-label", "Modèle " + (i + 1)); d.addEventListener("click", () => track.scrollTo({ left: c.offsetLeft - track.offsetLeft, behavior: "smooth" })); dots.appendChild(d); });
      const upd = () => {
        const i = Math.round(track.scrollLeft / Math.max(1, cards[0].offsetWidth + 18));
        $$("button", dots).forEach((d, k) => d.classList.toggle("on", k === Math.min(i, cards.length - 1)));
        $(".pd-prev", pane).disabled = track.scrollLeft < 8;
        $(".pd-next", pane).disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
        pane.classList.toggle("fits", track.scrollWidth <= track.clientWidth + 4);
      };
      track.addEventListener("scroll", () => requestAnimationFrame(upd), { passive: true });
      window.addEventListener("resize", upd);
      const step = d => track.scrollBy({ left: d * (cards[0].offsetWidth + 18), behavior: "smooth" });
      $(".pd-prev", pane).addEventListener("click", () => step(-1));
      $(".pd-next", pane).addEventListener("click", () => step(1));
      upd();
    }
    tabs.forEach(t => t.addEventListener("click", () => {
      tabs.forEach(x => { const on = x === t; x.setAttribute("aria-selected", on); $("#" + x.getAttribute("aria-controls")).hidden = !on; });
      setupPane($("#" + t.getAttribute("aria-controls")));
      t.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    }));
    setupPane($(".pd-pane:not([hidden])", box));
  });

  /* ---- Devis rapide (accueil, et pages d'arrivée via data/devis-rapide.json) ---- */
  const qwBox = $("[data-qw],[data-qw-src]");
  if (qwBox) {
    // Les parcours se lisent toujours dans data/devis-rapide.json (une seule source, la même sur toutes les pages).
    // La copie écrite dans la page d'accueil (data-qw) ne sert plus que de secours si le fichier ne répond pas.
    fetch(qwBox.dataset.qwSrc || "data/devis-rapide.json").then(r => r.json()).catch(() => qwBox.dataset.qw ? JSON.parse(qwBox.dataset.qw) : null).then(C => {
      if (C) devisRapide(qwBox, C);
      else $(".qw-content", qwBox).innerHTML = '<p>Le formulaire n\'a pas pu se charger. Appelez Andy au <a href="tel:+33651106435">06 51 10 64 35</a>.</p>';
    });
  }
  function devisRapide(qw, C) {
    const el = s => $(s, qw);
    let flow = C.flows[qw.dataset.flow] ? qw.dataset.flow : "installation", i = 0, A = {}, notice = "";
    $$(".qw-tabs button", qw).forEach(x => x.setAttribute("aria-selected", x.dataset.flow === flow));
    const steps = () => C.flows[flow].steps;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const lbl = (step, v) => { const o = (step.options || []).find(x => x.v === v); return o ? o.label : v; };
    // Question en plus affichée seulement après une certaine réponse (« si ») : le nombre exact après « 4 ou plus »
    const actif = g => !g.si || A[g.si.key] === g.si.v;

    function estimate() {
      // 30/11/2026 (Andy) : plus de prix d'installation calculé ni envoyé. Le prix est fixé à la visite gratuite.
      // Pas de « € » ici : le script Google n'envoie alors aucun prix au client par e-mail.
      if (flow === "installation") return "Visite à prévoir (sans prix)";
      if (flow === "entretien") {
        if (A.formule !== "contrat" && A.formule !== "ponctuel") return "";
        // 10/12/2026 (Andy) : après « 4 ou plus », le nombre exact est demandé (4, 5, 6), donc le prix envoyé est le vrai prix
        // du site, sans « dès ». À partir de 7, aucun prix : pas de « € », le mail du client n'en annonce pas.
        const nb = A.unites === "4" ? A.unites_nb : A.unites;
        if (nb === "7 ou plus") return "Prix sur devis à partir de 7 clims";
        // Première clim, puis un prix par clim en plus ; déplacement selon la zone, une fois par visite
        const contrat = A.formule === "contrat", n = +(nb || 1), unit = contrat ? "/an" : "";
        const prix = entPrice(C.ent, contrat, n), z = zoneOf(C.ent, A.commune), fee = z ? zoneFee(z, contrat) : null;
        const dep = fee === null ? (A.commune ? " + déplacement à confirmer" : "") : fee ? " + " + euro(fee) + " de déplacement" : ", déplacement offert";
        return fee ? euro(prix + fee) + unit + " (" + euro(prix) + unit + dep + ")" : euro(prix) + unit + dep;
      }
      // Même prix que sur la page dépannage (data/devis-rapide.json, « dep »)
      return A.panne ? (C.dep ? "Diagnostic sur place " + euro(C.dep.diagnostic) + ", déduit de la réparation" : "Diagnostic sur devis") : "";
    }
    function valid(step) {
      // Questions en plus dans une étape (« groups ») : toutes obligatoires, sauf celles marquées facultatives
      if ((step.groups || []).some(g => actif(g) && !g.optional && !A[g.key])) return false;
      if (step.kind === "groups") return true;
      if (step.kind === "rooms") return !!A.pieces;
      if (step.kind === "place") return !!A.bien && !!(A.commune || "").trim();
      if (step.kind === "contact" && step.split) return !!(A.prenom || "").trim() && !!(A.nomf || "").trim() && (A.telephone || "").replace(/\D/g, "").length >= 9
        && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((A.email || "").trim()) && (A.commune || "").trim().length >= 2 && (!step.rgpd || !!A.rgpd) && (!step.accord || !!A[step.accord.key]);
      if (step.kind === "contact") return !!(A.nom || "").trim() && (A.telephone || "").replace(/\D/g, "").length >= 9 && (!step.accord || !!A[step.accord.key]) && (!step.rgpd || !!A.rgpd);
      // Une réponse « stop » (appareil que je ne dépanne pas) bloque la suite : pas d'envoi
      if ((step.options || []).some(o => o.stop && o.v === A[step.key])) return false;
      return !!A[step.key];
    }
    function recap() {
      const st = steps(), done = st.filter(valid).length;
      el(".qw-count").textContent = done + "/" + st.length;
      // Le prix exact n'est donné qu'après l'envoi des coordonnées (page merci)
      el(".qw-est").hidden = true;
      const rows = [];
      st.forEach(s => {
        if (s.kind === "rooms") { if (A.pieces) rows.push([s.name, A.pieces + (A.pieces === "4" ? "+" : "") + " pièce" + (A.pieces > 1 ? "s" : "") + " · " + (A.surface || 25) + " m²"]); }
        else if (s.kind === "place") { if (A.bien || A.commune) rows.push([s.name, [A.bien && A.bien[0].toUpperCase() + A.bien.slice(1), A.commune].filter(Boolean).join(" · ")]); }
        else if (s.kind === "contact") { if (A.nom) rows.push([s.name, A.nom]); }
        else if (A[s.key]) rows.push([s.name, lbl(s, A[s.key])]);
        (s.groups || []).forEach(g => { if (actif(g) && A[g.key]) rows.push([g.name || g.label, A[g.key]]); });
      });
      el(".qw-list").innerHTML = rows.length ? rows.map(r => "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>").join("") : "<div><dd>Répondez aux questions, votre projet se construit ici.</dd></div>";
    }
    function optCards(step) {
      const items = step.options.map(o => '<button type="button" class="qo' + (A[step.key] === o.v ? " on" : "") + (o.art ? " has-art" : "") + '" data-v="' + esc(o.v) + '">' +
        (o.art ? '<span class="qo-art">' + o.art + "</span>" : o.icon ? '<span class="qo-ic">' + o.icon + "</span>" : "") +
        "<b>" + esc(o.label) + "</b>" + (o.desc ? "<span>" + esc(o.desc) + "</span>" : "") + "</button>").join("");
      return '<div class="qo-track' + (step.options.some(o => o.art) ? " art" : "") + '">' + items + "</div>" +
        (step.options.some(o => o.stop) ? '<p class="qw-note stop" role="status" data-n="' + esc(step.key) + '"></p>' : "");
    }
    // Questions en plus dans une étape : un libellé et des réponses à cocher (une seule par question)
    function groupsHtml(step) {
      return (step.groups || []).filter(actif).map(g => '<div class="qg" role="group" aria-labelledby="qg-' + esc(g.key) + '"><p class="qg-l" id="qg-' + esc(g.key) + '">' + esc(g.label) + (g.optional ? " <span>(facultatif)</span>" : "") + '</p><div class="qchips">' +
        g.chips.map(c => '<button type="button" class="qchip' + (A[g.key] === c ? " on" : "") + '" data-g="' + esc(g.key) + '" data-v="' + esc(c) + '" aria-pressed="' + (A[g.key] === c) + '">' + esc(c) + "</button>").join("") + "</div>" +
        (g.hint ? '<p class="hint">' + esc(g.hint) + "</p>" : "") + (g.notes ? '<p class="qw-note" role="status" data-n="' + esc(g.key) + '"></p>' : "") + "</div>").join("");
    }
    // Petit mot sous une réponse : appareil que je ne dépanne pas (bloque l'envoi), rappel pour un locataire
    function notes() {
      const s = steps()[i];
      $$(".qw-note[data-n]", qw).forEach(p => {
        const g = (s.groups || []).find(x => x.key === p.dataset.n), o = (s.options || []).find(x => x.v === A[s.key]);
        p.textContent = (g ? (g.notes || {})[A[g.key]] : o && o.stop) || "";
      });
    }
    function render() {
      const st = steps(), s = st[i];
      el(".qw-step").textContent = "Étape " + (i + 1) + " / " + st.length;
      el(".qw-name").textContent = s.name;
      el(".qw-bar i").style.width = ((i + 1) / st.length * 100) + "%";
      el(".qw-title").textContent = s.title;
      el(".qw-status").textContent = ""; el(".qw-status").className = "status qw-status";
      let h = "";
      if (s.options) h = optCards(s);
      else if (s.kind === "chips") h = '<div class="qchips' + (s.key === "marque" ? " qbrands" : "") + '">' + s.chips.map(c => '<button type="button" class="qchip' + (A[s.key] === c ? " on" : "") + '" data-v="' + esc(c) + '">' + esc(c) + "</button>").join("") + "</div>";
      else if (s.kind === "rooms") h = '<div class="qchips big">' + ["1", "2", "3", "4"].map(n => '<button type="button" class="qchip' + (A.pieces === n ? " on" : "") + '" data-room="' + n + '">' + n + (n === "4" ? "+" : "") + " pièce" + (n > 1 ? "s" : "") + "</button>").join("") + '</div><div class="field qw-range"><label for="qw-m2">Surface à climatiser (au total)</label><div class="range"><input type="range" id="qw-m2" min="10" max="150" value="' + (A.surface || 25) + '"><output>' + (A.surface || 25) + " m²</output></div></div>";
      else if (s.kind === "place") h = '<div class="qo-track">' + [["maison", "Maison"], ["appartement", "Appartement"], ["pro", "Local pro"]].map(([v, l]) => '<button type="button" class="qo' + (A.bien === v ? " on" : "") + '" data-bien="' + v + '"><span class="qo-ic">' + C.place_icons[v] + "</span><b>" + l + "</b></button>").join("") + '</div><div class="' + (s.delai === false ? "" : "f2 ") + 'qw-fields"><div class="field"><label for="qw-commune">Commune</label><input id="qw-commune" data-k="commune" autocomplete="address-level2" placeholder="Salon-de-Provence" value="' + esc(A.commune || "") + '"></div>' +
        // Installation : le délai est une vraie question, sans réponse cochée d'avance (étape « Projet »)
        (s.delai === false ? "" : '<div class="field"><label for="qw-delai">Quand ?</label><select id="qw-delai" data-k="delai">' + ["Dès que possible", "Dans le mois", "Dans les 3 mois", "Je me renseigne"].map(d => "<option" + (A.delai === d ? " selected" : "") + ">" + d + "</option>").join("") + "</select></div>") + "</div>";
      // 24/11 (Andy) : coordonnées comme sur son modèle : prénom, nom, e-mail, téléphone, code postal, projet, case RGPD
      else if (s.kind === "contact" && s.split) h = '<div class="qw-fields"><div class="f2">' +
        '<div class="field"><label for="qw-prenom">Prénom *</label><input id="qw-prenom" data-k="prenom" autocomplete="given-name" placeholder="Claire" value="' + esc(A.prenom || "") + '"></div>' +
        '<div class="field"><label for="qw-nomf">Nom *</label><input id="qw-nomf" data-k="nomf" autocomplete="family-name" placeholder="Dupont" value="' + esc(A.nomf || "") + '"></div></div><div class="f2">' +
        '<div class="field"><label for="qw-mail">E-mail *</label><input id="qw-mail" data-k="email" type="email" autocomplete="email" placeholder="vous@email.fr" value="' + esc(A.email || "") + '"></div>' +
        '<div class="field"><label for="qw-tel">Téléphone *</label><input id="qw-tel" data-k="telephone" type="tel" autocomplete="tel" placeholder="06 12 34 56 78" value="' + esc(A.telephone || "") + '"></div></div>' +
        '<div class="field"><label for="qw-cp">Code postal ou ville *</label><input id="qw-cp" data-k="commune" autocomplete="postal-code" placeholder="Ex : 13300 ou Salon-de-Provence" value="' + esc(A.commune || "") + '"></div>' +
        '<div class="field"><label for="qw-msg">Votre projet en quelques mots (facultatif)</label><textarea id="qw-msg" data-k="message" rows="3" placeholder="Ex : maison de plain-pied, clim dans le séjour et la chambre…">' + esc(A.message || "") + "</textarea></div>" +
        (s.rgpd ? '<label class="qw-check qw-rgpd"><input type="checkbox" data-c="rgpd"' + (A.rgpd ? " checked" : "") + ' required><span>Les données transmises sont utilisées uniquement pour répondre à votre demande, conformément au <a href="mentions-legales.html#donnees">RGPD</a>.</span></label>' : "") + "</div>";
      else if (s.kind === "contact") h = '<div class="qw-fields"><div class="f2"><div class="field"><label for="qw-nom">Prénom et nom</label><input id="qw-nom" data-k="nom" autocomplete="name" value="' + esc(A.nom || "") + '"></div><div class="field"><label for="qw-tel">Téléphone</label><input id="qw-tel" data-k="telephone" type="tel" autocomplete="tel" value="' + esc(A.telephone || "") + '"></div></div><div class="field"><label for="qw-mail">E-mail (pour recevoir votre estimation)</label><input id="qw-mail" data-k="email" type="email" autocomplete="email" value="' + esc(A.email || "") + '"></div><div class="field"><label for="qw-msg">Précisions (facultatif)</label><textarea id="qw-msg" data-k="message" rows="3" placeholder="Étage, emplacement du groupe extérieur, marque souhaitée…">' + esc(A.message || "") + "</textarea></div>" +
        // Case obligatoire (dépannage) : le client a vu le prix du diagnostic avant d'envoyer
        (s.accord ? '<label class="qw-check"><input type="checkbox" data-c="' + esc(s.accord.key) + '"' + (A[s.accord.key] ? " checked" : "") + " required><span>" + esc(s.accord.label) + "</span></label>" : "") + (s.rgpd ? '<label class="qw-check qw-rgpd"><input type="checkbox" data-c="rgpd"' + (A.rgpd ? " checked" : "") + ' required><span>Les données transmises sont utilisées uniquement pour répondre à votre demande, conformément au <a href="mentions-legales.html#donnees">RGPD</a>.</span></label>' : "") + "</div>";
      h += groupsHtml(s);
      if (notice && i === 0) h = '<p class="qw-note" role="status">' + esc(notice) + "</p>" + h;
      // Au clavier : si on était dans les réponses, on arrive sur la première réponse de l'étape suivante
      const dedans = el(".qw-content").contains(document.activeElement);
      el(".qw-content").innerHTML = h;
      notes();
      if (dedans) { const b = el(".qw-content button"); if (b) b.focus({ preventScroll: true }); }
      el(".qw-prev").hidden = i === 0;
      const last = i === st.length - 1;
      el(".qw-next").textContent = last ? "Envoyer ma demande" : "Suivant";
      el(".qw-next").disabled = !valid(s);
      // Phrase RGPD : à l'étape des coordonnées seulement
      const rn = el(".rgpd-note"); if (rn) rn.style.display = s.kind === "contact" && !s.rgpd ? "" : "none";
      recap();
    }
    function refresh() { el(".qw-next").disabled = !valid(steps()[i]); recap(); }
    function go(f) {
      flow = f; i = 0; A = {};
      $$(".qw-tabs button", qw).forEach(x => x.setAttribute("aria-selected", x.dataset.flow === f));
      el(".qw-nav").hidden = false; render();
    }
    el(".qw-content").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const s = steps()[i];
      if (b.dataset.room) { A.pieces = b.dataset.room; $$("[data-room]", qw).forEach(x => x.classList.toggle("on", x === b)); return refresh(); }
      if (b.dataset.bien) { A.bien = b.dataset.bien; $$(".qo", qw).forEach(x => x.classList.toggle("on", x === b)); return refresh(); }
      if (b.dataset.g) {
        // Question en plus : une réponse par question ; une question facultative se décoche en recliquant
        const g = s.groups.find(x => x.key === b.dataset.g);
        A[g.key] = g.optional && A[g.key] === b.dataset.v ? "" : b.dataset.v;
        $$(".qchip", b.parentElement).forEach(x => { const on = x.dataset.v === A[g.key]; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
        notes(); refresh();
        // Étape à cartes + question en plus (logement + délai) : on avance seul quand les deux sont répondues
        if (s.options && !g.optional) setTimeout(() => { if (steps()[i] === s && i < steps().length - 1 && valid(s)) { i++; render(); } }, 260);
        return;
      }
      if (b.dataset.v !== undefined) {
        // « Elle est en panne » : on passe sur le parcours Dépannage, avec un mot qui l'explique
        const o = (s.options || []).find(x => x.v === b.dataset.v);
        if (o && o.goto && C.flows[o.goto]) { notice = o.note || ""; return go(o.goto); }
        // Le client reste dans le devis : son prix s'affiche une fois ses coordonnées envoyées (page merci)
        A[s.key] = b.dataset.v;
        // Question « si » : elle apparaît ou disparaît selon la carte choisie (sa réponse est effacée quand elle disparaît)
        if ((s.groups || []).some(g => g.si)) {
          s.groups.forEach(g => { if (g.si && !actif(g)) A[g.key] = ""; });
          render();
          const q = el(".qg"); if (q) q.scrollIntoView({ block: "center", behavior: "smooth" });
        } else $$(".qo,.qchip:not([data-g])", qw).forEach(x => x.classList.toggle("on", x === b));
        notes(); refresh();
        setTimeout(() => { if (steps()[i] === s && i < steps().length - 1 && valid(s)) { i++; render(); } }, 260);
      }
    });
    el(".qw-content").addEventListener("input", e => {
      const t = e.target;
      if (t.id === "qw-m2") { A.surface = t.value; t.nextElementSibling.textContent = t.value + " m²"; }
      else if (t.dataset.c) A[t.dataset.c] = t.checked;
      else if (t.dataset.k) { A[t.dataset.k] = t.value; if (t.dataset.k === "prenom" || t.dataset.k === "nomf") A.nom = [A.prenom, A.nomf].map(x => (x || "").trim()).filter(Boolean).join(" "); }
      refresh();
    });
    el(".qw-content").addEventListener("change", e => { if (e.target.dataset.k) { A[e.target.dataset.k] = e.target.value; refresh(); } });
    el(".qw-prev").addEventListener("click", () => { if (i > 0) { i--; render(); } });
    el(".qw-next").addEventListener("click", async () => {
      const st = steps();
      if (!valid(st[i])) return;
      if (i < st.length - 1) { i++; render(); return; }
      // Rien ne part s'il manque une réponse : on revient sur la question concernée
      const manque = st.findIndex(s => !valid(s));
      if (manque >= 0) { i = manque; render(); return; }
      const d = { prestation: C.flows[flow].label };
      st.forEach(s => {
        if (s.options) d[s.send || s.name.toLowerCase()] = lbl(s, A[s.key]); else if (s.kind === "chips") d.marque = A.marque;
        (s.groups || []).forEach(g => { if (actif(g)) d[g.key] = A[g.key] || ""; });
        if (s.accord && A[s.accord.key]) d[s.accord.key] = s.accord.value;
      });
      // Entretien : le nombre exact remplace « 4 ou plus » dans la demande (« unités : 5 unités »)
      if (d.unites_nb) { d[Object.keys(d).find(k => d[k] === "4 ou plus") || "unités"] = d.unites_nb === "7 ou plus" ? "7 ou plus" : d.unites_nb + " unités"; delete d.unites_nb; }
      if (A.pieces) d.pieces = A.pieces + " pièce(s), " + (A.surface || 25) + " m²";
      // Code postal seul (« 13300 ») : on ajoute le nom de la commune, pour la zone et la note A/B/C
      const cpv = String(A.commune || "").trim(), cpm = cpv.match(/^(\d{5})$/);
      if (cpm && CP_COMMUNE[cpm[1]]) A.commune = cpm[1] + " " + CP_COMMUNE[cpm[1]];
      // Pas de délai inventé : seulement s'il a été demandé (24/11 : plus de question « délai » dans l'installation)
      const menuDelai = st.some(s => s.kind === "place" && s.delai !== false); // menu « Quand ? » affiché sur « Dès que possible »
      Object.assign(d, { bien: A.bien, commune: A.commune, delai: A.delai || (menuDelai ? "Dès que possible" : ""), nom: A.nom, telephone: A.telephone, email: A.email || "", message: A.message || "", estimation: estimate() });
      el(".qw-next").disabled = true;
      const ok = await sendLead(d, el(".qw-status"));
      if (ok && THERMAZ.leadEndpoint) {
        el(".qw-content").innerHTML = '<div class="qw-done"><b>Merci ' + esc((A.nom || "").split(" ")[0]) + ", votre demande est envoyée.</b><p>Je vous rappelle dans la journée au " + esc(A.telephone) + ".</p></div>";
        el(".qw-nav").hidden = true;
      } else el(".qw-next").disabled = false;
    });
    // Grand écran : 3 garanties en bas du récapitulatif (affichées seulement quand il est à gauche, voir site.css)
    if (!el(".qw-trust")) el(".qw-recap").insertAdjacentHTML("beforeend", '<ul class="qw-trust"><li>Devis gratuit</li><li>Sans engagement</li><li>Sans sous-traitance</li></ul>');
    el(".qw-head").addEventListener("click", e => { const open = el(".qw-list").hidden; el(".qw-list").hidden = !open; e.currentTarget.setAttribute("aria-expanded", open); });
    $$(".qw-tabs button", qw).forEach(b => b.addEventListener("click", () => { notice = ""; go(b.dataset.flow); }));
    render();
  }

  /* ---- Carte des zones de déplacement (page entretien) ---- */
  const zm = $("[data-zones]");
  if (zm) {
    Promise.all([fetch("data/devis-rapide.json").then(r => r.json()), fetch("assets/zones-entretien.svg").then(r => r.text())]).then(([C, svg]) => {
      const E = C.ent, map = $(".zm-map", zm), q = $("#zm-q", zm), list = $("#zm-list", zm), out = $(".zm-out", zm);
      const plus = (base, fee, unit) => fee ? euro(base) + " + " + euro(fee) + " = <b>" + euro(base + fee) + unit + "</b>" : "<b>" + euro(base) + unit + "</b>";
      map.innerHTML = svg;
      // Recherche de commune : suggestions filtrées à la frappe, clavier compris
      const all = E.zones.flatMap(z => z.communes.map(c => ({ c, z }))).sort((a, b) => a.c.localeCompare(b.c, "fr"));
      let cur = "", act = -1;
      const opts = () => $$('[role="option"]', list);
      function mark() { opts().forEach((o, i) => o.setAttribute("aria-selected", i === act)); const o = opts()[act]; q.setAttribute("aria-activedescendant", o ? o.id : ""); if (o) o.scrollIntoView({ block: "nearest" }); }
      function suggest() {
        const t = norm(q.value), hits = all.filter(o => !t || norm(o.c).includes(t));
        list.innerHTML = hits.length
          ? hits.map((o, i) => '<li role="option" id="zm-o' + i + '" data-c="' + o.c + '"><span>' + o.c + "</span><small>" + (o.z.fee ? "déplacement " + euro(o.z.fee) : "déplacement offert") + "</small></li>").join("")
          : '<li role="option" id="zm-o0" data-c="autre"><span>Commune hors zone</span><small>prix par téléphone</small></li>';
        act = t ? 0 : -1; list.hidden = false; q.setAttribute("aria-expanded", "true"); mark();
      }
      function close() { list.hidden = true; q.setAttribute("aria-expanded", "false"); q.setAttribute("aria-activedescendant", ""); }
      function pick(c) { close(); show(c); }
      q.addEventListener("focus", suggest);
      q.addEventListener("input", suggest);
      q.addEventListener("blur", () => setTimeout(close, 150));
      q.addEventListener("keydown", e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (list.hidden) suggest(); act = Math.max(0, Math.min(opts().length - 1, act + (e.key === "ArrowDown" ? 1 : -1))); mark(); }
        else if (e.key === "Enter" && !list.hidden && opts()[act]) { e.preventDefault(); pick(opts()[act].dataset.c); }
        else if (e.key === "Escape") close();
      });
      list.addEventListener("pointerdown", e => { const o = e.target.closest('[role="option"]'); if (o) { e.preventDefault(); pick(o.dataset.c); } });
      // Au survol : prix de la commune dans une bulle (souris uniquement, au doigt c'est le clic)
      const tip = document.createElement("div");
      tip.className = "zm-tip"; tip.hidden = true; map.appendChild(tip);
      const zoneOfC = c => E.zones.find(x => x.communes.includes(c));
      let n = 1;
      const clims = () => n + " clim" + (n > 1 ? "s" : "");
      const tipText = c => { const z = zoneOfC(c); return "<b>" + c + "</b><span>" + (z.fee ? "Déplacement " + euro(z.fee) : "Déplacement offert") + "</span><span>" + clims() + " : nettoyage " + euro(entPrice(E, false, n) + z.fee) + " · contrat " + euro(entPrice(E, true, n) + zoneFee(z, true)) + "/an</span>"; };
      $$(".zm-c", map).forEach(p => { const z = zoneOfC(p.dataset.commune); p.setAttribute("aria-label", p.dataset.commune + ", " + (z.fee ? "déplacement " + euro(z.fee) : "déplacement offert")); });
      map.addEventListener("pointermove", e => {
        const p = e.pointerType === "mouse" && e.target.closest(".zm-c");
        if (!p) { tip.hidden = true; return; }
        if (tip.dataset.c !== p.dataset.commune) { tip.dataset.c = p.dataset.commune; tip.innerHTML = tipText(p.dataset.commune); }
        const r = map.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        tip.hidden = false;
        tip.style.left = Math.min(x + 14, r.width - tip.offsetWidth - 4) + "px";
        tip.style.top = (y - tip.offsetHeight - 12 < 0 ? y + 18 : y - tip.offsetHeight - 12) + "px";
      });
      map.addEventListener("pointerleave", () => { tip.hidden = true; });
      function show(c) {
        cur = c;
        if (c !== "autre") q.value = c;
        $$(".zm-c", map).forEach(p => p.classList.toggle("on", p.dataset.commune === c));
        out.hidden = !c;
        if (!c) return;
        if (c === "autre") { out.innerHTML = '<p class="zm-zone">Hors des zones affichées</p><p class="hint">J\'interviens aussi un peu plus loin : appelez le <a href="tel:+33651106435">06 51 10 64 35</a> et je vous donne le prix du déplacement.</p>'; return; }
        const z = zoneOfC(c), fc = zoneFee(z, true);
        out.innerHTML = '<p class="zm-zone">' + c + " · " + z.km + " de Salon</p>" +
          '<dl class="zm-rows"><div><dt>Nettoyage complet, ' + clims() + "</dt><dd>" + plus(entPrice(E, false, n), z.fee, "") + "</dd></div>" +
          "<div><dt>Contrat annuel, " + clims() + "</dt><dd>" + plus(entPrice(E, true, n), fc, "/an") + "</dd></div></dl>" +
          '<p class="hint">' + (z.fee ? "Déplacement compté une fois par visite, même pour plusieurs clims" + (fc ? "." : ", et offert avec le contrat.") : "Déplacement offert dans cette zone.") + " " + euro(E.extra) + " par clim en plus au-delà de 4.</p>" +
          '<div class="btns"><a class="btn btn-warm" href="reserver.html?c=' + encodeURIComponent(c) + '&amp;n=' + Math.min(4, n) + '">Réserver un créneau</a><a class="btn btn-line" href="#devis">Poser une question</a></div>';
      }
      $$('input[name="zm-n"]', zm).forEach(r => r.addEventListener("change", () => { n = +r.value; tip.dataset.c = ""; if (cur) show(cur); }));
      map.addEventListener("click", e => { const p = e.target.closest(".zm-c"); if (p) show(p.dataset.commune); });
      map.addEventListener("keydown", e => { const p = e.target.closest(".zm-c"); if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); show(p.dataset.commune); } });
    }).catch(() => { $(".zm-map", zm).innerHTML = '<p class="hint">La carte n\'a pas pu se charger. Appelez Andy au <a href="tel:+33651106435">06 51 10 64 35</a> pour le prix du déplacement.</p>'; });
  }

  /* ---- Page de remerciement personnalisée ---- */
  const thanks = $("[data-thanks]");
  if (thanks) {
    try {
      const L = JSON.parse(store.get("thz_lead") || "{}");
      if (L.nom) $("[data-thanks-name]").textContent = "Merci " + L.nom + ", ";
      if (L.telephone) $("[data-thanks-tel]").textContent = " au " + L.telephone;
      // Prix de la demande, révélé une fois les coordonnées envoyées
      if (L.estimation && /€/.test(L.estimation)) {
        const p = document.createElement("p");
        p.className = "lead";
        p.innerHTML = L.prestation === "Entretien"
          ? "Votre prix : <b></b>. Je vous rappelle pour fixer la date de l'entretien."
          : L.prestation === "Dépannage"
          ? "Pour votre dépannage : <b></b>. Je vous dis ce qui ne va pas et ce que ça coûte avant de réparer."
          : "Votre estimation : <b></b>, pour une pose standard. Le prix définitif dépend notamment de la distance entre les deux unités (longueur des liaisons) : je vous le confirme après quelques photos, ou une visite si elle est utile.";
        $("b", p).textContent = L.estimation;
        const lead = $(".lead", thanks);
        lead ? lead.after(p) : thanks.firstElementChild.appendChild(p);
      }
      // Conversion Google Ads « request_quote » : une seule fois par demande réellement envoyée
      if (L.telephone && typeof window.gtag === "function") {
        window.gtag("event", "request_quote", { send_to: "AW-18453499766" });
        track("request_quote_sent");
        store.set("thz_lead", "{}");
      }
    } catch {}
  }

  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  // Offres limitées : masquées automatiquement le lendemain de leur date de fin
  $$("[data-offer-until]").forEach(el => {
    if (new Date() > new Date(el.dataset.offerUntil + "T23:59:59")) el.hidden = true;
  });

  /* ---- Compteur de visites anonyme, sans cookie (22/11/2026) ----
     Une ligne par page vue : la page, la provenance, téléphone ou ordinateur, et jusqu'où le visiteur est allé
     (défilement, simulateur, demande, appel). Rien n'est gardé dans le navigateur, aucun nom, aucune adresse,
     et aucun identifiant ne suit le visiteur d'une page à l'autre. Lu dans l'espace admin, écran « Visiteurs ». */
  (function compteur() {
    const URL_V = "https://script.google.com/macros/s/AKfycbxePxnHl8FiHMrCn6O8SJbn3LiGjTtBUezzQGw8p3IvoVlFAWyJTKAKblQ2iOuzql6H/exec";
    const off = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === "file:" || navigator.webdriver ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1" || /bot|crawl|spider|lighthouse|headless|preview/i.test(navigator.userAgent);
    if (off) return;
    const id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
    let ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch {}
    const nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0] || {}).type || "navigate";
    // Une « entrée » = une arrivée sur le site (pas un passage d'une page à l'autre, ni un rechargement).
    const entree = ref !== location.hostname && nav === "navigate" ? 1 : 0;
    const us = (q.get("utm_source") || "").toLowerCase();
    const source = q.get("gclid") || q.get("gbraid") || q.get("wbraid") || /google-ads|adwords/.test(us) ? "Google Ads"
      : us === "carte-voisin" ? "Carte voisin"
      : /facebook|instagram|meta|tiktok/.test(us + " " + ref) ? "Réseaux sociaux"
      : /(^|\.)google\./.test(ref) ? "Recherche Google"
      : /bing\.|duckduckgo\.|qwant\.|ecosia\.|yahoo\.|brave\./.test(ref) ? "Autre moteur"
      : !ref || ref === location.hostname ? "Accès direct" : "Autre site";
    const S = { d: 0, sv: 0, st: 0, sn: 0, co: 0, en: 0, ap: 0, px: 0 };
    let dernier = "";
    function envoyer() {
      const corps = JSON.stringify(Object.assign({ action: "visite", v: id, e: entree, p: location.pathname, s: source, a: innerWidth < 768 ? "m" : "o" }, S));
      if (corps === dernier) return;
      dernier = corps;
      try { if (!(navigator.sendBeacon && navigator.sendBeacon(URL_V, corps))) fetch(URL_V, { method: "POST", mode: "no-cors", keepalive: true, body: corps }); } catch {}
    }
    addEventListener("scroll", () => { if (!S.d && scrollY > Math.min(600, (document.documentElement.scrollHeight - innerHeight) * 0.25)) S.d = 1; }, { passive: true });
    if ("IntersectionObserver" in window) {
      const vu = (sel, cle) => { const n = $(sel); if (!n) return; const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { S[cle] = 1; io.disconnect(); } }, { threshold: 0.25 }); io.observe(n); };
      vu(".qw, .wiz", "sv"); vu("#tarifs", "px");
    }
    // Étape du simulateur : lue dans le texte « Étape 2 / 5 » déjà affiché, sans toucher au simulateur.
    $$(".qw-step, #w-count").forEach(n => {
      const lire = () => {
        const m = n.textContent.match(/(\d+)\s*\/\s*(\d+)/); if (!m) return;
        const avant = S.st;
        S.st = Math.max(S.st, Number(m[1])); S.sn = Number(m[2]); if (Number(m[1]) === Number(m[2])) S.co = 1;
        if (S.st > avant && avant >= 1) envoyer(); // une étape de plus : envoyé tout de suite, pas seulement en quittant la page
      };
      new MutationObserver(lire).observe(n, { childList: true, characterData: true, subtree: true });
    });
    // 24/11 (Andy) : le 1er clic sur une réponse du simulateur compte tout de suite comme « a commencé le devis »
    // (= a répondu à la 1re question dans l'écran Visiteurs), même si le simulateur est en bas de page.
    document.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest(".qw .qo, .qw .qchip, .qw [data-room], .qw [data-bien]");
      if (!b) return;
      S.sv = 1; if (S.st < 2) { S.st = 2; if (!S.sn) S.sn = 5; }
      envoyer();
    }, true);
    document.addEventListener("click", e => { if (e.target.closest && e.target.closest('a[href^="tel:"]')) { S.ap = 1; envoyer(); } }, true);
    window.thermazVisite = cle => { if (cle in S) { S[cle] = 1; envoyer(); } };
    setTimeout(envoyer, 2500);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") envoyer(); });
    addEventListener("pagehide", envoyer);
  })();
})();
