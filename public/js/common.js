(function () {
  const KP = {};

  KP.$ = (sel, root = document) => root.querySelector(sel);
  KP.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  KP.escapeHtml = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

  KP.store = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch {}
    },
  };

  KP.api = async function api(path, options = {}) {
    const init = {
      method: options.method || 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(options.headers || {}) },
    };
    if (options.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
    let res;
    try {
      res = await fetch(path, init);
    } catch {
      throw new Error('Connexion instable. Réessaie dans un instant.');
    }
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok) {
      throw new Error(data?.error || 'Un souci est survenu. Réessaie.');
    }
    return data;
  };

  KP.toast = function toast(message, error = false) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-error', Boolean(error));
    el.classList.add('is-on');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('is-on'), 2600);
  };

  KP.copy = async function copy(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      KP.toast('Copié. Plus qu’à coller 😉');
      return true;
    } catch {
      KP.toast('Copie impossible. Sélectionne le texte à la main.', true);
      return false;
    }
  };

  KP.formatNumber = (n) => Number(n || 0).toLocaleString('fr-FR');

  KP.timeAgo = function timeAgo(iso) {
    const then = new Date(iso).getTime();
    if (!Number.isFinite(then)) return '';
    const diff = Math.max(0, Date.now() - then);
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'à l’instant';
    if (min < 60) return `il y a ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `il y a ${h} h`;
    const d = Math.floor(h / 24);
    if (d === 1) return 'hier';
    if (d < 7) return `il y a ${d} j`;
    return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  KP.parseMessages = function parseMessages(raw) {
    const lines = String(raw || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const prefixRe = /^(?:moi|toi|me|elle|lui|her|she)\s*:/i;
    if (!lines.some((l) => prefixRe.test(l))) {
      return lines.slice(-80).map((text, i) => ({ me: i % 2 === 1, text }));
    }
    const out = [];
    for (const line of lines) {
      const m = line.match(/^((?:moi|toi|me|elle|lui|her|she)\s*:)\s*(.+)$/i);
      if (m) {
        const me = /^(moi|toi|me)\s*:/i.test(m[1]);
        out.push({ me, text: m[2].trim() });
      } else if (out.length) {
        const last = out[out.length - 1];
        last.text = `${last.text} ${line}`.replace(/\s+/g, ' ').trim();
      } else {
        out.push({ me: false, text: line });
      }
    }
    return out.filter((m) => m.text).slice(-80);
  };

  KP.messagesToRaw = function messagesToRaw(messages) {
    return (messages || [])
      .map((m) => `${m.me ? 'Moi' : 'Elle'}: ${m.text}`)
      .join('\n');
  };

  KP.exampleConv = function exampleConv(herName = 'Emma') {
    return [
      `Elle: t’étais où hier ?`,
      `Moi: je survivais à ma semaine 😅`,
      `Elle: ptdr t’es un menteur`,
      `Moi: même pas. tu fais quoi jeudi soir ?`,
      `Elle: ça dépend, tu proposes ou tu demandes ? 😏`,
    ].join('\n');
  };

  KP.AVATARS = ['/img/ines.svg', '/img/lea.svg', '/img/camille.svg', '/img/sarah.svg', '/img/jade.svg', '/img/manon.svg'];

  KP.avatarFor = function avatarFor(name) {
    const seed = [...String(name || 'Elle')].reduce((a, c) => a + c.charCodeAt(0), 0);
    return KP.AVATARS[seed % KP.AVATARS.length];
  };

  KP.initSW = function initSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  };

  KP.observeReveal = function observeReveal() {
    const items = KP.$$('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
    );
    items.forEach((el) => io.observe(el));
  };

  window.KP = KP;
})();
