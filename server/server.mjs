import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  addDossier,
  createSession,
  createUser,
  deleteDossier,
  deleteUserData,
  destroySession,
  ensureDbFile,
  findUserByEmail,
  getDossier,
  getSessionUser,
  listDossiers,
  publicUser,
  saveContact,
  stats,
  updateDossier,
  updateSubscription,
  verifyCredentials,
} from './store.mjs';
import { analyzeConversation, regenerateReply, rewriteDraft } from './analyzer.mjs';
import {
  render404,
  renderAide,
  renderGuide,
  renderGuidesIndex,
  renderLegal,
} from './content.mjs';
import { renderHistoire, renderHistoiresIndex } from './histoires.mjs';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC_DIR = resolve(__dirname, '..', 'public');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

ensureDbFile();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
};

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function send(res, status, headers, body) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}

function json(res, status, data, extraHeaders = {}) {
  send(
    res,
    status,
    { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
    JSON.stringify(data),
  );
}

function html(res, status, body) {
  send(
    res,
    status,
    { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
    body,
  );
}

function readBody(req, limit = 1_000_000) {
  return new Promise((resolveBody, reject) => {
    const len = Number(req.headers['content-length'] || 0);
    if (len > limit) {
      reject(Object.assign(new Error('Requête trop volumineuse.'), { status: 413 }));
      req.resume();
      return;
    }
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Requête trop volumineuse.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolveBody({});
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const data = raw ? JSON.parse(raw) : {};
        resolveBody(data && typeof data === 'object' ? data : {});
      } catch {
        reject(Object.assign(new Error('Corps JSON invalide.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function sessionCookie(token, secure) {
  const parts = [
    `kp_session=${token}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${30 * 24 * 3600}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function clearCookie() {
  return 'kp_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0';
}

function getAuth(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies.kp_session || '';
  const user = getSessionUser(token);
  return { user, token };
}

function isSecure(req) {
  return req.headers['x-forwarded-proto'] === 'https' || process.env.COOKIE_SECURE === '1';
}

function publicDossier(d) {
  return {
    id: d.id,
    userName: d.userName || '',
    herName: d.herName || 'Elle',
    app: d.app || 'Snapchat',
    problem: d.problem || 'relancer',
    goal: d.goal || 'date',
    lastSeen: d.lastSeen || 'today',
    messages: d.messages || [],
    interest: d.interest,
    mood: d.mood,
    signals: d.signals || [],
    profile: d.profile,
    reply: d.reply,
    alternates: d.alternates || [],
    why: d.why,
    styleNote: d.styleNote || '',
    plan: d.plan || [],
    confidence: d.confidence,
    source: d.source || 'local',
    createdAt: d.createdAt,
    updatedAt: d.updatedAt || d.createdAt,
  };
}

function sanitizeDossierPayload(analysis, input) {
  return {
    userName: String(input.userName || '').slice(0, 40),
    herName: String(input.herName || analysis.herName || 'Elle').slice(0, 40),
    app: analysis.app,
    problem: analysis.problem,
    goal: analysis.goal,
    lastSeen: analysis.context?.lastSeen || 'today',
    messages: analysis.messages || [],
    interest: analysis.interest,
    mood: analysis.mood,
    signals: analysis.signals,
    profile: analysis.profile,
    reply: analysis.reply,
    alternates: analysis.alternates,
    why: analysis.why,
    styleNote: analysis.styleNote,
    plan: analysis.plan,
    confidence: analysis.confidence,
    source: analysis.source,
  };
}

async function handleApi(req, res, url) {
  const method = req.method || 'GET';
  const path = url.pathname;
  const { user, token } = getAuth(req);

  if (method === 'GET' && path === '/api/health') {
    return json(res, 200, { ok: true, service: 'acolyte', stats: stats() });
  }

  if (method === 'GET' && path === '/api/stats') {
    const s = stats();
    return json(res, 200, { conversations: s.conversations, dossiers: s.dossiers });
  }

  if (method === 'GET' && path === '/api/auth/me') {
    return json(res, 200, { user: publicUser(user), authenticated: Boolean(user) });
  }

  if (method === 'POST' && path === '/api/auth/signup') {
    const body = await readBody(req);
    const newUser = createUser({
      email: body.email,
      password: body.password,
      name: body.name,
    });
    const newToken = createSession(newUser.id);
    return json(
      res,
      201,
      { user: publicUser(newUser), authenticated: true },
      { 'Set-Cookie': sessionCookie(newToken, isSecure(req)) },
    );
  }

  if (method === 'POST' && path === '/api/auth/login') {
    const body = await readBody(req);
    const found = verifyCredentials(body.email, body.password);
    if (!found) {
      return json(res, 401, { error: 'E-mail ou mot de passe incorrect.' });
    }
    const newToken = createSession(found.id);
    return json(
      res,
      200,
      { user: publicUser(found), authenticated: true },
      { 'Set-Cookie': sessionCookie(newToken, isSecure(req)) },
    );
  }

  if (method === 'POST' && path === '/api/auth/logout') {
    destroySession(token);
    return json(res, 200, { ok: true }, { 'Set-Cookie': clearCookie() });
  }

  if (method === 'POST' && path === '/api/auth/forgot') {
    const body = await readBody(req);
    const email = String(body.email || '').trim();
    const exists = Boolean(findUserByEmail(email));
    return json(res, 200, {
      ok: true,
      exists,
      message: exists
        ? 'Lien envoyé. Ouvre-le sur ce téléphone : ton analyse reprendra là où tu l’as laissée. (Démo : aucun e-mail réel n’est envoyé.)'
        : 'Si un compte existe avec cet e-mail, un lien vient d’être envoyé. (Démo : aucun e-mail réel n’est envoyé.)',
    });
  }

  if (method === 'POST' && path === '/api/analyze') {
    const body = await readBody(req, 9_000_000);
    const analysis = await analyzeConversation(body);
    const payload = sanitizeDossierPayload(analysis, body);
    let saved = null;
    if (user) {
      saved = addDossier(user.id, { ...payload, id: randomUUID(), createdAt: new Date().toISOString() });
    } else {
      saved = { ...payload, id: randomUUID(), createdAt: new Date().toISOString() };
    }
    return json(res, 200, { dossier: publicDossier(saved), authenticated: Boolean(user) });
  }

  if (method === 'GET' && path === '/api/dossiers') {
    if (!user) return json(res, 401, { error: 'Connecte-toi pour accéder à tes dossiers.' });
    return json(res, 200, { dossiers: listDossiers(user.id).map(publicDossier) });
  }

  if (method === 'POST' && path === '/api/dossiers/import') {
    if (!user) return json(res, 401, { error: 'Connecte-toi pour importer tes dossiers.' });
    const body = await readBody(req, 1_000_000);
    const incoming = Array.isArray(body.dossiers) ? body.dossiers.slice(0, 80) : [];
    const existing = new Set(listDossiers(user.id).map((d) => d.id));
    const saved = [];
    for (const raw of incoming) {
      if (!raw || typeof raw !== 'object' || existing.has(raw.id)) continue;
      const record = addDossier(user.id, {
        id: typeof raw.id === 'string' ? raw.id : randomUUID(),
        userName: String(raw.userName || '').slice(0, 40),
        herName: String(raw.herName || 'Elle').slice(0, 40),
        app: String(raw.app || 'Snapchat').slice(0, 20),
        problem: String(raw.problem || 'relancer').slice(0, 30),
        goal: String(raw.goal || 'date').slice(0, 30),
        lastSeen: String(raw.lastSeen || 'today').slice(0, 20),
        messages: Array.isArray(raw.messages)
          ? raw.messages.slice(-80).map((m) => ({ me: Boolean(m?.me), text: String(m?.text || '').slice(0, 2000) }))
          : [],
        interest: Number(raw.interest) || 50,
        mood: raw.mood || null,
        signals: Array.isArray(raw.signals) ? raw.signals.slice(0, 8) : [],
        profile: raw.profile || null,
        reply: String(raw.reply || '').slice(0, 600),
        alternates: Array.isArray(raw.alternates) ? raw.alternates.slice(0, 4).map((x) => String(x).slice(0, 600)) : [],
        why: String(raw.why || '').slice(0, 800),
        styleNote: String(raw.styleNote || '').slice(0, 300),
        plan: Array.isArray(raw.plan) ? raw.plan.slice(0, 4) : [],
        confidence: Number(raw.confidence) || 60,
        source: String(raw.source || 'local').slice(0, 10),
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      });
      saved.push(publicDossier(record));
    }
    return json(res, 200, { dossiers: listDossiers(user.id).map(publicDossier), imported: saved.length });
  }

  const dossierMatch = path.match(/^\/api\/dossiers\/([a-zA-Z0-9-]+)(?:\/(reply|rewrite))?$/);
  if (dossierMatch) {
    const [, id, action] = dossierMatch;
    if (!user) return json(res, 401, { error: 'Connecte-toi pour accéder à ce dossier.' });
    const dossier = getDossier(user.id, id);
    if (!dossier) return json(res, 404, { error: 'Dossier introuvable.' });

    if (method === 'DELETE' && !action) {
      deleteDossier(user.id, id);
      return json(res, 200, { ok: true });
    }

    if (method === 'POST' && action === 'reply') {
      const body = await readBody(req);
      const result = await regenerateReply(dossier, body.mode === 'rewrite' ? 'alternate' : 'alternate');
      const updated = updateDossier(user.id, id, {
        reply: result.reply,
        alternates: result.alternates || dossier.alternates,
        why: result.why || dossier.why,
        styleNote: result.styleNote || dossier.styleNote,
        updatedAt: new Date().toISOString(),
      });
      return json(res, 200, { dossier: publicDossier(updated) });
    }

    if (method === 'POST' && action === 'rewrite') {
      const body = await readBody(req);
      const draft = String(body.draft || '').slice(0, 600);
      if (!draft.trim()) return json(res, 400, { error: 'Écris d’abord ton message.' });
      const result = rewriteDraft(draft, dossier);
      return json(res, 200, result);
    }
  }

  if (method === 'POST' && path === '/api/rewrite') {
    const body = await readBody(req);
    const draft = String(body.draft || '').slice(0, 600);
    if (!draft.trim()) return json(res, 400, { error: 'Écris d’abord ton message.' });
    return json(res, 200, rewriteDraft(draft));
  }

  if (method === 'POST' && path === '/api/reply') {
    const body = await readBody(req);
    const messages = Array.isArray(body.messages) ? body.messages.slice(-80) : [];
    if (!messages.length) return json(res, 400, { error: 'Aucune conversation à relire.' });
    const result = await regenerateReply(
      {
        herName: String(body.herName || 'Elle').slice(0, 40),
        app: String(body.app || 'Snapchat').slice(0, 20),
        problem: String(body.problem || 'relancer').slice(0, 30),
        goal: String(body.goal || 'date').slice(0, 30),
        lastSeen: String(body.lastSeen || 'today').slice(0, 20),
        messages,
        reply: String(body.reply || '').slice(0, 600),
        alternates: Array.isArray(body.alternates) ? body.alternates.slice(0, 4).map((x) => String(x).slice(0, 600)) : [],
      },
      'alternate',
    );
    return json(res, 200, result);
  }

  if (method === 'POST' && path === '/api/subscribe') {
    const body = await readBody(req);
    const plan = body.plan === 'month' ? 'month' : 'week';
    const vox = Boolean(body.vox);
    const amount = plan === 'month' ? (vox ? 24.99 : 19.99) : vox ? 7.99 : 5.99;
    const subscription = {
      plan,
      vox,
      amount,
      status: 'active',
      startedAt: new Date().toISOString(),
      renewsAt: new Date(Date.now() + (plan === 'month' ? 30 : 7) * 24 * 3600 * 1000).toISOString(),
      canceledAt: null,
    };
    if (user) updateSubscription(user.id, subscription);
    return json(res, 200, { subscription, authenticated: Boolean(user) });
  }

  if (method === 'POST' && path === '/api/subscription/cancel') {
    if (!user) return json(res, 200, { ok: true, guest: true });
    const sub = user.subscription;
    if (!sub) return json(res, 400, { error: 'Aucun abonnement actif.' });
    const updated = updateSubscription(user.id, {
      ...sub,
      status: 'canceled',
      canceledAt: new Date().toISOString(),
    });
    return json(res, 200, { subscription: publicUser(updated).subscription });
  }

  if (method === 'DELETE' && path === '/api/me') {
    if (!user) return json(res, 401, { error: 'Connecte-toi pour supprimer ton compte.' });
    deleteUserData(user.id);
    return json(res, 200, { ok: true }, { 'Set-Cookie': clearCookie() });
  }

  if (method === 'POST' && path === '/api/contact') {
    const body = await readBody(req);
    const email = String(body.email || '').trim();
    const message = String(body.message || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return json(res, 400, { error: 'Adresse e-mail invalide.' });
    }
    if (message.length < 5) {
      return json(res, 400, { error: 'Ton message est un peu court.' });
    }
    saveContact({ email, message });
    return json(res, 200, { ok: true, message: 'Message bien reçu. On te répond sous 48 h ouvrées.' });
  }

  return json(res, 404, { error: 'Route API inconnue.' });
}

function servePublic(req, res, pathname) {
  let rel = pathname;
  if (rel.endsWith('/')) rel += 'index.html';
  const target = resolve(PUBLIC_DIR, `.${rel}`);
  if (target !== PUBLIC_DIR && !target.startsWith(PUBLIC_DIR + sep)) {
    return html(res, 403, '<h1>403</h1>');
  }
  if (!existsSync(target) || !statSync(target).isFile()) return false;
  const ext = extname(target).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const cache = ext === '.html' ? 'no-cache' : 'public, max-age=3600';
  const body = readFileSync(target);
  send(res, 200, { 'Content-Type': type, 'Cache-Control': cache }, body);
  return true;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname.replace(/\/+$/, '') || '/');
  const method = req.method || 'GET';

  try {
    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }

    if (method !== 'GET' && method !== 'HEAD') {
      return html(res, 405, '<h1>405</h1>');
    }

    // Clean page routes rendered server-side.
    if (pathname === '/guides') return html(res, 200, renderGuidesIndex());
    const guideMatch = pathname.match(/^\/guides\/([a-z0-9-]+)$/);
    if (guideMatch) {
      const page = renderGuide(guideMatch[1]);
      return page ? html(res, 200, page) : html(res, 404, render404());
    }
    const legalMatch = pathname.match(/^\/legal\/([a-z0-9-]+)$/);
    if (legalMatch) {
      const page = renderLegal(legalMatch[1]);
      return page ? html(res, 200, page) : html(res, 404, render404());
    }
    if (pathname === '/aide') return html(res, 200, renderAide());
    if (pathname === '/histoires') return html(res, 200, renderHistoiresIndex());
    const histoireMatch = pathname.match(/^\/histoires\/([a-z0-9-]+)$/);
    if (histoireMatch) {
      const page = renderHistoire(histoireMatch[1]);
      return page ? html(res, 200, page) : html(res, 404, render404());
    }

    // Friendly URL mapping for app pages.
    const pages = {
      '/': '/index.html',
      '/quiz': '/quiz.html',
      '/app': '/app.html',
      '/login': '/login.html',
      '/signup': '/login.html',
      '/forgot-password': '/login.html',
      '/manifest.webmanifest': '/manifest.webmanifest',
    };
    if (pages[pathname]) {
      const served = servePublic(req, res, pages[pathname]);
      if (served) return;
    }

    if (servePublic(req, res, pathname === '/' ? '/index.html' : pathname)) return;

    // Fallback 404.
    if (pathname.startsWith('/api/')) return json(res, 404, { error: 'Route inconnue.' });
    if (req.headers.accept && !req.headers.accept.includes('text/html')) {
      return send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not found');
    }
    return html(res, 404, render404());
  } catch (err) {
    const status = Number(err?.status) || 500;
    const message = status < 500 ? err.message : 'Une erreur est survenue. Réessaie dans un instant.';
    if (status >= 500) console.error('[server]', err);
    if (res.headersSent) return res.end();
    if (pathname.startsWith('/api/')) return json(res, status, { error: message });
    return html(res, status, `<h1>${status}</h1><p>${message}</p>`);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Acolyte running → http://localhost:${PORT}`);
});
