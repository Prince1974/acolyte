import { createHash } from 'node:crypto';

export const APPS = ['Snapchat', 'Instagram', 'TikTok', 'WhatsApp', 'Tinder', 'Hinge', 'Bumble', 'SMS'];

export const PROBLEMS = {
  relancer: {
    label: 'Je sais pas comment la relancer',
    short: 'Relancer',
    mood: 'doute',
  },
  'trois-mots': {
    label: 'Elle répond en trois mots',
    short: 'Trois mots',
    mood: 'ennuyee',
  },
  'laisse-en-vu': {
    label: "Elle m'a laissé en vu",
    short: 'Laissé en vu',
    mood: 'froide',
  },
  'chaude-froide': {
    label: 'Elle est chaude puis froide',
    short: 'Chaude-froide',
    mood: 'montagnes',
  },
  'pas-voir': {
    label: 'Pas moyen de la voir',
    short: 'Pas de date',
    mood: 'reporte',
  },
};

export const GOALS = {
  date: 'Un date cette semaine',
  repondre: "Qu'elle me réponde",
  voir: 'La voir une seule fois pour commencer',
  serieux: 'Que ça devienne sérieux',
};

const MOODS = {
  test: {
    label: 'Elle teste',
    text: "Elle te teste : elle veut voir si tu tiens ta position ou si tu te justifies. C'est un bon signe, pas un piège.",
  },
  ennuyee: {
    label: 'Elle s’ennuie',
    text: "Ses réponses courtes ne sont pas un non. C'est juste que la conversation ne lui donne rien à quoi rebondir.",
  },
  froide: {
    label: 'Elle refroidit',
    text: "Tu portes la conversation à deux. Elle n'est pas fâchée : elle a simplement l'impression que tu cours après.",
  },
  montagnes: {
    label: 'Montagnes russes',
    text: "Elle s'emballe quand tu es disponible et se ferme quand tu deviens acquis. Elle aime le frisson, pas encore la régularité.",
  },
  reporte: {
    label: 'Elle repousse',
    text: "Ce n'est pas un refus, c'est un manque de créneau clair. Une demande large appelle toujours un « on verra ».",
  },
  receptive: {
    label: 'Elle est réceptive',
    text: "Elle joue le jeu et te laisse de la place. Il manque juste ton next move, clair et sans hésitation.",
  },
  decline: {
    label: 'Elle se ferme',
    text: "Elle a dit non, et insister maintenant la ferait fuir. La seule bonne carte, c'est de lâcher prise avec classe.",
  },
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function cleanText(t) {
  return String(t || '').replace(/\s+/g, ' ').trim();
}

export function parseMessages(input) {
  const raw = Array.isArray(input) ? input : [];
  const messages = raw
    .map((m) => ({
      me: Boolean(m?.me),
      text: cleanText(m?.text),
    }))
    .filter((m) => m.text.length > 0 && m.text.length <= 2000)
    .slice(-80);
  return messages;
}

export function parseRawConversation(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const prefixRe = /^(moi|toi|me|elle|lui|her|she)\s*:/i;
  if (!lines.some((l) => prefixRe.test(l))) {
    return parseMessages(lines.slice(-80).map((t, i) => ({ me: i % 2 === 1, text: t })));
  }
  const messages = [];
  for (const line of lines) {
    const m = line.match(/^(moi|toi|me|elle|lui|her|she)\s*:\s*(.+)$/i);
    if (m) {
      const me = /^(moi|toi|me)$/i.test(m[1]);
      messages.push({ me, text: cleanText(m[2]) });
    } else if (messages.length) {
      const last = messages[messages.length - 1];
      last.text = cleanText(`${last.text} ${line}`);
    } else {
      messages.push({ me: false, text: cleanText(line) });
    }
  }
  return parseMessages(messages);
}

function stats(messages) {
  const her = messages.filter((m) => !m.me);
  const me = messages.filter((m) => m.me);
  const herTexts = her.map((m) => m.text);
  const myTexts = me.map((m) => m.text);
  const avgHerLen = herTexts.length
    ? herTexts.reduce((a, t) => a + t.length, 0) / herTexts.length
    : 0;
  const avgMyLen = myTexts.length
    ? myTexts.reduce((a, t) => a + t.length, 0) / myTexts.length
    : 0;
  const questionCount = herTexts.filter((t) => t.includes('?')).length;
  const dryCount = herTexts.filter((t) =>
    /^(ok+|ok\.|mdr+|haha+|ptdr|lol|xd|oui|ouais|nn|non|bof|ah|ah ok|d'accord|rien|ça va|ca va|mmh|mouais|si|super|cool|tant mieux)[\s.!?]*$/i.test(
      t.trim(),
    ),
  ).length;
  const emojiCount = herTexts.reduce(
    (a, t) => a + (t.match(/\p{Extended_Pictographic}/gu)?.length || 0),
    0,
  );
  const last = messages[messages.length - 1];
  const initiatedByHer = Boolean(messages[0] && !messages[0].me);
  const lastFromMe = Boolean(last && last.me);
  const lastFromHer = Boolean(last && !last.me);
  const myEmoji = myTexts.join(' ').match(/\p{Extended_Pictographic}/gu)?.length || 0;
  const mostlyLower =
    myTexts.length > 0 &&
    myTexts.filter((t) => t[0] === t[0]?.toLowerCase()).length >= myTexts.length / 2;
  const lastHerText = [...messages].reverse().find((m) => !m.me)?.text || '';
  return {
    her,
    me,
    herTexts,
    myTexts,
    avgHerLen,
    avgMyLen,
    questionCount,
    dryCount,
    emojiCount,
    last,
    initiatedByHer,
    lastFromMe,
    lastFromHer,
    myEmoji,
    mostlyLower,
    lastHerText,
  };
}

function computeInterest(s, ctx) {
  let score = 46;
  if (s.avgHerLen >= 45) score += 12;
  else if (s.avgHerLen >= 25) score += 7;
  else if (s.avgHerLen > 0 && s.avgHerLen < 10) score -= 7;

  score += Math.min(12, s.questionCount * 5);
  score += Math.min(7, s.emojiCount * 2);
  if (s.initiatedByHer) score += 6;
  if (s.lastFromHer) score += 7;
  else if (s.lastFromMe) score -= 6;
  score -= Math.min(28, s.dryCount * 8);

  if (ctx.problem === 'laisse-en-vu') score = Math.min(score, 56);
  if (ctx.problem === 'trois-mots') score = Math.min(score, 52);
  if (ctx.problem === 'chaude-froide') score = Math.min(score, 68);
  if (ctx.lastSeen === '3days') score -= 8;
  if (ctx.lastSeen === 'yesterday') score -= 3;
  if (ctx.lastSeen === 'now' && s.lastFromHer) score += 5;
  if (ctx.lastSeen === 'encore' && s.her.length >= 2) score += 4;

  return clamp(Math.round(score), 14, 94);
}

function determineMood(s, ctx) {
  if (
    s.lastHerText &&
    /^(non|nn|nope|nan|pas envie|pas dispo|ça va pas|ca va pas|jsp|je sais pas)[\s.!?]*$/i.test(
      s.lastHerText.trim(),
    )
  ) {
    return 'decline';
  }
  if (ctx.problem === 'laisse-en-vu' || (s.lastFromMe && ['yesterday', '3days'].includes(ctx.lastSeen))) {
    return 'froide';
  }
  if (ctx.problem === 'trois-mots' || s.dryCount >= 2) return 'ennuyee';
  if (ctx.problem === 'chaude-froide') return 'montagnes';
  if (ctx.problem === 'pas-voir') return 'reporte';
  if (s.lastFromMe) return 'test';
  if (s.questionCount > 0 || s.emojiCount > 0 || s.avgHerLen > 25) return 'receptive';
  return 'test';
}

function buildSignals(s, ctx, interest) {
  const signals = [];
  signals.push({
    ok: s.questionCount > 0,
    text: s.questionCount > 0 ? 'Elle te pose des questions' : 'Elle ne te pose jamais de question',
  });
  signals.push({
    ok: s.avgHerLen >= 20,
    text:
      s.avgHerLen >= 20
        ? 'Ses messages sont développés'
        : s.her.length
          ? 'Ses réponses tiennent en quelques mots'
          : 'Elle ne t’a pas encore répondu',
  });
  signals.push({
    ok: s.dryCount <= 1,
    text: s.dryCount <= 1 ? 'Ton chaleureux, elle met de l’énergie' : 'Plusieurs réponses sèches d’affilée',
  });
  signals.push({
    ok: s.initiatedByHer || s.lastFromHer,
    text: s.initiatedByHer
      ? 'C’est elle qui a lancé la conversation'
      : s.lastFromHer
        ? 'Elle a envoyé le dernier message'
        : 'Tu portes la conversation',
  });
  signals.push({
    ok: interest >= 55,
    text: interest >= 55 ? 'Elle laisse la porte ouverte' : 'Elle te laisse en vu ou répond par politesse',
  });
  return signals;
}

function truncate(text, len) {
  const t = cleanText(text);
  return t.length > len ? `${t.slice(0, len - 1).trim()}…` : t;
}

function hashPick(texts, salt) {
  const h = createHash('sha1').update(`${salt}|${texts.join('|')}`).digest();
  return h[0] % 3;
}

function adaptStyle(text, s) {
  let out = text;
  if (s.mostlyLower) out = out.charAt(0).toLowerCase() + out.slice(1);
  if (s.myEmoji === 0) out = out.replace(/\s*\p{Extended_Pictographic}+/gu, '').replace(/ +([,.!?])/g, '$1').trim();
  return out;
}

const RELANCE_TEMPLATES = {
  relancer: [
    "j'allais t'écrire un truc nul, puis je me suis dit que t'avais mérité mieux. tu fais quoi ce soir ?",
    "je pensais à un truc : t'es plutôt team resto ou team balade au soleil ?",
    "bon, j'arrête de faire semblant d'être débordé. jeudi 19h, tu me racontes ta semaine ?",
  ],
  'trois-mots': [
    "j'ai l'impression de parler à un bot 😂 envoie-moi un vrai message, raconte ta journée",
    "trois mots ? t'as peur de te dévoiler ou t'es juste timide ?",
    "ok je vois le niveau. je te pose une question, t'as intérêt à répondre en trois mots minimum : c'est quoi ton pire date ?",
  ],
  'laisse-en-vu': [
    "t'as fini de bouder ? je t'emmène boire un verre samedi, tu me racontes ce qui t'a fait disparaître",
    "bon. t'as eu le temps de réfléchir ou je te manque déjà ?",
    "je vais faire semblant de croire que t'étais débordée. vendredi 19h, tu me prouves le contraire ?",
  ],
  'chaude-froide': [
    "t'as le thermostat capricieux 😏 c'est pas grave, samedi 20h je te réchauffe autour d'un verre",
    "j'aime bien quand tu es imprévisible. on arrête les montagnes russes : jeudi 19h ?",
    "ok madame je-suis-chaude-puis-froide, on règle ça en vrai. dispo quand cette semaine ?",
  ],
  'pas-voir': [
    "je te propose un truc simple : jeudi 19h, un verre, une heure max. t'es libre ?",
    "on arrête les « on verra ». mardi 18h30, je connais un bar trop bien, je t'envoie l'adresse ?",
    "pas besoin de bloquer toute ta soirée : café de 20 min samedi matin, tu repars quand tu veux",
  ],
};

const WHY = {
  relancer:
    "Tu n'attends pas qu'elle te trouve. Tu proposes un créneau précis, léger, sans reproche : elle n'a rien à inventer pour répondre.",
  'trois-mots':
    "Tu montres que son « ok » ne te convainc pas, sans lui faire de procès. Le ton pique, la question ouverte l'oblige à s'investir.",
  'laisse-en-vu':
    "Tu ne cours pas après. Tu retournes la situation avec une proposition qui montre que ton temps compte aussi.",
  'chaude-froide':
    "Tu nommes son comportement en jouant, tu ne te justifies pas, et tu réorientes vers un vrai créneau.",
  'pas-voir':
    "Tu retires la pression de la grande demande. Un créneau court et précis est beaucoup plus facile à accepter qu'un « on se voit ? ».",
};

const WHY_HER = {
  question: "Elle t'a posé une question : tu y réponds en une ligne, puis tu relances avec une proposition concrète. Tu gardes le contrôle de la suite.",
  teasing: "Tu rebondis sur sa vanne sans te défendre. Tu montres que tu as du répondant et tu emmènes la conversation vers un vrai créneau.",
  dry: "Tu ne laisses pas mourir la conversation : tu retournes son message sec avec humour et tu proposes quelque chose de simple.",
  decline: "Elle a dit non : tu lâches prise avec légèreté. C'est paradoxalement ce qui te rend désirable et ce qui garde la porte ouverte.",
  generic: "Tu montres que tu as lu son message, tu restes léger, et tu termines par une proposition claire. Pas de « pourquoi tu réponds pas ».",
};

function replyTemplates(s, ctx) {
  const herLast = s.lastHerText;
  const lower = herLast.toLowerCase();
  const active = s.lastFromHer && herLast;

  if (active && /^(non|nn|nope|nan|pas envie|pas dispo|jsp|je sais pas|on verra|peut[- ]être)[\s.!?]*$/i.test(herLast.trim())) {
    return {
      category: 'decline',
      why: WHY_HER.decline,
      replies: [
        "ok je respecte. si ça change, tu sais où me trouver 🙌",
        "pas de souci. la prochaine fois que t'es libre, préviens-moi avant que je sois pris 😏",
        "dommage pour toi, j'avais un bon plan. une prochaine peut-être",
      ],
    };
  }

  if (active) {
    if (/^(ok+|ok\.|d'accord|ah ok|mmh|mouais|bof|oui|si)[\s.!?]*$/i.test(herLast.trim())) {
      return {
        category: 'dry',
        why: WHY_HER.dry,
        replies: [
          "« ok. » c'est ton message le plus long ? 😂 je te proposes un truc : jeudi 19h, un verre",
          "j'ai connu des réponses plus emballées 😏 raconte-moi un truc que t'as pas dit à tout le monde",
          "si tu me parles comme ça, je vais croire que tu boudes. un verre samedi pour laver ça ?",
        ],
      };
    }
    if (/(où|ou) (t'|tu) (étais|etais)|t'étais où|tu étais où/i.test(herLast)) {
      return {
        category: 'teasing',
        why: WHY_HER.teasing,
        replies: [
          "tu surveilles mes soirées maintenant ? 😏 viens samedi, je te raconte",
          "j'étais en mission secrete. rendez-vous samedi 20h, je te debriefe 😌",
          "ça m'arrive de vivre sans téléphone 😌 t'es libre quand pour me rattraper ?",
        ],
      };
    }
    if (/(mdr|ptdr|haha+|lol|xd|😂|🤣)/i.test(lower)) {
      return {
        category: 'teasing',
        why: WHY_HER.teasing,
        replies: [
          "j'adore te faire rire. on continue samedi autour d'un verre ? 😏",
          "je te fais rire même par texto, imagine en vrai. t'es libre jeudi soir ?",
          "c'est ma spécialité. dispo samedi pour un rappel en direct ?",
        ],
      };
    }
    if (/(merci|c'est gentil|trop mignon|chou)/i.test(lower)) {
      return {
        category: 'teasing',
        why: WHY_HER.teasing,
        replies: [
          "avec plaisir. tu me remercieras autour d'un verre 😏",
          "je t'en prie. dis-moi juste quand tu me laisses t'inviter",
          "c'est normal. et si tu veux la version en vrai, jeudi 19h ?",
        ],
      };
    }
    if (/(t'es|tu es) (chiant|relou|lourd|bête|bete|nul)/i.test(lower)) {
      return {
        category: 'teasing',
        why: WHY_HER.teasing,
        replies: [
          "et pourtant tu réponds toujours 😏 je prends ça comme un oui",
          "je sais, c'est pour ça que tu me parles encore. dispo samedi ?",
          "c'est mon charme naturel. un verre jeudi pour te prouver le contraire ?",
        ],
      };
    }
    if (/(ça va|ca va|salut|coucou|hey|yo|quoi de neuf)/i.test(lower)) {
      return {
        category: 'question',
        why: WHY_HER.question,
        replies: [
          "mieux maintenant que tu m'écris 😌 et toi, tu fais quoi de beau cette semaine ?",
          "ça va bien, j'ai un trou jeudi soir d'ailleurs. t'es libre ?",
          "nickel. raconte-moi un truc que t'as fait cette semaine, je te dis si tu mérites un date",
        ],
      };
    }
    if (/\?/.test(herLast)) {
      return {
        category: 'question',
        why: WHY_HER.question,
        replies: [
          `j'allais te demander la même chose 😏 pour te répondre en vrai : jeudi 19h, un verre ?`,
          "bonne question. je te réponds en vrai autour d'un verre, t'es libre samedi ?",
          "je garde la réponse pour le date. dis-moi juste quand 😏",
        ],
      };
    }
    return {
      category: 'generic',
      why: WHY_HER.generic,
      replies: [
        `« ${truncate(herLast, 38)} » ça mérite mieux qu'un texto. t'es libre jeudi soir ?`,
        "j'aime bien ta façon de répondre 😏 raconte-moi la suite autour d'un verre samedi ?",
        "tu m'intrigues. je propose une chose simple : jeudi 19h, 1h, on verra bien",
      ],
    };
  }

  const key = PROBLEMS[ctx.problem] ? ctx.problem : 'relancer';
  const templates = RELANCE_TEMPLATES[key];
  const idx = hashPick(s.herTexts, `${ctx.problem}|${ctx.goal}`);
  const ordered = [templates[idx], templates[(idx + 1) % 3], templates[(idx + 2) % 3]];
  const goalTweak =
    ctx.goal === 'serieux'
      ? "j'aimerais bien qu'on se voie vraiment cette semaine. t'es libre jeudi 19h ?"
      : ctx.goal === 'repondre'
        ? "bon, t'as cinq minutes pour me dire ce que tu fais ce soir ?"
        : null;
  return {
    category: key,
    why: WHY[key],
    replies: goalTweak && key === 'relancer' ? [goalTweak, ...ordered.slice(0, 2)] : ordered,
    goalTweak,
  };
}

function archetype(ctx, reflex) {
  const total = reflex?.total || 0;
  const good = reflex?.good || 0;
  if (total === 0) return { name: 'Le sincère qui apprend vite', tag: 'Tu pars de loin, mais tu écoutes.' };
  const ratio = good / total;
  if (ratio >= 0.99) return { name: 'Le joueur sûr de lui', tag: 'Tu ne te justifies pas, tu proposes.' };
  if (ratio >= 0.5) return { name: 'Le sincère qui apprend vite', tag: 'Tu as les bons réflexes, il reste deux automatismes à casser.' };
  return { name: 'Le sincère à recalibrer', tag: 'Ta bonne intention est là. On va juste arrêter de te justifier.' };
}

function decisionAdvice(interest, moodKey, ctx, s) {
  const name = ctx.herName ? ctx.herName : 'Elle';
  const plan = [];
  if (moodKey === 'froide' || moodKey === 'decline') {
    plan.push(
      { when: 'Maintenant', text: `Réponds en dernier, court, léger. N’envoie pas de deuxième message avant 48h.` },
      { when: 'Dans 48h', text: `Relance ${name} avec la proposition ci-dessus, un créneau précis et sans reproche.` },
    );
  } else if (moodKey === 'ennuyee') {
    plan.push(
      { when: 'Maintenant', text: `Envoie une proposition concrète plutôt qu’une question de plus.` },
      { when: 'Réponse positive', text: `Fixe le lieu et l’heure sans demander son avis sur tout.` },
    );
  } else if (moodKey === 'montagnes') {
    plan.push(
      { when: 'Maintenant', text: `Propose un créneau et laisse-la répondre. Ne double pas si elle met du temps.` },
      { when: 'Avant le date', text: `Reste léger, pas de « t’es sûre ? » ni de rappel de son humeur.` },
    );
  } else if (moodKey === 'receptive') {
    plan.push(
      { when: 'Maintenant', text: `C’est le bon moment : propose un créneau clair dans les 3 prochains jours.` },
      { when: 'Après le oui', text: `Confirme l’heure et le lieu, puis arrête de remplir la conversation.` },
    );
  } else {
    plan.push(
      { when: 'Maintenant', text: `Envoie la réponse ci-dessus telle quelle. Elle est calibrée pour son dernier message.` },
      { when: 'Si elle répond', text: `Rebondis une fois, puis propose un créneau concret.` },
    );
  }
  return {
    plan,
    confidence: clamp(58 + Math.round((interest - 50) / 3) + (s.lastFromHer ? 6 : 0), 42, 91),
  };
}

function localAnalysis(ctx, messages) {
  const s = stats(messages);
  const interest = computeInterest(s, ctx);
  const moodKey = determineMood(s, ctx);
  const mood = MOODS[moodKey];
  const signals = buildSignals(s, ctx, interest);
  const templates = replyTemplates(s, ctx);
  const profile = archetype(ctx, ctx.reflex);
  const advice = decisionAdvice(interest, moodKey, ctx, s);
  const adapt = (t) => adaptStyle(t, s);
  const replies = templates.replies.map(adapt);
  const styleNote = s.myEmoji > 0
    ? 'Ton style : phrases courtes, emojis gardés.'
    : 'Ton style : phrases courtes, sans emoji.';
  return {
    source: 'local',
    interest,
    mood: { key: moodKey, label: mood.label, text: mood.text },
    signals,
    profile,
    reply: replies[0],
    alternates: replies.slice(1),
    why: templates.why,
    styleNote,
    plan: advice.plan,
    confidence: advice.confidence,
    herName: ctx.herName || 'Elle',
    app: ctx.app || 'Snapchat',
    problem: ctx.problem || 'relancer',
    goal: ctx.goal || 'date',
  };
}

function llmConfig() {
  const key = process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY || process.env.GROQ_API_KEY || '';
  if (!key) return null;
  const base =
    process.env.LLM_BASE_URL ||
    (process.env.OPENROUTER_API_KEY
      ? 'https://openrouter.ai/api/v1'
      : process.env.GROQ_API_KEY
        ? 'https://api.groq.com/openai/v1'
        : 'https://api.openai.com/v1');
  const model =
    process.env.LLM_MODEL ||
    (process.env.OPENROUTER_API_KEY ? 'openai/gpt-4o-mini' : process.env.GROQ_API_KEY ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini');
  return { key, base, model };
}

const IMAGE_DATA_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[a-zA-Z0-9+/=]+$/;

async function transcribeImages(images) {
  const list = (Array.isArray(images) ? images : [])
    .filter((u) => typeof u === 'string' && u.length < 3_000_000 && IMAGE_DATA_RE.test(u))
    .slice(0, 5);
  if (!list.length) return [];
  const cfg = llmConfig();
  if (!cfg) {
    throw Object.assign(
      new Error(
        'La lecture des captures demande un modèle de vision, non configuré sur ce serveur. Copie-colle plutôt le texte de la conversation.',
      ),
      { status: 400 },
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const system = `Tu transcris fidèlement des captures d'écran de conversation (plusieurs images, de haut en bas dans l'ordre chronologique).
Règles :
- Réponds UNIQUEMENT par les lignes de la conversation, sans explication ni markdown.
- Une ligne par message, au format "Moi: ..." ou "Elle: ...".
- "Moi" = les messages de l'utilisateur (en général à droite, bulles colorées), "Elle" = les messages de l'autre personne (à gauche, souvent grises).
- Recopie le texte exact, emojis compris, sans corriger l'orthographe.
- Ignore l'heure, le nom de l'app, la batterie et les éléments d'interface.`;
    const res = await fetch(`${cfg.base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.key}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.1,
        messages: [
          { role: 'system', content: system },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Transcris cette conversation.' },
              ...list.map((url) => ({ type: 'image_url', image_url: { url } })),
            ],
          },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('vision failed');
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const text = typeof content === 'string' ? content : '';
    const messages = parseRawConversation(text);
    if (!messages.length) throw new Error('empty transcription');
    return messages;
  } catch {
    throw Object.assign(
      new Error(
        'Impossible de lire ces captures. Vérifie qu’elles sont nettes, ou copie-colle le texte de la conversation.',
      ),
      { status: 400 },
    );
  } finally {
    clearTimeout(timer);
  }
}

async function llmAnalysis(ctx, messages, fallback) {
  const cfg = llmConfig();
  if (!cfg) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const transcript = messages
      .map((m) => `${m.me ? 'MOI' : ctx.herName || 'ELLE'}: ${m.text}`)
      .join('\n');
    const system = `Tu es Acolyte, un wingman français cash, drôle et bienveillant. Tu analyses une conversation de drague et tu écris la meilleure réponse à envoyer.
Règles absolues :
- Réponds UNIQUEMENT en JSON valide, sans markdown.
- Français familier, tutoiement, pas de ton moralisateur, pas de harcèlement, respecte un refus.
- La réponse doit imiter le style du user (longueur, emojis, majuscules) et ne jamais sonner IA.
- Propose un créneau concret (jour + heure) quand c'est pertinent.
- "interest" est un entier 14-94.
Schéma attendu :
{"interest":number,"mood":{"key":"test|ennuyee|froide|montagnes|reporte|receptive|decline","label":string,"text":string},"signals":[{"ok":boolean,"text":string}],"profile":{"name":string,"tag":string},"reply":string,"alternates":[string,string],"why":string,"styleNote":string,"plan":[{"when":string,"text":string}],"confidence":number}`;
    const user = `Contexte : elle s'appelle ${ctx.herName || 'Elle'}, vous parlez sur ${ctx.app || 'une app de messagerie'}. Problème déclaré : ${PROBLEMS[ctx.problem]?.label || 'relancer'}. Objectif : ${GOALS[ctx.goal] || 'un date'}. Profil de l'utilisateur : ${fallback.profile.name}.
Messages (du plus ancien au plus récent) :
${transcript}`;
    const res = await fetch(`${cfg.base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.key}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.8,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const start = content.indexOf('{');
    const end = content.lastIndexOf('}');
    if (start === -1 || end === -1) return null;
    const parsed = JSON.parse(content.slice(start, end + 1));
    const interest = clamp(Math.round(Number(parsed.interest) || fallback.interest), 14, 94);
    return {
      ...fallback,
      source: 'llm',
      interest,
      mood: parsed.mood && MOODS[parsed.mood.key] ? parsed.mood : fallback.mood,
      signals: Array.isArray(parsed.signals) && parsed.signals.length >= 3
        ? parsed.signals.slice(0, 6).map((x) => ({ ok: Boolean(x.ok), text: String(x.text || '') }))
        : fallback.signals,
      profile: parsed.profile?.name ? parsed.profile : fallback.profile,
      reply: typeof parsed.reply === 'string' && parsed.reply.length > 3 ? parsed.reply : fallback.reply,
      alternates: Array.isArray(parsed.alternates) && parsed.alternates.length
        ? parsed.alternates.filter((x) => typeof x === 'string' && x.length > 3).slice(0, 2)
        : fallback.alternates,
      why: typeof parsed.why === 'string' && parsed.why.length > 10 ? parsed.why : fallback.why,
      styleNote: typeof parsed.styleNote === 'string' ? parsed.styleNote : fallback.styleNote,
      plan: Array.isArray(parsed.plan) && parsed.plan.length ? parsed.plan.slice(0, 3) : fallback.plan,
      confidence: clamp(Math.round(Number(parsed.confidence) || fallback.confidence), 35, 96),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeConversation(input = {}) {
  const ctx = {
    herName: cleanText(input.herName).slice(0, 30) || 'Elle',
    userName: cleanText(input.userName).slice(0, 30),
    app: APPS.includes(input.app) ? input.app : 'Snapchat',
    problem: PROBLEMS[input.problem] ? input.problem : 'relancer',
    goal: GOALS[input.goal] ? input.goal : 'date',
    lastSeen: ['now', 'today', 'yesterday', '3days', 'encore'].includes(input.lastSeen) ? input.lastSeen : 'today',
    reflex: input.reflex && typeof input.reflex === 'object' ? input.reflex : null,
  };
  let messages = parseMessages(input.messages);
  if (messages.length === 0 && typeof input.raw === 'string') {
    messages = parseRawConversation(input.raw);
  }
  if (messages.length === 0 && Array.isArray(input.images) && input.images.length) {
    messages = await transcribeImages(input.images);
  }
  if (messages.length === 0) {
    throw Object.assign(new Error('Colle au moins deux messages pour analyser la conversation.'), { status: 400 });
  }
  const fallback = localAnalysis(ctx, messages);
  const enhanced = await llmAnalysis(ctx, messages, fallback);
  const result = enhanced || fallback;
  return {
    ...result,
    context: ctx,
    messages,
    analyzedAt: new Date().toISOString(),
  };
}

export async function regenerateReply(dossier, mode = 'alternate') {
  const ctx = {
    herName: dossier.herName || 'Elle',
    app: dossier.app || 'Snapchat',
    problem: dossier.problem || 'relancer',
    goal: dossier.goal || 'date',
    lastSeen: dossier.lastSeen || 'today',
    reflex: null,
  };
  const messages = parseMessages(dossier.messages || []);
  const analysis = await analyzeConversation({ ...ctx, messages });
  let reply = analysis.reply;
  if (mode === 'alternate' && dossier.reply) {
    const pool = [analysis.reply, ...(analysis.alternates || []), ...(dossier.alternates || [])].filter(Boolean);
    const idx = pool.findIndex((r) => r === dossier.reply);
    reply = pool[(idx + 1 + Math.floor(Math.random() * Math.max(1, pool.length - 1))) % pool.length];
  }
  return {
    reply,
    eight: undefined,
    alternates: analysis.alternates,
    why: analysis.why,
    styleNote: analysis.styleNote,
    source: analysis.source,
  };
}

export function rewriteDraft(draft, dossier = {}) {
  let text = cleanText(draft);
  if (!text) return { reply: '', changed: false };
  const original = text;
  const cleanups = [
    [/^(désolé|desole|dsl|pardon|excuse[- ]moi|excuse)[,\s]+/i, ''],
    [/\b(j['’]avais pas vu|j['’]ai pas vu|je n['’]avais pas vu)\b[^,.!?]*/i, ''],
    [/\b(tu m['’]en veux|t['’]es fâchée|t['’]es fachee|t['’]es sûre|t['’]es sure|ça va\?|ca va\?|pourquoi tu réponds pas|pourquoi tu reponds pas|tu boudes)\b[^.!?]*/gi, ''],
    [/\b(je suis sincère|je suis sincere|je t['’]assure|franchement)\b/gi, ''],
  ];
  for (const [re, rep] of cleanups) text = text.replace(re, rep);
  text = text
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s*,\s*([.!?])/g, '$1')
    .replace(/^[,;:.\s]+/, '')
    .trim();
  if (!text || text.length < 4) {
    const fallback = "bon, on arrête de tourner autour du pot : jeudi 19h, un verre ?";
    return { reply: fallback, changed: true };
  }
  // Rebuild a playful proposal if the draft had no concrete next step.
  if (!/(\?|jeudi|vendredi|samedi|dimanche|lundi|mardi|mercredi|\d{1,2}h)/i.test(text)) {
    text = `${text.replace(/[.!?]+$/, '')}. jeudi 19h, un verre ?`;
  }
  return { reply: text, changed: text !== original, original };
}

export { MOODS, WHY };
