(function () {
  const { $, $$, escapeHtml: esc } = window.KP;

  const STORAGE_KEY = 'kp.quiz.v1';
  const DOSSIERS_KEY = 'kp.dossiers.v1';
  const SUB_KEY = 'kp.subscription.v1';
  const STEP_COUNT = 12;

  const stepEl = $('#kp-step');
  const actionsEl = $('#kp-actions');
  const backBtn = $('#kp-back');
  const progressBar = $('#kp-progress-bar');
  const loginLink = $('#kp-login');

  let shots = [];
  let importTab = 'paste';
  let authUser = null;
  let mounted = false;

  const freshState = () => ({
    userName: '',
    herName: '',
    app: '',
    lastSeen: '',
    problem: '',
    goal: '',
    test: { a: '', b: '' },
    testStage: 0,
    raw: '',
    messages: [],
    dossier: null,
    plan: 'week',
    vox: false,
    subscription: null,
    step: 0,
    completed: false,
  });

  let state = loadState();

  function loadState() {
    const saved = KP.store.get(STORAGE_KEY, null);
    const base = freshState();
    if (!saved || typeof saved !== 'object') return base;
    const merged = { ...base, ...saved, test: { ...base.test, ...(saved.test || {}) } };
    if (merged.step >= 9 && !merged.dossier) merged.step = 8;
    if (merged.step === 8 && !merged.dossier && !merged.messages?.length && !merged.raw) merged.step = 7;
    if (merged.step === 11 && (!merged.dossier || !merged.subscription)) merged.step = 10;
    return merged;
  }

  function save() {
    KP.store.set(STORAGE_KEY, { ...state, raw: String(state.raw || '').slice(0, 6000) });
  }

  function wait(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function goto(step) {
    state.step = Math.max(0, Math.min(STEP_COUNT - 1, step));
    save();
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function restart() {
    state = freshState();
    shots = [];
    importTab = 'paste';
    KP.store.remove(STORAGE_KEY);
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function guestSaveDossier(d) {
    const list = KP.store.get(DOSSIERS_KEY, []);
    const clean = { ...d };
    const idx = list.findIndex((x) => x.id === d.id);
    if (idx >= 0) list[idx] = clean;
    else list.unshift(clean);
    KP.store.set(DOSSIERS_KEY, list.slice(0, 30));
  }

  async function syncGuestToServer() {
    const list = KP.store.get(DOSSIERS_KEY, []);
    if (authUser && Array.isArray(list) && list.length) {
      try {
        await KP.api('/api/dossiers/import', { method: 'POST', body: { dossiers: list } });
        KP.store.remove(DOSSIERS_KEY);
        const sub = KP.store.get(SUB_KEY, null);
        if (sub && !authUser.subscription) {
          try {
            const res = await KP.api('/api/subscribe', {
              method: 'POST',
              body: { plan: sub.plan, vox: Boolean(sub.vox), amount: sub.amount },
            });
            authUser.subscription = res.subscription;
          } catch {}
        }
      } catch {}
    }
    const localSub = KP.store.get(SUB_KEY, null);
    if (authUser && localSub && !authUser.subscription) {
      try {
        const res = await KP.api('/api/subscribe', {
          method: 'POST',
          body: { plan: localSub.plan, vox: Boolean(localSub.vox), amount: localSub.amount },
        });
        authUser.subscription = res.subscription;
      } catch {}
    }
    if (authUser) KP.store.remove(SUB_KEY);
  }

  function updateTop() {
    progressBar.style.width = `${Math.round(((state.step + 1) / STEP_COUNT) * 100)}%`;
    if (authUser) {
      loginLink.textContent = 'Mon espace';
      loginLink.href = '/app';
    } else {
      loginLink.textContent = 'Se connecter';
      loginLink.href = '/login';
    }
    backBtn.hidden = state.step === 0 || state.step === 11;
  }

  function setStep({ html, actions = '', bind }) {
    stepEl.innerHTML = html;
    actionsEl.innerHTML = actions ? `<div class="kp-actions-in">${actions}</div>` : '';
    if (bind) bind(stepEl, actionsEl);
  }

  function render() {
    updateTop();
    const renderer = STEPS[state.step] || STEPS[0];
    stepEl.style.animation = 'none';
    void stepEl.offsetWidth;
    stepEl.style.animation = '';
    renderer();
  }

  /* ---------- Step 0 : prénom ---------- */
  function renderName() {
    setStep({
      html: `
        <p class="kp-kicker">Étape 1 · On fait connaissance</p>
        <h1 class="kp-title">C’est quoi, <em>ton prénom</em> ?</h1>
        <p class="kp-copy">Acolyte s’en sert pour te parler comme un pote, pas comme un formulaire.</p>
        <input class="kp-input" id="kp-name" type="text" placeholder="Ton prénom" value="${esc(state.userName)}" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="next">
        <p class="kp-hint">Pas de compte requis pour commencer. Juste toi, elle, et un plan.</p>`,
      actions: `<button class="kp-cta" id="kp-next" ${state.userName.trim().length >= 2 ? '' : 'disabled'}>Continuer →</button>`,
      bind: (root, act) => {
        const input = $('#kp-name', root);
        const btn = $('#kp-next', act);
        const sync = () => {
          btn.disabled = input.value.trim().length < 2;
        };
        const next = () => {
          if (input.value.trim().length < 2) return;
          state.userName = input.value.trim().slice(0, 24);
          save();
          goto(1);
        };
        input.addEventListener('input', sync);
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') next();
        });
        btn.addEventListener('click', next);
        setTimeout(() => input.focus(), 240);
      },
    });
  }

  /* ---------- Step 1 : son prénom ---------- */
  function renderHerName() {
    setStep({
      html: `
        <p class="kp-kicker">Étape 2 · Et elle ?</p>
        <h1 class="kp-title">Elle s’appelle <em>comment</em> ?</h1>
        <p class="kp-copy">On personnalise l’analyse et les réponses avec son prénom.</p>
        <input class="kp-input" id="kp-her" type="text" placeholder="Son prénom" value="${esc(state.herName)}" maxlength="24" autocomplete="off" autocapitalize="words" enterkeyhint="next">
        <p class="kp-hint">Même si c’est juste « la meuf du Snap » dans ton téléphone 👀</p>`,
      actions: `
        <button class="kp-cta" id="kp-next" ${state.herName.trim().length >= 1 ? '' : 'disabled'}>Continuer →</button>
        <button class="kp-link-btn" id="kp-skip" type="button">Je l’appelle juste « elle »</button>`,
      bind: (root, act) => {
        const input = $('#kp-her', root);
        const btn = $('#kp-next', act);
        const skip = $('#kp-skip', act);
        const sync = () => {
          btn.disabled = input.value.trim().length < 1;
        };
        const next = () => {
          if (input.value.trim().length < 1) return;
          state.herName = input.value.trim().slice(0, 24);
          save();
          goto(2);
        };
        input.addEventListener('input', sync);
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') next();
        });
        btn.addEventListener('click', next);
        skip.addEventListener('click', () => {
          state.herName = 'Elle';
          save();
          goto(2);
        });
        setTimeout(() => input.focus(), 240);
      },
    });
  }

  /* ---------- Step 2 : appli ---------- */
  const APP_ICONS = {
    Snapchat: `<svg viewBox="0 0 34 34"><rect width="34" height="34" rx="9" fill="#FFFC00"/><path d="M17 6.5c-4.4 0-6.6 2.8-6.6 6.5v2.4c0 .9-.6 1.4-1.3 1.8-.6.3-.7 1 0 1.3.8.4 1.8.5 2.1 1.2.2.7-.3 1.7.6 2.1.8.4 1.9 0 2.6.6.6.4 1 1.4 2.6 1.4s2-1 2.6-1.4c.7-.6 1.8-.2 2.6-.6.9-.4.4-1.4.6-2.1.3-.7 1.3-.8 2.1-1.2.7-.3.6-1 0-1.3-.7-.4-1.3-.9-1.3-1.8v-2.4c0-3.7-2.2-6.5-6.6-6.5z" fill="#000"/></svg>`,
    Instagram: `<svg viewBox="0 0 34 34"><defs><radialGradient id="ig" cx=".3" cy="1.1" r="1.3"><stop offset="0" stop-color="#ffd776"/><stop offset=".45" stop-color="#f56040"/><stop offset=".75" stop-color="#c13584"/><stop offset="1" stop-color="#4f5bd5"/></radialGradient></defs><rect width="34" height="34" rx="9" fill="url(#ig)"/><rect x="8" y="8" width="18" height="18" rx="6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17" cy="17" r="4.2" fill="none" stroke="#fff" stroke-width="2"/><circle cx="22.6" cy="11.4" r="1.3" fill="#fff"/></svg>`,
    TikTok: `<svg viewBox="0 0 34 34"><rect width="34" height="34" rx="9" fill="#0a0a0b"/><path d="M21 7c.4 2.6 1.9 4.2 4.5 4.5v3.2c-1.8 0-3.3-.5-4.6-1.5v6.3c0 4.2-2.7 6.6-6.1 6.6-3.1 0-5.3-2.1-5.3-4.9 0-3 2.4-5.1 5.8-4.7v3.2c-1.5-.3-2.6.5-2.6 1.6 0 1 .8 1.7 1.9 1.7 1.5 0 2.4-1 2.4-2.9V7h4z" fill="#fff"/><path d="M19.5 9c.4 2.6 1.9 4.2 4.5 4.5" stroke="#25f4ee" stroke-width="1.6" fill="none" opacity=".85"/></svg>`,
    WhatsApp: `<svg viewBox="0 0 34 34"><rect width="34" height="34" rx="9" fill="#1faa59"/><path d="M17 7.5c-5.2 0-9.4 4-9.4 9 0 1.7.5 3.3 1.4 4.7L7.5 26l5-1.4c1.4.8 3 1.2 4.5 1.2 5.2 0 9.4-4 9.4-9s-4.2-9.3-9.4-9.3z" fill="#fff"/><path d="M13.7 12.7c.3-.1.7 0 .9.4l1 2c.1.3.1.6-.1.8l-.7.8c.8 1.6 2 2.7 3.6 3.5l.8-.8c.2-.2.5-.3.8-.1l2 .9c.4.2.5.6.4 1-.4 1.2-1.5 1.8-2.7 1.6-3.4-.5-6.6-3.6-7.2-7-.2-1.2.4-2.4 1.2-3.1z" fill="#1faa59"/></svg>`,
    Tinder: `<svg viewBox="0 0 34 34"><defs><linearGradient id="td" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff7854"/><stop offset=".5" stop-color="#fd267d"/><stop offset="1" stop-color="#ff4f6d"/></linearGradient></defs><rect width="34" height="34" rx="9" fill="url(#td)"/><path d="M17.6 6.2c.6 3.7-2.9 5.8-2.6 9.5.2 2.2 1.7 3.6 3.4 3.6 2 0 3.4-1.7 3.2-4.2 2 1.8 3.1 4 2.9 6.3-.3 3.6-3.2 6.1-7 6.1-4 0-7-2.8-7-6.6 0-4.4 4-7.2 7.1-14.7z" fill="#fff"/></svg>`,
    Hinge: `<svg viewBox="0 0 34 34"><rect width="34" height="34" rx="9" fill="#f4f0ea"/><path d="M11 8h3.4v7h5.2V8H23v18h-3.4v-7.6h-5.2V26H11z" fill="#1b1b22"/></svg>`,
    Bumble: `<svg viewBox="0 0 34 34"><rect width="34" height="34" rx="9" fill="#ffc629"/><path d="M12 7h6.6c3.4 0 5.4 1.7 5.4 4.3 0 1.9-1 3.2-2.6 3.8 2 .5 3.2 2 3.2 4.1 0 3-2.3 4.8-6 4.8H12V7zm3.4 2.9v3.9h2.6c1.5 0 2.3-.7 2.3-2 0-1.2-.8-1.9-2.3-1.9h-2.6zm0 6.6v4.6h3c1.7 0 2.6-.8 2.6-2.3s-.9-2.3-2.6-2.3h-3z" fill="#1b1b22"/></svg>`,
    SMS: `<svg viewBox="0 0 34 34"><rect width="34" height="34" rx="9" fill="#1c8cff"/><path d="M8 10.5h18a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7.5L13 27v-3.5H8a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z" fill="#fff"/><circle cx="12" cy="17" r="1.5" fill="#1c8cff"/><circle cx="17" cy="17" r="1.5" fill="#1c8cff"/><circle cx="22" cy="17" r="1.5" fill="#1c8cff"/></svg>`,
  };
  const APPS = ['Snapchat', 'Instagram', 'TikTok', 'WhatsApp', 'Tinder', 'Hinge', 'Bumble', 'SMS'];

  function renderApp() {
    setStep({
      html: `
        <p class="kp-kicker">Étape 3 · Votre terrain de jeu</p>
        <h1 class="kp-title">Elle te parle <em>où</em> ?</h1>
        <p class="kp-copy">Peu importe l’app : une capture ou un copier-coller suffit. Acolyte s’adapte au ton de chaque plateforme.</p>
        <div class="kp-apps-grid" role="group" aria-label="Choisis l’application">
          ${APPS.map(
            (app) => `<button type="button" class="kp-app ${state.app === app ? 'sel' : ''}" data-app="${app}" aria-pressed="${state.app === app}">${APP_ICONS[app]}<span>${app}</span></button>`,
          ).join('')}
        </div>`,
      actions: `<button class="kp-cta" id="kp-next" ${state.app ? '' : 'disabled'}>Continuer →</button>`,
      bind: (root, act) => {
        const btn = $('#kp-next', act);
        $$('.kp-app', root).forEach((el) => {
          el.addEventListener('click', () => {
            state.app = el.dataset.app;
            $$('.kp-app', root).forEach((x) => {
              const on = x === el;
              x.classList.toggle('sel', on);
              x.setAttribute('aria-pressed', String(on));
            });
            btn.disabled = false;
            save();
          });
        });
        btn.addEventListener('click', () => {
          if (!state.app) return;
          goto(3);
        });
      },
    });
  }

  /* ---------- Step 3 : dernier signe ---------- */
  const LAST_SEEN = [
    { key: 'now', ico: '🔥', label: 'Elle vient de m’écrire', hint: 'La conv est encore chaude' },
    { key: 'today', ico: '👀', label: 'Vu aujourd’hui', hint: 'Ça peut encore se rattraper' },
    { key: 'yesterday', ico: '🕗', label: 'Vu hier', hint: 'Il faut doser la relance' },
    { key: '3days', ico: '🕳️', label: 'Plus de 3 jours', hint: 'Une seule carte à jouer' },
    { key: 'encore', ico: '💬', label: 'On se parle encore', hint: 'Elle répond, mais…' },
  ];

  function renderLastSeen() {
    setStep({
      html: `
        <p class="kp-kicker">Étape 4 · Le timing</p>
        <h1 class="kp-title">Elle t’a laissé <em>où</em> ?</h1>
        <p class="kp-copy">Sois honnête, ça change toute la stratégie. Un vu d’hier ne se relance pas comme un « elle vient de m’écrire ».</p>
        <div class="kp-choices" role="group" aria-label="Dernier signe">
          ${LAST_SEEN.map(
            (o) => `<button type="button" class="kp-choice ${state.lastSeen === o.key ? 'sel' : ''}" data-key="${o.key}" aria-pressed="${state.lastSeen === o.key}">
              <span class="ico">${o.ico}</span>
              <span class="kp-choice-copy"><b>${o.label}</b><small>${o.hint}</small></span>
              <span class="check">✓</span>
            </button>`,
          ).join('')}
        </div>`,
      actions: `<button class="kp-cta" id="kp-next" ${state.lastSeen ? '' : 'disabled'}>Continuer →</button>`,
      bind: (root, act) => {
        const btn = $('#kp-next', act);
        $$('.kp-choice', root).forEach((el) => {
          el.addEventListener('click', () => {
            state.lastSeen = el.dataset.key;
            $$('.kp-choice', root).forEach((x) => {
              const on = x === el;
              x.classList.toggle('sel', on);
              x.setAttribute('aria-pressed', String(on));
            });
            btn.disabled = false;
            save();
          });
        });
        btn.addEventListener('click', () => {
          if (!state.lastSeen) return;
          goto(4);
        });
      },
    });
  }

  /* ---------- Step 4 : problème ---------- */
  const PROBLEMS = [
    { key: 'relancer', ico: '↻', label: 'Je sais pas comment la relancer', examples: ['salut ça va ?', 'sans réponse'] },
    { key: 'trois-mots', ico: '…', label: 'Elle répond en trois mots', examples: ['haha', 'ok'] },
    { key: 'laisse-en-vu', ico: '👀', label: 'Elle m’a laissé en vu', examples: ['Tu fais quoi ?', 'Vu · 6 h'] },
    { key: 'chaude-froide', ico: '🌡️', label: 'Elle est chaude puis froide', examples: ['trop bien 😍', 'ok.'] },
    { key: 'pas-voir', ico: '📅', label: 'Pas moyen de la voir', examples: ['On se voit ?', 'on verra…'] },
  ];
  const PROBLEM_LABEL = Object.fromEntries(PROBLEMS.map((p) => [p.key, p.label]));

  function renderProblem() {
    setStep({
      html: `
        <p class="kp-kicker">Étape 5 · Le vrai souci</p>
        <h1 class="kp-title">C’est quoi le souci avec <em>${esc(state.herName || 'elle')}</em> ?</h1>
        <p class="kp-copy">Un tap. On te dit quoi lui envoyer — et surtout ce qu’il ne faut <b>plus</b> envoyer.</p>
        <div class="kp-choices" role="group" aria-label="Ton problème">
          ${PROBLEMS.map(
            (p) => `<button type="button" class="kp-choice kp-problem ${state.problem === p.key ? 'sel' : ''}" data-key="${p.key}" aria-pressed="${state.problem === p.key}">
              <span class="ico">${p.ico}</span>
              <span class="kp-choice-copy">
                <b>${p.label}</b>
                <span class="kp-problem-examples">${p.examples.map((ex) => `<small>${ex}</small>`).join('')}</span>
              </span>
              <span class="check">✓</span>
            </button>`,
          ).join('')}
        </div>`,
      actions: `<button class="kp-cta" id="kp-next" ${state.problem ? '' : 'disabled'}>Continuer →</button>`,
      bind: (root, act) => {
        const btn = $('#kp-next', act);
        $$('.kp-choice', root).forEach((el) => {
          el.addEventListener('click', () => {
            state.problem = el.dataset.key;
            $$('.kp-choice', root).forEach((x) => {
              const on = x === el;
              x.classList.toggle('sel', on);
              x.setAttribute('aria-pressed', String(on));
            });
            btn.disabled = false;
            save();
          });
        });
        btn.addEventListener('click', () => {
          if (!state.problem) return;
          goto(5);
        });
      },
    });
  }

  /* ---------- Step 5 : objectif ---------- */
  const GOALS = [
    { key: 'date', ico: '🍸', label: 'Un date cette semaine', hint: 'Le plan A. On cale un créneau précis.' },
    { key: 'repondre', ico: '💬', label: 'Qu’elle me réponde', hint: 'D’abord rallumer la conversation.' },
    { key: 'voir', ico: '☕', label: 'La voir une seule fois', hint: 'Un verre court, sans pression.' },
    { key: 'serieux', ico: '💍', label: 'Que ça devienne sérieux', hint: 'On élève le ton, sans être lourd.' },
  ];

  function renderGoal() {
    setStep({
      html: `
        <p class="kp-kicker">Étape 6 · Ton objectif</p>
        <h1 class="kp-title">Tu veux <em>quoi</em>, concrètement ?</h1>
        <p class="kp-copy">Un objectif clair = une réponse plus précise. Acolyte ne te sortira pas la même phrase pour un verre ou pour la demander en mariage.</p>
        <div class="kp-choices" role="group" aria-label="Ton objectif">
          ${GOALS.map(
            (g) => `<button type="button" class="kp-choice ${state.goal === g.key ? 'sel' : ''}" data-key="${g.key}" aria-pressed="${state.goal === g.key}">
              <span class="ico">${g.ico}</span>
              <span class="kp-choice-copy"><b>${g.label}</b><small>${g.hint}</small></span>
              <span class="check">✓</span>
            </button>`,
          ).join('')}
        </div>`,
      actions: `<button class="kp-cta" id="kp-next" ${state.goal ? '' : 'disabled'}>Continuer →</button>`,
      bind: (root, act) => {
        const btn = $('#kp-next', act);
        $$('.kp-choice', root).forEach((el) => {
          el.addEventListener('click', () => {
            state.goal = el.dataset.key;
            $$('.kp-choice', root).forEach((x) => {
              const on = x === el;
              x.classList.toggle('sel', on);
              x.setAttribute('aria-pressed', String(on));
            });
            btn.disabled = false;
            save();
          });
        });
        btn.addEventListener('click', () => {
          if (!state.goal) return;
          goto(6);
        });
      },
    });
  }

  /* ---------- Step 6 : test de réflexes ---------- */
  const SCENARIOS = [
    {
      key: 'a',
      herLine: 'tu dis ça à toutes les filles toi 🙄',
      opts: [
        { text: 'Non pas du tout, je suis sincère', q: 'bad', feedback: 'Tu te justifies. Elle teste, et toi tu passes en mode tribunal. −1 000 aura.' },
        { text: 'seulement celles qui ont ton sourire 😏', q: 'good', feedback: 'Tu joues, tu ne te défends pas. C’est exactement ce qu’elle attendait. +100 aura.' },
        { text: 'pourquoi tu dis ça ?', q: 'meh', feedback: 'Tu demandes des comptes. Elle se ferme et passera au suivant. +0 aura.' },
      ],
    },
    {
      key: 'b',
      herLine: 't’étais où hier ?',
      opts: [
        { text: 'désolé j’avais pas vu 😅', q: 'bad', feedback: 'Tu t’excuses d’exister. Elle perd l’envie d’autant plus. −1 000 aura.' },
        { text: 'tu surveilles mes soirées ? 😏', q: 'good', feedback: 'Tu retournes sa vanne avec le sourire. Elle en redemande. +100 aura.' },
        { text: 'chez moi, pourquoi ?', q: 'meh', feedback: 'Trop factuel, zéro tension. La conv retombe. +0 aura.' },
      ],
    },
  ];

  function auraPercent() {
    const vals = [state.test.a, state.test.b].filter(Boolean).map((q) => (q === 'good' ? 90 : q === 'bad' ? 10 : 50));
    if (!vals.length) return 50;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }

  function renderTest() {
    const stageIdx = state.testStage === 1 ? 1 : 0;
    const sc = SCENARIOS[stageIdx];
    const picked = state.test[sc.key];
    const pickedOpt = sc.opts.find((o) => o.q === picked);
    const goodCount = ['a', 'b'].filter((k) => state.test[k] === 'good').length;
    const totalPicked = ['a', 'b'].filter((k) => state.test[k]).length;

    let ctaHtml = `<button class="kp-cta" id="kp-next" disabled>Choisis ta réponse</button>`;
    if (picked) {
      ctaHtml =
        stageIdx === 0
          ? `<button class="kp-cta" id="kp-next">Scénario suivant →</button>`
          : `<button class="kp-cta" id="kp-next">Envoyer ma conv →</button>`;
    }

    setStep({
      html: `
        <p class="kp-kicker">Étape 7 · Réflexe ${stageIdx + 1}/2</p>
        <h1 class="kp-title">Teste tes <em>réflexes</em>.</h1>
        <p class="kp-copy">Elle t’écrit ça. Tu réponds quoi ? Réponds comme tu le ferais vraiment, sans filtre.</p>
        <div class="kp-scenario">
          <p class="kp-scenario-label"><img src="${KP.avatarFor(state.herName)}" alt="">${esc(state.herName || 'Elle')} t’écrit</p>
          <p class="kp-scenario-msg">${esc(sc.herLine)}</p>
          <div class="kp-test-opts">
            ${sc.opts
              .map((o) => {
                const isSel = picked === o.q;
                const mark = isSel ? (o.q === 'good' ? '✓' : o.q === 'bad' ? '✗' : '~') : '';
                return `<button type="button" class="kp-test-opt ${isSel ? `sel ${o.q}` : ''}" data-q="${o.q}" ${picked ? 'disabled' : ''}>
                  <span>${esc(o.text)}</span><span class="mark">${mark}</span>
                </button>`;
              })
              .join('')}
          </div>
          ${
            pickedOpt
              ? `<div class="kp-feedback ${pickedOpt.q}"><b>${pickedOpt.q === 'good' ? 'Bien joué' : pickedOpt.q === 'bad' ? 'Aïe' : 'Mouais'}</b>${esc(pickedOpt.feedback)}</div>
                 <div class="kp-aura">
                   <span>AURA</span>
                   <div class="kp-aura-bar"><i style="width:${auraPercent()}%"></i></div>
                   <b>${goodCount}/${totalPicked || 1} bons réflexes</b>
                 </div>`
              : ''
          }
        </div>`,
      actions: ctaHtml,
      bind: (root, act) => {
        $$('.kp-test-opt', root).forEach((el) => {
          el.addEventListener('click', () => {
            if (state.test[sc.key]) return;
            state.test[sc.key] = el.dataset.q;
            save();
            render();
          });
        });
        const btn = $('#kp-next', act);
        if (btn && picked) {
          btn.addEventListener('click', () => {
            if (stageIdx === 0) {
              state.testStage = 1;
              save();
              render();
            } else {
              goto(7);
            }
          });
        }
      },
    });
  }

  /* ---------- Step 7 : import ---------- */
  function compressImage(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
        reject(new Error('Choisis une image PNG, JPEG ou WebP.'));
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        reject(new Error('Cette image dépasse 12 Mo. Choisis une capture plus légère.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 1100;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#0b0b10';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          try {
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          } catch {
            resolve(reader.result);
          }
        };
        img.onerror = () => reject(new Error('Image illisible. Essaie-en une autre.'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
      reader.readAsDataURL(file);
    });
  }

  function renderImport() {
    const parsedNow = KP.parseMessages(state.raw);
    const canContinue = parsedNow.length >= 2 || shots.length > 0;

    const pastePane = `
      <div class="kp-pane" id="kp-pane-paste">
        <textarea class="kp-textarea" id="kp-raw" placeholder="Elle: t’étais où hier ?&#10;Moi: je survivais à ma semaine 😅&#10;Elle: ptdr t’es un menteur&#10;…" spellcheck="false">${esc(state.raw)}</textarea>
        <div class="kp-import-tools">
          <button type="button" class="kp-ghost" id="kp-example">Essayer avec un exemple</button>
          <span class="kp-parse-count ${parsedNow.length >= 2 ? 'ok' : ''}" id="kp-count">${parsedNow.length} message${parsedNow.length > 1 ? 's' : ''} détecté${parsedNow.length > 1 ? 's' : ''}</span>
        </div>
        <p class="kp-hint">Format : « Elle: » ou « Moi: » en début de ligne. Tu peux aussi coller sans noms, on alterne. Les 40 derniers messages suffisent.</p>
      </div>`;

    const shotsPane = `
      <div class="kp-pane" id="kp-pane-shots" hidden>
        <label class="kp-drop" id="kp-drop" for="kp-file">
          <span class="kp-drop-ico" aria-hidden="true">📸</span>
          <b>Ajoute tes captures</b>
          <span>Jusqu’à 5 · l’écran en entier, sans zoomer</span>
          <input id="kp-file" type="file" accept="image/png,image/jpeg,image/webp" multiple>
        </label>
        <div class="kp-shots" id="kp-shots"></div>
        <p class="kp-hint">${
          shots.length
            ? 'Les captures partent à l’analyse. Si l’OCR n’est pas disponible sur cette installation, colle aussi les messages dans l’onglet précédent.'
            : 'Prends l’écran en entier, sans zoomer. Les derniers messages doivent être visibles. Les captures restent privées et ne sont pas stockées.'
        }</p>
      </div>`;

    setStep({
      html: `
        <p class="kp-kicker">Étape 8 · Le plus important</p>
        <h1 class="kp-title">Envoie-moi <em>ta conv</em>.</h1>
        <p class="kp-copy">Capture l’écran, ou colle les messages. <b>Acolyte lit tout et ne juge pas</b> (enfin, un peu, mais pour ton bien).</p>
        <div class="kp-tabs" role="tablist" aria-label="Méthode d’import">
          <button type="button" role="tab" class="${importTab === 'paste' ? 'on' : ''}" data-tab="paste" aria-selected="${importTab === 'paste'}">Coller les messages</button>
          <button type="button" role="tab" class="${importTab === 'shots' ? 'on' : ''}" data-tab="shots" aria-selected="${importTab === 'shots'}">Captures d’écran${shots.length ? ` · ${shots.length}` : ''}</button>
        </div>
        ${importTab === 'paste' ? pastePane : shotsPane}
        <div class="kp-import-note"><span aria-hidden="true">🔒</span><span><b>Gardées 30 jours, jamais partagées.</b> Tu peux tout supprimer en 1 clic depuis ton espace.</span></div>`,
      actions: `
        <button class="kp-cta" id="kp-next" ${canContinue ? '' : 'disabled'}>Analyser ma conv →</button>
        <p class="kp-cta-sub">Analyse en 3 secondes · aucune inscription requise</p>`,
      bind: (root, act) => {
        const btn = $('#kp-next', act);
        const parsed = () => KP.parseMessages(state.raw);
        const refresh = () => {
          const n = parsed();
          const countEl = $('#kp-count', root);
          if (countEl) {
            countEl.textContent = `${n.length} message${n.length > 1 ? 's' : ''} détecté${n.length > 1 ? 's' : ''}`;
            countEl.classList.toggle('ok', n.length >= 2);
          }
          btn.disabled = !(n.length >= 2 || shots.length > 0);
        };

        $$('.kp-tabs button', root).forEach((tab) => {
          tab.addEventListener('click', () => {
            importTab = tab.dataset.tab;
            render();
          });
        });

        const textarea = $('#kp-raw', root);
        if (textarea) {
          textarea.addEventListener('input', () => {
            state.raw = textarea.value;
            save();
            refresh();
          });
          const example = $('#kp-example', root);
          if (example) {
            example.addEventListener('click', () => {
              textarea.value = KP.exampleConv(state.herName || 'Emma');
              state.raw = textarea.value;
              save();
              refresh();
              textarea.focus();
              KP.toast('Exemple chargé. Tu peux le modifier.');
            });
          }
        }

        const renderShots = () => {
          const grid = $('#kp-shots', root);
          if (!grid) return;
          grid.innerHTML = shots
            .map(
              (s) => `<div class="kp-shot"><img src="${s.url}" alt="Capture ${s.id}"><button type="button" data-id="${s.id}" aria-label="Supprimer la capture">✕</button></div>`,
            )
            .join('');
          $$('.kp-shot button', grid).forEach((b) => {
            b.addEventListener('click', () => {
              shots = shots.filter((s) => s.id !== b.dataset.id);
              renderShots();
              refresh();
              const tab = $('.kp-tabs button[data-tab="shots"]', root);
              if (tab) tab.textContent = `Captures d’écran${shots.length ? ` · ${shots.length}` : ''}`;
            });
          });
        };

        const handleFiles = async (fileList) => {
          const files = Array.from(fileList || []);
          if (!files.length) return;
          const room = 5 - shots.length;
          if (room <= 0) {
            KP.toast('Maximum 5 captures.', true);
            return;
          }
          if (files.length > room) KP.toast(`On garde les ${room} premières captures.`);
          for (const file of files.slice(0, room)) {
            try {
              const url = await compressImage(file);
              shots.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, url, name: file.name });
            } catch (err) {
              KP.toast(err.message, true);
            }
          }
          renderShots();
          refresh();
          const tab = $('.kp-tabs button[data-tab="shots"]', root);
          if (tab) tab.textContent = `Captures d’écran${shots.length ? ` · ${shots.length}` : ''}`;
        };

        const fileInput = $('#kp-file', root);
        if (fileInput) fileInput.addEventListener('change', () => handleFiles(fileInput.files));
        const drop = $('#kp-drop', root);
        if (drop) {
          drop.addEventListener('dragover', (e) => {
            e.preventDefault();
            drop.classList.add('over');
          });
          drop.addEventListener('dragleave', () => drop.classList.remove('over'));
          drop.addEventListener('drop', (e) => {
            e.preventDefault();
            drop.classList.remove('over');
            handleFiles(e.dataTransfer?.files);
          });
        }
        if (importTab === 'shots') renderShots();

        btn.addEventListener('click', () => {
          const msgs = parsed();
          if (msgs.length < 2 && shots.length === 0) {
            KP.toast('Colle au moins deux messages (ou ajoute une capture).', true);
            return;
          }
          state.messages = msgs;
          state.dossier = null;
          save();
          goto(8);
        });
      },
    });
  }

  /* ---------- Step 8 : analyse ---------- */
  function renderAnalyseLoading() {
    setStep({
      html: `
        <div class="kp-analyse">
          <p class="kp-kicker">Étape 9 · Analyse</p>
          <h1 class="kp-title">Acolyte lit votre <em>conv</em>…</h1>
          <div class="kp-scan">
            <div class="kp-scan-orb">
              <img src="${KP.avatarFor(state.herName)}" alt="">
              <div class="kp-scanline"></div>
              <span class="kp-scan-percent" id="kp-pct">0 %</span>
            </div>
          </div>
          <div class="kp-checklist" id="kp-checklist" aria-live="polite">
            <div class="kp-check"><i>✓</i>Lecture des messages</div>
            <div class="kp-check"><i>✓</i>Analyse du ton et des signaux</div>
            <div class="kp-check"><i>✓</i>Calcul de son intérêt</div>
            <div class="kp-check"><i>✓</i>Préparation de la meilleure réponse</div>
          </div>
          <p class="kp-hint" style="text-align:center">Ça prend quelques secondes. Ne ferme pas la page.</p>
        </div>`,
      actions: '',
    });
  }

  function renderAnalyseError(message) {
    setStep({
      html: `
        <div class="kp-analyse">
          <p class="kp-kicker">Étape 9 · Analyse</p>
          <h1 class="kp-title">Oups. <em>On a perdu le fil</em>.</h1>
          <div class="kp-error">
            <b>L’analyse n’a pas abouti</b>
            <p>${esc(message || 'Un souci est survenu. Réessaie dans un instant.')}</p>
          </div>
        </div>`,
      actions: `
        <button class="kp-cta" id="kp-retry">Réessayer →</button>
        <button class="kp-link-btn" id="kp-back-import" type="button">← Retour à l’import</button>`,
      bind: (root, act) => {
        $('#kp-retry', act).addEventListener('click', () => {
          state.dossier = null;
          save();
          render();
        });
        $('#kp-back-import', act).addEventListener('click', () => goto(7));
      },
    });
  }

  function renderAnalyse() {
    if (state.dossier) {
      renderAnalyseResult(state.dossier);
      return;
    }
    renderAnalyseLoading();
    startAnalysis();
  }

  async function startAnalysis() {
    const body = {
      userName: state.userName,
      herName: state.herName || 'Elle',
      app: state.app || 'Snapchat',
      lastSeen: state.lastSeen || 'today',
      problem: state.problem || 'relancer',
      goal: state.goal || 'date',
      reflex: {
        good: [state.test.a, state.test.b].filter((q) => q === 'good').length,
        total: 2,
      },
    };
    if (state.messages && state.messages.length) {
      body.messages = state.messages;
    } else if (shots.length) {
      body.images = shots.map((s) => s.url).slice(0, 5);
    } else if (state.raw) {
      body.raw = state.raw;
    }

    const pctEl = $('#kp-pct');
    const checks = $$('#kp-checklist .kp-check');
    let fake = 0;
    const ticker = setInterval(() => {
      if (!pctEl) return;
      fake = Math.min(88, fake + 2 + Math.random() * 5);
      pctEl.textContent = `${Math.round(fake)} %`;
    }, 130);
    const timers = checks.map((el, i) => setTimeout(() => el.classList.add('done'), 520 + i * 680));

    try {
      const [res] = await Promise.all([
        KP.api('/api/analyze', { method: 'POST', body }),
        wait(3300),
      ]);
      clearInterval(ticker);
      timers.forEach(clearTimeout);
      checks.forEach((el) => el.classList.add('done'));
      if (pctEl) pctEl.textContent = '100 %';
      await wait(380);
      if (state.step !== 8) return;
      state.dossier = res.dossier;
      if (res.dossier?.messages?.length) state.messages = res.dossier.messages;
      save();
      guestSaveDossier(res.dossier);
      if (state.step === 8) render();
    } catch (err) {
      clearInterval(ticker);
      timers.forEach(clearTimeout);
      if (state.step !== 8) return;
      renderAnalyseError(err.message);
    }
  }

  function renderAnalyseResult(d) {
    const moodKey = d.mood?.key || 'test';
    const moodClass = moodKey === 'decline' || moodKey === 'froide' ? 'danger' : ['ennuyee', 'montagnes', 'reporte'].includes(moodKey) ? 'warn' : '';
    const signals = (d.signals || []).slice(0, 4);
    setStep({
      html: `
        <div class="kp-result">
          <p class="kp-kicker" style="text-align:center">Analyse terminée</p>
          <h1 class="kp-title" style="text-align:center">Son intérêt pour toi est de <em>${d.interest} %</em>.</h1>
          <div class="kp-ring" style="--p:${d.interest}">
            <div class="kp-ring-inner">
              <img src="${KP.avatarFor(d.herName)}" alt="">
              <b>${d.interest}<span>%</span></b>
              <small>Son intérêt</small>
            </div>
          </div>
          <div style="text-align:center"><span class="kp-mood ${moodClass}">● ${esc(d.mood?.label || 'À décoder')}</span></div>
          <p class="kp-result-text">${esc(d.mood?.text || '')}</p>
          <div class="kp-signals">
            ${signals
              .map(
                (s) => `<div class="kp-signal ${s.ok ? '' : 'warn'}"><i>${s.ok ? '✓' : '!'}</i><span>${esc(s.text)}</span></div>`,
              )
              .join('')}
          </div>
        </div>`,
      actions: `
        <button class="kp-cta" id="kp-next">Voir mon profil →</button>
        <p class="kp-cta-sub">Ton dossier complet est prêt · il reste une étape</p>`,
      bind: (root, act) => {
        $('#kp-next', act).addEventListener('click', () => goto(9));
      },
    });
  }

  /* ---------- Step 9 : profil ---------- */
  function renderProfile() {
    const d = state.dossier;
    if (!d) {
      goto(8);
      return;
    }
    const signals = d.signals || [];
    setStep({
      html: `
        <p class="kp-kicker">Étape 10 · Ton dossier</p>
        <h1 class="kp-title">${esc(d.herName)} n’attend plus <em>que toi</em>.</h1>
        <p class="kp-copy">Tout est prêt. Il ne manque plus qu’une chose : la bonne réponse, celle qui ne sonne pas comme un robot.</p>

        <div class="kp-dossier">
          <img src="${KP.avatarFor(d.herName)}" alt="">
          <div class="kp-dossier-id">
            <b>${esc(d.herName)}</b>
            <small>${esc(d.app)} · ${esc(PROBLEM_LABEL[d.problem] || 'À relancer')}</small>
          </div>
          <div class="kp-dossier-score">
            <b>${d.interest} %</b>
            <small>Intérêt</small>
          </div>
        </div>

        <div class="kp-info-grid">
          <div class="kp-info">
            <h3>Ce qu’elle ressent</h3>
            <p><b>${esc(d.mood?.label || '')}.</b> ${esc(d.mood?.text || '')}</p>
          </div>
          <div class="kp-info">
            <h3>Ton profil de séducteur</h3>
            <p><b>${esc(d.profile?.name || 'Le sincère qui apprend vite')}</b><br>${esc(d.profile?.tag || '')}</p>
          </div>
        </div>

        <h2 class="kp-section-title">Les signaux qu’elle t’envoie</h2>
        <div class="kp-signals">
          ${signals
            .map((s) => `<div class="kp-signal ${s.ok ? '' : 'warn'}"><i>${s.ok ? '✓' : '!'}</i><span>${esc(s.text)}</span></div>`)
            .join('')}
        </div>

        <h2 class="kp-section-title">Ta prochaine réponse</h2>
        <div class="kp-locked">
          <div class="kp-locked-label"><span>Réponse prête</span><span>${d.confidence || 70} % de confiance</span></div>
          <div class="kp-locked-text" aria-hidden="true">${esc(d.reply || '')}</div>
          <div class="kp-locked-cover">
            <b>🔒 Débloque ta réponse</b>
            <small>Copie. Envoie. Respire.</small>
          </div>
        </div>`,
      actions: `
        <button class="kp-cta" id="kp-next">Débloquer ma réponse →</button>
        <p class="kp-cta-sub">À partir de 5,99 € / semaine · résiliable en 1 clic · sans engagement</p>`,
      bind: (root, act) => {
        $('#kp-next', act).addEventListener('click', () => goto(10));
      },
    });
  }

  /* ---------- Step 10 : paywall ---------- */
  const fmtPrice = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`;

  function renderPaywall() {
    const plan = state.plan === 'month' ? 'month' : 'week';
    const vox = Boolean(state.vox);
    const amount = plan === 'month' ? (vox ? 24.99 : 19.99) : vox ? 7.99 : 5.99;

    setStep({
      html: `
        <p class="kp-kicker">Étape 11 · Dernière étape</p>
        <h1 class="kp-title">Débloque ta <em>réponse</em>.</h1>
        <p class="kp-copy">Sans engagement. Résiliable en 1 clic depuis ton profil. Tes données restent à toi.</p>

        <div class="kp-billing" role="tablist" aria-label="Période de facturation">
          <button type="button" role="tab" data-plan="week" class="${plan === 'week' ? 'on' : ''}" aria-selected="${plan === 'week'}">La semaine</button>
          <button type="button" role="tab" data-plan="month" class="${plan === 'month' ? 'on' : ''}" aria-selected="${plan === 'month'}">Le mois <small>−44 %</small></button>
        </div>

        <div class="kp-plans">
          <button type="button" class="kp-plan ${plan === 'week' ? 'sel' : ''}" data-plan="week" aria-pressed="${plan === 'week'}">
            <span class="kp-plan-name"><b>La semaine</b><small>30 réponses écrites pour elle</small></span>
            <span class="kp-plan-price"><b>5,99 €</b><small>/ semaine</small></span>
          </button>
          <button type="button" class="kp-plan ${plan === 'month' ? 'sel' : ''}" data-plan="month" aria-pressed="${plan === 'month'}">
            <span class="kp-plan-tag">Le plus choisi</span>
            <span class="kp-plan-name"><b>Le mois</b><small>30 réponses / semaine · soit 4,60 € la semaine</small></span>
            <span class="kp-plan-price"><b>19,99 €</b><small>/ mois</small></span>
          </button>
        </div>

        <label class="kp-vox-toggle">
          <span class="ico" aria-hidden="true">V</span>
          <span class="txt">Ajouter Vox, le coach vocal<small id="kp-vox-detail">15 min d’appel / semaine · +${plan === 'week' ? '2,00 € / sem' : '5,00 € / mois'}</small></span>
          <span class="kp-switch"><input type="checkbox" id="kp-vox" ${vox ? 'checked' : ''} aria-label="Ajouter Vox, le coach vocal"><i></i></span>
        </label>

        <div class="kp-feats">
          <div class="kp-feat">30 réponses écrites pour elle, renouvelées chaque semaine</div>
          <div class="kp-feat">Analyse complète de chaque conversation</div>
          <div class="kp-feat">Le dossier de chaque match avec sa note d’intérêt</div>
          <div class="kp-feat">Ton style copié : mots, longueur, emojis</div>
          <div class="kp-feat">Résiliable en 1 clic, données supprimées en 1 clic</div>
          <div class="kp-feat" id="kp-vox-feat" ${vox ? '' : 'hidden'}>Vox inclus : 15 min d’appel vocal par semaine</div>
        </div>

        <div class="kp-proof-line">
          <span class="face-stack" aria-hidden="true"><img src="/img/ines.svg" alt=""><img src="/img/lea.svg" alt=""><img src="/img/camille.svg" alt=""><img src="/img/sarah.svg" alt=""></span>
          <span><b>86 319</b> convs sauvées cette semaine</span>
        </div>
        <p class="kp-demo-note">Démo · paiement simulé, aucun débit réel</p>`,
      actions: `
        <button class="kp-cta" id="kp-pay">Payer ${fmtPrice(amount)} →</button>
        <p class="kp-cta-sub">Paiement protégé · résiliable en 1 clic</p>
        <button class="kp-link-btn" id="kp-nothanks" type="button">Non merci, je préfère rester en vu</button>`,
      bind: (root, act) => {
        const payBtn = $('#kp-pay', act);
        const voxInput = $('#kp-vox', root);
        const voxDetail = $('#kp-vox-detail', root);
        const voxFeat = $('#kp-vox-feat', root);

        const currentAmount = () =>
          state.plan === 'month' ? (state.vox ? 24.99 : 19.99) : state.vox ? 7.99 : 5.99;

        const refresh = () => {
          const p = state.plan === 'month' ? 'month' : 'week';
          $$('.kp-billing button', root).forEach((b) => {
            const on = b.dataset.plan === p;
            b.classList.toggle('on', on);
            b.setAttribute('aria-selected', String(on));
          });
          $$('.kp-plan', root).forEach((b) => {
            const on = b.dataset.plan === p;
            b.classList.toggle('sel', on);
            b.setAttribute('aria-pressed', String(on));
          });
          if (voxDetail) voxDetail.textContent = `15 min d’appel / semaine · +${p === 'week' ? '2,00 € / sem' : '5,00 € / mois'}`;
          if (voxFeat) voxFeat.hidden = !state.vox;
          payBtn.textContent = `Payer ${fmtPrice(currentAmount())} →`;
        };

        const setPlan = (p) => {
          if (p !== 'week' && p !== 'month') return;
          state.plan = p;
          save();
          refresh();
        };
        $$('.kp-billing button', root).forEach((b) => b.addEventListener('click', () => setPlan(b.dataset.plan)));
        $$('.kp-plan', root).forEach((b) => b.addEventListener('click', () => setPlan(b.dataset.plan)));
        if (voxInput) {
          voxInput.addEventListener('change', () => {
            state.vox = voxInput.checked;
            save();
            refresh();
          });
        }

        $('#kp-nothanks', act).addEventListener('click', () => {
          KP.toast('Dommage, elle ne va pas t’attendre 😅');
        });

        payBtn.addEventListener('click', async () => {
          if (payBtn.classList.contains('is-loading')) return;
          const planChosen = state.plan === 'month' ? 'month' : 'week';
          const voxChosen = Boolean(state.vox);
          const amount = currentAmount();
          payBtn.classList.add('is-loading');
          payBtn.disabled = true;
          const previousLabel = payBtn.textContent;
          payBtn.textContent = 'Paiement en cours…';
          try {
            await wait(1300);
            const res = await KP.api('/api/subscribe', {
              method: 'POST',
              body: { plan: planChosen, vox: voxChosen, amount },
            });
            const subscription =
              res.subscription ||
              ({
                plan: planChosen,
                vox: voxChosen,
                amount,
                status: 'active',
                startedAt: new Date().toISOString(),
                renewsAt: new Date(Date.now() + (planChosen === 'month' ? 30 : 7) * 86400000).toISOString(),
                canceledAt: null,
              });
            if (authUser) authUser.subscription = subscription;
            else KP.store.set(SUB_KEY, subscription);
            state.subscription = subscription;
            if (state.dossier) guestSaveDossier(state.dossier);
            state.completed = true;
            save();
            goto(11);
          } catch (err) {
            payBtn.classList.remove('is-loading');
            payBtn.disabled = false;
            payBtn.textContent = previousLabel;
            KP.toast(err.message || 'Paiement impossible. Réessaie.', true);
          }
        });
      },
    });
  }

  /* ---------- Step 11 : done ---------- */
  function renderDone() {
    const d = state.dossier;
    if (!d) {
      goto(7);
      return;
    }
    setStep({
      html: `
        <div class="kp-done">
          <p class="kp-kicker" style="text-align:center">Étape 12 · C’est réglé</p>
          <div class="kp-done-badge" aria-hidden="true">✓</div>
          <h1 class="kp-title">Tout est prêt pour <em>${esc(d.herName)}</em>.</h1>
          <p class="kp-copy" style="margin-left:auto;margin-right:auto">Ta réponse t’attend dans ton espace. Copie-la, envoie-la, respire.</p>

          <div class="kp-reply-card">
            <div class="lb"><span>Ta réponse</span><button type="button" class="kp-copy-btn" id="kp-copy">COPIER</button></div>
            <p>${esc(d.reply || '')}</p>
            <p class="why">${esc(d.why || '')}</p>
          </div>

          <div class="kp-more-steps">
            <div class="kp-more-step"><i>1</i><span>Copie la réponse : elle est déjà à ton style.</span></div>
            <div class="kp-more-step"><i>2</i><span>Envoie-la, puis ferme l’appli. Laisse-la venir.</span></div>
            <div class="kp-more-step"><i>3</i><span>Pas de deuxième message avant 48 h. Promis ?</span></div>
          </div>
        </div>`,
      actions: `
        <a class="kp-cta" id="kp-open-app" href="/app?d=${encodeURIComponent(d.id)}">Ouvrir mon espace →</a>
        <button class="kp-link-btn" id="kp-again" type="button">Refaire une analyse</button>`,
      bind: (root, act) => {
        $('#kp-copy', root).addEventListener('click', () => KP.copy(d.reply || ''));
        $('#kp-again', act).addEventListener('click', restart);
      },
    });
  }

  const STEPS = [
    renderName,
    renderHerName,
    renderApp,
    renderLastSeen,
    renderProblem,
    renderGoal,
    renderTest,
    renderImport,
    renderAnalyse,
    renderProfile,
    renderPaywall,
    renderDone,
  ];

  backBtn.addEventListener('click', () => {
    if (state.step === 0 || state.step === 11) return;
    if (state.step === 8) {
      state.dossier = null;
      state.messages = [];
      save();
      goto(7);
      return;
    }
    goto(state.step - 1);
  });

  async function init() {
    const params = new URLSearchParams(location.search);
    if (params.get('restart') === '1') {
      state = freshState();
      shots = [];
      KP.store.remove(STORAGE_KEY);
      history.replaceState(null, '', '/quiz');
    }
    try {
      const me = await KP.api('/api/auth/me');
      authUser = me.user;
      if (authUser) await syncGuestToServer();
    } catch {
      authUser = null;
    }
    if (state.step === 11 && state.dossier && state.subscription) {
      location.replace(`/app?d=${encodeURIComponent(state.dossier.id)}`);
      return;
    }
    if (!mounted) {
      mounted = true;
      render();
    } else {
      updateTop();
    }
    KP.initSW();
  }

  init();
})();
