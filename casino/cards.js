/**
 * Cartes « Innovation » de la table du Bluff.
 *
 * Chaque carte porte une affirmation vraie (`truth`) et des variantes
 * bluffées classées par difficulté :
 *   level 1 = bluff grossier (facile à démasquer)
 *   level 2 = bluff subtil (une date ou un détail proche)
 * L'IA choisit la variante selon la maîtrise estimée du visiteur.
 *
 * Seuls des faits historiques vérifiables (≤ 2025) sont utilisés :
 * on ne bluffe pas sur l'avenir, qui reste imaginaire dans le musée.
 */

export const DOMAINS = {
  ai: { label: 'Intelligence artificielle', short: 'IA', room: '01', color: '#55d6ff' },
  health: { label: 'Santé & médecine', short: 'Santé', room: '02', color: '#80e6d3' },
  space: { label: 'Exploration spatiale', short: 'Espace', room: '03', color: '#9e91ff' },
  earth: { label: 'Environnement & énergie', short: 'Planète', room: '04', color: '#8ee7aa' },
};

export const CARDS = [
  // ── Salle 01 · Intelligence artificielle ─────────────────────────────
  {
    id: 'deep-blue', domain: 'ai', year: 1997, title: 'Deep Blue',
    truth: 'En 1997, l’ordinateur Deep Blue d’IBM bat le champion du monde d’échecs Garry Kasparov.',
    bluffs: [
      { level: 1, claim: 'En 1997, l’ordinateur Deep Blue de Google bat le champion du monde de go.' },
      { level: 2, claim: 'En 1989, l’ordinateur Deep Blue d’IBM bat le champion du monde d’échecs Garry Kasparov.' },
    ],
    explain: 'IBM Deep Blue l’emporte en mai 1997 sur Kasparov (3,5 – 2,5). En 1989, son ancêtre Deep Thought avait été battu.',
  },
  {
    id: 'watson', domain: 'ai', year: 2011, title: 'Watson',
    truth: 'En 2011, l’IA Watson d’IBM remporte le jeu télévisé Jeopardy! face à deux anciens champions.',
    bluffs: [
      { level: 1, claim: 'En 2011, l’IA Watson d’Apple remporte le jeu télévisé Qui veut gagner des millions ?.' },
      { level: 2, claim: 'En 2016, l’IA Watson d’IBM remporte le jeu télévisé Jeopardy! face à deux anciens champions.' },
    ],
    explain: 'En février 2011, Watson bat Ken Jennings et Brad Rutter : une démonstration de compréhension du langage naturel.',
  },
  {
    id: 'alexnet', domain: 'ai', year: 2012, title: 'AlexNet',
    truth: 'En 2012, le réseau de neurones AlexNet écrase le concours ImageNet et lance la vague de l’apprentissage profond.',
    bluffs: [
      { level: 1, claim: 'En 2012, un algorithme à base de règles écrites à la main écrase le concours ImageNet.' },
      { level: 2, claim: 'En 2002, le réseau de neurones AlexNet écrase le concours ImageNet et lance la vague de l’apprentissage profond.' },
    ],
    explain: 'AlexNet (Krizhevsky, Sutskever, Hinton) réduit fortement le taux d’erreur en 2012, grâce aux GPU. ImageNet n’existait pas en 2002.',
  },
  {
    id: 'alphago', domain: 'ai', year: 2016, title: 'AlphaGo',
    truth: 'En 2016, AlphaGo de DeepMind bat Lee Sedol, l’un des meilleurs joueurs de go au monde, 4 parties à 1.',
    bluffs: [
      { level: 1, claim: 'En 2016, AlphaGo de DeepMind perd ses 5 parties contre Lee Sedol, prouvant que le go résiste aux machines.' },
      { level: 2, claim: 'En 2016, AlphaGo de DeepMind bat Lee Sedol, l’un des meilleurs joueurs de go au monde, 5 parties à 0.' },
    ],
    explain: 'AlphaGo gagne 4 – 1 à Séoul en mars 2016. Lee Sedol remporte la 4ᵉ partie grâce à son célèbre « coup 78 ».',
  },
  {
    id: 'transformer', domain: 'ai', year: 2017, title: 'Transformer',
    truth: 'En 2017, des chercheurs de Google publient « Attention Is All You Need », qui introduit l’architecture Transformer.',
    bluffs: [
      { level: 1, claim: 'En 2017, des chercheurs publient « Attention Is All You Need », un article sur la concentration des élèves en classe.' },
      { level: 2, claim: 'En 2017, des chercheurs de Facebook publient « Attention Is All You Need », qui introduit l’architecture Transformer.' },
    ],
    explain: 'L’article de Vaswani et al. (Google Brain / Google Research) est à la base des grands modèles de langage actuels.',
  },
  {
    id: 'chatgpt', domain: 'ai', year: 2022, title: 'ChatGPT',
    truth: 'Fin 2022, ChatGPT est ouvert au public et dépasse le million d’utilisateurs en environ cinq jours.',
    bluffs: [
      { level: 1, claim: 'Fin 2022, ChatGPT est ouvert au public mais n’atteint le million d’utilisateurs qu’au bout de dix ans.' },
      { level: 2, claim: 'Fin 2019, ChatGPT est ouvert au public et dépasse le million d’utilisateurs en environ cinq jours.' },
    ],
    explain: 'Lancé le 30 novembre 2022 par OpenAI, ChatGPT devient l’un des services grand public à la croissance la plus rapide.',
  },
  {
    id: 'alphafold', domain: 'ai', year: 2020, title: 'AlphaFold 2',
    truth: 'En 2020, AlphaFold 2 prédit la forme 3D des protéines avec une précision proche de l’expérience, au concours CASP14.',
    bluffs: [
      { level: 1, claim: 'En 2020, AlphaFold 2 prédit la météo à un an avec une précision parfaite, au concours CASP14.' },
      { level: 2, claim: 'En 2010, AlphaFold 2 prédit la forme 3D des protéines avec une précision proche de l’expérience, au concours CASP9.' },
    ],
    explain: 'AlphaFold vaut à Demis Hassabis et John Jumper une part du prix Nobel de chimie 2024.',
  },

  // ── Salle 02 · Santé & médecine ──────────────────────────────────────
  {
    id: 'penicillin', domain: 'health', year: 1928, title: 'Pénicilline',
    truth: 'En 1928, Alexander Fleming découvre la pénicilline, le premier antibiotique, grâce à une boîte de culture contaminée.',
    bluffs: [
      { level: 1, claim: 'En 1928, Alexander Fleming découvre le premier vaccin contre la grippe, grâce à une boîte de culture contaminée.' },
      { level: 2, claim: 'En 1948, Alexander Fleming découvre la pénicilline, le premier antibiotique, grâce à une boîte de culture contaminée.' },
    ],
    explain: 'La découverte date de 1928 ; la production de masse n’arrive que pendant la Seconde Guerre mondiale.',
  },
  {
    id: 'genome', domain: 'health', year: 2003, title: 'Génome humain',
    truth: 'En 2003, le Projet génome humain annonce avoir séquencé l’essentiel de notre ADN.',
    bluffs: [
      { level: 1, claim: 'En 2003, le Projet génome humain annonce que notre ADN ne contient que 100 gènes.' },
      { level: 2, claim: 'En 1993, le Projet génome humain annonce avoir séquencé l’essentiel de notre ADN.' },
    ],
    explain: 'Lancé en 1990, le projet s’achève en 2003 ; la séquence vraiment complète (« télomère à télomère ») arrive en 2022.',
  },
  {
    id: 'ips', domain: 'health', year: 2007, title: 'Cellules iPS',
    truth: 'En 2007, Shinya Yamanaka transforme des cellules de peau humaine en cellules souches (iPS).',
    bluffs: [
      { level: 1, claim: 'En 2007, Shinya Yamanaka transforme des cellules de peau humaine en neurones en une seule nuit.' },
      { level: 2, claim: 'En 2007, Shinya Yamanaka transforme des cellules de peau humaine en cellules souches, et reçoit le Nobel la même année.' },
    ],
    explain: 'Les iPS humaines datent de 2007 (souris : 2006). Le Nobel de médecine récompense Yamanaka en 2012.',
  },
  {
    id: 'crispr', domain: 'health', year: 2012, title: 'CRISPR-Cas9',
    truth: 'En 2012, Emmanuelle Charpentier et Jennifer Doudna décrivent les « ciseaux génétiques » CRISPR-Cas9.',
    bluffs: [
      { level: 1, claim: 'En 2012, Emmanuelle Charpentier et Jennifer Doudna décrivent un vaccin universel contre tous les virus.' },
      { level: 2, claim: 'En 2012, Emmanuelle Charpentier et Jennifer Doudna décrivent CRISPR-Cas9, et reçoivent le Nobel de médecine.' },
    ],
    explain: 'L’article paraît en 2012. Elles reçoivent le prix Nobel de chimie — pas de médecine — en 2020.',
  },
  {
    id: 'mrna', domain: 'health', year: 2020, title: 'Vaccins ARNm',
    truth: 'En décembre 2020, les premiers vaccins à ARN messager sont autorisés, contre la COVID-19.',
    bluffs: [
      { level: 1, claim: 'En décembre 2020, les premiers vaccins à ARN messager sont autorisés, contre le rhume.' },
      { level: 2, claim: 'En décembre 2010, les premiers vaccins à ARN messager sont autorisés, contre la grippe H1N1.' },
    ],
    explain: 'Fruit de 30 ans de recherche (Karikó et Weissman, Nobel 2023), la technologie est autorisée pour la première fois fin 2020.',
  },
  {
    id: 'casgevy', domain: 'health', year: 2023, title: 'Thérapie CRISPR',
    truth: 'En 2023, le Royaume-Uni autorise le premier traitement basé sur CRISPR, contre la drépanocytose.',
    bluffs: [
      { level: 1, claim: 'En 2023, le Royaume-Uni autorise le premier traitement basé sur CRISPR, pour changer la couleur des yeux.' },
      { level: 2, claim: 'En 2015, le Royaume-Uni autorise le premier traitement basé sur CRISPR, contre la drépanocytose.' },
    ],
    explain: 'Casgevy est autorisé en novembre 2023 au Royaume-Uni, puis aux États-Unis en décembre.',
  },

  // ── Salle 03 · Exploration spatiale ──────────────────────────────────
  {
    id: 'apollo11', domain: 'space', year: 1969, title: 'Apollo 11',
    truth: 'En 1969, Neil Armstrong et Buzz Aldrin marchent sur la Lune lors de la mission Apollo 11.',
    bluffs: [
      { level: 1, claim: 'En 1969, Neil Armstrong et Buzz Aldrin marchent sur Mars lors de la mission Apollo 11.' },
      { level: 2, claim: 'En 1969, Neil Armstrong et Michael Collins marchent sur la Lune lors de la mission Apollo 11.' },
    ],
    explain: 'Michael Collins est resté en orbite lunaire dans le module de commande pendant qu’Armstrong et Aldrin marchaient.',
  },
  {
    id: 'curiosity', domain: 'space', year: 2012, title: 'Curiosity',
    truth: 'En 2012, le rover Curiosity se pose sur Mars, dans le cratère Gale.',
    bluffs: [
      { level: 1, claim: 'En 2012, le rover Curiosity se pose sur Vénus, dans le cratère Gale.' },
      { level: 2, claim: 'En 2004, le rover Curiosity se pose sur Mars, dans le cratère Gale.' },
    ],
    explain: 'Curiosity atterrit en août 2012. En 2004, ce sont les rovers Spirit et Opportunity qui arrivent sur Mars.',
  },
  {
    id: 'philae', domain: 'space', year: 2014, title: 'Rosetta & Philae',
    truth: 'En 2014, l’atterrisseur Philae de la mission européenne Rosetta se pose sur une comète.',
    bluffs: [
      { level: 1, claim: 'En 2014, l’atterrisseur Philae de la mission européenne Rosetta se pose sur le Soleil.' },
      { level: 2, claim: 'En 2014, l’atterrisseur Philae de la mission américaine Rosetta se pose sur un astéroïde.' },
    ],
    explain: 'Philae (ESA) touche la comète 67P/Tchourioumov-Guérassimenko le 12 novembre 2014 — une première.',
  },
  {
    id: 'falcon-landing', domain: 'space', year: 2015, title: 'Fusée réutilisable',
    truth: 'En 2015, SpaceX fait atterrir pour la première fois le premier étage d’une fusée orbitale Falcon 9.',
    bluffs: [
      { level: 1, claim: 'En 2015, SpaceX fait atterrir pour la première fois une fusée habitée sur la Lune.' },
      { level: 2, claim: 'En 2009, SpaceX fait atterrir pour la première fois le premier étage d’une fusée orbitale Falcon 9.' },
    ],
    explain: 'Le 21 décembre 2015, le premier étage revient se poser à Cap Canaveral : le début des lanceurs réutilisables.',
  },
  {
    id: 'pluto', domain: 'space', year: 2015, title: 'New Horizons',
    truth: 'En 2015, la sonde New Horizons survole Pluton et révèle un grand glacier en forme de cœur.',
    bluffs: [
      { level: 1, claim: 'En 2015, la sonde New Horizons se pose sur Pluton et y plante un drapeau.' },
      { level: 2, claim: 'En 2005, la sonde New Horizons survole Pluton et révèle un grand glacier en forme de cœur.' },
    ],
    explain: 'Lancée en 2006, New Horizons survole Pluton le 14 juillet 2015 après neuf ans de voyage.',
  },
  {
    id: 'black-hole', domain: 'space', year: 2019, title: 'Trou noir',
    truth: 'En 2019, l’Event Horizon Telescope publie la première image d’un trou noir, au cœur de la galaxie M87.',
    bluffs: [
      { level: 1, claim: 'En 2019, l’Event Horizon Telescope publie la première image d’un trou noir, prise depuis l’intérieur.' },
      { level: 2, claim: 'En 2019, l’Event Horizon Telescope publie la première image d’un trou noir, au centre de notre Voie lactée.' },
    ],
    explain: 'M87* en 2019 ; l’image de Sagittarius A*, au centre de la Voie lactée, n’arrive qu’en 2022.',
  },
  {
    id: 'jwst', domain: 'space', year: 2021, title: 'James Webb',
    truth: 'Le 25 décembre 2021, le télescope spatial James Webb est lancé par une fusée européenne Ariane 5.',
    bluffs: [
      { level: 1, claim: 'Le 25 décembre 2021, le télescope spatial James Webb est installé au sommet de l’Everest.' },
      { level: 2, claim: 'Le 25 décembre 2021, le télescope spatial James Webb est lancé par une fusée américaine Falcon 9.' },
    ],
    explain: 'Webb décolle de Kourou, en Guyane, sur Ariane 5, puis rejoint le point de Lagrange L2, à 1,5 million de km.',
  },

  // ── Salle 04 · Environnement & énergie ───────────────────────────────
  {
    id: 'montreal', domain: 'earth', year: 1987, title: 'Protocole de Montréal',
    truth: 'En 1987, le Protocole de Montréal organise l’abandon des gaz CFC qui détruisent la couche d’ozone.',
    bluffs: [
      { level: 1, claim: 'En 1987, le Protocole de Montréal organise l’abandon total du pétrole avant l’an 2000.' },
      { level: 2, claim: 'En 2007, le Protocole de Montréal organise l’abandon des gaz CFC qui détruisent la couche d’ozone.' },
    ],
    explain: 'Signé en 1987 et ratifié par tous les pays de l’ONU, il est souvent cité comme le traité environnemental le plus réussi.',
  },
  {
    id: 'paris', domain: 'earth', year: 2015, title: 'Accord de Paris',
    truth: 'En 2015, l’Accord de Paris vise à limiter le réchauffement bien en dessous de 2 °C, si possible 1,5 °C.',
    bluffs: [
      { level: 1, claim: 'En 2015, l’Accord de Paris vise à refroidir la planète de 2 °C d’ici 2030.' },
      { level: 2, claim: 'En 2015, le Protocole de Kyoto vise à limiter le réchauffement bien en dessous de 2 °C, si possible 1,5 °C.' },
    ],
    explain: 'Adopté à la COP21 en décembre 2015. Le Protocole de Kyoto, plus ancien, date de 1997.',
  },
  {
    id: 'solar', domain: 'earth', year: 2020, title: 'Solaire',
    truth: 'Entre 2010 et 2020, le coût de l’électricité solaire à grande échelle a baissé d’environ 85 %.',
    bluffs: [
      { level: 1, claim: 'Entre 2010 et 2020, le coût de l’électricité solaire à grande échelle a été multiplié par dix.' },
      { level: 2, claim: 'Entre 2010 et 2020, le coût de l’électricité solaire à grande échelle a baissé d’environ 25 %.' },
    ],
    explain: 'Selon l’IRENA, le solaire photovoltaïque est devenu l’une des sources d’électricité les moins chères de l’histoire.',
  },
  {
    id: 'fusion', domain: 'earth', year: 2022, title: 'Fusion',
    truth: 'En 2022, le laboratoire américain NIF obtient pour la première fois plus d’énergie de fusion que l’énergie laser envoyée.',
    bluffs: [
      { level: 1, claim: 'En 2022, une centrale à fusion commence à alimenter toute la ville de Paris.' },
      { level: 2, claim: 'En 2022, le réacteur ITER, en France, obtient pour la première fois plus d’énergie de fusion qu’il n’en consomme.' },
    ],
    explain: 'Le NIF (Californie) atteint l’« ignition » le 5 décembre 2022. ITER, en construction, n’a pas encore produit de plasma.',
  },
  {
    id: 'record-2024', domain: 'earth', year: 2024, title: 'Seuil de 1,5 °C',
    truth: 'Selon Copernicus, 2024 est la première année civile dont la température moyenne dépasse 1,5 °C au-dessus de l’ère préindustrielle.',
    bluffs: [
      { level: 1, claim: 'Selon Copernicus, 2024 est l’année la plus froide jamais mesurée depuis l’ère préindustrielle.' },
      { level: 2, claim: 'Selon Copernicus, 2016 est la première année civile dont la température moyenne dépasse 1,5 °C au-dessus de l’ère préindustrielle.' },
    ],
    explain: 'Un dépassement sur une année ne signifie pas encore l’échec de l’Accord de Paris, qui raisonne sur 20 ans en moyenne.',
  },
  {
    id: 'ev', domain: 'earth', year: 2023, title: 'Voitures électriques',
    truth: 'En 2023, environ une voiture neuve sur cinq vendue dans le monde est électrique, selon l’Agence internationale de l’énergie.',
    bluffs: [
      { level: 1, claim: 'En 2023, plus aucune voiture à essence n’est vendue dans le monde, selon l’Agence internationale de l’énergie.' },
      { level: 2, claim: 'En 2023, environ une voiture neuve sur deux vendue dans le monde est électrique, selon l’Agence internationale de l’énergie.' },
    ],
    explain: 'Environ 14 millions de voitures électriques ont été vendues en 2023, soit près de 18 % des ventes mondiales.',
  },
];
