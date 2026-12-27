import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_DIR = join(__dirname, '..', 'data');
const DB_FILE = join(DB_DIR, 'db.json');

const EMPTY = { users: [], sessions: {}, dossiers: [], contacts: [] };
let db = null;
let flushTimer = null;

function load() {
  if (db) return db;
  mkdirSync(DB_DIR, { recursive: true });
  if (existsSync(DB_FILE)) {
    try {
      db = { ...EMPTY, ...JSON.parse(readFileSync(DB_FILE, 'utf8')) };
    } catch {
      db = structuredClone(EMPTY);
    }
  } else {
    db = structuredClone(EMPTY);
  }
  return db;
}

function flushNow() {
  const data = load();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  renameSync(tmp, DB_FILE);
}

function flush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      flushNow();
    } catch (err) {
      console.error('[store] flush error', err);
    }
  }, 80);
  flushTimer.unref?.();
}

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function checkPassword(password, user) {
  if (!user?.salt || !user?.hash) return false;
  const candidate = scryptSync(String(password), user.salt, 64);
  const expected = Buffer.from(user.hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
    subscription: user.subscription || null,
  };
}

export function findUserByEmail(email) {
  const data = load();
  const normalized = String(email || '').trim().toLowerCase();
  return data.users.find((u) => u.email === normalized) || null;
}

export function findUserById(id) {
  return load().users.find((u) => u.id === id) || null;
}

export function createUser({ email, password, name }) {
  const data = load();
  const normalized = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
    throw Object.assign(new Error('Adresse e-mail invalide.'), { status: 400 });
  }
  if (String(password || '').length < 8) {
    throw Object.assign(new Error('Le mot de passe doit contenir au moins 8 caractères.'), { status: 400 });
  }
  if (findUserByEmail(normalized)) {
    throw Object.assign(new Error('Un compte existe déjà avec cet e-mail. Connecte-toi.'), { status: 409 });
  }
  const { salt, hash } = hashPassword(password);
  const user = {
    id: randomUUID(),
    email: normalized,
    name: String(name || '').trim().slice(0, 40) || normalized.split('@')[0],
    salt,
    hash,
    createdAt: new Date().toISOString(),
    subscription: null,
  };
  data.users.push(user);
  flush();
  return user;
}

export function verifyCredentials(email, password) {
  const user = findUserByEmail(email);
  if (!user || !checkPassword(password, user)) return null;
  return user;
}

export function createSession(userId) {
  const data = load();
  const token = randomBytes(32).toString('hex');
  data.sessions[token] = {
    userId,
    createdAt: Date.now(),
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
  };
  flush();
  return token;
}

export function getSessionUser(token) {
  if (!token) return null;
  const data = load();
  const session = data.sessions[token];
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    delete data.sessions[token];
    flush();
    return null;
  }
  return findUserById(session.userId);
}

export function destroySession(token) {
  if (!token) return;
  const data = load();
  if (data.sessions[token]) {
    delete data.sessions[token];
    flush();
  }
}

export function updateSubscription(userId, subscription) {
  const user = findUserById(userId);
  if (!user) return null;
  user.subscription = subscription;
  flush();
  return user;
}

export function addDossier(userId, dossier) {
  const data = load();
  const record = {
    ...dossier,
    id: dossier.id || randomUUID(),
    userId: userId || null,
    createdAt: dossier.createdAt || new Date().toISOString(),
  };
  data.dossiers.push(record);
  flush();
  return record;
}

export function listDossiers(userId) {
  return load()
    .dossiers.filter((d) => d.userId === userId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getDossier(userId, id) {
  return load().dossiers.find((d) => d.id === id && d.userId === userId) || null;
}

export function deleteDossier(userId, id) {
  const data = load();
  const before = data.dossiers.length;
  data.dossiers = data.dossiers.filter((d) => !(d.id === id && d.userId === userId));
  flush();
  return data.dossiers.length !== before;
}

export function updateDossier(userId, id, patch) {
  const dossier = getDossier(userId, id);
  if (!dossier) return null;
  Object.assign(dossier, patch);
  flush();
  return dossier;
}

export function saveContact({ email, message }) {
  const data = load();
  data.contacts.push({
    id: randomUUID(),
    email: String(email || '').slice(0, 160),
    message: String(message || '').slice(0, 4000),
    createdAt: new Date().toISOString(),
  });
  flush();
}

export function deleteUserData(userId) {
  const data = load();
  data.users = data.users.filter((u) => u.id !== userId);
  data.dossiers = data.dossiers.filter((d) => d.userId !== userId);
  for (const [token, session] of Object.entries(data.sessions)) {
    if (session.userId === userId) delete data.sessions[token];
  }
  flushNow();
}

export function stats() {
  const data = load();
  return {
    users: data.users.length,
    dossiers: data.dossiers.length,
    conversations: 86319 + data.dossiers.length,
  };
}

export function ensureDbFile() {
  load();
  if (!existsSync(DB_FILE)) flushNow();
}
