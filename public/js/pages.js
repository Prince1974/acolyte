(function () {
  const { $, $$, escapeHtml: esc } = window.KP;

  /* ---------- Boutons « Copier » des listes de messages ---------- */
  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const li = btn.closest('li');
      if (!li) return;
      const clone = li.cloneNode(true);
      clone.querySelectorAll('button').forEach((b) => b.remove());
      const text = clone.textContent
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^«\s*/, '')
        .replace(/\s*»$/, '')
        .trim();
      if (text) KP.copy(text);
    });
  });

  /* ---------- Test « Faut-il la relancer ? » ---------- */
  const relanceForm = $('#relance-test');
  if (relanceForm) {
    const resultEl = $('#relance-result');

    const verdictFor = (score) => {
      if (score <= 2) {
        return {
          tone: 'good',
          title: 'Relance. Maintenant, et bien.',
          text: 'La conversation est encore chaude et tu as un vrai truc à proposer. Une relance courte, un créneau concret, et surtout : pas de deuxième message.',
          msg: 'jeudi 19h, un verre, une heure max. t’es libre ?',
        };
      }
      if (score <= 5) {
        return {
          tone: 'good',
          title: 'Attends 24 à 48 h. Puis une relance, une seule.',
          text: 'Rien ne presse, et tu as de quoi rebondir. Laisse passer une journée, puis envoie une relance légère avec un choix simple. Si elle ne répond pas, tu ne double pas.',
          msg: 'je pensais à un truc : t’es plutôt team resto ou team balade au soleil ?',
        };
      }
      if (score <= 8) {
        return {
          tone: 'warn',
          title: 'Dernière relance. Après, tu passes à autre chose.',
          text: 'Les signaux sont moyens : réponses courtes, ou tu as déjà relancé. Tu as droit à une seule carte, sans reproche et sans question fermée. Un non ou un nouveau vu = stop.',
          msg: 'ok j’arrête de faire genre j’ai pas le temps. jeudi 19h, un verre ?',
        };
      }
      return {
        tone: 'bad',
        title: 'Lâche prise avec classe.',
        text: 'À ce stade, insister ne la fera pas revenir : ça va juste la conforter dans l’idée de fuir. Tu as fait ce que tu pouvais. La meilleure carte, c’est de laisser respirer — et de passer à autre chose.',
        msg: null,
      };
    };

    const renderResult = (score) => {
      const v = verdictFor(score);
      if (!resultEl) return;
      resultEl.className = `quiz-result ${v.tone === 'good' ? '' : v.tone}`;
      resultEl.innerHTML = `
        <p class="qr-label">Verdict · score ${score}/10</p>
        <h3>${v.title}</h3>
        <p>${v.text}</p>
        ${v.msg ? `<p class="qr-msg">« ${esc(v.msg)} »</p>` : ''}
        <div class="qr-actions">
          ${v.msg ? `<button class="pg-btn" type="button" data-copy-msg="${esc(v.msg)}">Copier ce message</button>` : ''}
          <a class="pg-link" href="/quiz?restart=1">Ou faire analyser ma vraie conv →</a>
        </div>`;
      resultEl.hidden = false;
      const copyBtn = $('[data-copy-msg]', resultEl);
      if (copyBtn) copyBtn.addEventListener('click', () => KP.copy(copyBtn.dataset.copyMsg || ''));
      resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    relanceForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(relanceForm);
      let score = 0;
      let answered = 0;
      for (let i = 1; i <= 5; i += 1) {
        const val = data.get(`q${i}`);
        if (val === null) continue;
        answered += 1;
        score += Number(val) || 0;
      }
      if (answered < 5) {
        KP.toast('Réponds aux 5 questions pour avoir ton verdict.', true);
        return;
      }
      renderResult(score);
    });
  }

  /* ---------- Formulaire de contact ---------- */
  const contactForm = $('#contact-form');
  if (contactForm) {
    const statusEl = $('#contact-status');
    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const setStatus = (msg, error = false) => {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.classList.toggle('is-error', error);
    };

    KP.api('/api/auth/me')
      .then((res) => {
        const emailInput = contactForm.querySelector('input[name="email"]');
        if (res?.user?.email && emailInput && !emailInput.value) emailInput.value = res.user.email;
      })
      .catch(() => {});

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(contactForm);
      const email = String(data.get('email') || '').trim();
      const message = String(data.get('message') || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        setStatus('Adresse e-mail invalide.', true);
        return;
      }
      if (message.length < 5) {
        setStatus('Ton message est un peu court.', true);
        return;
      }
      const previous = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Envoi…';
      }
      setStatus('');
      try {
        const res = await KP.api('/api/contact', { method: 'POST', body: { email, message } });
        setStatus(res.message || 'Message bien reçu. On te répond sous 48 h ouvrées.');
        contactForm.querySelector('textarea[name="message"]').value = '';
      } catch (err) {
        setStatus(err.message || 'Envoi impossible. Réessaie dans un instant.', true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = previous;
        }
      }
    });
  }

  KP.initSW();
})();
