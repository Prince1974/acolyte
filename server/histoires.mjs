import { layout } from './content.mjs';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const dataAttr = (value) => esc(JSON.stringify(value));

export const stories = [
  {
    slug: 'le-vu-de-23h',
    title: 'Le vu de 23 h',
    tagline: 'Elle a laissé en vu. Tu fais quoi maintenant ?',
    desc: 'Histoire interactive : Nour a laissé ton message en vu. Quatre paliers pour transformer un silence en vrai rendez-vous.',
    level: 'Facile',
    minutes: 5,
    app: 'Hinge',
    startInterest: 58,
    character: {
      name: 'Nour',
      age: 24,
      role: 'graphiste le jour, randonneuse du dimanche (les ratées comptent aussi)',
      img: '/img/nour.svg',
    },
    intro:
      'Vous matchez un mardi soir. Nour répond vite, taquine, et puis… le vu de 23 h. Quatre paliers pour transformer un silence en vrai rendez-vous.',
    learn: [
      'Ouvrir avec un détail précis de son profil',
      'Relancer sans demander des comptes',
      'Proposer un créneau précis, avec une porte de sortie',
      'Réagir à un imprévu sans faire de drame',
    ],
    chapters: [
      {
        title: 'L’ouverture',
        context:
          'Vous venez de matcher. Son profil : « graphiste le jour, randonneuse du dimanche (les ratées comptent aussi) ». Elle t’a écrit en première.',
        messages: [
          { from: 'her', text: 'salut toi 👋' },
          {
            from: 'her',
            text: 'je vois que t’aimes les films qui font peur. t’es du genre à crier ou à faire semblant ?',
          },
        ],
        prompt: 'Elle t’a ouvert avec une question précise. Tu réponds quoi ?',
        rule: 'Une question + une mini-confidence = elle répond sans effort.',
        choices: [
          {
            text: 'je crie. ma fierté dit que non, mais je crie. et toi, tu regardes entre tes doigts ?',
            delta: 12,
            verdict: 'good',
            reaction: 'haha je savais 😭 moi je regarde entre mes doigts ET je mets le son à 3',
            feedback:
              'Tu joues le jeu, tu t’avoues un peu ridicule et tu lui renvoies la question. Elle a de quoi enchaîner en une phrase.',
          },
          {
            text: 'ça dépend des films 😅 et toi ?',
            delta: 4,
            verdict: 'ok',
            reaction: 'mouais, ça dépend 😏',
            feedback:
              'C’est poli, mais tu ne donnes rien d’exploitable. Elle doit faire tout le travail pour relancer.',
          },
          {
            text: 'toi d’abord 😂',
            delta: -8,
            verdict: 'bad',
            reaction: 'ok je vois le genre 😅',
            feedback:
              'Renverser la question sans répondre, c’est se protéger… et tuer l’élan. Elle a déjà fait le premier pas.',
          },
        ],
      },
      {
        title: 'Le vu',
        context:
          'La conv roule. Puis tu réponds « ok » à un message un peu long, et la voilà en vu depuis hier soir.',
        messages: [
          { from: 'her', text: 'je crois que je vais survivre à cette semaine 😭' },
          { from: 'me', text: 'ok' },
          { from: 'seen', text: 'Vu hier à 23 h 12' },
        ],
        prompt: '24 h plus tard, toujours pas de réponse. Tu envoies quoi ?',
        rule: 'Une relance parle d’avenir, pas du silence.',
        choices: [
          {
            text: 'j’arrête de faire genre j’ai pas le temps. jeudi 19h, un verre, une heure max. t’es libre ?',
            delta: 12,
            verdict: 'good',
            reaction: 'ahaha le retour du mort 😭 jeudi c’est chaud… vendredi plutôt ?',
            feedback:
              'Pas un reproche, pas un « alors ? ». Tu ouvres sur du concret, avec une porte de sortie facile. Elle peut dire oui, non, ou négocier.',
          },
          {
            text: 't’es fâchée ?',
            delta: -2,
            verdict: 'ok',
            reaction: 'non pourquoi ?',
            feedback:
              'Tu demandes des comptes pour calmer ton angoisse. Elle répond, mais par politesse. La vibe vient de retomber d’un cran.',
          },
          {
            text: 'allô ? t’es là ? t’as vu mon message ?',
            delta: -12,
            verdict: 'bad',
            reaction: '',
            feedback:
              'Trois messages d’affilée, zéro contenu. Le « vu » se transforme en fuite. Tu viens de passer de « occupée » à « lourd ».',
          },
        ],
      },
      {
        title: 'Le créneau',
        context: 'Elle a répondu — et elle t’a même proposé vendredi. À toi de poser le cadre sans la braquer.',
        messages: [{ from: 'her', text: 'vendredi ça peut le faire. t’as une idée ?' }],
        prompt: 'Elle dit oui, sous conditions. Tu proposes quoi ?',
        rule: 'Un date précis rassure plus qu’un « on verra » : lieu, heure, et une porte de sortie.',
        choices: [
          {
            text: 'bar à cocktails vers 19h30, une heure max. si tu m’en veux, on part à 19h45 😌',
            delta: 12,
            verdict: 'good',
            reaction: 'ahaha une heure max ? t’es confiant. ok vendredi 19h30 😌',
            feedback:
              'Lieu + heure + durée courte : elle sait exactement où elle met les pieds et peut dire oui sans s’engager sur toute la soirée. L’humour enlève la pression.',
          },
          {
            text: 'comme tu veux, dis-moi ce qui te ferait plaisir',
            delta: 2,
            verdict: 'ok',
            reaction: 'bof je sais pas, un verre un truc comme ça',
            feedback:
              'Tu lui refiles la charge décisionnelle. Elle n’a pas envie de planifier pour deux.',
          },
          {
            text: 'viens chez moi on sera tranquilles',
            delta: -10,
            verdict: 'bad',
            reaction: 'ouais… on va peut-être commencer par un bar non ? 😅',
            feedback:
              'Trop vite, trop près. Même si l’intention est bonne, ça sent le plan bof à dix minutes du premier verre.',
          },
        ],
      },
      {
        title: 'L’imprévu',
        context: 'Vendredi 17 h. Tout était calé. Son message tombe.',
        messages: [{ from: 'her', text: 'désolée… j’ai un imprévu de dingue ce soir 😕 je peux pas venir' }],
        prompt: 'Elle annule le jour même. Tu réponds quoi ?',
        rule: 'Un imprévu n’est pas un non. Propose deux créneaux, sans reproche.',
        choices: [
          {
            text: 'pas de souci, la vie arrive 😌 samedi 18h ou dimanche 11h, tu préfères ?',
            delta: 10,
            verdict: 'good',
            reaction: 'samedi 18h 😊 promis je décommande plus rien',
            feedback:
              'Tu accuses réception sans faire de drame, et tu reproposes tout de suite deux créneaux. Elle choisit une heure, pas si oui ou non.',
          },
          {
            text: 'ah… bon. laisse tomber alors',
            delta: -4,
            verdict: 'ok',
            reaction: 'non mais pas laisse tomber… c’est juste aujourd’hui 😕',
            feedback:
              'Tu la punis d’avoir un imprévu. Elle se sent coupable, donc elle recule. La rancune tue plus de dates qu’un annul.',
          },
          {
            text: 'sérieux ? encore ?',
            delta: -12,
            verdict: 'bad',
            reaction: 'bah non pas « encore », c’est la première fois 😕',
            feedback:
              'Tu ajoutes « encore » à un premier imprévu : tu la fais mentir et tu la mets en procès. Le message se lit comme un soupir.',
          },
        ],
      },
    ],
    endings: [
      {
        min: 78,
        tone: 'good',
        title: 'Elle a dit oui.',
        text: 'Nour débarque au bar et la conversation reprend là où elle s’était arrêtée. Tu as gardé le rythme : léger, concret, jamais à genoux. Le date, c’est maintenant.',
      },
      {
        min: 55,
        tone: 'mid',
        title: 'Ça avance, sans être gagné.',
        text: 'Elle a répondu, un créneau se dessine, mais quelques messages ont coûté cher. Relis les règles au-dessus : moins de justification, plus de propositions concrètes.',
      },
      {
        min: 0,
        tone: 'bad',
        title: 'Le vu est resté un vu.',
        text: 'La conv s’est refermée, et ce n’est pas grave : tu as vu où ça coince. Rejoue en changeant juste les messages en rouge, et regarde la jauge remonter.',
      },
    ],
  },
  {
    slug: 'la-playlist',
    title: 'La playlist',
    tagline: 'Un « mdr » tout seul. Tu enchaînes quoi ?',
    desc: 'Histoire interactive : Sofia répond court et taquine. Quatre paliers pour tenir le rythme et décrocher un vrai date.',
    level: 'Intermédiaire',
    minutes: 5,
    app: 'Tinder',
    startInterest: 52,
    character: {
      name: 'Sofia',
      age: 27,
      role: 'prof d’espagnol, playlist beaucoup trop longue, incapable de choisir un film',
      img: '/img/sofia.svg',
    },
    intro:
      'Match sur Tinder. Son profil : « prof d’espagnol, playlist beaucoup trop longue, incapable de choisir un film ». Vous parlez musique, et puis… elle répond en trois lettres. Apprends à tenir le rythme.',
    learn: [
      'Répondre avec une image plutôt qu’un « ça dépend »',
      'Relancer après un « mdr » sans quémander',
      'Répondre vrai à une vraie question',
      'Transformer un « plus tard » en créneaux précis',
    ],
    chapters: [
      {
        title: 'Le match',
        context: 'Vous avez matché ce matin. Elle ouvre avec un message court, mais précis.',
        messages: [
          { from: 'her', text: 'salut ! j’ai vu que t’écoutes du jazz. t’es du genre vieux disque ou playlist au hasard ?' },
        ],
        prompt: 'Une question simple, un intérêt clair. Tu ouvres comment ?',
        rule: 'Un détail concret vaut mieux qu’une liste de goûts.',
        choices: [
          {
            text: 'vieux disque le dimanche, playlist chaotique le reste du temps. en ce moment j’écoute un quartet qui joue comme s’ils étaient en retard 😅',
            delta: 12,
            verdict: 'good',
            reaction: 'haha le quartet en retard ça me parle, je vais écouter 💛',
            feedback:
              'Tu réponds avec une image précise, sans en faire un roman. Elle a envie d’écouter, donc de te reparler.',
          },
          {
            text: 'jazz oui, après ça dépend de mon humeur',
            delta: 2,
            verdict: 'ok',
            reaction: 'okok 😅',
            feedback: 'Vrai, mais plat. Aucune image, aucun appel à poursuivre.',
          },
          {
            text: 'je sais pas, je connais rien au jazz',
            delta: -8,
            verdict: 'bad',
            reaction: 'ah 😅 bah pourquoi t’as mis jazz alors',
            feedback:
              'Tu te sabotes sur un sujet que tu as toi-même mis en avant. Elle ne va pas te sauver.',
          },
        ],
      },
      {
        title: 'Le « mdr »',
        context: 'Vous blaguez depuis dix minutes. Tu envoies une vanne un peu longue, et elle répond :',
        messages: [{ from: 'her', text: 'mdr' }],
        prompt: 'Un « mdr » tout seul. Tu enchaînes quoi ?',
        rule: 'Un « mdr » n’est pas un mur : relance avec un choix simple.',
        choices: [
          {
            text: 'mdr c’est tout l’effort du monde 😂 bon, question sérieuse : t’es plutôt espresso ou chocolat chaud ?',
            delta: 10,
            verdict: 'good',
            reaction: 'chocolat chaud, et je le défends 🍫',
            feedback:
              'Tu taquines sans accuser, puis tu changes de terrain avec une question à deux options. Le « mdr » devient un relais.',
          },
          {
            text: 'tu m’as pas trouvé drôle ?',
            delta: -2,
            verdict: 'ok',
            reaction: 'si… c’est un mdr quoi 😅',
            feedback:
              'Tu demandes une validation. Elle doit te rassurer, et la conversation devient un entretien d’embauche.',
          },
          {
            text: 'ok',
            delta: -10,
            verdict: 'bad',
            reaction: '',
            feedback:
              'Répondre « ok » à un « mdr », c’est éteindre la lumière en sortant. Elle n’a plus rien à attraper.',
          },
        ],
      },
      {
        title: 'Le test',
        context: 'Elle relance elle-même et te pose la question classique.',
        messages: [{ from: 'her', text: 'et sinon, question con : tu cherches quoi ici ?' }],
        prompt: 'Vraie question, vraie réponse. Tu dis quoi ?',
        rule: 'Une vraie question mérite une vraie réponse courte. Puis tu renvoies la balle.',
        choices: [
          {
            text: 'quelqu’un avec qui je peux rire bêtement et me faire un vrai date. pas un chat de trois semaines sans se voir 😅 toi ?',
            delta: 12,
            verdict: 'good',
            reaction: 'pareil. les convs de trois semaines je sature 😭',
            feedback:
              'Tu es clair, léger, et tu lui renvoies la question. Elle se sent sur la même longueur d’onde. Le « toi ? » ne coûte rien et relance.',
          },
          {
            text: 'je sais pas trop, je verrai bien',
            delta: 3,
            verdict: 'ok',
            reaction: 'ok 😅',
            feedback:
              'Peut-être honnête, mais ça ne donne pas envie de s’investir. Elle n’a aucune idée de ce que tu veux.',
          },
          {
            text: 'une nana comme toi 😏',
            delta: -10,
            verdict: 'bad',
            reaction: 'ah oui ? et concrètement ?',
            feedback:
              'La flatterie générique ne répond pas. Elle te tend une perche, tu peux encore la saisir, mais tu as perdu un tour.',
          },
        ],
      },
      {
        title: 'Le date sans pression',
        context: 'Vous avez passé une bonne soirée de messages. Tu proposes de vous voir, et elle répond :',
        messages: [
          { from: 'her', text: 'carrément ! mais je préviens, je suis débordée en ce moment 😅 plutôt la semaine prochaine ?' },
        ],
        prompt: 'Elle dit oui mais repousse. Tu réponds ?',
        rule: 'Deux créneaux, un lieu, une durée courte : elle n’a qu’à choisir.',
        choices: [
          {
            text: 'ok je note : semaine prochaine. mardi 19h ou jeudi 19h, le bar le plus proche de chez toi, une heure et je te relâche 😌',
            delta: 10,
            verdict: 'good',
            reaction: 'mdr ok, mardi 19h ? et je choisis le bar 😌',
            feedback:
              'Tu acceptes le délai sans négocier, et tu proposes deux créneaux précis. Le « une heure » la rassure : elle n’a pas signé pour cinq heures.',
          },
          {
            text: 'ah ok, bah dis-moi quand t’es dispo',
            delta: -2,
            verdict: 'ok',
            reaction: 'ouais je te redis 😅',
            feedback:
              'Tu lui rends la responsabilité de planifier alors qu’elle vient de dire qu’elle était débordée. Ça s’appelle ajouter du travail à une personne occupée.',
          },
          {
            text: 'dommage, j’avais plein de trucs à te raconter 😂',
            delta: -12,
            verdict: 'bad',
            reaction: 'bah raconte ici 😅',
            feedback:
              'Tu fais semblant d’accepter puis tu fais du chantage affectif léger. Elle le sent, même si le smiley est là.',
          },
        ],
      },
    ],
    endings: [
      {
        min: 75,
        tone: 'good',
        title: 'Elle a réservé son mardi.',
        text: 'Sofia est débordée, mais elle a bloqué un créneau. Tu as tenu le rythme sans jamais forcer : c’est exactement comme ça qu’un match devient un date.',
      },
      {
        min: 50,
        tone: 'mid',
        title: 'Elle est encore là, à moitié.',
        text: 'La conversation tient debout, mais tu as laissé passer quelques occasions. Prochaine étape : arrête de demander son avis et propose deux créneaux.',
      },
      {
        min: 0,
        tone: 'bad',
        title: 'Le match a refroidi.',
        text: 'Trop de messages qui ferment, pas assez de propositions concrètes. La bonne nouvelle : tout est rejouable. Essaie les réponses vertes, tu vas voir la différence.',
      },
    ],
  },
  {
    slug: 'le-samedi-flou',
    title: 'Le samedi flou',
    tagline: '« On verra »… puis un non très clair.',
    desc: 'Histoire interactive : Maya est drôle, imprévisible, et déteste qu’on la pousse. Quatre paliers pour rester fun — et savoir encaisser un non.',
    level: 'Délicat',
    minutes: 5,
    app: 'Snapchat',
    startInterest: 60,
    character: {
      name: 'Maya',
      age: 22,
      role: 'étudiante en archi, humour absurde, streaks à 1 h du matin',
      img: '/img/maya.svg',
    },
    intro:
      'Snapchat, 1 h du matin, l’humour absurde de Maya. Vous parlez depuis une semaine, elle est drôle, imprévisible… et elle déteste qu’on la pousse. Quatre paliers pour rester fun sans forcer.',
    learn: [
      'Accueillir une plainte avec humour, pas avec un sermon',
      'Rebondir sur un compliment sans en faire trop',
      'Transformer un « on verra » en choix clair',
      'Recevoir un non avec classe',
    ],
    chapters: [
      {
        title: 'Le streak',
        context: '1 h 12 du matin. Elle t’envoie un snap de son bureau recouvert de maquettes en carton.',
        messages: [
          { from: 'her', text: 'j’en peux plus de ce projet 😭 vendredi c’est rendu et j’ai rien foutu' },
        ],
        prompt: 'Elle t’écrit à 1 h pour se plaindre. Tu réponds quoi ?',
        rule: 'Quand quelqu’un râle : un peu d’humour + une proposition concrète. Pas un sermon.',
        choices: [
          {
            text: 'à 1 h tu fais surtout une œuvre d’art en carton 😂 t’as besoin d’une pause ou d’un œil extérieur ?',
            delta: 10,
            verdict: 'good',
            reaction: 'haha une œuvre d’art c’est ça 😭 un œil extérieur ouais, t’es dispo demain pour un café ?',
            feedback:
              'Tu la taquines gentiment, puis tu proposes ton aide sans être lourd. À une heure du matin, c’est parfait : drôle, présent, pas envahissant.',
          },
          {
            text: 'ah merde 😅 bon courage',
            delta: 3,
            verdict: 'ok',
            reaction: 'merci 😅',
            feedback:
              'Poli, mais tu la laisses seule avec sa galère. La conversation s’arrête presque là.',
          },
          {
            text: 'tu devrais t’y prendre plus tôt aussi',
            delta: -8,
            verdict: 'bad',
            reaction: 'ah ok merci pour le conseil 😶',
            feedback:
              'Tu as raison sur le fond, et c’est exactement le problème : elle n’est pas venue chercher un coach. Elle est venue chercher un pote drôle.',
          },
        ],
      },
      {
        title: 'Le « t’es marrant »',
        context: 'Le lendemain, le café a failli se faire, puis finalement non. Elle relance quand même en fin de journée.',
        messages: [{ from: 'her', text: 't’es marrant toi, c’est dangereux 😏' }],
        prompt: 'Un compliment sincère, un peu taquin. Tu réponds comment ?',
        rule: 'Un compliment est une ouverture. Rebondis avec une vanne et une porte vers le réel.',
        choices: [
          {
            text: 'dangereux pour qui ? parce que là je suis inoffensif jusqu’à mardi 😌',
            delta: 12,
            verdict: 'good',
            reaction: 'ahahah mardi comment ça ?',
            feedback:
              'Tu prends la relance au vol et tu glisses un créneau. Léger, sans forcer. Elle mord.',
          },
          {
            text: 'haha merci 😄',
            delta: 4,
            verdict: 'ok',
            reaction: 'de rien 😅',
            feedback:
              'Tu encaisses et tu t’arrêtes. Dommage : le compliment était une invitation à jouer.',
          },
          {
            text: 'c’est mon charme légendaire, tu vas tomber amoureuse',
            delta: -10,
            verdict: 'bad',
            reaction: 'mdr c’est pas un peu fort là 😬',
            feedback:
              'Trop, trop vite. Le compliment était léger, ta réponse l’alourdit et met la pression.',
          },
        ],
      },
      {
        title: 'Le « on verra »',
        context: 'Vous parlez de ce week-end. Tu proposes samedi, elle hésite.',
        messages: [{ from: 'her', text: 'samedi… on verra, j’ai peut-être un truc avec les filles' }],
        prompt: '« On verra », le flou classique. Tu réponds ?',
        rule: '« On verra » n’est pas un non, c’est un brouillon. Transforme-le en choix : oui ou non, à telle heure.',
        choices: [
          {
            text: 'ok. dis-moi juste oui ou non samedi 18h, comme ça je prévois autre chose de mon côté 😌',
            delta: 10,
            verdict: 'good',
            reaction: 'haha d’accord… oui samedi 18h. mais pas 19h10 ×',
            feedback:
              'Tu ne bouges pas : tu proposes un créneau, tu demandes une réponse claire, et tu montres que ta vie continue. Elle choisit.',
          },
          {
            text: 'ok pas de souci',
            delta: -2,
            verdict: 'ok',
            reaction: 'ouais 😊',
            feedback:
              'Tu acceptes le flou. Elle a sa réponse : elle peut te garder en plan B sans culpabiliser.',
          },
          {
            text: 'donc en gros je passe après tes copines ?',
            delta: -12,
            verdict: 'bad',
            reaction: 'non mais t’es sérieux ? calmé 😳',
            feedback:
              'Tu transformes une hésitation en conflit. Même si l’angoisse est légitime, là tu la braques pour de bon.',
          },
        ],
      },
      {
        title: 'Le non propre',
        context: 'Samedi 18 h. Elle a écrit à 17 h 40, et cette fois elle n’est pas vague du tout.',
        messages: [
          {
            from: 'her',
            text: 'écoute, faut que je sois honnête avec toi : t’es sympa, mais j’ai rencontré quelqu’un d’autre et je préfère être claire',
          },
        ],
        prompt: 'C’est clair, c’est un non. Tu réponds quoi ?',
        rule: 'Un non n’est jamais une invitation à convaincre. La seule réponse qui te grandit : « merci, bon chemin ».',
        choices: [
          {
            text: 'merci de me l’avoir dit, ça se respecte. bonne continuation avec l’autre veinard 😌',
            delta: 8,
            verdict: 'good',
            reaction: 'merci, vraiment. prends soin de toi 😊',
            feedback:
              'Vraie classe. Tu accuses réception sans négocier, sans faire culpabiliser, sans laisser traîner. Tu sors grandi, et elle s’en souviendra comme d’un mec bien.',
          },
          {
            text: 'ah… ok. bonne chance à toi aussi',
            delta: -6,
            verdict: 'ok',
            reaction: 'merci. désolée 😕',
            feedback:
              'Ce n’est pas irrespectueux, mais le « ah… » et le « désolée » de retour montrent que tu encaisses mal. Acceptable, pas mémorable.',
          },
          {
            text: 'lol t’aurais pu le dire avant de me faire tourner en bourrique',
            delta: -12,
            verdict: 'bad',
            reaction: 'je te l’ai dit maintenant. salut.',
            feedback:
              'Tu la punis d’avoir été honnête. La prochaine fois, elle hésitera à l’être. Et toi, tu passes pour le mec qui refuse un non.',
          },
        ],
      },
    ],
    endings: [
      {
        min: 75,
        tone: 'good',
        title: 'Tu sors debout.',
        text: 'Maya a été claire, tu as été impeccable. Pas de date cette fois — mais tu as gagné ce qui ne se perd pas : ta dignité et une réputation de mec bien. La prochaine histoire commencera mieux.',
      },
      {
        min: 50,
        tone: 'mid',
        title: 'Le non est passé, tu as vacillé.',
        text: 'Tu as encaissé, mais tu as laissé un peu trop voir que ça piquait. C’est humain. Retiens la règle du dernier palier : un non se reçoit debout, sans soupir.',
      },
      {
        min: 0,
        tone: 'bad',
        title: 'Tu as pris le non comme une négociation.',
        text: 'Maya a été honnête, et tu l’as fait payer. C’est exactement ce que Acolyte ne fera jamais pour toi. Rejoue le dernier palier : une réponse courte, digne, et tu repars la tête haute.',
      },
    ],
  },
];

export function getStory(slug) {
  return stories.find((s) => s.slug === slug) || null;
}

const msgHtml = (s, m) => {
  if (m.from === 'seen') return `<p class="st-seen">${esc(m.text)}</p>`;
  if (m.from === 'me') {
    return `<div class="st-msg me"><span class="st-bubble">${esc(m.text)}</span></div>`;
  }
  return `<div class="st-msg them"><img class="st-msg-avatar" src="${esc(s.character.img)}" alt="" width="30" height="30"><span class="st-bubble">${esc(m.text)}</span></div>`;
};

const gaugeHtml = (interest, label = 'Son intérêt') => {
  const pct = Math.max(0, Math.min(100, Math.round(interest)));
  return `<div class="st-gauge">
    <span class="st-gauge-label">${esc(label)}</span>
    <div class="st-bar" role="progressbar" aria-valuemin="14" aria-valuemax="94" aria-valuenow="${pct}" aria-label="${esc(label)}"><span style="width:${pct}%"></span></div>
    <b class="st-score">${pct} %</b>
  </div>`;
};

function storyCard(s) {
  const firstHer = s.chapters[0].messages
    .filter((m) => m.from === 'her')
    .sort((a, b) => b.text.length - a.text.length)[0];
  return `<a class="st-card" href="/histoires/${esc(s.slug)}">
    <div class="st-card-top">
      <img class="st-card-avatar" src="${esc(s.character.img)}" alt="" width="54" height="54">
      <div class="st-card-id">
        <b>${esc(s.character.name)}, ${s.character.age} ans</b>
        <span>${esc(s.app)} · ${esc(s.level)}</span>
      </div>
    </div>
    <h3>${esc(s.title)}</h3>
    <p class="st-card-tag">${esc(s.tagline)}</p>
    ${firstHer ? `<p class="st-card-preview"><span>Elle</span>${esc(firstHer.text)}</p>` : ''}
    <div class="st-card-foot">
      <span class="st-card-badge">${s.chapters.length} paliers</span>
      <span class="st-more">Commencer l’histoire →</span>
    </div>
  </a>`;
}

export function renderHistoiresIndex() {
  const cards = stories.map(storyCard).join('');
  const body = `<section class="pg-hero st-hero-index">
      <p class="pg-kicker">Histoires · Entraînement</p>
      <h1>Entraîne-toi sur des histoires.</h1>
      <p class="pg-lead">Trois personnages fictifs, douze paliers, une jauge d’intérêt qui bouge à chaque message. Tu choisis quoi répondre, on t’explique pourquoi ça marche — ou pas.</p>
      <p class="st-meta-line"><span>3 histoires</span><span>12 paliers</span><span>36 choix</span><span>~5 min chacune</span></p>
    </section>
    <section class="pg-sec">
      <h2>Les histoires</h2>
      <div class="st-grid">${cards}</div>
    </section>
    <section class="pg-sec">
      <h2>Comment ça marche</h2>
      <div class="st-steps">
        <article><span class="st-step-n">01</span><h3>Tu lis, tu réponds.</h3><p>Chaque palier, elle t’écrit. Tu as trois réponses possibles. Aucune n’est neutre.</p></article>
        <article><span class="st-step-n">02</span><h3>La jauge réagit.</h3><p>Son intérêt monte ou descend tout de suite. Pas de mystère, pas de score caché.</p></article>
        <article><span class="st-step-n">03</span><h3>Tu retiens la règle.</h3><p>Après chaque choix, on te dit ce qui a marché et la règle à réutiliser en vrai.</p></article>
      </div>
      <div class="callout st-disclaimer"><b>Ce ne sont pas de vraies personnes.</b> Les personnages, les messages et les réactions sont écrits à l’avance pour t’entraîner. On ne récompense ni la manipulation ni l’insistance : ici, l’écoute, l’humour et le respect font monter la jauge.</div>
    </section>
    <section class="pg-promo">
      <div>
        <p class="pg-kicker">Passe au vrai terrain de jeu</p>
        <h2>Cette fois, c’est ta conv. Acolyte t’écrit la réponse.</h2>
        <p>Colle ta conversation ou dépose une capture : Acolyte note son intérêt, décode son humeur et t’écrit le message à envoyer, avec tes mots.</p>
      </div>
      <a class="pg-btn" href="/quiz?restart=1">Analyser ma conv →</a>
    </section>`;
  return layout({
    title: 'Histoires : entraîne-toi sur des convs fictives · Acolyte',
    desc: 'Histoires interactives pour t’entraîner à répondre par message : jauge d’intérêt, choix, réactions et règles à retenir. Personnages fictifs.',
    styles: '<link rel="stylesheet" href="/css/histoires.css">',
    scripts: '<script src="/js/histoires.js" defer></script>',
    body,
  });
}

export function renderHistoire(slug) {
  const s = getStory(slug);
  if (!s) return null;
  const ch = s.chapters[0];
  const dots = s.chapters
    .map((c, i) => `<i class="${i === 0 ? 'on' : ''}" title="${esc(c.title)}"></i>`)
    .join('');
  const others = stories
    .filter((x) => x.slug !== s.slug)
    .map(
      (x) => `<a class="st-other" href="/histoires/${esc(x.slug)}"><img src="${esc(x.character.img)}" alt="" width="36" height="36"><span><b>${esc(x.title)}</b><small>${esc(x.character.name)} · ${esc(x.level)}</small></span></a>`,
    )
    .join('');
  const body = `<article class="st-article">
    <header class="pg-hero st-hero">
      <p class="pg-kicker">Histoire · ${s.chapters.length} paliers · ~${s.minutes} min</p>
      <div class="st-hero-row">
        <img class="st-avatar" src="${esc(s.character.img)}" alt="" width="104" height="104">
        <div>
          <h1>${esc(s.title)}</h1>
          <p class="pg-lead">${esc(s.intro)}</p>
          <ul class="st-chips">
            <li>${esc(s.character.name)}, ${s.character.age} ans</li>
            <li>${esc(s.app)}</li>
            <li>Niveau : ${esc(s.level)}</li>
          </ul>
        </div>
      </div>
      <p class="st-fictional">${esc(s.character.name)} est un personnage fictif. Les messages et réactions sont écrits pour t’entraîner.</p>
    </header>
    <section class="pg-sec st-play-sec">
      <div class="st-layout">
        <div class="st-player" id="story-app" data-slug="${esc(s.slug)}" data-story="${dataAttr(s)}">
          <div class="st-hud">
            <div class="st-hud-top">
              <span class="st-palier">Palier 1 / ${s.chapters.length}</span>
              <span class="st-dots" aria-hidden="true">${dots}</span>
            </div>
            ${gaugeHtml(s.startInterest)}
          </div>
          <div class="st-stage" id="st-stage" aria-live="polite">
            <p class="st-context">${esc(ch.context)}</p>
            <div class="st-chat">${ch.messages.map((m) => msgHtml(s, m)).join('')}</div>
            <p class="st-prompt">${esc(ch.prompt)}</p>
            <div class="st-choices">${ch.choices
              .map(
                (c, i) =>
                  `<button class="st-choice" type="button" disabled><span class="st-choice-idx">${'ABC'[i]}</span><span>${esc(c.text)}</span></button>`,
              )
              .join('')}</div>
            <noscript><p class="st-note">Active JavaScript pour jouer l’histoire et voir la jauge bouger.</p></noscript>
          </div>
        </div>
        <aside class="st-side">
          <div class="st-side-box">
            <h2>Ce que tu vas apprendre</h2>
            <ul class="st-learn">${s.learn.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
          </div>
          <div class="st-side-box">
            <h2>Autres histoires</h2>
            <div class="st-others">${others}</div>
          </div>
          <p class="st-side-note">Aucune technique de manipulation : si elle dit non, la bonne réponse est de lâcher prise avec classe. <a href="/histoires">Toutes les histoires</a></p>
        </aside>
      </div>
    </section>
  </article>`;
  return layout({
    title: `${s.title} · Histoire interactive · Acolyte`,
    desc: s.desc,
    styles: '<link rel="stylesheet" href="/css/histoires.css">',
    scripts: '<script src="/js/histoires.js" defer></script>',
    body,
  });
}
