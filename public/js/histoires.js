(function () {
  const KP = window.KP;
  if (!KP) return;

  const root = document.getElementById('story-app');
  if (!root) return;

  const KEY = 'kp.histoires.v1';
  const MIN = 14;
  const MAX = 94;
  const VERDICTS = { good: 'Bien joué', ok: 'Mouais', bad: 'À éviter' };

  let story;
  try {
    story = JSON.parse(root.dataset.story || '');
  } catch {
    return;
  }
  if (!story || !Array.isArray(story.chapters) || !story.chapters.length) return;

  const slug = story.slug;
  const chapters = story.chapters;
  const total = chapters.length;
  const esc = KP.escapeHtml;

  const clamp = (n) => Math.max(MIN, Math.min(MAX, Math.round(n)));

  const readPicks = () => {
    const all = KP.store.get(KEY, {});
    const raw = all && typeof all === 'object' ? all[slug]?.picks : null;
    if (!Array.isArray(raw)) return [];
    const picks = [];
    for (let i = 0; i < Math.min(raw.length, total); i++) {
      const idx = Number(raw[i]);
      if (!Number.isInteger(idx) || idx < 0 || idx >= chapters[i].choices.length) break;
      picks.push(idx);
    }
    return picks;
  };

  const writePicks = (picks) => {
    const all = KP.store.get(KEY, {});
    const next = all && typeof all === 'object' && !Array.isArray(all) ? { ...all } : {};
    if (picks.length) next[slug] = { picks };
    else delete next[slug];
    KP.store.set(KEY, next);
  };

  const interestFor = (picks) => {
    let interest = Number(story.startInterest) || 50;
    picks.forEach((idx, c) => {
      interest += chapters[c].choices[idx].delta;
    });
    return clamp(interest);
  };

  const player = root;
  const hudEl = player.querySelector('.st-hud');
  const palierEl = hudEl.querySelector('.st-palier');
  const dotsEl = hudEl.querySelector('.st-dots');
  const gaugeEl = hudEl.querySelector('.st-gauge');
  const barEl = gaugeEl.querySelector('.st-bar');
  const fillEl = barEl.querySelector('span');
  const scoreEl = gaugeEl.querySelector('.st-score');
  const stage = document.getElementById('st-stage');

  let picks = readPicks();
  let ui = initialUi();

  function initialUi() {
    if (picks.length === 0) return { chapter: 0, phase: 'choice' };
    if (picks.length >= total) return { chapter: total - 1, phase: 'ending' };
    return { chapter: picks.length - 1, phase: 'feedback' };
  }

  function setHud(interest, chapter, ending) {
    const pct = clamp(interest);
    player.dataset.tone = pct >= 70 ? 'high' : pct >= 45 ? 'mid' : 'low';
    fillEl.style.width = `${pct}%`;
    barEl.setAttribute('aria-valuenow', String(pct));
    scoreEl.textContent = `${pct} %`;
    palierEl.textContent = ending
      ? `Fin · ${total} paliers`
      : `Palier ${chapter + 1} / ${total}`;
    const dots = dotsEl.querySelectorAll('i');
    dots.forEach((dot, i) => {
      dot.classList.toggle('done', ending || i < chapter || (i === chapter && ui.phase === 'feedback'));
      dot.classList.toggle('on', !ending && i === chapter && ui.phase === 'choice');
    });
  }

  const avatarHtml = () =>
    `<img class="st-msg-avatar" src="${esc(story.character.img)}" alt="" width="30" height="30">`;

  function messageHtml(m, extra = '') {
    if (m.from === 'seen') return `<p class="st-seen">${esc(m.text)}</p>`;
    if (m.from === 'me') {
      return `<div class="st-msg me${extra}"><span class="st-bubble">${esc(m.text)}</span></div>`;
    }
    return `<div class="st-msg them${extra}">${avatarHtml()}<span class="st-bubble">${esc(m.text)}</span></div>`;
  }

  function transcriptHtml(ch, extraAfter = '') {
    return `<p class="st-context">${esc(ch.context)}</p>
      <div class="st-chat">${ch.messages.map((m) => messageHtml(m)).join('')}${extraAfter}</div>`;
  }

  function bestIndex(ch) {
    let best = 0;
    ch.choices.forEach((c, i) => {
      if (c.delta > ch.choices[best].delta) best = i;
    });
    return best;
  }

  function renderChoice() {
    const ch = chapters[ui.chapter];
    setHud(interestFor(picks), ui.chapter, false);
    const choices = ch.choices
      .map(
        (c, i) =>
          `<button class="st-choice" type="button" data-choice="${i}"><span class="st-choice-idx">${'ABC'[i]}</span><span>${esc(c.text)}</span></button>`,
      )
      .join('');
    stage.innerHTML = `${transcriptHtml(ch)}
      <p class="st-prompt">${esc(ch.prompt)}</p>
      <div class="st-choices is-new">${choices}</div>`;
    const first = stage.querySelector('[data-choice]');
    if (first) first.focus({ preventScroll: true });
  }

  function renderFeedback() {
    const ch = chapters[ui.chapter];
    const pickedIdx = picks[ui.chapter];
    const picked = ch.choices[pickedIdx];
    const best = bestIndex(ch);
    setHud(interestFor(picks), ui.chapter, false);

    const after = `<div class="st-msg me is-new"><span class="st-bubble">${esc(picked.text)}</span></div>${
      picked.reaction
        ? `<div class="st-msg them is-new">${avatarHtml()}<span class="st-bubble">${esc(picked.reaction)}</span></div>`
        : ''
    }`;

    const choices = ch.choices
      .map((c, i) => {
        const isPicked = i === pickedIdx;
        const isBest = i === best;
        const cls = [
          'st-choice',
          isPicked ? `picked ${picked.verdict}` : '',
          isBest ? 'is-best' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const tag = isPicked
          ? `<span class="st-choice-tag">${isBest ? 'Meilleur choix' : 'Ton choix'}</span>`
          : isBest
            ? '<span class="st-choice-tag">Meilleure option</span>'
            : '';
        return `<button class="${cls}" type="button" disabled><span class="st-choice-idx">${'ABC'[i]}</span><span>${esc(c.text)}${tag}</span></button>`;
      })
      .join('');

    const sign = picked.delta > 0 ? '+' : '';
    const bestBlock =
      pickedIdx === best
        ? ''
        : `<div class="st-best">
            <div><b>Meilleure option</b>« ${esc(ch.choices[best].text)} »</div>
            <button class="st-copy" type="button" data-copy-text="${esc(ch.choices[best].text)}">Copier</button>
          </div>`;

    const nextLabel = ui.chapter + 1 >= total ? 'Voir la fin →' : 'Palier suivant →';

    stage.innerHTML = `${transcriptHtml(ch, after)}
      <div class="st-choices">${choices}</div>
      <div class="st-feedback ${esc(picked.verdict)} is-new">
        <div class="st-feedback-head">
          <span class="st-delta">${sign}${picked.delta} pts</span>
          <span class="st-verdict">${esc(VERDICTS[picked.verdict] || '')}</span>
        </div>
        <p>${esc(picked.feedback)}</p>
        <div class="st-rule"><b>La règle</b>${esc(ch.rule)}</div>
        ${bestBlock}
        <div class="st-next"><button class="pg-btn st-next-btn" type="button" data-st-next>${nextLabel}</button></div>
      </div>`;
    const next = stage.querySelector('[data-st-next]');
    if (next) next.focus({ preventScroll: true });
  }

  function pickEnding(interest) {
    const sorted = [...(story.endings || [])].sort((a, b) => b.min - a.min);
    return sorted.find((e) => interest >= e.min) || sorted[sorted.length - 1] || {
      tone: 'bad',
      title: 'Fin.',
      text: '',
    };
  }

  function renderEnding() {
    const interest = interestFor(picks);
    const ending = pickEnding(interest);
    setHud(interest, total - 1, true);
    const recap = chapters
      .map(
        (c, i) =>
          `<div class="st-recap-item"><span>${String(i + 1).padStart(2, '0')}</span><div>${esc(c.rule)}</div></div>`,
      )
      .join('');
    stage.innerHTML = `<div class="st-ending tone-${esc(ending.tone)} is-new">
      <div class="st-ending-top">
        <div class="st-ending-score">${interest} %</div>
        <div>
          <p class="st-ending-kicker">Son intérêt à la fin</p>
          <h2>${esc(ending.title)}</h2>
        </div>
      </div>
      <p>${esc(ending.text)}</p>
      <div class="st-recap">
        <div class="st-recap-title">Les règles à garder</div>
        ${recap}
      </div>
      <div class="st-actions">
        <button class="pg-btn" type="button" data-st-replay>Rejouer</button>
        <a class="pg-link" href="/histoires">← Toutes les histoires</a>
      </div>
    </div>`;
    const replay = stage.querySelector('[data-st-replay]');
    if (replay) replay.focus({ preventScroll: true });
  }

  function render() {
    if (ui.phase === 'ending') renderEnding();
    else if (ui.phase === 'feedback') renderFeedback();
    else renderChoice();
  }

  function choose(index) {
    if (ui.phase !== 'choice') return;
    const ch = chapters[ui.chapter];
    if (!Number.isInteger(index) || index < 0 || index >= ch.choices.length) return;
    if (picks.length > ui.chapter) return;
    picks.push(index);
    writePicks(picks);
    ui.phase = 'feedback';
    render();
  }

  function next() {
    if (ui.phase !== 'feedback') return;
    if (ui.chapter + 1 >= total) {
      ui.phase = 'ending';
    } else {
      ui.chapter += 1;
      ui.phase = 'choice';
    }
    render();
  }

  function replay() {
    picks = [];
    writePicks(picks);
    ui = { chapter: 0, phase: 'choice' };
    render();
  }

  stage.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-choice]');
    if (choice && stage.contains(choice)) {
      choose(Number(choice.dataset.choice));
      return;
    }
    const nextBtn = event.target.closest('[data-st-next]');
    if (nextBtn && stage.contains(nextBtn)) {
      next();
      return;
    }
    const copyBtn = event.target.closest('[data-copy-text]');
    if (copyBtn && stage.contains(copyBtn)) {
      KP.copy(copyBtn.dataset.copyText || '');
      return;
    }
    const replayBtn = event.target.closest('[data-st-replay]');
    if (replayBtn && stage.contains(replayBtn)) replay();
  });

  render();
})();
