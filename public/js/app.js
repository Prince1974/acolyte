(function () {
  const { $, $$, escapeHtml: esc } = window.KP;

  const DOSSIERS_KEY = 'kp.dossiers.v1';
  const SUB_KEY = 'kp.subscription.v1';
  const QUIZ_KEY = 'kp.quiz.v1';

  const APPS = ['Snapchat', 'Instagram', 'TikTok', 'WhatsApp', 'Tinder', 'Hinge', 'Bumble', 'SMS'];
  const PROBLEMS = {
    relancer: { short: 'À relancer', full: 'Je sais pas comment la relancer' },
    'trois-mots': { short: 'Trois mots', full: 'Elle répond en trois mots' },
    'laisse-en-vu': { short: 'Laissé en vu', full: 'Elle m’a laissé en vu' },
    'chaude-froide': { short: 'Chaude-froide', full: 'Elle est chaude puis froide' },
    'pas-voir': { short: 'Pas de date', full: 'Pas moyen de la voir' },
  };
  const GOALS = {
    date: 'Un date cette semaine',
    repondre: 'Qu’elle me réponde',
    voir: 'La voir une seule fois pour commencer',
    serieux: 'Que ça devienne sérieux',
  };
  const LAST_SEEN = [
    { key: 'now', label: 'Elle vient de m’écrire' },
    { key: 'today', label: 'Vu aujourd’hui' },
    { key: 'yesterday', label: 'Vu hier' },
    { key: '3days', label: 'Plus de 3 jours' },
    { key: 'encore', label: 'On se parle encore' },
  ];
  const MOOD_TONE = { decline: 'danger', froide: 'danger', ennuyee: 'warn', montagnes: 'warn', reporte: 'warn' };

  const viewEl = $('#ap-view');
  const loadingEl = $('#ap-loading');
  const userEl = $('#ap-user');
  const modalEl = $('#ap-modal');

  const state = { user: null, dossiers: [] };

  /* ---------- Helpers ---------- */
  const isGuest = () => !state.user;
  const subOf = () => (state.user ? state.user.subscription || null : KP.store.get(SUB_KEY, null));
  const fmtPrice = (n) => `${Number(n || 0).toFixed(2).replace('.', ',')} €`;
  const planLabel = (p) => (p === 'month' ? 'Le mois' : 'La semaine');

  function fmtDate(iso) {
    const t = new Date(iso);
    if (!Number.isFinite(t.getTime())) return '';
    return t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function hasAccess(sub) {
    if (!sub) return false;
    if (sub.status === 'active') return true;
    return Boolean(sub.renewsAt) && new Date(sub.renewsAt).getTime() > Date.now();
  }

  function persistGuest() {
    if (!state.user) KP.store.set(DOSSIERS_KEY, state.dossiers.slice(0, 60));
  }

  function addDossier(d) {
    state.dossiers = [d, ...state.dossiers.filter((x) => x.id !== d.id)];
    persistGuest();
  }

  function replaceDossier(d) {
    state.dossiers = state.dossiers.map((x) => (x.id === d.id ? d : x));
    persistGuest();
  }

  function clearLocal() {
    [QUIZ_KEY, DOSSIERS_KEY, SUB_KEY].forEach((k) => KP.store.remove(k));
  }

  /* ---------- Modale de confirmation ---------- */
  let modalResolve = null;

  function confirmModal({ title, text, confirmLabel = 'Confirmer', cancelLabel = 'Annuler', danger = true }) {
    $('#ap-modal-title').textContent = title;
    $('#ap-modal-text').textContent = text;
    const okBtn = $('#ap-modal-ok');
    const cancelBtn = $('#ap-modal-cancel');
    okBtn.textContent = confirmLabel;
    cancelBtn.textContent = cancelLabel;
    okBtn.className = `btn btn-sm ${danger ? 'btn-danger' : ''}`;
    modalEl.hidden = false;
    cancelBtn.focus();
    return new Promise((resolve) => {
      modalResolve = resolve;
    });
  }

  function closeModal(result) {
    modalEl.hidden = true;
    const resolve = modalResolve;
    modalResolve = null;
    if (resolve) resolve(result);
  }

  $('#ap-modal-ok').addEventListener('click', () => closeModal(true));
  $('#ap-modal-cancel').addEventListener('click', () => closeModal(false));
  modalEl.addEventListener('click', (event) => {
    if (event.target === modalEl) closeModal(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modalEl.hidden) closeModal(false);
  });

  /* ---------- Navigation interne ---------- */
  function nav(url, replace = false) {
    if (replace) history.replaceState(null, '', url);
    else history.pushState(null, '', url);
    route();
  }

  document.addEventListener('click', (event) => {
    const copyBtn = event.target.closest('[data-copy-text]');
    if (copyBtn) {
      KP.copy(copyBtn.dataset.copyText || '');
      return;
    }
    const a = event.target.closest('a[href]');
    if (!a || event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (a.target === '_blank') return;
    const href = a.getAttribute('href') || '';
    if (href === '/app' || href.startsWith('/app?') || href.startsWith('/app#')) {
      event.preventDefault();
      nav(href);
    }
  });

  window.addEventListener('popstate', route);

  function route() {
    const params = new URLSearchParams(location.search);
    const id = params.get('d');
    const view = params.get('view');
    $$('.ap-nav a[data-nav]').forEach((a) => a.classList.remove('on'));
    const mark = (key) => $$(`.ap-nav a[data-nav="${key}"]`).forEach((a) => a.classList.add('on'));

    if (id) {
      const d = state.dossiers.find((x) => x.id === id);
      if (!d) {
        KP.toast('Ce dossier n’existe pas ou plus.', true);
        nav('/app', true);
        return;
      }
      mark('list');
      renderDetail(d);
    } else if (view === 'new') {
      mark('new');
      renderNew();
    } else if (view === 'settings') {
      renderSettings();
    } else {
      mark('list');
      renderList();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ---------- Compte ---------- */
  async function logout(event) {
    const btn = event?.currentTarget;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Déconnexion…';
    }
    try {
      await KP.api('/api/auth/logout', { method: 'POST' });
    } catch {}
    location.href = '/';
  }

  function renderUserChip() {
    if (state.user) {
      const u = state.user;
      const initial = esc(String(u.name || u.email || '?').trim().charAt(0).toUpperCase() || '?');
      userEl.innerHTML = `<span class="ap-chip">
        <span class="ap-chip-ava" aria-hidden="true">${initial}</span>
        <span class="ap-chip-txt"><b>${esc(u.name || 'Mon compte')}</b><small>${esc(u.email || '')}</small></span>
        <button class="ap-chip-out" id="ap-chip-logout" type="button">Déconnexion</button>
      </span>`;
      $('#ap-chip-logout', userEl).addEventListener('click', logout);
    } else {
      userEl.innerHTML = `<a class="ap-chip-cta ap-chip-cta-alt" href="/login?next=/app">Se connecter</a><a class="ap-chip-cta" href="/signup?next=/app">Créer un compte</a>`;
    }
  }

  /* ---------- Liste ---------- */
  function subStrip(sub) {
    if (!sub) {
      return `<div class="ap-substrip">
        <div><b>Aucun abonnement actif</b><span>Débloque tes réponses et analyse autant de conversations que tu veux. Dès 5,99 € la semaine.</span></div>
        <a class="btn btn-sm" href="/quiz?restart=1">Débloquer →</a>
      </div>`;
    }
    const statusActive = sub.status === 'active';
    const access = hasAccess(sub);
    const bits = [];
    if (statusActive) bits.push(`Renouvellement le ${fmtDate(sub.renewsAt)}`);
    else if (access) bits.push(`Résilié · accès jusqu’au ${fmtDate(sub.renewsAt)}`);
    else bits.push('Abonnement terminé');
    if (isGuest()) bits.push('sur cet appareil uniquement');
    return `<div class="ap-substrip ${access ? '' : 'off'}">
      <div><b>Acolyte · ${planLabel(sub.plan)}${sub.vox ? ' + Vox' : ''} · ${fmtPrice(sub.amount)}</b><span>${esc(bits.join(' · '))}</span></div>
      <a class="btn-ghost" href="/app?view=settings">Gérer</a>
    </div>`;
  }

  function dossierCard(d) {
    const locked = !hasAccess(subOf());
    const tone = MOOD_TONE[d.mood?.key] || '';
    const problem = PROBLEMS[d.problem]?.short || 'Analyse';
    return `<a class="ap-dcard" href="/app?d=${encodeURIComponent(d.id)}">
      <div class="ap-dcard-top">
        <img src="${KP.avatarFor(d.herName)}" alt="" width="52" height="52">
        <div class="ap-dcard-id"><b>${esc(d.herName || 'Elle')}</b><small>${esc(d.app || '')} · ${esc(problem)}</small></div>
        <span class="ap-score">${Number(d.interest) || 0}<small>%</small></span>
      </div>
      <div class="ap-dcard-mood">
        <span class="ap-mood ${tone}">● ${esc(d.mood?.label || 'À décoder')}</span>
        <small>${esc(KP.timeAgo(d.createdAt))}</small>
      </div>
      <p class="ap-dcard-reply ${locked ? 'is-locked' : ''}">${locked ? '🔒 Réponse verrouillée — débloque pour voir quoi lui écrire.' : `« ${esc(d.reply || '')} »`}</p>
      <span class="ap-dcard-more">Ouvrir le dossier →</span>
    </a>`;
  }

  function emptyState() {
    return `<div class="ap-empty">
      <div class="ap-empty-ico" aria-hidden="true">◎</div>
      <h3>Aucun dossier pour l’instant.</h3>
      <p>Colle une conversation ou dépose une capture : Acolyte te dit ce qu’elle pense et t’écrit quoi répondre.</p>
      <a class="btn" href="/quiz?restart=1">Analyser une conv →</a>
      <button class="btn-ghost" type="button" data-demo>Voir un dossier d’exemple</button>
    </div>`;
  }

  function renderList() {
    const name = state.user?.name || '';
    const list = state.dossiers;
    viewEl.innerHTML = `
      <div class="ap-head">
        <div>
          <p class="ap-kicker">${isGuest() ? 'Espace invité' : 'Ton espace'}</p>
          <h1>${name ? `Salut ${esc(name)}.` : 'Salut.'}<em>${list.length ? 'Voici où tu en es avec elle.' : 'On s’occupe de ta prochaine conv ?'}</em></h1>
        </div>
        <a class="btn" href="/app?view=new">+ Nouvelle analyse</a>
      </div>
      ${isGuest() ? `<div class="ap-banner"><div><b>Tu n’es pas connecté.</b><span>Tes dossiers sont enregistrés sur cet appareil. Crée un compte pour les retrouver partout.</span></div><a class="btn-ghost" href="/signup?next=/app">Créer un compte</a></div>` : ''}
      ${subStrip(subOf())}
      <section class="ap-list-sec">
        <div class="ap-list-head">
          <h2>Tes dossiers <span>${list.length}</span></h2>
          <a class="ap-link" href="/app?view=settings">${isGuest() ? 'Abonnement & données' : 'Réglages'} →</a>
        </div>
        ${list.length ? `<div class="ap-grid">${list.map(dossierCard).join('')}</div>` : emptyState()}
      </section>`;
    const demoBtn = $('[data-demo]', viewEl);
    if (demoBtn) demoBtn.addEventListener('click', () => createDemo(demoBtn));
  }

  async function createDemo(btn) {
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Analyse en cours…';
    try {
      const res = await KP.api('/api/analyze', {
        method: 'POST',
        body: {
          userName: state.user?.name || '',
          herName: 'Emma',
          app: 'Snapchat',
          lastSeen: 'today',
          problem: 'relancer',
          goal: 'date',
          raw: KP.exampleConv('Emma'),
        },
      });
      addDossier(res.dossier);
      KP.toast('Dossier d’exemple créé.');
      nav(`/app?d=${encodeURIComponent(res.dossier.id)}`);
    } catch (err) {
      KP.toast(err.message || 'Impossible de créer l’exemple.', true);
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  /* ---------- Détail ---------- */
  function renderDetail(d) {
    const unlocked = hasAccess(subOf());
    const tone = MOOD_TONE[d.mood?.key] || '';
    const signals = Array.isArray(d.signals) ? d.signals : [];
    const alts = (Array.isArray(d.alternates) ? d.alternates : []).filter((a) => a && a !== d.reply);
    const plan = Array.isArray(d.plan) ? d.plan : [];
    const profile = d.profile || {};
    const msgs = Array.isArray(d.messages) ? d.messages : [];
    const problem = PROBLEMS[d.problem]?.short || 'Analyse';
    const goal = GOALS[d.goal] || 'Ton objectif';

    viewEl.innerHTML = `
      <div class="ap-detail">
        <a class="ap-back" href="/app">← Tous mes dossiers</a>
        <section class="ap-hero">
          <div class="ap-hero-id">
            <img src="${KP.avatarFor(d.herName)}" alt="" width="76" height="76">
            <div>
              <p class="ap-kicker">Dossier · ${esc(d.app || '')} · ${esc(KP.timeAgo(d.createdAt))}</p>
              <h1>${esc(d.herName || 'Elle')}</h1>
              <div class="ap-tags">
                <span class="badge">${esc(problem)}</span>
                <span class="badge badge-goal">${esc(goal)}</span>
              </div>
            </div>
          </div>
          <div class="ap-ring" style="--p:${Number(d.interest) || 0}" role="img" aria-label="Intérêt estimé : ${Number(d.interest) || 0} %">
            <div class="ap-ring-in"><b>${Number(d.interest) || 0}<span>%</span></b><small>Intérêt</small></div>
          </div>
          <div class="ap-hero-mood">
            <span class="ap-mood ${tone}">● ${esc(d.mood?.label || 'À décoder')}</span>
            <p>${esc(d.mood?.text || '')}</p>
          </div>
        </section>

        <div class="ap-cols">
          <div class="ap-col-main">
            <section class="ap-card ap-reply ${unlocked ? '' : 'is-locked'}">
              <div class="ap-card-head">
                <span class="ap-kicker">Ta réponse</span>
                <span class="ap-conf">${Number(d.confidence) || 70} % de confiance</span>
              </div>
              ${
                unlocked
                  ? `<p class="ap-reply-text">${esc(d.reply || '')}</p>
                     ${d.styleNote ? `<p class="ap-style">${esc(d.styleNote)}</p>` : ''}
                     <div class="ap-reply-actions">
                       <button class="btn btn-sm" type="button" id="ap-copy">Copier la réponse</button>
                       <button class="btn-ghost" type="button" id="ap-again">Autre réponse ↻</button>
                     </div>`
                  : `<div class="ap-locked-text" aria-hidden="true">${esc(d.reply || '')}</div>
                     <div class="ap-locked-cover">
                       <span class="ap-lock-ico" aria-hidden="true">🔒</span>
                       <b>Ta réponse est prête.</b>
                       <p>Débloque-la pour la copier, voir deux autres versions et le plan à suivre.</p>
                       <a class="btn btn-sm" href="/quiz?restart=1">Débloquer mes réponses →</a>
                       <small>À partir de 5,99 € / semaine · résiliable en 1 clic</small>
                     </div>`
              }
            </section>

            ${
              unlocked
                ? `${alts.length ? `<section class="ap-card">
                    <h2>Deux autres façons de le dire</h2>
                    <ul class="ap-alts">
                      ${alts.map((a) => `<li><p>${esc(a)}</p><button type="button" class="ap-mini" data-copy-text="${esc(a)}">Copier</button></li>`).join('')}
                    </ul>
                  </section>` : ''}
                  ${d.why ? `<section class="ap-card"><h2>Pourquoi ça marche</h2><p class="ap-why">${esc(d.why)}</p></section>` : ''}
                  ${plan.length ? `<section class="ap-card">
                    <h2>Ton plan</h2>
                    <ol class="ap-plan">
                      ${plan.map((p) => `<li><span>${esc(p.when || 'Étape')}</span><p>${esc(p.text || '')}</p></li>`).join('')}
                    </ol>
                  </section>` : ''}`
                : ''
            }

            <section class="ap-card ap-rewrite">
              <h2>Un brouillon ? <em>Acolyte le corrige.</em></h2>
              <p>Colle ce que tu as écrit. On enlève les excuses et on rend ça léger, sans changer ton style.</p>
              <label class="sr-only" for="ap-draft">Ton brouillon</label>
              <textarea id="ap-draft" maxlength="600" placeholder="Genre : désolé j’avais pas vu ton message, tu m’en veux pas ?"></textarea>
              <div class="ap-rewrite-actions"><button class="btn-ghost" type="button" id="ap-fix">Corriger mon message</button></div>
              <div class="ap-rewrite-out" id="ap-fix-out" hidden></div>
            </section>
          </div>

          <aside class="ap-col-side">
            ${signals.length ? `<section class="ap-card">
              <h2>Les signaux qu’elle envoie</h2>
              <ul class="ap-signals">
                ${signals.map((s) => `<li class="${s.ok ? 'ok' : 'warn'}"><i>${s.ok ? '✓' : '!'}</i><span>${esc(s.text || '')}</span></li>`).join('')}
              </ul>
            </section>` : ''}
            ${profile.name ? `<section class="ap-card ap-profile">
              <h2>Ton profil de séducteur</h2>
              <b>${esc(profile.name)}</b>
              <p>${esc(profile.tag || '')}</p>
            </section>` : ''}
            ${msgs.length ? `<section class="ap-card">
              <h2>La conversation</h2>
              <div class="ap-conv">
                ${msgs.map((m) => `<div class="ap-msg ${m.me ? 'me' : 'her'}">${esc(m.text || '')}</div>`).join('')}
              </div>
            </section>` : ''}
            <button class="ap-del" type="button" id="ap-del">Supprimer ce dossier</button>
          </aside>
        </div>
      </div>`;

    const copyBtn = $('#ap-copy', viewEl);
    if (copyBtn) copyBtn.addEventListener('click', () => KP.copy(d.reply || ''));
    const againBtn = $('#ap-again', viewEl);
    if (againBtn) againBtn.addEventListener('click', () => regenerate(againBtn, d));
    const fixBtn = $('#ap-fix', viewEl);
    if (fixBtn) fixBtn.addEventListener('click', () => fixDraft(fixBtn));
    const delBtn = $('#ap-del', viewEl);
    if (delBtn) delBtn.addEventListener('click', () => deleteDossier(d));
  }

  async function regenerate(btn, d) {
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Acolyte réfléchit…';
    try {
      let updated;
      if (state.user) {
        const res = await KP.api(`/api/dossiers/${encodeURIComponent(d.id)}/reply`, {
          method: 'POST',
          body: { mode: 'alternate' },
        });
        updated = res.dossier;
      } else {
        const res = await KP.api('/api/reply', {
          method: 'POST',
          body: {
            herName: d.herName,
            app: d.app,
            problem: d.problem,
            goal: d.goal,
            lastSeen: d.lastSeen,
            messages: d.messages,
            reply: d.reply,
            alternates: d.alternates,
          },
        });
        updated = {
          ...d,
          reply: res.reply || d.reply,
          alternates: res.alternates || d.alternates,
          why: res.why || d.why,
          styleNote: res.styleNote || d.styleNote,
          updatedAt: new Date().toISOString(),
        };
      }
      if (!updated || !updated.reply) throw new Error('Aucune nouvelle réponse trouvée.');
      replaceDossier(updated);
      renderDetail(updated);
      KP.toast('Nouvelle réponse prête.');
    } catch (err) {
      KP.toast(err.message || 'Impossible de régénérer la réponse.', true);
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  async function fixDraft(btn) {
    const field = $('#ap-draft', viewEl);
    const out = $('#ap-fix-out', viewEl);
    const draft = String(field?.value || '').trim();
    if (draft.length < 4) {
      KP.toast('Écris d’abord ton message.', true);
      field?.focus();
      return;
    }
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'On relit…';
    try {
      const res = await KP.api('/api/rewrite', { method: 'POST', body: { draft } });
      if (!out) return;
      const reply = res.reply || '';
      out.innerHTML = `<p class="ap-kicker">Version corrigée</p>
        <p>${esc(reply)}</p>
        <div class="ap-reply-actions"><button class="btn btn-sm" type="button" data-copy-text="${esc(reply)}">Copier</button></div>
        ${res.changed ? '' : '<small>Ton message était déjà bien, on n’a presque rien touché.</small>'}`;
      out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      KP.toast(err.message || 'Réécriture impossible.', true);
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  async function deleteDossier(d) {
    const ok = await confirmModal({
      title: 'Supprimer ce dossier ?',
      text: `La conversation avec ${d.herName || 'elle'} et sa réponse seront effacées définitivement.`,
      confirmLabel: 'Supprimer',
    });
    if (!ok) return;
    try {
      if (state.user) {
        await KP.api(`/api/dossiers/${encodeURIComponent(d.id)}`, { method: 'DELETE' });
      }
      state.dossiers = state.dossiers.filter((x) => x.id !== d.id);
      persistGuest();
      KP.toast('Dossier supprimé.');
      nav('/app');
    } catch (err) {
      KP.toast(err.message || 'Suppression impossible.', true);
    }
  }

  /* ---------- Nouvelle analyse ---------- */
  function renderNew() {
    viewEl.innerHTML = `
      <a class="ap-back" href="/app">← Tous mes dossiers</a>
      <div class="ap-head">
        <div>
          <p class="ap-kicker">Nouvelle analyse</p>
          <h1>Une nouvelle conv ?<em>On s’en occupe.</em></h1>
        </div>
      </div>
      <div class="ap-card ap-form-card">
        <form id="ap-new-form" class="ap-form" novalidate>
          <div class="ap-form-row">
            <label class="field">Son prénom
              <input type="text" name="herName" maxlength="24" placeholder="Elle" autocomplete="off" autocapitalize="words">
            </label>
            <label class="field">L’appli
              <select name="app">${APPS.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}</select>
            </label>
          </div>
          <div class="ap-form-row">
            <label class="field">Le vrai souci
              <select name="problem">${Object.entries(PROBLEMS).map(([k, v]) => `<option value="${k}">${esc(v.full)}</option>`).join('')}</select>
            </label>
            <label class="field">Ton objectif
              <select name="goal">${Object.entries(GOALS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>
            </label>
          </div>
          <label class="field">Dernier signe
            <select name="lastSeen">${LAST_SEEN.map((o) => `<option value="${o.key}">${esc(o.label)}</option>`).join('')}</select>
          </label>
          <label class="field">La conversation
            <textarea name="raw" id="ap-raw" rows="8" placeholder="Elle: t’étais où hier ?&#10;Moi: je survivais à ma semaine 😅&#10;Elle: ptdr t’es un menteur" required></textarea>
          </label>
          <p class="ap-form-hint">Une ligne par message, avec « Moi: » ou « Elle: » devant. Sans préfixe, on alterne Elle / Moi automatiquement. Pour déposer des captures d’écran, passe par le <a href="/quiz?restart=1">tunnel complet</a>.</p>
          <div class="ap-form-actions">
            <button class="btn" type="submit">Analyser cette conv →</button>
            <button class="btn-ghost" type="button" id="ap-example">Remplir un exemple</button>
          </div>
        </form>
      </div>`;

    const form = $('#ap-new-form', viewEl);
    const submitBtn = form.querySelector('button[type="submit"]');
    const exampleBtn = $('#ap-example', viewEl);

    exampleBtn.addEventListener('click', () => {
      form.elements.herName.value = 'Emma';
      form.elements.app.value = 'Snapchat';
      form.elements.problem.value = 'relancer';
      form.elements.goal.value = 'date';
      form.elements.lastSeen.value = 'today';
      form.elements.raw.value = KP.exampleConv('Emma');
      KP.toast('Exemple rempli. Tu peux le modifier ou lancer l’analyse.');
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const raw = String(data.get('raw') || '').trim();
      if (raw.length < 4) {
        KP.toast('Colle au moins deux messages pour analyser la conversation.', true);
        form.elements.raw.focus();
        return;
      }
      const old = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Analyse en cours…';
      try {
        const res = await KP.api('/api/analyze', {
          method: 'POST',
          body: {
            userName: state.user?.name || '',
            herName: String(data.get('herName') || '').trim() || 'Elle',
            app: data.get('app'),
            problem: data.get('problem'),
            goal: data.get('goal'),
            lastSeen: data.get('lastSeen'),
            raw,
          },
        });
        addDossier(res.dossier);
        KP.toast('Analyse terminée. Ton dossier est prêt.');
        nav(`/app?d=${encodeURIComponent(res.dossier.id)}`);
      } catch (err) {
        KP.toast(err.message || 'Analyse impossible. Réessaie dans un instant.', true);
        submitBtn.disabled = false;
        submitBtn.textContent = old;
      }
    });
  }

  /* ---------- Réglages ---------- */
  function renderSettings() {
    const user = state.user;
    const sub = subOf();
    const statusActive = Boolean(sub && sub.status === 'active');
    const access = hasAccess(sub);

    let accountHtml;
    if (user) {
      const initial = esc(String(user.name || user.email || '?').trim().charAt(0).toUpperCase() || '?');
      accountHtml = `<div class="ap-account">
        <span class="ap-chip-ava big" aria-hidden="true">${initial}</span>
        <div>
          <b>${esc(user.name || 'Mon compte')}</b>
          <span>${esc(user.email || '')}</span>
          <small>Membre depuis le ${esc(fmtDate(user.createdAt))}</small>
        </div>
        <button class="btn-ghost" id="ap-logout" type="button">Se déconnecter</button>
      </div>`;
    } else {
      accountHtml = `<div class="ap-account">
        <span class="ap-chip-ava big" aria-hidden="true">?</span>
        <div>
          <b>Mode invité</b>
          <span>Tes dossiers sont enregistrés sur cet appareil uniquement.</span>
          <small>Crée un compte pour les retrouver sur tous tes appareils.</small>
        </div>
        <div class="ap-account-cta">
          <a class="btn btn-sm" href="/signup?next=/app">Créer un compte</a>
          <a class="btn-ghost" href="/login?next=/app">Se connecter</a>
        </div>
      </div>`;
    }

    let subHtml;
    if (!sub) {
      subHtml = `<p>Aucun abonnement actif. Débloque tes réponses à partir de 5,99 € la semaine, sans engagement.</p>
        <a class="btn btn-sm" href="/quiz?restart=1">Voir les offres →</a>`;
    } else {
      subHtml = `<div class="ap-sub-box">
        <div>
          <span class="ap-kicker">Formule</span>
          <b>Acolyte · ${planLabel(sub.plan)}${sub.vox ? ' + Vox' : ''}</b>
          <p>${fmtPrice(sub.amount)} · ${statusActive ? `renouvellement automatique le ${esc(fmtDate(sub.renewsAt))}` : 'abonnement résilié'}</p>
          ${!statusActive && access ? `<p class="ap-warn">Tu gardes l’accès jusqu’au ${esc(fmtDate(sub.renewsAt))}.</p>` : ''}
          ${!access ? '<p class="ap-warn">Ton abonnement est terminé.</p>' : ''}
          ${isGuest() ? '<p class="ap-faint">Abonnement enregistré sur cet appareil uniquement (mode invité).</p>' : ''}
        </div>
        ${statusActive ? '<button class="btn-ghost" id="ap-cancel" type="button">Résilier en 1 clic</button>' : '<a class="btn btn-sm" href="/quiz?restart=1">Reprendre un abonnement →</a>'}
      </div>`;
    }

    viewEl.innerHTML = `
      <a class="ap-back" href="/app">← Tous mes dossiers</a>
      <div class="ap-head">
        <div>
          <p class="ap-kicker">Réglages</p>
          <h1>Ton compte, <em>tes règles.</em></h1>
        </div>
      </div>
      <div class="ap-set">
        <section class="ap-card">
          <h2>Compte</h2>
          ${accountHtml}
        </section>
        <section class="ap-card">
          <h2>Abonnement</h2>
          ${subHtml}
        </section>
        <section class="ap-card">
          <h2>Données</h2>
          <div class="ap-danger">
            <div>
              <b>Supprimer toutes mes données</b>
              <p>${isGuest() ? 'Tes dossiers, ta conversation et ton abonnement enregistrés sur cet appareil seront effacés immédiatement.' : 'Ton compte, tes dossiers, tes conversations et ton abonnement seront effacés immédiatement et définitivement.'}</p>
            </div>
            <button class="btn btn-sm btn-danger" id="ap-wipe" type="button">Tout supprimer</button>
          </div>
        </section>
        <section class="ap-card">
          <h2>Besoin d’aide ?</h2>
          <div class="ap-links">
            <a class="btn-ghost" href="/guides">Guides & outils</a>
            <a class="btn-ghost" href="/aide">Aide & contact</a>
            <a class="btn-ghost" href="/legal/confidentialite">Confidentialité</a>
          </div>
        </section>
      </div>`;

    const logoutBtn = $('#ap-logout', viewEl);
    if (logoutBtn) logoutBtn.addEventListener('click', logout);

    const cancelBtn = $('#ap-cancel', viewEl);
    if (cancelBtn) cancelBtn.addEventListener('click', () => cancelSubscription(cancelBtn));

    const wipeBtn = $('#ap-wipe', viewEl);
    if (wipeBtn) wipeBtn.addEventListener('click', () => wipeAll(wipeBtn));
  }

  async function cancelSubscription(btn) {
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Résiliation…';
    try {
      if (state.user) {
        const res = await KP.api('/api/subscription/cancel', { method: 'POST' });
        state.user.subscription = res.subscription;
      } else {
        const current = KP.store.get(SUB_KEY, null);
        if (current) KP.store.set(SUB_KEY, { ...current, status: 'canceled', canceledAt: new Date().toISOString() });
      }
      renderSettings();
      KP.toast('Abonnement résilié. Tu gardes l’accès jusqu’à la fin de la période.');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = old;
      KP.toast(err.message || 'Résiliation impossible. Réessaie.', true);
    }
  }

  async function wipeAll(btn) {
    const ok = await confirmModal({
      title: 'Tout supprimer ?',
      text: isGuest()
        ? 'Tes dossiers, ta conversation et ton abonnement enregistrés sur cet appareil seront effacés immédiatement.'
        : 'Ton compte, tes dossiers, tes conversations et ton abonnement seront effacés immédiatement et définitivement.',
      confirmLabel: 'Tout supprimer',
    });
    if (!ok) return;
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Suppression…';
    try {
      if (state.user) await KP.api('/api/me', { method: 'DELETE' });
      clearLocal();
      KP.toast('Tout a été supprimé.');
      setTimeout(() => location.replace('/'), 600);
    } catch (err) {
      KP.toast(err.message || 'Suppression impossible.', true);
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  /* ---------- Synchronisation invité → compte ---------- */
  async function syncGuestToServer() {
    try {
      const dossiers = KP.store.get(DOSSIERS_KEY, []);
      if (Array.isArray(dossiers) && dossiers.length) {
        await KP.api('/api/dossiers/import', { method: 'POST', body: { dossiers } });
        KP.store.remove(DOSSIERS_KEY);
      }
    } catch {}
    try {
      const localSub = KP.store.get(SUB_KEY, null);
      if (localSub && !state.user.subscription) {
        await KP.api('/api/subscribe', {
          method: 'POST',
          body: { plan: localSub.plan === 'month' ? 'month' : 'week', vox: Boolean(localSub.vox) },
        });
        if (localSub.status === 'canceled') await KP.api('/api/subscription/cancel', { method: 'POST' });
      }
      if (localSub) KP.store.remove(SUB_KEY);
    } catch {}
  }

  /* ---------- Démarrage ---------- */
  async function boot() {
    try {
      const me = await KP.api('/api/auth/me');
      state.user = me?.authenticated ? me.user : null;
    } catch {
      state.user = null;
    }

    if (state.user) {
      await syncGuestToServer();
      try {
        const [me, list] = await Promise.all([KP.api('/api/auth/me'), KP.api('/api/dossiers')]);
        if (me?.user) state.user = me.user;
        state.dossiers = Array.isArray(list?.dossiers) ? list.dossiers : [];
      } catch (err) {
        state.dossiers = [];
        KP.toast(err.message || 'Impossible de charger tes dossiers.', true);
      }
    } else {
      const local = KP.store.get(DOSSIERS_KEY, []);
      state.dossiers = Array.isArray(local) ? local.filter((d) => d && d.id) : [];
    }

    renderUserChip();
    loadingEl.hidden = true;
    viewEl.hidden = false;
    route();
    KP.initSW();
  }

  boot();
})();
