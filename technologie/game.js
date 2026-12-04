import { getPrefs } from '../orbital/src/lib/accessibility.js';
import { blip, resumeIfConsented, setAmbient } from '../orbital/src/lib/audio.js';
import { playVoiceOver, stopVoiceOver } from '../src/voiceover.js';

const levels = [
  {
    title: 'Le début de l’ère numérique',
    years: '2006',
    startYear: 2006,
    endYear: 2006,
    age: 'Adam vient de naître',
    waves: 3,
    fictional: false,
    background: '#171336',
    enemies: ['phone', 'floppy', 'disc', 'crt', 'mail'],
    boss: 'L’ordinateur beige',
    story: `En 2006, Adam n’a pas encore de souvenirs, mais son grand-père Youssef garde déjà les siens dans des objets. Sur la table, un téléphone à touches sert à appeler et à envoyer des SMS. Un petit appareil photo fait quelques images, qu’on transfère ensuite sur un ordinateur. « Pour prévenir la famille, je compose le numéro ; pour garder une photo, je la fais imprimer », raconte Youssef. La mère d’Adam répond : « Aujourd’hui, je peux envoyer l’image en quelques secondes. » Pourtant, rien n’est encore toujours connecté : un CD contient la musique, un DVD le film du dimanche, et une carte routière accompagne les longs trajets. À la maison, l’ADSL charge lentement les pages ; les écrans cathodiques prennent de la place. MySpace et les débuts de Facebook rapprochent des amis, tandis que YouTube transforme la vidéo en partage quotidien. Adam découvre la Wii, la PS2 ou la Xbox 360 dans les salons de sa famille. Ce monde n’est ni simple ni dépassé : on se retrouve beaucoup en personne, on cherche dans des tiroirs, on attend. Youssef le sait : le progrès ne se mesure pas seulement à la vitesse, mais aussi à ce qu’on choisit de garder ensemble.`,
    facts: [
      { icon: '☎', period: '2006 · Tous les jours', title: 'Téléphoner et écrire', text: 'Les téléphones à touches popularisés par Nokia servent aux appels et aux SMS ; certains intègrent un appareil photo rudimentaire.' },
      { icon: '⌨', period: '2006 · À la maison', title: 'Ordinateurs et systèmes', text: 'Windows XP est installé sur de nombreux PC ; Windows Vista est annoncé pour l’année suivante.' },
      { icon: '◉', period: '2006 · Connexion', title: 'L’ADSL prend son temps', text: 'L’accès haut débit progresse, mais le débit et la disponibilité varient encore beaucoup selon les lieux.' },
      { icon: '♫', period: '2006 · Musique et écrans', title: 'CD, DVD et lecteurs MP3', text: 'On écoute un CD, un iPod ou un autre lecteur MP3 ; les films se regardent souvent sur DVD et téléviseur cathodique.' },
      { icon: '▣', period: '2006 · Jeux', title: 'Des consoles dans le salon', text: 'La PlayStation 2, la Xbox 360 et la Wii incarnent différentes façons de jouer, seul ou ensemble.' },
      { icon: '▶', period: '2006 · Web social', title: 'Partager et acheter en ligne', text: 'MySpace, les débuts de Facebook et YouTube (lancé en 2005) rapprochent les internautes. Les premières boutiques en ligne rendent aussi certains achats accessibles à distance.' },
      { icon: '⌖', period: '2006 · Déplacements', title: 'Cartes et GPS', text: 'Les GPS autonomes se diffusent, mais cartes papier et repères demandés aux passants restent courants.' },
    ],
    advantages: ['Les objets sont visibles, réparables et faciles à partager en famille.', 'Les échanges en personne structurent encore une grande part de la vie quotidienne.', 'Les premiers espaces web donnent la parole à davantage de personnes.'],
    challenges: ['La connexion lente limite l’accès à l’information et aux services.', 'Les appareils photo et téléphones offrent peu de fonctions et de stockage.', 'Les informations personnelles commencent à circuler sur des plateformes peu transparentes.'],
    bonusFact: 'Le premier iPhone sera présenté en janvier 2007 : l’écran tactile va bientôt changer la place du téléphone dans la vie quotidienne.',
  },
  {
    title: 'Vingt ans de transformation',
    years: '2006 → 2026',
    startYear: 2006,
    endYear: 2026,
    age: 'Adam grandit de 0 à 20 ans',
    waves: 4,
    fictional: false,
    background: '#101a3c',
    enemies: ['smartphone', 'notification', 'heart', 'play', 'antenna', 'drone', 'coin'],
    boss: 'Le fil sans fin',
    story: `Entre sa naissance et ses vingt ans, Adam voit le téléphone devenir un ordinateur de poche. « Avant, il fallait attendre le retour à la maison pour regarder les photos », se souvient Youssef. Adam lui montre maintenant une vidéo familiale partagée depuis son téléphone ; son grand-père rit, puis demande qui peut la voir. De 2007 à 2012, l’iPhone et les premiers téléphones Android popularisent les écrans tactiles et les applications. Facebook, YouTube, Instagram et WhatsApp font évoluer les échanges. De 2013 à 2019, la 4G rend la vidéo mobile plus courante ; CD et DVD reculent devant le streaming, tandis que le cloud, les paiements sans contact et le commerce en ligne s’installent. Le Bitcoin apparaît comme une monnaie numérique décentralisée, sans devenir la monnaie de tous. Les voitures électriques, les aides à la conduite, les drones, l’impression 3D, la robotique, la réalité virtuelle et la réalité augmentée avancent à des rythmes différents. De 2020 à 2026, téléconsultation, montres connectées et outils d’IA générative prennent une place nouvelle. À l’approche de 2026, l’IA se rapproche d’un assistant de travail, mais ses réponses doivent être vérifiées. Adam comprend que la nouveauté ne suffit pas : il faut apprendre à choisir, à protéger ses données et à rester présent aux autres.`,
    facts: [
      { icon: '▣', period: '2007–2012 · Le téléphone devient ordinateur', title: 'Smartphones tactiles', text: 'L’iPhone est présenté en 2007 ; Android apparaît sur des téléphones commercialisés dès 2008. Le smartphone rassemble web, photo, cartes et applications.' },
      { icon: '◎', period: '2007–2012 · Le téléphone devient ordinateur', title: 'Réseaux et messagerie', text: 'Facebook, YouTube, Instagram et WhatsApp grandissent ; les usages sociaux se déplacent progressivement vers le mobile.' },
      { icon: '▶', period: '2013–2019 · Tout devient accessible', title: 'Streaming et cloud', text: 'Netflix, Spotify et YouTube facilitent l’accès aux films, à la musique et aux vidéos sans support physique.' },
      { icon: '⌁', period: '2013–2019 · Tout devient accessible', title: '3G, 4G, 5G et paiements', text: 'Après la 3G, la 4G accélère les usages mobiles ; les premiers réseaux 5G sont déployés à partir de 2019. Banques en ligne, paiement sans contact, commerce en ligne et Bitcoin se développent sans effacer les autres moyens de paiement.' },
      { icon: '⚙', period: '2013–2019 · Tout devient accessible', title: 'Machines et nouveaux mondes', text: 'Progrès des processeurs, processeurs graphiques et informatique en nuage ; drones, impression 3D, robotique, jeux connectés, réalité virtuelle et augmentée. Voitures électriques, aides à la conduite et essais de véhicules autonomes évoluent à des rythmes différents.' },
      { icon: '♡', period: '2020–2026 · L’assistant numérique', title: 'Soins connectés', text: 'Téléconsultation et montres connectées complètent certains parcours de santé ; la chirurgie robot-assistée et l’aide logicielle au diagnostic restent encadrées par des professionnels.' },
      { icon: '✳', period: '2020–2026 · L’assistant numérique', title: 'IA générative', text: 'Des modèles produisent du texte, des images, du son, de la vidéo ou du code. Ils assistent le travail, mais peuvent aussi se tromper.' },
    ],
    advantages: ['L’accès à la création, à l’apprentissage et à la communication s’élargit.', 'Les services en ligne font gagner du temps et connectent des communautés éloignées.', 'Des outils assistent les professionnels de santé, de recherche et de création.'],
    challenges: ['La collecte de données rend la vie privée plus difficile à maîtriser.', 'La dépendance aux plateformes et aux notifications fragmente l’attention.', 'Automatisation, désinformation et biais exigent des choix humains et des règles.'],
    bonusFact: 'La 5G n’est pas une technologie unique : elle désigne une famille de réseaux dont les performances dépendent des bandes de fréquences, de la couverture et des usages.',
  },
  {
    title: 'L’âge des machines intelligentes',
    years: '2030',
    startYear: 2030,
    endYear: 2030,
    age: 'Adam a 24 ans',
    waves: 3,
    fictional: true,
    background: '#171b4a',
    enemies: ['delivery', 'car', 'glasses', 'orb'],
    boss: 'Le cœur de la ville',
    story: `Cette étape est une fiction située en 2030. Adam a vingt-quatre ans et travaille dans une ville où des prototypes d’agents numériques pourraient organiser plusieurs tâches à la fois. Un agent prépare un itinéraire, compare des horaires et signale les contraintes ; Adam garde la décision finale. Sa mère Leïla lui demande : « Avant, tu appelais chaque service séparément. Est-ce vraiment plus simple maintenant ? » Adam répond : « Oui, quand je peux vérifier ce qui a été fait et reprendre la main. » Dans cette histoire imaginaire, des robots de livraison circulent dans certains quartiers, des navettes autonomes sont testées sur des trajets balisés et des lunettes de réalité augmentée affichent des indications contextuelles. Les systèmes urbains pourraient coordonner l’éclairage, les transports et l’énergie, mais une panne ou une mauvaise donnée rappellerait vite leurs limites. Les assistants ne savent pas ce qui compte pour une famille sans qu’on le leur explique. Adam choisit donc quelles tâches déléguer, quelles données partager et quand parler directement à une personne. La ville intelligente n’est pas une machine qui décide à sa place : elle devient utile seulement si ses habitants peuvent la comprendre, la contester et la corriger.`,
    facts: [
      { icon: '✳', period: '2030 · Projection fictive', title: 'Agents numériques', text: 'Dans ce scénario, des agents pourraient enchaîner des tâches complexes, sous contrôle et validation humaines.' },
      { icon: '▣', period: '2030 · Projection fictive', title: 'Robots du quotidien', text: 'Des robots de livraison ou d’assistance pourraient opérer dans des zones limitées, avec des règles de sécurité.' },
      { icon: '⌖', period: '2030 · Projection fictive', title: 'Transports coordonnés', text: 'Des navettes autonomes pourraient circuler sur des parcours précis, aux côtés des transports publics.' },
      { icon: '⌂', period: '2030 · Projection fictive', title: 'Ville adaptative', text: 'Des services urbains pourraient partager des données pour ajuster circulation, éclairage et consommation.' },
      { icon: '◇', period: '2030 · Projection fictive', title: 'Réalité augmentée', text: 'Des lunettes pourraient superposer des indications utiles, à condition de rester lisibles et désactivables.' },
      { icon: '⚖', period: '2030 · Projection fictive', title: 'Décider reste humain', text: 'L’accès, la responsabilité, le droit de refus et la sécurité devraient rester au centre de ces choix.' },
    ],
    advantages: ['Les tâches répétitives pourraient être coordonnées plus facilement.', 'Des transports assistés pourraient améliorer l’accès à certains services.', 'Les habitants pourraient suivre plus clairement l’usage de l’énergie et des ressources.'],
    challenges: ['Une décision automatisée opaque serait difficile à contester.', 'Pannes, piratages ou données erronées pourraient perturber plusieurs services.', 'Les personnes sans équipement ou réseau fiable risqueraient d’être exclues.'],
    bonusFact: 'Un agent numérique de confiance devrait afficher ses actions, demander confirmation avant un engagement important et permettre une annulation compréhensible.',
  },
  {
    title: 'Une nouvelle façon de vivre',
    years: '2040',
    startYear: 2040,
    endYear: 2040,
    age: 'Adam a 34 ans',
    waves: 3,
    fictional: true,
    background: '#102d37',
    enemies: ['factory', 'grid', 'robot-arm', 'seed'],
    boss: 'La mégafabrique',
    story: `En 2040, dans cette fiction, Adam a trente-quatre ans. Des systèmes intelligents pourraient aider à équilibrer l’énergie, planifier certains trajets, soutenir des équipes médicales ou adapter des cours. Des robots prendraient en charge une part des tâches pénibles et répétitives, sans faire disparaître les décisions collectives sur le travail. « Avant, on pensait surtout à produire davantage », dit Leïla en regardant un jardin partagé. Adam répond : « Maintenant, notre défi est de réparer ce que nous avons abîmé et de mieux répartir le temps. » La scène imagine des personnes qui consacrent davantage d’heures à l’agriculture durable, aux soins, à la transmission et à la restauration des écosystèmes. Des fermes combineraient outils automatisés et observation du vivant ; des corridors végétaux relieraient des quartiers. Le récit imagine aussi, de façon prospective, un Bitcoin devenu monnaie mondiale unique : ce choix soulèverait d’immenses questions de gouvernance, d’accès, de stabilité et de consommation énergétique. Rien de cela n’est une prédiction. Adam sait qu’une usine efficace ne garantit pas une société juste. Les humains doivent fixer les limites, protéger la biodiversité et décider à qui profite le temps libéré. La mégafabrique ne devient verte qu’après un choix collectif de changer sa mission.`,
    facts: [
      { icon: '⚡', period: '2040 · Projection fictive', title: 'Énergie coordonnée', text: 'Des réseaux pourraient équilibrer production renouvelable, stockage et demande locale.' },
      { icon: '♡', period: '2040 · Projection fictive', title: 'Services publics assistés', text: 'Des logiciels pourraient aider les équipes de santé, d’éducation et de transport, sous responsabilité humaine.' },
      { icon: '⚙', period: '2040 · Projection fictive', title: 'Travail transformé', text: 'Des robots pourraient prendre en charge certaines tâches pénibles ; formation, droits et partage des gains resteraient essentiels.' },
      { icon: '♧', period: '2040 · Projection fictive', title: 'Agriculture régénérative', text: 'Des outils automatisés pourraient soutenir les sols vivants, la diversité des cultures et une gestion plus fine de l’eau.' },
      { icon: '♧', period: '2040 · Projection fictive', title: 'Écosystèmes restaurés', text: 'Des villes pourraient relier parcs, zones humides et corridors de biodiversité, pendant que des fermes préservent les sols et la production alimentaire.' },
      { icon: '¤', period: '2040 · Projection fictive', title: 'Une monnaie mondiale ?', text: 'La fiction imagine Bitcoin comme monnaie unique mondiale ; ce scénario controversé n’est ni un fait ni une prévision.' },
    ],
    advantages: ['La réduction des tâches pénibles pourrait libérer du temps pour les proches et la création.', 'Des réseaux mieux pilotés pourraient limiter le gaspillage de ressources.', 'La restauration du vivant pourrait devenir un objectif mesuré des villes et des industries.'],
    challenges: ['Une monnaie unique pourrait concentrer le pouvoir et fragiliser les personnes exclues du numérique.', 'L’automatisation pourrait supprimer des emplois sans garantir une transition juste.', 'Une gestion algorithmique ne remplace ni les services publics ni la responsabilité démocratique.'],
    bonusFact: 'Dans ce futur imaginaire, la mégafabrique est reprogrammée pour réparer et réemployer ses matériaux plutôt que produire toujours davantage.',
  },
  {
    title: 'L’avenir de l’humanité',
    years: '2046',
    startYear: 2046,
    endYear: 2046,
    age: 'Adam a 40 ans',
    waves: 3,
    fictional: true,
    background: '#151b3d',
    enemies: ['humanoid', 'hologram', 'orb'],
    boss: 'La Question',
    story: `En 2046, dans cette vision fictive, Adam a quarante ans et accompagne son enfant dans une ville où des machines pourraient assister les soins, l’apprentissage, la mobilité et la création. Une médecine plus personnalisée, des mondes virtuels immersifs et des robots humanoïdes appartiennent ici au récit prospectif, pas à une promesse. Sa mère Leïla, désormais âgée, regarde l’enfant choisir un jardin plutôt qu’un écran. « Quand j’avais ton âge, chaque nouveauté semblait nous faire gagner du temps », dit-elle. Adam répond : « Ce temps n’a de valeur que si nous pouvons choisir comment le vivre. » Certaines machines deviennent des alliées : elles transportent, traduisent, réparent ou signalent un danger, mais les personnes décident du but et peuvent refuser l’assistance. La grande sphère qui bloque la route ne représente pas un ennemi à détruire ; elle pose une question que la technologie ne peut pas résoudre seule. Lorsqu’elle s’ouvre, la Terre apparaît, fragile et lumineuse. Adam comprend que quarante années de progrès n’ont pas supprimé les désaccords, la vulnérabilité ou le besoin de prendre soin. Elles ont seulement donné davantage d’outils. Leur sens dépend encore de la liberté, du choix et de la solidarité. Son enfant prend sa main. Le voyage s’achève, mais la responsabilité commence.`,
    facts: [
      { icon: '✳', period: '2046 · Projection fictive', title: 'Intelligences avancées', text: 'Des systèmes pourraient coordonner des connaissances complexes, avec transparence, limites et recours humains.' },
      { icon: '♡', period: '2046 · Projection fictive', title: 'Médecine révolutionnaire ?', text: 'La fiction imagine des soins très personnalisés ; aucune technologie ne garantit une santé parfaite ni ne remplace le consentement.' },
      { icon: '⌂', period: '2046 · Projection fictive', title: 'Villes intelligentes', text: 'Des infrastructures pourraient relier mobilité, énergie et espaces publics en donnant aux habitants un contrôle réel.' },
      { icon: '◇', period: '2046 · Projection fictive', title: 'Mondes immersifs', text: 'Des espaces virtuels pourraient soutenir jeu, culture ou collaboration, sans se substituer à tous les liens physiques.' },
      { icon: '⚙', period: '2046 · Projection fictive', title: 'Humains et machines', text: 'Des robots pourraient assister les personnes et les métiers ; les objectifs, la dignité et les responsabilités restent humains.' },
      { icon: '♧', period: '2046 · Projection fictive', title: 'Civilisation soutenable', text: 'L’avenir imaginé associe sobriété, protection des écosystèmes et coopération au lieu de confondre progrès et croissance infinie.' },
    ],
    advantages: ['Une coopération choisie pourrait rendre les soins, l’apprentissage et la création plus accessibles.', 'Les machines pourraient accomplir des tâches dangereuses ou épuisantes.', 'Les outils pourraient aider à protéger la Terre et à partager les connaissances.'],
    challenges: ['La liberté exige de pouvoir refuser, comprendre et contester une décision automatique.', 'Une technologie avancée peut renforcer les inégalités si ses bénéfices sont concentrés.', 'La planète, les liens humains et la dignité ne peuvent pas être remplacés par des indicateurs.'],
    bonusFact: 'Le dernier chapitre ne révèle pas une machine plus puissante : il révèle la Terre. Le choix de la protéger appartient aux humains.',
  },
];

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const overlay = document.getElementById('screen-overlay');
const liveStatus = document.getElementById('live-status');
const scoreValue = document.getElementById('score-value');
const livesValue = document.getElementById('lives-value');
const yearValue = document.getElementById('year-value');
const waveValue = document.getElementById('wave-value');
const fragmentsValue = document.getElementById('fragments-value');
const bossMeter = document.getElementById('boss-meter');
const bossHealth = document.getElementById('boss-health');
const bossName = document.getElementById('boss-name');
const pauseButton = document.getElementById('pause-toggle');
const soundButton = document.getElementById('sound-toggle');
const motionButton = document.getElementById('motion-toggle');
const missionTitle = document.getElementById('mission-title');
const missionCopy = document.getElementById('mission-copy');
const bestScoreOutput = document.getElementById('best-score');
const storageKey = 'newera.adam-odyssey.v1';
const bonusFragmentThreshold = 2;
const startingLives = 5;

if (!ctx) throw new Error('Le navigateur ne peut pas créer le canvas du jeu ADAM.');

const savedProgress = readProgress();
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const state = {
  screen: 'title',
  levelIndex: 0,
  wave: 1,
  score: 0,
  lives: startingLives,
  fragments: 0,
  levelFragments: 0,
  weapon: 1,
  drones: 0,
  allies: [],
  shield: false,
  rapidUntil: 0,
  invulnerable: 0,
  player: { x: 0, y: 0, width: 30, height: 34 },
  enemies: [],
  bullets: [],
  bulletPool: [],
  pickups: [],
  particles: [],
  boss: null,
  time: 0,
  levelTime: 0,
  fireTimer: 0,
  enemyFireTimer: 0,
  droneFireTimer: 0,
  waveClearTimer: 0,
  bossDefeated: false,
  bossDefeatTimer: 0,
  banner: '',
  bannerTimer: 0,
  shake: 0,
  finalOpening: 0,
  endingTime: 0,
  backgroundFade: 1,
  previousBackground: levels[0].background,
  reducedMotion: reducedMotionQuery.matches,
  soundOn: getPrefs().sound,
  keys: { left: false, right: false },
  dragging: false,
  chronologyReplay: false,
};

let width = 0;
let height = 0;
let lastFrame = 0;
let yearCounterFrame = 0;
let yearCounterLastUpdate = 0;
let storyPlaybackId = 0;
let stars = [];
let currentHudSignature = '';

function readProgress() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { bestScore: 0, unlockedChapters: [], bonusChapters: [] };
    const parsed = JSON.parse(raw);
    const unlockedChapters = Array.isArray(parsed.unlockedChapters)
      ? [...new Set(parsed.unlockedChapters.filter(index => Number.isInteger(index) && index >= 0 && index < levels.length))]
      : [];
    const bonusChapters = Array.isArray(parsed.bonusChapters)
      ? [...new Set(parsed.bonusChapters.filter(index => Number.isInteger(index) && index >= 0 && index < levels.length))]
      : [];
    return {
      bestScore: Number.isSafeInteger(parsed.bestScore) && parsed.bestScore >= 0 ? parsed.bestScore : 0,
      unlockedChapters,
      bonusChapters,
    };
  } catch (error) {
    console.warn('La progression locale d’ADAM n’a pas pu être lue.', error);
    liveStatus.textContent = 'La sauvegarde locale est indisponible. La partie restera jouable sans sauvegarde.';
    return { bestScore: 0, unlockedChapters: [], bonusChapters: [] };
  }
}

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(savedProgress));
    updateBestScore();
  } catch (error) {
    console.warn('La progression locale d’ADAM n’a pas pu être enregistrée.', error);
    liveStatus.textContent = 'La sauvegarde locale est indisponible. Votre progression ne pourra pas être conservée.';
  }
}

function updateBestScore() {
  bestScoreOutput.textContent = `Meilleur score : ${savedProgress.bestScore.toLocaleString('fr-FR')}`;
}

function announce(message) {
  liveStatus.textContent = message;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  if (!width || !height) return;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  state.player.x = clamp(state.player.x || width / 2, 22, width - 22);
  state.player.y = height * 0.86;
  stars = Array.from({ length: Math.max(70, Math.round(width * height / 3500)) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 1.7 + 0.35,
    speed: Math.random() * 20 + 8,
    alpha: Math.random() * 0.6 + 0.2,
    layer: Math.random(),
  }));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatNumber(value) {
  return Math.round(value).toLocaleString('fr-FR');
}

function updateHud(force = false) {
  const level = levels[state.levelIndex];
  const wave = state.boss ? 'ADVERSAIRE' : `${Math.min(state.wave, level.waves)}/${level.waves}`;
  const year = level.startYear === level.endYear
    ? String(level.startYear)
    : String(Math.round(level.startYear + (level.endYear - level.startYear) * (state.boss ? 1 : (state.wave - 1) / level.waves)));
  const signature = `${state.score}|${state.lives}|${year}|${wave}|${state.fragments}`;
  if (!force && signature === currentHudSignature) return;
  currentHudSignature = signature;
  if (state.score > savedProgress.bestScore) {
    savedProgress.bestScore = state.score;
    saveProgress();
  }
  scoreValue.textContent = formatNumber(state.score);
  livesValue.textContent = state.lives ? Array.from({ length: state.lives }, () => '♥').join(' ') : '0';
  livesValue.setAttribute('aria-label', `${state.lives} ${state.lives === 1 ? 'vie' : 'vies'}`);
  yearValue.textContent = year;
  yearValue.setAttribute('aria-label', `${year} · ${level.fictional ? 'scénario fictif' : 'repère historique'}`);
  waveValue.textContent = wave;
  fragmentsValue.textContent = String(state.fragments);
}

function updateMission() {
  const level = levels[state.levelIndex];
  missionTitle.textContent = level.title;
  missionCopy.textContent = `${level.years} · ${level.age}. ${level.fictional ? 'Scénario fictif.' : 'Repères historiques.'} Résistez aux vagues, protégez votre vaisseau et récupérez les fragments de données.`;
}

function showOverlay(content, focus = true) {
  stopStoryNarration();
  window.cancelAnimationFrame(yearCounterFrame);
  updateActionButtons();
  overlay.innerHTML = `<section id="screen-panel" class="screen-panel" role="dialog" aria-modal="true" aria-labelledby="screen-title" tabindex="-1">${content}</section>`;
  overlay.classList.toggle('cinematic', state.screen === 'ending');
  overlay.hidden = false;
  if (focus) window.requestAnimationFrame(() => document.getElementById('screen-title')?.focus());
}

function hideOverlay() {
  stopStoryNarration();
  overlay.hidden = true;
  overlay.classList.remove('cinematic');
  canvas.focus({ preventScroll: true });
}

function showTitle() {
  state.screen = 'title';
  state.chronologyReplay = false;
  updateBestScore();
  showOverlay(`
    <p class="eyebrow">NEW ERA 2046 · SALLE 01</p>
    <h2 id="screen-title" tabindex="-1">ADAM 2006–2046<br><em>L’Odyssée technologique</em></h2>
    <p class="fiction-notice">Ceci est une vision fictive de l'avenir, pas une prédiction.</p>
    <p>Un jeu de tir spatial pour traverser les époques. Adam grandit, son vaisseau évolue et les technologies changent — mais chaque progrès ouvre aussi de nouvelles questions.</p>
    <div class="title-actions">
      <button class="primary-button" type="button" data-action="start">Lancer l’odyssée <span aria-hidden="true">→</span></button>
      <button class="secondary-button" type="button" data-action="chronology">Chronologie</button>
      <a class="secondary-button" href="${import.meta.env.BASE_URL}musee/">Menu du musée</a>
    </div>
    <p class="screen-hint">Tir automatique · Glisser ou utiliser les flèches / WASD · <kbd>P</kbd> pour mettre en pause.<br>Meilleur score : ${formatNumber(savedProgress.bestScore)}</p>
  `);
  announce('Écran titre. L’avenir est une fiction, pas une prédiction.');
}

function startRun() {
  state.score = 0;
  state.lives = startingLives;
  state.fragments = 0;
  state.weapon = 1;
  state.drones = 0;
  state.allies = [];
  state.shield = false;
  state.rapidUntil = 0;
  state.invulnerable = 0;
  state.bullets.length = 0;
  state.pickups.length = 0;
  state.particles.length = 0;
  startLevel(0);
}

function startLevel(index) {
  state.levelIndex = index;
  state.wave = 1;
  state.levelFragments = 0;
  state.enemies.length = 0;
  state.bullets.length = 0;
  state.pickups.length = 0;
  state.boss = null;
  state.levelTime = 0;
  state.enemyFireTimer = 3.2;
  state.fireTimer = 0;
  state.droneFireTimer = 0;
  state.waveClearTimer = 0;
  state.bossDefeated = false;
  state.bossDefeatTimer = 0;
  state.banner = '';
  state.bannerTimer = 0;
  state.finalOpening = 0;
  state.previousBackground = state.backgroundFade === 1 ? levels[Math.max(0, index - 1)].background : state.previousBackground;
  state.backgroundFade = 0;
  state.player.x = width / 2;
  state.player.y = height * 0.86;
  state.player.width = index === 0 ? 32 : 30;
  state.invulnerable = 3;
  state.screen = 'playing';
  state.chronologyReplay = false;
  updateMission();
  updateHud(true);
  updateActionButtons();
  spawnWave();
  hideOverlay();
  announce(`Niveau ${index + 1}. ${levels[index].title}. Année ${levels[index].years}.`);
}

function spawnWave() {
  const level = levels[state.levelIndex];
  if (state.wave > level.waves) {
    spawnBoss();
    return;
  }
  const columns = Math.max(4, Math.min(6, Math.floor(width / 58)));
  const count = Math.min(8, Math.max(6, columns * 2));
  const spacing = width / (columns + 1);
  for (let index = 0; index < count; index += 1) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const type = level.enemies[index % level.enemies.length];
    state.enemies.push({
      type,
      x: spacing * (column + 1),
      baseX: spacing * (column + 1),
      y: 56 + row * 42,
      radius: type === 'seed' ? 14 : 16,
      phase: Math.random() * Math.PI * 2,
      amplitude: 10 + Math.random() * 22,
      diveAt: state.levelTime + 9 + Math.random() * 5,
      diving: false,
      diveSpeed: 28 + state.levelIndex * 3 + state.wave,
      health: 1,
      dead: false,
    });
  }
  state.banner = `VAGUE ${state.wave}`;
  state.bannerTimer = 1.05;
  updateHud(true);
}

function spawnBoss() {
  const level = levels[state.levelIndex];
  const maxHealth = 18 + state.levelIndex * 4;
  state.boss = {
    x: width / 2,
    y: 92,
    width: Math.min(width * 0.54, 210),
    height: 92,
    health: maxHealth,
    maxHealth,
    shotTimer: 3.2,
    direction: 1,
  };
  bossName.textContent = level.boss.toLocaleUpperCase('fr-FR');
  bossMeter.hidden = false;
  updateHud(true);
  announce(`Adversaire : ${level.boss}. Visez le cœur lumineux.`);
}

function acquireBullet() {
  return state.bulletPool.pop() || {};
}

function fireBullet(x, y, vx, vy, owner, damage = 1) {
  const bullet = acquireBullet();
  Object.assign(bullet, { x, y, vx, vy, owner, damage, radius: owner === 'player' ? 3.5 : 4, active: true });
  state.bullets.push(bullet);
}

function releaseBullet(index) {
  const [bullet] = state.bullets.splice(index, 1);
  bullet.active = false;
  state.bulletPool.push(bullet);
}

function firePlayerVolley() {
  const player = state.player;
  const spread = state.weapon >= 3 ? [-12, 0, 12] : state.weapon === 2 ? [-7, 7] : [0];
  const target = state.boss || state.enemies
    .filter(enemy => enemy.type !== 'seed')
    .sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
  const travelTime = target ? Math.max(0.25, (player.y - target.y) / 420) : 1;
  const aimVelocity = target ? clamp((target.x - player.x) / travelTime, -260, 260) : 0;
  spread.forEach((offset, index) => {
    const side = spread.length > 1 ? (index - (spread.length - 1) / 2) * 0.08 * 420 : 0;
    fireBullet(player.x + offset, player.y - 17, aimVelocity + side, -420, 'player', 1);
  });
  playTone(680, 0.045);
}

function fireEnemyShot(enemy) {
  const dx = state.player.x - enemy.x;
  const dy = state.player.y - enemy.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const speed = 78 + state.levelIndex * 4;
  fireBullet(enemy.x, enemy.y + 10, dx / length * speed, dy / length * speed, 'enemy');
}

function update(delta) {
  state.time += delta;
  state.levelTime += delta;
  state.backgroundFade = Math.min(1, state.backgroundFade + delta / 1.15);
  state.bannerTimer = Math.max(0, state.bannerTimer - delta);
  state.shake = Math.max(0, state.shake - delta * 23);
  state.invulnerable = Math.max(0, state.invulnerable - delta);
  state.rapidUntil = Math.max(state.time, state.rapidUntil);

  if (state.bossDefeated) {
    if (state.finalOpening > 0) state.finalOpening = Math.max(0, state.finalOpening - delta);
    else state.bossDefeatTimer = Math.max(0, state.bossDefeatTimer - delta);
    updateParticles(delta);
    if (state.finalOpening === 0 && state.bossDefeatTimer === 0) completeLevel();
    return;
  }

  const movement = (state.keys.left ? -1 : 0) + (state.keys.right ? 1 : 0);
  if (movement) state.player.x = clamp(state.player.x + movement * 330 * delta, 20, width - 20);
  state.player.y = height * 0.86;

  const fireRate = state.time < state.rapidUntil ? 0.1 : 0.18;
  state.fireTimer += delta;
  while (state.fireTimer >= fireRate) {
    state.fireTimer -= fireRate;
    firePlayerVolley();
  }

  state.droneFireTimer += delta;
  if (state.drones > 0 && state.droneFireTimer >= 0.56) {
    state.droneFireTimer = 0;
    for (let index = 0; index < state.drones; index += 1) {
      const direction = index === 0 ? -1 : 1;
      fireBullet(state.player.x + direction * 34, state.player.y - 2, direction * 30, -355, 'player');
    }
  }

  updateEnemies(delta);
  updateBoss(delta);
  updateBullets(delta);
  updatePickups(delta);
  updateParticles(delta);
  updateAllies(delta);

  if (!state.boss && state.enemies.length === 0 && state.waveClearTimer === 0) {
    state.waveClearTimer = 2.2;
    state.banner = 'VAGUE TERMINÉE';
    state.bannerTimer = 2.2;
    const level = levels[state.levelIndex];
    const fact = level.facts[Math.min(state.wave - 1, level.facts.length - 1)];
    missionTitle.textContent = fact.title;
    missionCopy.textContent = `${fact.period || level.years} · ${fact.text}`;
    announce(`Information : ${fact.title}. ${fact.text}`);
    playTone(440, 0.16);
  } else if (state.waveClearTimer > 0) {
    state.waveClearTimer = Math.max(0, state.waveClearTimer - delta);
    if (state.waveClearTimer === 0) {
      state.lives = Math.min(startingLives, state.lives + 1);
      updateHud(true);
      state.wave += 1;
      spawnWave();
    }
  }

  if (state.finalOpening > 0) {
    state.finalOpening = Math.max(0, state.finalOpening - delta);
  }
  updateHud();
}

function updateEnemies(delta) {
  for (let index = state.enemies.length - 1; index >= 0; index -= 1) {
    const enemy = state.enemies[index];
    if (enemy.type === 'seed') {
      enemy.y += delta * 40;
      enemy.x = enemy.baseX + Math.sin(state.levelTime * 1.2 + enemy.phase) * 15;
      if (enemy.y > height + 24) {
        state.enemies.splice(index, 1);
        continue;
      }
    } else if (enemy.diving) {
      enemy.y += enemy.diveSpeed * delta;
      enemy.x += Math.sin(state.levelTime * 1.8 + enemy.phase) * 55 * delta;
      if (enemy.y > height + 24) {
        state.enemies.splice(index, 1);
        continue;
      }
    } else {
      enemy.x = enemy.baseX + Math.sin(state.levelTime * 0.8 + enemy.phase) * enemy.amplitude;
      enemy.y += Math.sin(state.levelTime * 1.3 + enemy.phase) * 3 * delta;
      if (state.levelTime > enemy.diveAt) enemy.diving = true;
    }
    if (enemy.type !== 'seed' && Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y) < enemy.radius + 16) {
      state.enemies.splice(index, 1);
      takeHit();
    }
  }

  state.enemyFireTimer -= delta;
  if (state.enemyFireTimer <= 0 && state.enemies.length) {
    const shooters = state.enemies.filter(enemy => enemy.type !== 'seed');
    if (shooters.length) fireEnemyShot(shooters[Math.floor(Math.random() * shooters.length)]);
    state.enemyFireTimer = Math.max(3, 3.8 - state.levelIndex * 0.1);
  }
}

function updateBoss(delta) {
  const boss = state.boss;
  if (!boss) return;
  boss.x += Math.sin(state.levelTime * 0.65) * 42 * delta;
  boss.x = clamp(boss.x, boss.width / 2 + 10, width - boss.width / 2 - 10);
  boss.shotTimer -= delta;
  if (boss.shotTimer <= 0) {
    const levelIndex = state.levelIndex;
    const dx = state.player.x - boss.x;
    const dy = state.player.y - boss.y;
    const angle = Math.atan2(dy, dx);
    const count = levelIndex >= 3 ? 3 : 1;
    for (let index = 0; index < count; index += 1) {
      const spread = (index - (count - 1) / 2) * 0.14;
      const speed = 88 + levelIndex * 4;
      fireBullet(boss.x, boss.y + boss.height * 0.38, Math.cos(angle + spread) * speed, Math.sin(angle + spread) * speed, 'enemy', 1);
    }
    boss.shotTimer = Math.max(2.8, 3.8 - levelIndex * 0.12);
  }
}

function updateBullets(delta) {
  for (let index = state.bullets.length - 1; index >= 0; index -= 1) {
    const bullet = state.bullets[index];
    bullet.x += bullet.vx * delta;
    bullet.y += bullet.vy * delta;
    if (bullet.y < -15 || bullet.y > height + 15 || bullet.x < -15 || bullet.x > width + 15) {
      releaseBullet(index);
      continue;
    }

    if (bullet.owner === 'enemy') {
      if (Math.hypot(bullet.x - state.player.x, bullet.y - state.player.y) < bullet.radius + 13) {
        releaseBullet(index);
        takeHit();
      }
      continue;
    }

    let hit = false;
    for (let enemyIndex = state.enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
      const enemy = state.enemies[enemyIndex];
      if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) > bullet.radius + enemy.radius) continue;
      releaseBullet(index);
      hit = true;
      if (enemy.type === 'seed') {
        state.score = Math.max(0, state.score - 25);
        makeParticles(enemy.x, enemy.y, '#8ee7aa', 6);
        announce('Graine touchée : 25 points retirés. Protégez le vivant.');
        state.enemies.splice(enemyIndex, 1);
      } else {
        enemy.health -= bullet.damage;
        if (enemy.health <= 0) {
          state.enemies.splice(enemyIndex, 1);
          defeatEnemy(enemy);
        }
      }
      break;
    }
    if (hit) continue;

    const boss = state.boss;
    if (boss && !state.finalOpening && Math.abs(bullet.x - boss.x) < boss.width * 0.48 && Math.abs(bullet.y - boss.y) < boss.height * 0.52) {
      releaseBullet(index);
      boss.health -= bullet.damage;
      state.score += 25;
      makeParticles(bullet.x, bullet.y, levels[state.levelIndex].fictional ? '#c29aff' : '#55d6ff', 3);
      bossHealth.style.width = `${Math.max(0, boss.health / boss.maxHealth * 100)}%`;
      bossMeter.setAttribute('aria-valuenow', String(Math.max(0, Math.round(boss.health / boss.maxHealth * 100))));
      if (boss.health <= 0) defeatBoss();
    }
  }
}

function defeatEnemy(enemy) {
  state.score += 100;
  makeParticles(enemy.x, enemy.y, enemy.type === 'seed' ? '#8ee7aa' : '#55d6ff', state.reducedMotion ? 4 : 12);
  playTone(250 + Math.random() * 120, 0.08);
  if (Math.random() < 0.68) state.pickups.push({ type: 'fragment', x: enemy.x, y: enemy.y, speed: 80 });
  if (Math.random() < 0.22) {
    const types = ['weapon', 'shield', 'rapid', 'life', 'drone'];
    const available = state.drones >= 2 ? types.filter(type => type !== 'drone') : types;
    if (Math.random() < 0.16) available.push('life');
    state.pickups.push({ type: available[Math.floor(Math.random() * available.length)], x: enemy.x, y: enemy.y, speed: 92 });
  }
  if (state.levelIndex === 4 && Math.random() < 0.3) {
    state.allies.push({ x: enemy.x, y: enemy.y, life: 12, fire: 0.5, phase: Math.random() * 4 });
    state.banner = 'COOPÉRATION DÉBLOQUÉE';
    state.bannerTimer = 1.6;
    announce('Un hologramme devient allié et protège votre vaisseau.');
  }
}

function defeatBoss() {
  const boss = state.boss;
  if (!boss) return;
  state.score += 1200 + state.levelIndex * 200;
  makeParticles(boss.x, boss.y, state.levelIndex === 3 ? '#8ee7aa' : '#d99bff', state.reducedMotion ? 8 : 42);
  bossMeter.hidden = true;
  state.boss = null;
  state.bossDefeated = true;
  if (state.levelIndex === 3) {
    state.banner = 'L’ÉCOSYSTÈME REPREND VIE';
    state.bannerTimer = 1.5;
    state.boss = { x: width / 2, y: 92, width: Math.min(width * 0.54, 210), height: 92, green: true };
    state.bossDefeatTimer = 1.6;
    makeParticles(width / 2, height * 0.36, '#8ee7aa', state.reducedMotion ? 8 : 30);
  }
  if (state.levelIndex === 4) {
    state.finalOpening = 2.2;
    state.boss = { x: width / 2, y: height * 0.32, width: Math.min(width * 0.52, 200), height: 200, health: 0, maxHealth: 1, opening: true };
    state.banner = 'LA QUESTION S’OUVRE';
    state.bannerTimer = 2.1;
  } else {
    if (state.levelIndex !== 3 && state.levelIndex !== 4) state.bossDefeatTimer = state.reducedMotion ? 0 : 1.05;
  }
  saveBestScore();
  playTone(160, 0.55);
  announce(`Boss vaincu : ${levels[state.levelIndex].boss}.`);
}

function completeLevel() {
  const level = levels[state.levelIndex];
  state.screen = 'chapter';
  state.boss = null;
  bossMeter.hidden = true;
  state.enemies.length = 0;
  state.bullets.length = 0;
  state.pickups.length = 0;
  state.chronologyReplay = false;
  if (!savedProgress.unlockedChapters.includes(state.levelIndex)) savedProgress.unlockedChapters.push(state.levelIndex);
  if (state.levelFragments >= bonusFragmentThreshold && !savedProgress.bonusChapters.includes(state.levelIndex)) savedProgress.bonusChapters.push(state.levelIndex);
  state.lives = Math.min(startingLives, state.lives + 2);
  saveBestScore();
  saveProgress();
  updateHud(true);
  showChapter(state.levelIndex, false);
  announce(`Chapitre terminé : ${level.title}.`);
}

function saveBestScore() {
  if (state.score > savedProgress.bestScore) {
    savedProgress.bestScore = state.score;
    saveProgress();
  }
}

function takeHit() {
  if (state.invulnerable > 0 || state.screen !== 'playing') return;
  if (state.shield) {
    state.shield = false;
    state.invulnerable = 0.9;
    makeParticles(state.player.x, state.player.y, '#55d6ff', 15);
    announce('Bouclier activé : le tir a été absorbé.');
    playTone(820, 0.16);
    return;
  }
  state.lives -= 1;
  state.invulnerable = 3;
  state.shake = state.reducedMotion ? 0 : 5;
  makeParticles(state.player.x, state.player.y, '#ff8296', state.reducedMotion ? 5 : 18);
  updateHud(true);
  playTone(120, 0.22);
  announce(`Touché. Il reste ${state.lives} ${state.lives === 1 ? 'vie' : 'vies'}.`);
  if (state.lives <= 0) showGameOver();
}

function showGameOver() {
  state.screen = 'gameover';
  saveBestScore();
  bossMeter.hidden = true;
  showOverlay(`
    <p class="eyebrow">FIN DE PARTIE · ANNÉE ${levels[state.levelIndex].years}</p>
    <h2 id="screen-title" tabindex="-1">Le voyage s’interrompt</h2>
    <p>Adam a besoin d’un nouvel élan. Reprenez ce chapitre avec cinq vies, ou recommencez l’odyssée.</p>
    <div class="final-stats"><span>Score <strong>${formatNumber(state.score)}</strong></span><span>Fragments <strong>${state.fragments}</strong></span></div>
    <div class="title-actions">
      <button class="primary-button" type="button" data-action="restart">Rejouer depuis le début</button>
      <button class="secondary-button" type="button" data-action="continue">Continuer le chapitre</button>
      <button class="secondary-button" type="button" data-action="menu">Menu</button>
    </div>
  `);
  announce('Fin de partie. Vous pouvez recommencer ou revenir au menu.');
}

function continueChapter() {
  state.lives = startingLives;
  startLevel(state.levelIndex);
  announce(`Le chapitre ${state.levelIndex + 1} recommence en mode découverte, avec ${startingLives} vies.`);
}

function updatePickups(delta) {
  for (let index = state.pickups.length - 1; index >= 0; index -= 1) {
    const item = state.pickups[index];
    item.y += item.speed * delta;
    if (item.y > height + 24) {
      state.pickups.splice(index, 1);
      continue;
    }
    if (Math.hypot(item.x - state.player.x, item.y - state.player.y) < 27) {
      collectPickup(item);
      state.pickups.splice(index, 1);
    }
  }
}

function collectPickup(item) {
  if (item.type === 'fragment') {
    state.fragments += 1;
    state.levelFragments += 1;
    state.score += 50;
    announce(`Fragment de données récupéré. Total : ${state.fragments}.`);
    playTone(920, 0.14);
  } else if (item.type === 'weapon') {
    state.weapon = Math.min(3, state.weapon + 1);
    announce(`Armes améliorées : ${state.weapon} flux de tir.`);
    playTone(600, 0.15);
  } else if (item.type === 'shield') {
    state.shield = true;
    announce('Bouclier récupéré. Il absorbera le prochain impact.');
  } else if (item.type === 'rapid') {
    state.rapidUntil = state.time + 9;
    announce('Tir rapide activé pour quelques secondes.');
  } else if (item.type === 'life') {
    state.lives = Math.min(startingLives + 2, state.lives + 1);
    announce(`Vie supplémentaire. ${state.lives} vies.`);
  } else if (item.type === 'drone') {
    state.drones = Math.min(2, state.drones + 1);
    announce(`Drone d’escorte débloqué : ${state.drones} en soutien.`);
  }
  updateHud(true);
}

function updateAllies(delta) {
  for (let index = state.allies.length - 1; index >= 0; index -= 1) {
    const ally = state.allies[index];
    ally.life -= delta;
    ally.phase += delta;
    ally.x += Math.sin(ally.phase) * 22 * delta;
    ally.y = state.player.y - 68 + Math.sin(ally.phase * 1.7) * 10;
    ally.fire -= delta;
    if (ally.fire <= 0) {
      fireBullet(ally.x, ally.y - 10, 0, -360, 'player');
      ally.fire = 0.76;
    }
    if (ally.life <= 0) state.allies.splice(index, 1);
  }
}

function makeParticles(x, y, color, count) {
  if (state.reducedMotion) count = Math.min(count, 5);
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 100 + 28;
    state.particles.push({
      x, y, color, life: Math.random() * 0.42 + 0.2,
      maxLife: 0.62, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: Math.random() * 3 + 1,
    });
  }
}

function updateParticles(delta) {
  for (let index = state.particles.length - 1; index >= 0; index -= 1) {
    const particle = state.particles[index];
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.life -= delta;
    if (particle.life <= 0) state.particles.splice(index, 1);
  }
}

function drawBackground(delta) {
  const current = levels[state.levelIndex].background;
  const background = mixHex(state.previousBackground, current, state.backgroundFade);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * 0.52, height * 0.34, 8, width * 0.52, height * 0.34, width * 0.8);
  glow.addColorStop(0, 'rgba(107, 89, 190, .19)');
  glow.addColorStop(0.52, 'rgba(43, 74, 132, .08)');
  glow.addColorStop(1, 'rgba(8, 15, 37, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  stars.forEach(star => {
    if (!state.reducedMotion && state.screen === 'playing') {
      star.y += delta * star.speed * (0.25 + star.layer);
      if (star.y > height) { star.y = -2; star.x = Math.random() * width; }
    }
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = star.layer > 0.75 ? '#bcefff' : '#fff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  });
  ctx.globalAlpha = 1;
  const nebulaX = width * (0.2 + Math.sin(state.time * (state.reducedMotion ? 0 : 0.08)) * 0.05);
  const nebula = ctx.createRadialGradient(nebulaX, height * 0.48, 0, nebulaX, height * 0.48, width * 0.48);
  nebula.addColorStop(0, state.levelIndex >= 3 ? 'rgba(93, 179, 130, .12)' : 'rgba(139, 117, 219, .12)');
  nebula.addColorStop(1, 'rgba(8, 15, 37, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, width, height);
}

function mixHex(from, to, amount) {
  const parse = color => color.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16));
  const a = parse(from);
  const b = parse(to);
  const rgb = a.map((value, index) => Math.round(value + (b[index] - value) * amount));
  return `rgb(${rgb.join(',')})`;
}

function drawShip(x, y, size, levelIndex, color = '#55d6ff', ally = false) {
  ctx.save();
  ctx.translate(x, y);
  if (ally) ctx.globalAlpha = 0.82;
  ctx.shadowColor = color;
  ctx.shadowBlur = state.reducedMotion ? 0 : 15;
  if (levelIndex === 0 && !ally) {
    ctx.fillStyle = '#d6c6a5';
    ctx.fillRect(-size * 0.46, -size * 0.18, size * 0.92, size * 0.58);
    ctx.fillStyle = '#55d6ff';
    ctx.fillRect(-size * 0.18, -size * 0.42, size * 0.36, size * 0.36);
    ctx.fillStyle = '#ffae62';
    ctx.fillRect(-size * 0.3, size * 0.4, size * 0.16, size * 0.24);
    ctx.fillRect(size * 0.14, size * 0.4, size * 0.16, size * 0.24);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.68);
    ctx.lineTo(size * 0.38, size * 0.16);
    ctx.lineTo(size * 0.58, size * 0.42);
    ctx.lineTo(size * 0.2, size * 0.31);
    ctx.lineTo(0, size * 0.6);
    ctx.lineTo(-size * 0.2, size * 0.31);
    ctx.lineTo(-size * 0.58, size * 0.42);
    ctx.lineTo(-size * 0.38, size * 0.16);
    ctx.closePath();
    ctx.fillStyle = levelIndex >= 3 ? '#9ee7c0' : '#d9f7ff';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = levelIndex >= 2 ? '#c29aff' : '#55d6ff';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.08, size * 0.13, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffae62';
    ctx.beginPath();
    ctx.moveTo(-size * 0.18, size * 0.42);
    ctx.lineTo(0, size * (0.55 + Math.sin(state.time * 20) * 0.1));
    ctx.lineTo(size * 0.18, size * 0.42);
    ctx.fill();
    if (levelIndex === 2) {
      ctx.strokeStyle = '#c29aff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, size * .72, size * .22, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#c29aff'; ctx.fillRect(-size * .72, -2, 5, 5); ctx.fillRect(size * .66, -2, 5, 5);
    } else if (levelIndex === 3) {
      ctx.fillStyle = '#8ee7aa';
      ctx.beginPath(); ctx.ellipse(-size * .55, size * .17, size * .18, size * .38, -.7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(size * .55, size * .17, size * .18, size * .38, .7, 0, Math.PI * 2); ctx.fill();
    } else if (levelIndex === 4) {
      ctx.strokeStyle = '#e6d5ff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, size * .78, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = '#8ee7aa'; ctx.fillRect(-size * .67, size * .05, 4, 7); ctx.fillRect(size * .58, size * .05, 4, 7);
    }
  }
  ctx.restore();
}

function drawEnemy(enemy) {
  const color = enemy.type === 'seed' ? '#8ee7aa' : levels[state.levelIndex].fictional ? '#c29aff' : '#ff86c2';
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = state.reducedMotion ? 0 : 10;
  ctx.strokeStyle = color;
  ctx.fillStyle = 'rgba(14, 24, 50, .92)';
  ctx.lineWidth = 2;

  if (['phone', 'smartphone', 'notification'].includes(enemy.type)) {
    roundedRect(ctx, -10, -15, 20, 30, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    if (enemy.type === 'phone') {
      for (let row = 0; row < 3; row += 1) for (let col = 0; col < 3; col += 1) ctx.fillRect(-6 + col * 4, 1 + row * 4, 2, 2);
    } else if (enemy.type === 'notification') {
      ctx.beginPath(); ctx.arc(0, -3, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#080f25'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', 0, 0);
    } else {
      ctx.fillRect(-7, -10, 14, 14);
      ctx.beginPath(); ctx.arc(0, 11, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (enemy.type === 'floppy') {
    ctx.fillStyle = '#345679'; ctx.fillRect(-14, -13, 28, 26); ctx.strokeRect(-14, -13, 28, 26);
    ctx.fillStyle = '#b7c8df'; ctx.fillRect(-7, -12, 13, 7); ctx.fillRect(-5, 4, 10, 7);
  } else if (enemy.type === 'disc') {
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(0, 0, 10, -0.5, 1.3); ctx.stroke();
  } else if (enemy.type === 'crt') {
    roundedRect(ctx, -16, -12, 32, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#55d6ff'; ctx.fillRect(-10, -7, 20, 10);
    ctx.fillStyle = color; ctx.fillRect(-6, 11, 12, 3); ctx.fillRect(-11, 14, 22, 3);
  } else if (enemy.type === 'mail') {
    ctx.beginPath(); ctx.moveTo(-15, -10); ctx.lineTo(15, -10); ctx.lineTo(15, 11); ctx.lineTo(-15, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -9); ctx.lineTo(0, 2); ctx.lineTo(14, -9); ctx.stroke();
  } else if (enemy.type === 'heart') {
    drawHeart(ctx, 0, 0, 13, color);
  } else if (enemy.type === 'play') {
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(8, 0); ctx.lineTo(-4, 7); ctx.closePath(); ctx.fill();
  } else if (enemy.type === 'antenna') {
    ctx.beginPath(); ctx.moveTo(-11, 13); ctx.lineTo(0, -13); ctx.lineTo(11, 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.moveTo(-9, 10); ctx.lineTo(9, 10); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -9, 9, 3.8, 5.6); ctx.stroke();
  } else if (enemy.type === 'drone') {
    ctx.fillRect(-6, -5, 12, 10); ctx.strokeRect(-6, -5, 12, 10);
    [-1, 1].forEach(side => { ctx.beginPath(); ctx.moveTo(side * 5, -2); ctx.lineTo(side * 13, -10); ctx.moveTo(side * 5, 2); ctx.lineTo(side * 13, 10); ctx.stroke(); ctx.beginPath(); ctx.ellipse(side * 14, -11, 5, 2, 0, 0, Math.PI * 2); ctx.ellipse(side * 14, 11, 5, 2, 0, 0, Math.PI * 2); ctx.stroke(); });
  } else if (enemy.type === 'coin') {
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = color; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('¤', 0, 1);
  } else if (enemy.type === 'delivery') {
    roundedRect(ctx, -13, -10, 26, 20, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(-8, -4, 16, 5); ctx.beginPath(); ctx.arc(-7, 11, 3, 0, Math.PI * 2); ctx.arc(7, 11, 3, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.type === 'car') {
    roundedRect(ctx, -9, -17, 18, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9edcff'; ctx.fillRect(-6, -9, 12, 9); ctx.fillRect(-6, 4, 12, 7);
    ctx.fillStyle = color; ctx.fillRect(-13, -10, 4, 7); ctx.fillRect(9, -10, 4, 7);
  } else if (enemy.type === 'glasses') {
    ctx.beginPath(); ctx.roundRect?.(-16, -8, 13, 14, 4); ctx.roundRect?.(3, -8, 13, 14, 4); ctx.moveTo(-3, -3); ctx.lineTo(3, -3); ctx.stroke();
    ctx.beginPath(); ctx.arc(-9, -1, 6, 0, Math.PI * 2); ctx.arc(9, -1, 6, 0, Math.PI * 2); ctx.stroke();
  } else if (enemy.type === 'orb') {
    const glow = ctx.createRadialGradient(-4, -5, 1, 0, 0, 17);
    glow.addColorStop(0, '#fff'); glow.addColorStop(.28, color); glow.addColorStop(1, 'rgba(139,117,219,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.type === 'factory') {
    ctx.fillRect(-15, -9, 30, 20); ctx.strokeRect(-15, -9, 30, 20);
    ctx.beginPath(); ctx.moveTo(-15, -9); ctx.lineTo(-7, -16); ctx.lineTo(0, -9); ctx.lineTo(7, -16); ctx.lineTo(15, -9); ctx.stroke();
    ctx.fillRect(-10, -20, 5, 11); ctx.fillRect(5, -17, 5, 8);
  } else if (enemy.type === 'grid') {
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(-13, 10); ctx.lineTo(13, 10); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, 1); ctx.lineTo(8, 1); ctx.moveTo(-10, 7); ctx.lineTo(10, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -2, 3, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  } else if (enemy.type === 'robot-arm') {
    ctx.beginPath(); ctx.arc(-8, 9, 5, 0, Math.PI * 2); ctx.moveTo(-5, 6); ctx.lineTo(4, -3); ctx.lineTo(10, 3); ctx.lineTo(14, -8); ctx.stroke();
    ctx.beginPath(); ctx.arc(4, -3, 3, 0, Math.PI * 2); ctx.arc(10, 3, 3, 0, Math.PI * 2); ctx.stroke();
  } else if (enemy.type === 'seed') {
    ctx.fillStyle = '#8ee7aa';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 14, -0.65, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d3ffe1'; ctx.beginPath(); ctx.moveTo(-4, 8); ctx.quadraticCurveTo(1, -2, 8, -9); ctx.stroke();
  } else if (enemy.type === 'humanoid') {
    ctx.beginPath(); ctx.arc(0, -10, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    roundedRect(ctx, -8, -3, 16, 17, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, 13); ctx.lineTo(-9, 18); ctx.moveTo(5, 13); ctx.lineTo(9, 18); ctx.stroke();
  } else if (enemy.type === 'hologram') {
    ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(13, 10); ctx.lineTo(-13, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, 14); ctx.lineTo(8, 14); ctx.stroke();
  }
  ctx.restore();
}

function drawBoss(boss) {
  const index = state.levelIndex;
  const tint = index === 3 ? '#8ee7aa' : index === 4 ? '#d9b8ff' : '#55d6ff';
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.shadowColor = tint;
  ctx.shadowBlur = state.reducedMotion ? 0 : 22;
  ctx.strokeStyle = tint;
  ctx.lineWidth = 3;
  ctx.fillStyle = 'rgba(16, 24, 52, .96)';

  if (index === 0) {
    ctx.fillStyle = '#b6a78b'; roundedRect(ctx, -boss.width * .42, -38, boss.width * .84, 76, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#34334a'; ctx.fillRect(-boss.width * .31, -27, boss.width * .42, 42);
    ctx.fillStyle = '#55d6ff'; ctx.fillRect(-boss.width * .26, -21, boss.width * .32, 28);
    ctx.fillStyle = '#e0cfaa'; ctx.fillRect(boss.width * .19, -31, boss.width * .16, 56);
    ctx.fillStyle = '#5d4d40'; ctx.fillRect(boss.width * .21, -22, boss.width * .12, 5);
    ctx.fillStyle = '#dd7559'; ctx.fillRect(boss.width * .22, -9, boss.width * .09, 4);
    ctx.fillStyle = '#d7c8a9'; ctx.fillRect(-boss.width * .12, 38, boss.width * .24, 9);
  } else if (index === 1) {
    roundedRect(ctx, -boss.width / 2, -boss.height / 2, boss.width, boss.height, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#151c39'; ctx.fillRect(-boss.width * .42, -boss.height * .35, boss.width * .84, boss.height * .7);
    for (let row = 0; row < 3; row += 1) {
      ctx.fillStyle = row === 0 ? '#55d6ff' : '#536083';
      ctx.fillRect(-boss.width * .33, -boss.height * .22 + row * 19, boss.width * (.66 - row * .07), 5);
      ctx.fillStyle = '#ff86c2'; ctx.beginPath(); ctx.arc(boss.width * .34, -boss.height * .19 + row * 19, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (index === 2) {
    ctx.beginPath(); ctx.arc(0, -6, 37, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tint; ctx.beginPath(); ctx.arc(0, -6, 13, 0, Math.PI * 2); ctx.fill();
    for (let tower = -2; tower <= 2; tower += 1) {
      const x = tower * 30;
      ctx.fillStyle = 'rgba(53,92,134,.94)'; ctx.fillRect(x - 10, 24 - Math.abs(tower) * 5, 20, 30);
      ctx.fillStyle = '#c29aff'; for (let row = 0; row < 3; row += 1) ctx.fillRect(x - 5, 30 + row * 7 - Math.abs(tower) * 5, 3, 3);
    }
  } else if (index === 3) {
    ctx.fillStyle = boss.green ? '#28664b' : '#55475f';
    ctx.fillRect(-boss.width * .44, -30, boss.width * .88, 67); ctx.strokeRect(-boss.width * .44, -30, boss.width * .88, 67);
    ctx.fillRect(-boss.width * .26, -48, boss.width * .15, 23); ctx.fillRect(boss.width * .1, -40, boss.width * .15, 15);
    ctx.fillStyle = boss.green ? '#8ee7aa' : '#ffb56a';
    for (let col = -2; col <= 2; col += 1) ctx.fillRect(col * 22 - 5, -12, 10, 12);
    if (boss.green) {
      ctx.strokeStyle = '#8ee7aa'; ctx.beginPath(); ctx.moveTo(-boss.width * .4, 46); ctx.quadraticCurveTo(0, 24, boss.width * .4, 46); ctx.stroke();
    }
  } else {
    if (boss.opening || state.finalOpening > 0) {
      drawEarth(0, 0, 44, state.time);
      ctx.strokeStyle = '#d7f0ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 69, -0.1, Math.PI * 0.94); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 69, Math.PI + 0.1, Math.PI * 1.94); ctx.stroke();
      ctx.restore();
      return;
    }
    const sphere = ctx.createRadialGradient(-20, -23, 4, 0, 0, 75);
    sphere.addColorStop(0, '#fff'); sphere.addColorStop(.22, '#d6b7ff'); sphere.addColorStop(.58, '#694ba8'); sphere.addColorStop(1, '#201b49');
    ctx.fillStyle = sphere; ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8d8ff'; ctx.beginPath(); ctx.arc(0, 0, 74, state.time, state.time + Math.PI * 1.4); ctx.stroke();
  }
  ctx.restore();
}

function drawHeart(context, x, y, size, color) {
  context.save();
  context.translate(x, y);
  context.scale(size / 16, size / 16);
  context.beginPath();
  context.moveTo(0, 13); context.bezierCurveTo(-3, 9, -14, 2, -14, -5);
  context.bezierCurveTo(-14, -14, -3, -15, 0, -8);
  context.bezierCurveTo(3, -15, 14, -14, 14, -5);
  context.bezierCurveTo(14, 2, 3, 9, 0, 13);
  context.closePath();
  context.fillStyle = color;
  context.fill();
  context.restore();
}

function roundedRect(context, x, y, w, h, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + w - radius, y);
  context.quadraticCurveTo(x + w, y, x + w, y + radius);
  context.lineTo(x + w, y + h - radius);
  context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  context.lineTo(x + radius, y + h);
  context.quadraticCurveTo(x, y + h, x, y + h - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function drawEarth(x, y, radius, rotation) {
  ctx.save();
  ctx.translate(x, y);
  const globe = ctx.createRadialGradient(-radius * .3, -radius * .35, 2, 0, 0, radius);
  globe.addColorStop(0, '#b9f4ff');
  globe.addColorStop(.22, '#4baed6');
  globe.addColorStop(.7, '#215d91');
  globe.addColorStop(1, '#102447');
  ctx.fillStyle = globe;
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, radius * .97, 0, Math.PI * 2); ctx.clip();
  ctx.rotate(rotation * 0.18);
  ctx.fillStyle = '#8ee7aa';
  ctx.beginPath();
  ctx.moveTo(-radius * .72, -radius * .2); ctx.lineTo(-radius * .48, -radius * .62); ctx.lineTo(-radius * .12, -radius * .48);
  ctx.lineTo(radius * .02, -radius * .14); ctx.lineTo(-radius * .22, radius * .02); ctx.lineTo(-radius * .33, radius * .48);
  ctx.lineTo(-radius * .64, radius * .3); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(radius * .2, -radius * .5); ctx.lineTo(radius * .65, -radius * .4); ctx.lineTo(radius * .7, -radius * .04);
  ctx.lineTo(radius * .44, radius * .12); ctx.lineTo(radius * .58, radius * .45); ctx.lineTo(radius * .23, radius * .62);
  ctx.lineTo(radius * .08, radius * .3); ctx.lineTo(radius * .32, radius * .08); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(190,245,255,.6)';
  ctx.lineWidth = Math.max(1, radius * .035);
  ctx.beginPath(); ctx.arc(0, 0, radius * 1.04, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawEnding(delta) {
  state.endingTime += delta;
  drawEarth(width / 2, height * 0.39, Math.min(width * 0.23, height * 0.17), state.endingTime);
  const ground = height * 0.76;
  ctx.fillStyle = 'rgba(8,15,37,.62)';
  ctx.fillRect(0, ground, width, height - ground);
  drawPerson(width * .36, ground + 5, 1.15, '#d7c2a2');
  drawPerson(width * .49, ground + 13, .72, '#9deaff');
  drawPerson(width * .62, ground + 5, 1.03, '#c6a8ff', true);
  ctx.strokeStyle = 'rgba(142,231,170,.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(width * .18, ground + 32); ctx.quadraticCurveTo(width * .5, ground + 8, width * .82, ground + 32); ctx.stroke();
}

function drawPerson(x, y, scale, color, elderly = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, -29, 10, 0, Math.PI * 2); ctx.fill();
  if (elderly) {
    ctx.fillStyle = '#e4e6ed';
    ctx.beginPath(); ctx.arc(0, -34, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9cdec'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(22, 38); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-13, -16); ctx.quadraticCurveTo(0, -23, 13, -16); ctx.lineTo(18, 22); ctx.lineTo(-18, 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-19, 7); ctx.moveTo(10, -8); ctx.lineTo(19, 7); ctx.moveTo(-7, 20); ctx.lineTo(-9, 38); ctx.moveTo(7, 20); ctx.lineTo(9, 38); ctx.stroke();
  ctx.restore();
}

function draw(delta) {
  if (!width || !height) return;
  ctx.save();
  if (state.shake > 0 && !state.reducedMotion) ctx.translate((Math.random() - .5) * state.shake, (Math.random() - .5) * state.shake);
  drawBackground(delta);

  if (state.screen === 'ending') {
    drawEnding(delta);
    ctx.restore();
    return;
  }

  state.enemies.forEach(drawEnemy);
  state.bullets.forEach(bullet => {
    ctx.save();
    ctx.fillStyle = bullet.owner === 'player' ? '#a9efff' : '#ff86c2';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = state.reducedMotion ? 0 : 8;
    ctx.beginPath(); ctx.ellipse(bullet.x, bullet.y, bullet.owner === 'player' ? 2.6 : 3.8, bullet.owner === 'player' ? 7 : 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  state.pickups.forEach(item => {
    const colors = { fragment: '#55d6ff', weapon: '#ffd36e', shield: '#80e6d3', rapid: '#ff86c2', life: '#ff8296', drone: '#c29aff' };
    ctx.save(); ctx.translate(item.x, item.y); ctx.fillStyle = colors[item.type]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, item.type === 'fragment' ? 7 : 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#080f25'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(({ fragment: 'F', weapon: '↑', shield: '◇', rapid: '»', life: '+', drone: 'D' })[item.type], 0, 1);
    ctx.restore();
  });
  state.particles.forEach(particle => {
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  });
  ctx.globalAlpha = 1;

  state.allies.forEach(ally => drawShip(ally.x, ally.y, 15, state.levelIndex, '#c29aff', true));
  if (state.boss) drawBoss(state.boss);

  if (state.drones > 0) {
    for (let index = 0; index < state.drones; index += 1) {
      const side = index === 0 ? -1 : 1;
      drawShip(state.player.x + side * 35, state.player.y + 7, 13, state.levelIndex, '#c29aff', true);
    }
  }
  if (state.screen !== 'gameover' && state.screen !== 'title') {
    if (state.shield) {
      ctx.strokeStyle = 'rgba(85,214,255,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(state.player.x, state.player.y, 27 + Math.sin(state.time * 3) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (state.invulnerable === 0 || Math.floor(state.time * 12) % 2 === 0) drawShip(state.player.x, state.player.y, state.player.width, state.levelIndex);
  } else {
    drawShip(width / 2, height * .83, 30, state.levelIndex);
  }
  if (state.bannerTimer > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, state.bannerTimer * 2);
    ctx.fillStyle = 'rgba(8,15,37,.78)'; ctx.fillRect(0, height * .42, width, 54);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 15px Syne, sans-serif'; ctx.fillText(state.banner, width / 2, height * .42 + 27);
    ctx.restore();
  }
  ctx.restore();
}

function showChapter(index, replayOnly) {
  const level = levels[index];
  state.levelIndex = index;
  state.screen = 'chapter';
  state.chronologyReplay = replayOnly;
  bossMeter.hidden = true;
  updateMission();
  const groups = new Map();
  level.facts.forEach(fact => {
    const period = fact.period || level.years;
    if (!groups.has(period)) groups.set(period, []);
    groups.get(period).push(fact);
  });
  const factGroups = [...groups.entries()].map(([period, facts]) => `
    <h3 class="fact-period">${period}</h3>
    <div class="fact-grid">${facts.map(fact => `
      <article class="fact-card">
        <header><span class="fact-icon" aria-hidden="true">${fact.icon}</span><h4>${fact.title}</h4></header>
        <p>${fact.text}</p>
      </article>
    `).join('')}</div>
  `).join('');
  const bonusUnlocked = replayOnly
    ? savedProgress.bonusChapters.includes(index)
    : state.levelFragments >= bonusFragmentThreshold;
  const bonus = bonusUnlocked
    ? `<div class="bonus-fact"><strong>Fragment bonus déverrouillé</strong>${level.bonusFact}</div>`
    : `<div class="bonus-locked"><strong>Fait bonus verrouillé</strong>${replayOnly ? 'Ce fait n’a pas été déverrouillé pendant votre partie.' : `Collectez ${bonusFragmentThreshold} fragments de données dans ce niveau pour le découvrir. Vous en avez récupéré ${state.levelFragments}.`}</div>`;
  const nextButton = replayOnly
    ? '<button class="primary-button" type="button" data-action="chronology">Retour à la chronologie</button>'
    : index < levels.length - 1
      ? '<button class="primary-button" type="button" data-action="next">Niveau suivant <span aria-hidden="true">→</span></button>'
      : '<button class="primary-button" type="button" data-action="ending">Découvrir la fin <span aria-hidden="true">→</span></button>';
  showOverlay(`
    <p class="eyebrow">${level.fictional ? 'FICTION · PROSPECTIVE' : 'ARCHIVES · REPÈRES HISTORIQUES'}</p>
    <div class="chapter-heading">
      <div>
        <h2 id="screen-title" tabindex="-1">${level.title}</h2>
        <p class="chapter-meta">${level.age} · Chapitre ${String(index + 1).padStart(2, '0')} / 05</p>
        ${level.fictional ? '<span class="fiction-badge">SCÉNARIO IMAGINAIRE · PAS UNE PRÉDICTION</span>' : ''}
      </div>
      <div id="chapter-year" class="chapter-year" aria-label="Année ${level.years}">${level.years}</div>
    </div>
    <article class="chapter-story">
      <h3>Le récit d’Adam</h3>
      <p>${level.story}</p>
      <button class="secondary-button story-voice-button" type="button" data-action="story-voice" aria-pressed="false">Écouter le récit</button>
    </article>
    <h3 class="chapter-section-title">Ce qui a changé</h3>
    ${factGroups}
    <div class="pros-cons">
      <section class="advantages"><h3>Avantages</h3><ul>${level.advantages.map(item => `<li>${item}</li>`).join('')}</ul></section>
      <section class="challenges"><h3>Défis</h3><ul>${level.challenges.map(item => `<li>${item}</li>`).join('')}</ul></section>
    </div>
    ${bonus}
    <div class="chapter-actions">
      ${nextButton}
      <button class="secondary-button" type="button" data-action="replay">Relire</button>
      <button class="secondary-button" type="button" data-action="menu">Menu</button>
    </div>
  `);
  animateYear(level);
}

function stopStoryNarration() {
  storyPlaybackId += 1;
  stopVoiceOver();
  const button = overlay.querySelector('[data-action="story-voice"], [data-action="stop-story-voice"]');
  if (!button) return;
  button.dataset.action = 'story-voice';
  button.disabled = false;
  button.textContent = 'Écouter le récit';
  button.setAttribute('aria-pressed', 'false');
}

function playChapterStory() {
  const button = overlay.querySelector('[data-action="story-voice"]');
  if (!button) return;
  const playbackId = ++storyPlaybackId;
  button.disabled = true;
  button.textContent = 'Préparation de la voix…';
  announce('Préparation de la narration du récit.');
  const updateButton = (text, action, pressed, disabled = false) => {
    if (playbackId !== storyPlaybackId || !button.isConnected) return;
    button.textContent = text;
    button.dataset.action = action;
    button.disabled = disabled;
    button.setAttribute('aria-pressed', String(pressed));
  };
  void playVoiceOver(levels[state.levelIndex].story, {
    fallbackRate: 0.94,
    onFallback: error => {
      console.warn('La voix Technologie utilise la synthèse vocale du navigateur en relais.', error);
      announce('Voix Technologie indisponible · la voix du navigateur prend le relais.');
    },
    onStart: () => {
      updateButton('Arrêter le récit', 'stop-story-voice', true);
      announce('Le récit d’Adam est lu à voix haute.');
    },
    onEnd: () => {
      updateButton('Écouter le récit', 'story-voice', false);
      announce('Fin du récit d’Adam.');
    },
    onError: error => {
      console.warn('La narration du récit n’a pas pu être lue.', error);
      updateButton('Écouter le récit', 'story-voice', false);
      announce('La narration est indisponible. Le récit reste affiché à l’écran.');
    },
    onUnavailable: () => {
      updateButton('Écouter le récit', 'story-voice', false);
      announce('La synthèse vocale est indisponible. Le récit reste affiché à l’écran.');
    },
  }, { voiceProfile: 'technology' });
}

function animateYear(level) {
  const output = document.getElementById('chapter-year');
  if (!output) return;
  if (state.reducedMotion || level.startYear === level.endYear) {
    output.textContent = level.years;
    return;
  }
  const start = performance.now();
  const duration = 950;
  const tick = now => {
    const ratio = clamp((now - start) / duration, 0, 1);
    const year = Math.round(level.startYear + (level.endYear - level.startYear) * ratio);
    output.textContent = `${year} → ${level.endYear}`;
    if (ratio < 1) yearCounterFrame = window.requestAnimationFrame(tick);
    else output.textContent = level.years;
  };
  yearCounterFrame = window.requestAnimationFrame(tick);
}

function showChronology() {
  state.screen = 'chronology';
  const unlocked = [...savedProgress.unlockedChapters].sort((a, b) => a - b);
  const items = unlocked.length
    ? unlocked.map(index => `<div class="timeline-row"><div><strong>${levels[index].years}</strong><br><span>${levels[index].title}</span></div><button class="secondary-button" type="button" data-chapter="${index}">Relire le chapitre</button></div>`).join('')
    : '<p class="chapter-meta">Aucun chapitre n’est encore déverrouillé. Terminez un niveau pour l’ajouter à la chronologie.</p>';
  showOverlay(`
    <p class="eyebrow">MÉMOIRE DE LA PARTIE</p>
    <h2 id="screen-title" tabindex="-1">Chronologie d’Adam</h2>
    <p class="chapter-meta">Meilleur score : ${formatNumber(savedProgress.bestScore)} · Les chapitres déverrouillés restent disponibles sur cet appareil.</p>
    <div class="timeline-list">${items}</div>
    <div class="title-actions"><button class="primary-button" type="button" data-action="start">Lancer l’odyssée</button><button class="secondary-button" type="button" data-action="menu">Menu</button></div>
  `);
}

function showEnding() {
  state.screen = 'ending';
  state.endingTime = 0;
  saveBestScore();
  showOverlay(`
    <p class="eyebrow">2046 · FIN DE L’ODYSSÉE</p>
    <h2 id="screen-title" tabindex="-1">La Terre, notre maison</h2>
    <p class="chapter-meta">Adam, quarante ans, son enfant et sa mère âgée regardent le même horizon.</p>
    <h3 class="ending-question">Quand les machines peuvent presque tout faire, quel est le vrai rôle de l'humanité&nbsp;?</h3>
    <p class="ending-answer">Choisir ce qui mérite d’être fait. Garder la liberté de dire oui, non, ou autrement. Prendre soin de celles et ceux qui nous entourent, transmettre ce que nous avons appris, réparer quand nous le pouvons. Les machines peuvent assister nos gestes ; elles ne peuvent pas décider à notre place de la valeur d’une vie, d’un lien ou d’un paysage. Le progrès n’est pas une destination automatique : c’est une suite de choix, et la Terre reste notre responsabilité commune.</p>
    <div class="final-stats">
      <span>Score final <strong>${formatNumber(state.score)}</strong></span>
      <span>Fragments collectés <strong>${state.fragments}</strong></span>
      <span>Meilleur score <strong>${formatNumber(savedProgress.bestScore)}</strong></span>
    </div>
    <div class="title-actions">
      <button class="primary-button" type="button" data-action="restart">Rejouer <span aria-hidden="true">↻</span></button>
      <button class="secondary-button" type="button" data-action="chronology">Chronologie</button>
      <a class="secondary-button" href="${import.meta.env.BASE_URL}musee/">Menu du musée</a>
    </div>
  `);
  announce('Odyssée terminée. La Terre apparaît derrière la sphère.');
}

function togglePause() {
  if (state.screen === 'playing') {
    state.screen = 'paused';
    pauseButton.setAttribute('aria-pressed', 'true');
    pauseButton.innerHTML = 'Reprendre <kbd>P</kbd>';
    showOverlay(`
      <p class="eyebrow">PARTIE EN PAUSE · ${levels[state.levelIndex].years}</p>
      <h2 id="screen-title" tabindex="-1">Prenez votre temps</h2>
      <p>La partie est arrêtée. Aucune vague ne progresse pendant la pause.</p>
      <div class="title-actions">
        <button class="primary-button" type="button" data-action="resume">Reprendre</button>
        <button class="secondary-button" type="button" data-action="restart">Recommencer</button>
        <button class="secondary-button" type="button" data-action="menu">Menu</button>
      </div>
    `);
    announce('Jeu en pause.');
  } else if (state.screen === 'paused') {
    state.screen = 'playing';
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.innerHTML = 'Pause <kbd>P</kbd>';
    hideOverlay();
    announce('La partie reprend.');
  }
  updateActionButtons();
}

function updateActionButtons() {
  pauseButton.disabled = !['playing', 'paused'].includes(state.screen);
  pauseButton.setAttribute('aria-pressed', String(state.screen === 'paused'));
  pauseButton.setAttribute('aria-label', state.screen === 'paused' ? 'Reprendre le jeu' : 'Mettre le jeu en pause');
  pauseButton.innerHTML = state.screen === 'paused' ? 'Reprendre <kbd>P</kbd>' : 'Pause <kbd>P</kbd>';
  soundButton.textContent = state.soundOn ? 'Son activé' : 'Son désactivé';
  soundButton.setAttribute('aria-pressed', String(state.soundOn));
  motionButton.textContent = `Mouvement réduit : ${state.reducedMotion ? 'activé' : 'désactivé'}`;
  motionButton.setAttribute('aria-pressed', String(state.reducedMotion));
}

function playTone(frequency, duration) {
  if (state.soundOn) blip(frequency, duration);
}

function toggleSound() {
  const enabled = !state.soundOn;
  if (enabled && !(window.AudioContext || window.webkitAudioContext)) {
    announce('Le son n’est pas disponible dans ce navigateur.');
    return;
  }
  try {
    setAmbient(enabled);
    state.soundOn = enabled;
    if (enabled) playTone(540, 0.12);
  } catch (error) {
    console.warn('Le système audio du musée n’a pas pu démarrer.', error);
    state.soundOn = false;
    announce('Le son n’a pas pu démarrer. Vous pouvez continuer sans audio.');
  }
  updateActionButtons();
}

function toggleReducedMotion() {
  state.reducedMotion = !state.reducedMotion;
  updateActionButtons();
  announce(state.reducedMotion ? 'Mouvements visuels réduits.' : 'Mouvements visuels normaux.');
}

overlay.addEventListener('click', event => {
  const button = event.target.closest('[data-action], [data-chapter]');
  if (!button) return;
  if (button.dataset.chapter !== undefined) {
    showChapter(Number(button.dataset.chapter), true);
    return;
  }
  const action = button.dataset.action;
  if (action === 'start' || action === 'restart') startRun();
  else if (action === 'story-voice') playChapterStory();
  else if (action === 'stop-story-voice') stopStoryNarration();
  else if (action === 'continue') continueChapter();
  else if (action === 'chronology') showChronology();
  else if (action === 'resume') togglePause();
  else if (action === 'menu') showTitle();
  else if (action === 'next') startLevel(state.levelIndex + 1);
  else if (action === 'replay') showChapter(state.levelIndex, state.chronologyReplay);
  else if (action === 'ending') showEnding();
});

overlay.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const focusable = [...overlay.querySelectorAll('button:not(:disabled), a[href]')];
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

pauseButton.addEventListener('click', togglePause);
soundButton.addEventListener('click', toggleSound);
motionButton.addEventListener('click', toggleReducedMotion);
canvas.addEventListener('pointerdown', event => {
  if (state.screen !== 'playing') return;
  state.dragging = true;
  canvas.setPointerCapture(event.pointerId);
  movePlayerToPointer(event);
});
canvas.addEventListener('pointermove', event => {
  if (state.dragging && state.screen === 'playing') movePlayerToPointer(event);
});
canvas.addEventListener('pointerup', event => {
  state.dragging = false;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
});
canvas.addEventListener('pointercancel', () => { state.dragging = false; });

function movePlayerToPointer(event) {
  const rect = canvas.getBoundingClientRect();
  state.player.x = clamp(event.clientX - rect.left, 22, rect.width - 22);
}

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (key === 'p' && !event.repeat) {
    event.preventDefault();
    togglePause();
    return;
  }
  if (key === 'escape' && state.screen === 'playing') {
    event.preventDefault();
    togglePause();
    return;
  }
  if (['arrowleft', 'a'].includes(key)) state.keys.left = true;
  if (['arrowright', 'd'].includes(key)) state.keys.right = true;
  if (['arrowleft', 'arrowright', ' '].includes(key) && state.screen === 'playing') event.preventDefault();
});
window.addEventListener('keyup', event => {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'a'].includes(key)) state.keys.left = false;
  if (['arrowright', 'd'].includes(key)) state.keys.right = false;
});
window.addEventListener('blur', () => {
  state.keys.left = false;
  state.keys.right = false;
  if (state.screen === 'playing') togglePause();
});
window.addEventListener('resize', resizeCanvas);
reducedMotionQuery.addEventListener?.('change', event => {
  state.reducedMotion = event.matches;
  updateActionButtons();
});

function frame(now) {
  const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;
  lastFrame = now;
  if (state.screen === 'playing') update(delta);
  draw(delta);
  window.requestAnimationFrame(frame);
}

resizeCanvas();
updateMission();
updateHud(true);
updateBestScore();
updateActionButtons();
if (window.AudioContext || window.webkitAudioContext) resumeIfConsented();
else if (state.soundOn) {
  state.soundOn = false;
  setAmbient(false);
  updateActionButtons();
}
window.requestAnimationFrame(frame);
