const BRAND = 'Acolyte';

export const layout = ({ title, desc, body, scripts = '', styles = '' }) => `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#06070b">
  <title>${title}</title>
  <meta name="description" content="${desc}">
  <link rel="icon" href="/icon.svg" type="image/svg+xml">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/fonts/fonts.css">
  <link rel="stylesheet" href="/css/base.css">
  <link rel="stylesheet" href="/css/pages.css">
  ${styles}
</head>
<body class="grain pages">
  <header class="pg-nav">
    <a class="pg-brand" href="/"><img src="/icon.svg" alt="" width="28" height="28"><span>Acolyte<b>.</b></span></a>
    <nav class="pg-nav-links">
      <a href="/histoires">Histoires</a>
      <a href="/guides">Guides</a>
      <a href="/app">Mon espace</a>
      <a class="pg-nav-cta" href="/quiz?restart=1">Analyser ma conv</a>
    </nav>
  </header>
  <main class="pg-main">
    ${body}
  </main>
  <footer class="pg-footer">
    <div class="pg-footer-in">
      <a class="pg-brand" href="/"><img src="/icon.svg" alt="" width="22" height="22"><span>acolyte</span></a>
      <nav>
        <a href="/histoires">Histoires</a>
        <a href="/guides">Guides</a>
        <a href="/legal/cgu">CGU</a>
        <a href="/legal/cgv">CGV</a>
        <a href="/legal/confidentialite">Confidentialité</a>
        <a href="/legal/mentions">Mentions légales</a>
        <a href="/aide">Contact</a>
      </nav>
    </div>
    <p class="pg-footer-note">Acolyte est un outil d'aide à la conversation. Respecte les gens, respecte un non.</p>
  </footer>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>
  <script src="/js/common.js" defer></script>
  <script src="/js/pages.js" defer></script>
  ${scripts}
</body>
</html>`;

const faqBlock = (items) => `<div class="faq-list">${items
  .map(
    ([q, a]) => `<details class="lp-fq"><summary>${q}<span>+</span></summary><p>${a}</p></details>`,
  )
  .join('')}</div>`;

export const tools = [
  {
    slug: 'relancer-une-fille',
    title: 'Faut-il la relancer ?',
    desc: 'Un test en 5 questions et des exemples de relance qui ne sonnent pas comme un reproche.',
    icon: '↻',
    kind: 'outil',
  },
  {
    slug: 'decodeur-messages',
    title: 'Décodeur de messages',
    desc: 'Mdr, ok, hum, mouais : ce que ça veut dire et quoi répondre.',
    icon: '💬',
    kind: 'outil',
  },
  {
    slug: 'premier-message',
    title: 'Premier message',
    desc: 'Des accroches à adapter à ce que tu vois sur son profil.',
    icon: '✦',
    kind: 'outil',
  },
  {
    slug: 'ia-pour-draguer',
    title: 'IA pour draguer par message',
    desc: 'Ce que fait Acolyte, ce qu’il refuse de faire et combien ça coûte.',
    icon: '◎',
    kind: 'guide',
  },
  {
    slug: 'laisse-en-vu',
    title: 'Elle te laisse en vu',
    desc: 'Pourquoi elle ne répond pas et quand relancer sans passer pour un lourd.',
    icon: '◌',
    kind: 'guide',
  },
];

const guidesContent = {
  'ia-pour-draguer': {
    title: 'IA pour draguer par message : ce que Acolyte fait (et ne fait pas)',
    desc: 'Un wingman numérique lit ta conversation, décode les signaux et t’écrit la réponse qui la fait répondre. Voici exactement comment ça marche.',
    kicker: 'Guide · 4 min',
    h1: 'IA pour draguer par message',
    lead: 'Acolyte lit ta vraie conversation, t’explique ce qu’elle ressent et t’écrit la réponse à envoyer, avec tes mots. Pas de phrases toutes faites, pas de « tu es belle » copié-collé.',
    sections: [
      {
        h2: 'Ce que Acolyte fait',
        html: `<ul>
          <li><b>Il lit le contexte.</b> Qui a lancé, qui écrit long, qui pose des questions, qui laisse en vu.</li>
          <li><b>Il note son intérêt.</b> Un score de 14 à 94, avec les signaux qui le font monter ou descendre.</li>
          <li><b>Il écrit la réponse.</b> Une phrase prête à copier, plus deux alternatives et une explication.</li>
          <li><b>Il garde ton style.</b> Même longueur, mêmes emojis, mêmes minuscules. Elle ne verra pas de différence.</li>
          <li><b>Il propose un créneau.</b> Parce qu’une conversation qui ne débouche pas sur un date finit par mourir.</li>
        </ul>`,
      },
      {
        h2: 'Ce qu’il refuse de faire',
        html: `<p>Acolyte n’écrit pas de messages culpabilisants, de menaces, de fausses identités ni de relances en rafale après un « non ». Il ne t’aide pas à harceler quelqu’un. Si elle a dit non, la meilleure réponse est de lâcher prise avec classe — et on te le dira clairement.</p>`,
      },
      {
        h2: 'Combien ça coûte',
        html: `<p>Deux formules sans engagement :</p>
          <ul>
            <li><b>5,99 € la semaine</b> : 30 réponses écrites pour elle, résiliable en 1 clic.</li>
            <li><b>19,99 € le mois</b> : l’équivalent de 12 semaines, soit 44 % d’économie.</li>
            <li><b>Acolyte + Vox</b> : ajoute le coach vocal, 7,99 € la semaine ou 24,99 € le mois.</li>
          </ul>
          <p>Pas de piège : tu peux résilier depuis ton profil, sans justification, et supprimer tes données en un clic.</p>`,
      },
      {
        h2: 'Pourquoi ce n’est pas de la triche',
        html: `<p>Tu sais déjà ce que tu veux dire, tu le dis juste mal quand ça compte. Acolyte enlève la panique du moment : il te souffle la version de toi qui ne se justifie pas, qui ne s’excuse pas d’exister et qui propose un vrai moment ensemble. Le date, c’est toi qui le vis.</p>`,
      },
    ],
    cta: 'Analyser ma conversation',
  },
  'laisse-en-vu': {
    title: 'Elle te laisse en vu : pourquoi et quand relancer',
    desc: 'Le « vu » n’est pas toujours un non. Voici comment lire la situation et la relance qui fonctionne vraiment.',
    kicker: 'Guide · 3 min',
    h1: 'Elle te laisse en vu',
    lead: 'Un vu à 23h, ça pique. Mais dans 8 cas sur 10, ce n’est pas de la haine : c’est juste qu’elle n’avait rien à répondre à ton dernier message.',
    sections: [
      {
        h2: 'Les 3 vraies raisons d’un vu',
        html: `<ol>
          <li><b>Ton message ferme la porte.</b> « ok », « d’accord », une question fermée : elle n’a rien à ajouter.</li>
          <li><b>Tu as écrit trop, trop vite.</b> Tu réponds à un « haha » par trois paragraphes. Elle ne sait pas par où commencer.</li>
          <li><b>Elle est occupée… ou elle boude.</b> Même chose en apparence. Sauf qu’une relance agressive transforme le deuxième cas en fuite définitive.</li>
        </ol>`,
      },
      {
        h2: 'Combien de temps attendre',
        html: `<p>Un vu le soir ? Tu ne relances pas le soir même. Laisse passer 24 à 48 heures. Au-delà de 3 jours, une relance légère a très peu de chances de fonctionner, donc une seule tentative, bien faite, et tu ne double pas.</p>
        <div class="callout"><b>La règle simple :</b> une relance, pas deux. Si elle ne répond pas à la deuxième, tu as ta réponse. C’est dur, mais c’est un non.</div>`,
      },
      {
        h2: 'La relance qui marche',
        html: `<p>Oublie « tu m’en veux ? », « t’es fâchée ? » et « allô ? ». Ces messages parlent de toi et de ton angoisse. Une bonne relance parle d’elle, ou d’un plan concret :</p>
        <ul>
          <li>« t’as fini de bouder ? je t’emmène boire un verre samedi, tu me racontes ce qui t’a fait disparaître »</li>
          <li>« bon. t’as eu le temps de réfléchir ou je te manque déjà ? »</li>
          <li>« je pensais à un truc nul : t’es plutôt team resto ou team balade au soleil ? »</li>
        </ul>
        <p>Tu remarqueras : aucun reproche, une pointe d’humour, et une proposition qui n’exige pas une réponse compliquée.</p>`,
      },
      {
        h2: 'Et si elle répond enfin',
        html: `<p>Ne dis pas « enfin ». Ne demande pas pourquoi elle n’a pas répondu. Enchaîne comme si de rien n’était et propose le créneau. C’est tout.</p>`,
      },
    ],
    cta: 'Décoder ma conv en 2 min',
  },
  'relancer-une-fille': {
    title: 'Faut-il la relancer ? Le test en 5 questions',
    desc: '5 questions pour savoir si tu dois relancer, attendre ou passer à autre chose — et 10 exemples de relances.',
    kicker: 'Outil · 2 min',
    h1: 'Faut-il la relancer ?',
    lead: 'Réponds honnêtement aux 5 questions. Accroche-toi : le résultat n’est pas toujours celui que tu espères.',
    tool: 'relance',
    sections: [
      {
        h2: '10 relances qui ne sonnent pas lourd',
        html: `<ul class="copy-list">
          <li>« t’as fini de bouder ? je t’emmène boire un verre samedi, tu me racontes ce qui t’a fait disparaître »<button data-copy>Copier</button></li>
          <li>« je pensais à un truc : t’es plutôt team resto ou team balade au soleil ? »<button data-copy>Copier</button></li>
          <li>« bon. t’as eu le temps de réfléchir ou je te manque déjà ? »<button data-copy>Copier</button></li>
          <li>« jeudi 19h, un verre, une heure max. t’es libre ? »<button data-copy>Copier</button></li>
          <li>« ok j’arrête de faire genre j’ai pas le temps. tu fais quoi cette semaine ? »<button data-copy>Copier</button></li>
          <li>« j’ai croisé un truc qui m’a fait penser à toi, je te raconte autour d’un café ? »<button data-copy>Copier</button></li>
          <li>« t’as le droit de répondre « ok » et je te propose samedi quand même »<button data-copy>Copier</button></li>
          <li>« pas de souci si t’étais débordée. mardi 18h30, je connais un bar trop bien »<button data-copy>Copier</button></li>
          <li>« deux jours sans tes trois mots préférés, je commence à m’inquiéter 😏 »<button data-copy>Copier</button></li>
          <li>« on arrête les « on verra » : jeudi 19h, oui ou non ? »<button data-copy>Copier</button></li>
        </ul>`,
      },
      {
        h2: 'Les relances à bannir',
        html: `<ul>
          <li>« salut ça va ? » — zéro information, zéro raison de répondre.</li>
          <li>« t’es fâchée ? » / « pourquoi tu réponds pas ? » / « allô ? » — tu demandes des comptes.</li>
          <li>« je comprends, t’inquiète » — tu t’excuses alors qu’elle n’a rien dit.</li>
          <li>Un double message le soir même. Surtout pas.</li>
        </ul>`,
      },
    ],
    cta: 'Analyser ma conv →',
  },
  'decodeur-messages': {
    title: 'Décodeur de messages : mdr, ok, hum, mouais',
    desc: 'Ce que veulent vraiment dire ses messages courts, et quoi répondre pour faire décoller la conversation.',
    kicker: 'Outil · 3 min',
    h1: 'Décodeur de messages',
    lead: '« Mdr », « ok », « hum », « mouais ». Derrière chaque réponse de trois lettres, il y a un vrai message. Voici la traduction et la réponse qui relance.',
    sections: [
      {
        h2: 'Le dictionnaire',
        html: `<div class="decode-grid">
          <article><h3>« mdr »</h3><p><b>Traduction :</b> elle a souri, mais elle attend que tu enchaînes. Ce n’est pas une fin de conversation, c’est un relais.</p><p><b>Réponse :</b> « je te fais rire même par texto, imagine en vrai. t’es libre jeudi soir ? »</p></article>
          <article><h3>« ok. »</h3><p><b>Traduction :</b> le point tue la conversation. Elle n’a rien à ajouter, ou elle teste ton calme.</p><p><b>Réponse :</b> « « ok. » c’est ton message le plus long ? 😂 »</p></article>
          <article><h3>« haha »</h3><p><b>Traduction :</b> poli, pas emballé. Tu l’as fait sourire, mais tu ne l’as pas intéressée.</p><p><b>Réponse :</b> change de sujet avec une question légère, ou propose un créneau simple.</p></article>
          <article><h3>« hum »</h3><p><b>Traduction :</b> elle doute, elle réfléchit, ou elle attend que tu te mouilles.</p><p><b>Réponse :</b> « arrête de réfléchir, dis oui samedi et on verra bien 😏 »</p></article>
          <article><h3>« mouais »</h3><p><b>Traduction :</b> elle n’est pas convaincue. Insister sur le même sujet ne marchera pas.</p><p><b>Réponse :</b> « on change de sujet : c’est quoi ton pire date ? »</p></article>
          <article><h3>« jsp »</h3><p><b>Traduction :</b> « je sais pas » = elle n’a pas envie de décider. Prends la décision pour deux.</p><p><b>Réponse :</b> « ok je décide : jeudi 19h, un verre, une heure max »</p></article>
        </div>`,
      },
      {
        h2: 'Le piège des questions fermées',
        html: `<p>« Tu fais quoi ce soir ? » appelle « rien » ou « rien de spécial ». « Tu es libre samedi ? » appelle « peut-être » ou « pourquoi ? ». Préfère un choix simple : « samedi 20h ou dimanche 18h, tu préfères quoi ? ». C’est psychologique : elle choisit une heure, pas si oui ou non.</p>`,
      },
    ],
    cta: 'Coller ma conv à Acolyte →',
  },
  'premier-message': {
    title: 'Premier message : 12 accroches qui ne sonnent pas copier-coller',
    desc: 'Des ouvreurs naturels à adapter à ce que tu vois sur son profil, et les messages à éviter.',
    kicker: 'Outil · 3 min',
    h1: 'Premier message',
    lead: 'Elle a 40 « salut ça va » en attente. Le bon premier message ne ressemble pas à un premier message : il rebondit sur un détail d’elle.',
    sections: [
      {
        h2: 'La méthode en 3 temps',
        html: `<ol>
          <li><b>Repère un détail précis</b> sur son profil : une photo, un lieu, une passion, un détail marrant.</li>
          <li><b>Fais une supposition légère</b> en lien avec ce détail. Pas une question de commissariat.</li>
          <li><b>Laisse une porte simple.</b> Elle doit pouvoir répondre en une phrase.</li>
        </ol>`,
      },
      {
        h2: '12 accroches à adapter',
        html: `<ul class="copy-list">
          <li>« ta photo au bord de l’eau, c’est pas le sud ça ? tu vas me dire que t’y es née »<button data-copy>Copier</button></li>
          <li>« ton chat a plus de style que 90 % des profils, je dis ça je dis rien »<button data-copy>Copier</button></li>
          <li>« t’as écrit “café avant tout”. j’ai un spot qui va te faire changer d’avis »<button data-copy>Copier</button></li>
          <li>« t’as l’air du genre à choisir le resto avant même d’avoir faim. dis-moi que j’ai tort »<button data-copy>Copier</button></li>
          <li>« ta story de randonnée hier, c’était le GR ou juste le parc du coin ? »<button data-copy>Copier</button></li>
          <li>« ok, le fait que t’écoutes ça change tout. t’es plus team concert ou casque dans le lit ? »<button data-copy>Copier</button></li>
          <li>« t’as mis “je réponds pas vite”. j’ai attendu 3 jours exprès, là c’est un exploit »<button data-copy>Copier</button></li>
          <li>« ta dernière photo c’est un test pour voir qui suit l’actu ? j’ai la réf »<button data-copy>Copier</button></li>
          <li>« j’ai une théorie : tu choisis toujours le plat du voisin. confirme ou infirme »<button data-copy>Copier</button></li>
          <li>« t’as l’air de connaître tous les bons plans de la ville. je suis preneur d’un seul »<button data-copy>Copier</button></li>
          <li>« ton sourire sur la 2e photo, c’est un sourire de celle qui a gagné un pari »<button data-copy>Copier</button></li>
          <li>« bon, t’as 30 secondes pour me convaincre que le dessert c’est mieux que l’entrée »<button data-copy>Copier</button></li>
        </ul>`,
      },
      {
        h2: 'Ce qui ne marche jamais',
        html: `<p>« salut » tout court, « t’es trop belle », « hi » envoyé à 3 h du matin, « on fait connaissance ? », ou un pavé qui raconte ta vie. Le premier message sert juste à ouvrir une porte. La conversation, c’est le deuxième.</p>`,
      },
    ],
    cta: 'Tester avec ma conv →',
  },
};

export function renderGuidesIndex() {
  const toolItems = tools
    .filter((t) => t.kind === 'outil')
    .map(
      (t) => `<a class="tool-card" href="/guides/${t.slug}"><span class="tool-ico">${t.icon}</span><h3>${t.title}</h3><p>${t.desc}</p><span class="tool-more">Ouvrir l’outil →</span></a>`,
    )
    .join('');
  const guideItems = tools
    .filter((t) => t.kind === 'guide')
    .map(
      (t) => `<a class="tool-card" href="/guides/${t.slug}"><span class="tool-ico">${t.icon}</span><h3>${t.title}</h3><p>${t.desc}</p><span class="tool-more">Lire le guide →</span></a>`,
    )
    .join('');
  return layout({
    title: 'Guides : relancer, décoder, accrocher · Acolyte',
    desc: 'Des outils et des guides pour savoir quoi répondre à ta conv : relance, décodeur de messages, premier message, vu, IA pour draguer.',
    body: `<section class="pg-hero">
      <p class="pg-kicker">Guides et outils</p>
      <h1>Tes convs, sans te prendre la tête</h1>
      <p class="pg-lead">Des outils pour savoir quoi faire tout de suite et des guides pour comprendre ce qui se passe.</p>
    </section>
    <section class="pg-sec">
      <h2>Les outils</h2>
      <div class="tool-grid">${toolItems}</div>
    </section>
    <section class="pg-sec">
      <h2>Les guides</h2>
      <div class="tool-grid">${guideItems}</div>
    </section>
    <section class="pg-promo">
      <div>
        <p class="pg-kicker">Ta conv, lue pour toi</p>
        <h2>Tu colles la capture. Acolyte t’écrit la réponse.</h2>
        <p>Il te dit ce qu’elle veut dire et t’écrit le message à envoyer, avec tes mots. 5,99 € la semaine ou 19,99 € le mois, sans engagement.</p>
      </div>
      <a class="pg-btn" href="/quiz?restart=1">Savoir quoi lui répondre →</a>
    </section>`,
  });
}

export function renderGuide(slug) {
  const g = guidesContent[slug];
  if (!g) return null;
  const sections = g.sections
    .map((s) => `<section class="pg-sec"><h2>${s.h2}</h2>${s.html}</section>`)
    .join('');
  const toolHtml = g.tool === 'relance' ? relanceToolHtml() : '';
  // For relance guide, inject the interactive test at the top of sections.
  const body = `<article class="pg-article">
    <header class="pg-hero">
      <p class="pg-kicker">${g.kicker}</p>
      <h1>${g.h1}</h1>
      <p class="pg-lead">${g.lead}</p>
    </header>
    ${toolHtml}
    ${sections}
    <div class="pg-cta-row">
      <a class="pg-btn" href="/quiz?restart=1">${g.cta}</a>
      <a class="pg-link" href="/guides">← Tous les guides</a>
    </div>
  </article>`;
  return layout({ title: `${g.title} · Acolyte`, desc: g.desc, body });
}

function relanceToolHtml() {
  return `<section class="pg-sec" id="test-relance">
    <h2>Le test express</h2>
    <p class="pg-muted">5 questions, 20 secondes. Réponds sans mentir, on ne juge pas (enfin si, un peu).</p>
    <form id="relance-test" class="quiz-tool">
      <fieldset><legend>1. Son dernier message date de combien de temps ?</legend>
        <label><input type="radio" name="q1" value="0" required> Moins de 24 h</label>
        <label><input type="radio" name="q1" value="1"> 1 à 3 jours</label>
        <label><input type="radio" name="q1" value="2"> Plus de 3 jours</label>
      </fieldset>
      <fieldset><legend>2. Qui a envoyé le dernier message ?</legend>
        <label><input type="radio" name="q2" value="0" required> Moi</label>
        <label><input type="radio" name="q2" value="1"> Elle</label>
      </fieldset>
      <fieldset><legend>3. Sur une échelle de 1 à 5, ses réponses sont…</legend>
        <label><input type="radio" name="q3" value="0" required> Longues et intéressées</label>
        <label><input type="radio" name="q3" value="1"> Moyennes</label>
        <label><input type="radio" name="q3" value="2"> Courantes, très courtes</label>
      </fieldset>
      <fieldset><legend>4. Tu as déjà relancé sans réponse ?</legend>
        <label><input type="radio" name="q4" value="0" required> Non, jamais</label>
        <label><input type="radio" name="q4" value="2"> Oui, une fois</label>
        <label><input type="radio" name="q4" value="3"> Oui, plusieurs fois</label>
      </fieldset>
      <fieldset><legend>5. Tu as une idée de date concret à lui proposer ?</legend>
        <label><input type="radio" name="q5" value="0" required> Oui, jour et heure</label>
        <label><input type="radio" name="q5" value="1"> Une idée vague</label>
        <label><input type="radio" name="q5" value="2"> Pas du tout</label>
      </fieldset>
      <button class="pg-btn" type="submit">Voir ma réponse →</button>
    </form>
    <div id="relance-result" class="quiz-result" hidden></div>
  </section>`;
}

export function renderLegal(slug) {
  const docs = {
    cgu: {
      title: 'Conditions générales d’utilisation',
      kicker: 'Légal · CGU',
      h1: 'Conditions générales d’utilisation',
      lead: 'Les règles du jeu entre toi et Acolyte. Courtes, lisibles, sans piège.',
      sections: [
        ['Objet du service', `<p>Acolyte est un assistant de conversation par messages : il analyse une conversation importée par l’utilisateur et propose des suggestions de réponses. Acolyte n’est pas un service de rencontre, ne garantit aucun résultat (date, réponse ou relation) et ne remplace pas une relation humaine.</p>`],
        ['Compte et accès', `<p>Tu dois avoir au moins 18 ans pour utiliser le service. Tu es responsable de la confidentialité de tes identifiants et de l’usage fait de ton compte. Un compte par personne.</p>`],
        ['Usage acceptable', `<p>Il est interdit d’utiliser Acolyte pour harceler, menacer, usurper l’identité d’un tiers, envoyer des messages à caractère sexuel non consenti ou contourner un refus. Nous pouvons suspendre tout compte qui enfreint ces règles, sans préavis.</p><p>Acolyte peut refuser de produire une réponse qu’il estime manipulatoire, menaçante ou irrespectueuse.</p>`],
        ['Contenus et données', `<p>Les captures et messages que tu importes restent ta propriété. Ils sont conservés 30 jours pour améliorer la qualité du service, puis supprimés automatiquement. Tu peux les supprimer à tout moment depuis ton profil. Voir la <a href="/legal/confidentialite">politique de confidentialité</a>.</p>`],
        ['Responsabilité', `<p>Acolyte est fourni « en l’état ». Les suggestions sont générées automatiquement et peuvent être imparfaites. Tu restes seul responsable des messages que tu envoies et de leurs conséquences.</p>`],
        ['Résiliation', `<p>Tu peux cesser d’utiliser le service et supprimer ton compte à tout moment, sans justification, depuis ton profil ou en nous contactant via la page <a href="/aide">Aide</a>.</p>`],
      ],
    },
    cgv: {
      title: 'Conditions générales de vente',
      kicker: 'Légal · CGV',
      h1: 'Conditions générales de vente',
      lead: 'Les offres, le paiement et la résiliation, dit simplement.',
      sections: [
        ['Offres et tarifs', `<p>Acolyte propose un abonnement hebdomadaire à <b>5,99 € TTC</b> et un abonnement mensuel à <b>19,99 € TTC</b>. L’offre Acolyte + Vox (coach vocal) est proposée à <b>7,99 € TTC</b> par semaine ou <b>24,99 € TTC</b> par mois. Les prix sont affichés toutes taxes comprises.</p>`],
        ['Paiement', `<p>Le paiement est réalisé à la commande via notre prestataire de paiement sécurisé. L’abonnement est renouvelé automatiquement à la fin de chaque période, sauf résiliation avant la date de renouvellement.</p><p>Dans cette version de démonstration, le paiement est simulé et aucun montant réel n’est débité.</p>`],
        ['Résiliation', `<p>Tu peux résilier en un clic depuis ton profil, à tout moment et sans justification. La résiliation prend effet à la fin de la période en cours ; tu conserves l’accès jusqu’à cette date.</p>`],
        ['Droit de rétractation', `<p>Conformément à la réglementation, tu disposes d’un délai de 14 jours pour te rétracter de ton achat. Compte tenu de la nature numérique du service, l’accès immédiat au contenu implique une renonciation expresse à ce droit, sauf demande contraire de ta part.</p>`],
        ['Service client', `<p>Pour toute question ou réclamation, écris-nous depuis la page <a href="/aide">Aide</a>. Nous répondons sous 48 heures ouvrées.</p>`],
      ],
    },
    confidentialite: {
      title: 'Politique de confidentialité',
      kicker: 'Légal · Confidentialité',
      h1: 'Politique de confidentialité',
      lead: 'Ce qu’on garde, pourquoi, combien de temps, et comment tout effacer.',
      sections: [
        ['Données collectées', `<p>Compte : e-mail, prénom, mot de passe chiffré. Conversations : messages ou captures que tu choisis d’importer. Technique : journaux de connexion minimaux pour la sécurité.</p>`],
        ['Finalités', `<p>Fournir l’analyse et les suggestions de réponses, gérer ton abonnement, améliorer la qualité du service et assurer la sécurité. Nous ne vendons ni ne louons tes données à des tiers.</p>`],
        ['Conservation', `<p>Les captures et messages importés sont conservés <b>30 jours</b>, puis supprimés automatiquement. Les données de compte sont conservées tant que ton compte est actif, puis supprimées dans un délai de 30 jours après ta demande.</p>`],
        ['Sous-traitants', `<p>Hébergement, paiement (simulé en démo) et, si configuré par l’éditeur, modèle d’IA pour l’analyse. Ces prestataires agissent sur instruction et avec des garanties de sécurité et de confidentialité.</p>`],
        ['Tes droits', `<p>Accès, rectification, effacement, opposition, portabilité. Tu peux supprimer toutes tes données en un clic depuis ton profil, ou nous écrire via la page <a href="/aide">Aide</a>.</p>`],
        ['Cookies', `<p>Uniquement un cookie de session nécessaire à la connexion. Pas de cookie publicitaire, pas de traceur tiers.</p>`],
      ],
    },
    mentions: {
      title: 'Mentions légales',
      kicker: 'Légal · Mentions',
      h1: 'Mentions légales',
      lead: 'Qui édite Acolyte, qui héberge, et comment nous joindre.',
      sections: [
        ['Éditeur', `<p>Acolyte — service édité en tant que projet indépendant. Contact : <a href="/aide">page Aide</a>. Directeur de la publication : l’éditeur du service.</p>`],
        ['Hébergement', `<p>Le service est hébergé sur une infrastructure cloud située dans l’Union européenne. Les coordonnées exactes de l’hébergeur peuvent être obtenues sur demande.</p>`],
        ['Propriété intellectuelle', `<p>La marque, l’interface et les textes du site sont protégés. Toute reproduction non autorisée est interdite. Les marques tierces citées (Snapchat, Instagram, TikTok, WhatsApp, Tinder, Hinge, Bumble) appartiennent à leurs propriétaires respectifs et ne sont citées qu’à titre descriptif.</p>`],
        ['Nature du service', `<p>Acolyte est un outil d’aide à la rédaction de messages. Il ne constitue ni un conseil juridique, ni un service de psychologie, ni une garantie de résultat.</p>`],
      ],
    },
  };
  const doc = docs[slug];
  if (!doc) return null;
  const body = `<article class="pg-article pg-doc">
    <header class="pg-hero">
      <p class="pg-kicker">${doc.kicker}</p>
      <h1>${doc.h1}</h1>
      <p class="pg-lead">${doc.lead}</p>
      <p class="pg-updated">Dernière mise à jour : décembre 2026</p>
    </header>
    ${doc.sections.map(([h2, html]) => `<section class="pg-sec"><h2>${h2}</h2>${html}</section>`).join('')}
    <div class="pg-cta-row"><a class="pg-link" href="/">← Retour à l’accueil</a></div>
  </article>`;
  return layout({ title: `${doc.title} · Acolyte`, desc: doc.lead, body });
}

export function renderAide() {
  const body = `<section class="pg-hero">
      <p class="pg-kicker">Aide & contact</p>
      <h1>On te répond vite.</h1>
      <p class="pg-lead">Une question, un bug, une demande de suppression de données ? Écris-nous, on lit tout (vraiment).</p>
    </section>
    <section class="pg-sec pg-contact">
      <form id="contact-form" class="contact-form">
        <label>Ton e-mail<input type="email" name="email" required placeholder="toi@exemple.fr" autocomplete="email"></label>
        <label>Ton message<textarea name="message" rows="6" required placeholder="Dis-nous ce qui se passe…"></textarea></label>
        <button class="pg-btn" type="submit">Envoyer le message →</button>
        <p class="form-note" id="contact-status" aria-live="polite"></p>
      </form>
      <aside class="contact-side">
        <h2>Questions fréquentes</h2>
        ${faqBlock([
          ['Comment supprimer mes données ?', 'Depuis ton espace, Réglages → Supprimer mes données. C’est immédiat et définitif.'],
          ['Comment résilier ?', 'Depuis ton profil, bouton « Résilier en 1 clic ». Aucune justification demandée.'],
          ['Ça marche sur quelles apps ?', 'Snapchat, Instagram, TikTok, WhatsApp, SMS, Tinder, Hinge, Bumble… Une capture ou un copier-coller suffit.'],
          ['Vous vendez mes conversations ?', 'Non, jamais. Elles sont conservées 30 jours pour améliorer le service, puis supprimées.'],
        ])}
      </aside>
    </section>`;
  return layout({
    title: 'Aide & contact · Acolyte',
    desc: 'Contacte l’équipe Acolyte : question, bug, suppression de données ou résiliation.',
    body,
  });
}

export function render404() {
  return layout({
    title: '404 · Acolyte',
    desc: 'Cette page n’existe pas ou plus.',
    body: `<section class="pg-404">
      <img src="/icon.svg" alt="" width="56" height="56">
      <p class="pg-kicker">Erreur 404</p>
      <h1>Cette page t’a laissé en vu.</h1>
      <p>Elle n’existe pas, ou plus. Pas de panique, on te ramène.</p>
      <a class="pg-btn" href="/">Retour à l’accueil</a>
    </section>`,
  });
}
