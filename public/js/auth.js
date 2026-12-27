(function () {
  const { $ } = window.KP;

  const path = location.pathname.replace(/\/+$/, '');
  const mode = path === '/signup' ? 'signup' : path === '/forgot-password' ? 'forgot' : 'login';
  const params = new URLSearchParams(location.search);
  let next = params.get('next') || '';
  if (!next.startsWith('/') || next.startsWith('//')) next = '';

  const formEl = $('#auth-form');
  const msgEl = $('#auth-msg');
  const tabsEl = $('#auth-tabs');
  const titleEl = $('#auth-title');
  const subEl = $('#auth-sub');
  const altEl = $('#auth-alt');

  document.title =
    mode === 'signup' ? 'Créer un compte · Acolyte' : mode === 'forgot' ? 'Mot de passe oublié · Acolyte' : 'Connexion · Acolyte';

  const setMsg = (text, error = false) => {
    if (!msgEl) return;
    msgEl.textContent = text || '';
    msgEl.classList.toggle('is-error', Boolean(error));
  };

  function renderCopy() {
    if (tabsEl) {
      tabsEl.hidden = mode === 'forgot';
      const tab = (target, label) =>
        `<a class="auth-tab ${mode === target ? 'on' : ''}" href="${target === 'signup' ? '/signup' : '/login'}${next ? `?next=${encodeURIComponent(next)}` : ''}" role="tab" aria-selected="${mode === target}">${label}</a>`;
      tabsEl.innerHTML = tab('login', 'Connexion') + tab('signup', 'Créer un compte');
    }
    if (mode === 'signup') {
      titleEl.textContent = 'Crée ton compte.';
      subEl.textContent = 'Un e-mail, un mot de passe, et tes dossiers te suivent partout.';
      formEl.innerHTML = `
        <label class="field">Prénom <span class="auth-hint">(optionnel)</span>
          <input type="text" name="name" autocomplete="given-name" maxlength="40" placeholder="Ton prénom">
        </label>
        <label class="field">E-mail
          <input type="email" name="email" autocomplete="email" required placeholder="toi@exemple.fr">
        </label>
        <label class="field">Mot de passe <span class="auth-hint">8 caractères minimum</span>
          <input type="password" name="password" autocomplete="new-password" required minlength="8" placeholder="••••••••">
        </label>
        <button class="btn" type="submit">Créer mon compte →</button>`;
      altEl.innerHTML = `<span>Déjà un compte ?</span><a href="/login${next ? `?next=${encodeURIComponent(next)}` : ''}">Se connecter</a>`;
    } else if (mode === 'forgot') {
      titleEl.textContent = 'Mot de passe oublié.';
      subEl.textContent = 'Entre ton e-mail : on t’envoie un lien pour reprendre la main sur ton compte.';
      formEl.innerHTML = `
        <label class="field">E-mail
          <input type="email" name="email" autocomplete="email" required placeholder="toi@exemple.fr">
        </label>
        <button class="btn" type="submit">Recevoir le lien →</button>`;
      altEl.innerHTML = '<a href="/login">← Retour à la connexion</a>';
    } else {
      titleEl.textContent = 'Content de te revoir.';
      subEl.textContent = 'Connecte-toi pour retrouver tes dossiers et tes réponses.';
      formEl.innerHTML = `
        <label class="field">E-mail
          <input type="email" name="email" autocomplete="email" required placeholder="toi@exemple.fr">
        </label>
        <label class="field">Mot de passe
          <input type="password" name="password" autocomplete="current-password" required placeholder="••••••••">
        </label>
        <button class="btn" type="submit">Se connecter →</button>`;
      altEl.innerHTML = `<span>Pas encore de compte ?</span><span><a href="/signup${next ? `?next=${encodeURIComponent(next)}` : ''}">Créer un compte</a> · <a href="/forgot-password">Mot de passe oublié ?</a></span>`;
    }
  }

  async function syncGuest() {
    try {
      const dossiers = KP.store.get('kp.dossiers.v1', []);
      if (Array.isArray(dossiers) && dossiers.length) {
        await KP.api('/api/dossiers/import', { method: 'POST', body: { dossiers } });
        KP.store.remove('kp.dossiers.v1');
      }
    } catch {}
    try {
      const sub = KP.store.get('kp.subscription.v1', null);
      if (sub) {
        await KP.api('/api/subscribe', {
          method: 'POST',
          body: { plan: sub.plan === 'month' ? 'month' : 'week', vox: Boolean(sub.vox) },
        });
        if (sub.status === 'canceled') await KP.api('/api/subscription/cancel', { method: 'POST' });
        KP.store.remove('kp.subscription.v1');
      }
    } catch {}
  }

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMsg('');
    const data = new FormData(formEl);
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    const submitBtn = formEl.querySelector('button[type="submit"]');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setMsg('Adresse e-mail invalide.', true);
      formEl.querySelector('input[name="email"]')?.focus();
      return;
    }
    if (mode !== 'forgot' && password.length < 8) {
      setMsg('Le mot de passe doit contenir au moins 8 caractères.', true);
      formEl.querySelector('input[name="password"]')?.focus();
      return;
    }

    const previous = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = mode === 'signup' ? 'Création…' : mode === 'forgot' ? 'Envoi…' : 'Connexion…';
    }

    try {
      if (mode === 'forgot') {
        const res = await KP.api('/api/auth/forgot', { method: 'POST', body: { email } });
        setMsg(res?.message || 'Si un compte existe avec cet e-mail, un lien vient d’être envoyé.');
        return;
      }
      if (mode === 'signup') {
        await KP.api('/api/auth/signup', {
          method: 'POST',
          body: { name: String(data.get('name') || '').trim(), email, password },
        });
      } else {
        await KP.api('/api/auth/login', { method: 'POST', body: { email, password } });
      }
      await syncGuest();
      location.href = next || '/app';
    } catch (err) {
      setMsg(err.message || 'Connexion impossible. Réessaie dans un instant.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = previous;
      }
    }
  });

  async function init() {
    renderCopy();
    if (mode === 'forgot') {
      KP.initSW();
      return;
    }
    try {
      const me = await KP.api('/api/auth/me');
      if (me?.authenticated) {
        location.replace(next || '/app');
        return;
      }
    } catch {}
    const first = formEl.querySelector('input');
    if (first && matchMedia('(min-width: 880px)').matches) first.focus();
    KP.initSW();
  }

  init();
})();
