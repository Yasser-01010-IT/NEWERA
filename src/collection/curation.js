/**
 * The museum's own layer on top of the Decathlon data.
 *
 * `products.js` is generated from the provided JSON and contains only what
 * Decathlon published. Everything in THIS file is written by us: the exhibit
 * framing, the glossary used to vulgarise jargon, the accessory suggestions
 * and a small set of visitor reviews.
 *
 * ⚠️ The provided dataset carries an aggregate rating (`reviews.notation`,
 * `reviews.count`) but no individual review texts. The reviews below are
 * therefore OURS, written to exercise the ranking engine, and every one of
 * them is flagged `demo: true` and rendered with a visible « donnée de
 * démonstration » badge. The museum applies the same rule to its own
 * prospective content: invented material is always labelled.
 */

export const curation = {
  chaussettes: {
    cartel: 'Objet 01 · Collection « Du quotidien à l’exploit »',
    claim: 'La pièce la plus banale de la collection.',
    thesis: 'Produite par dizaines de millions, vendue trois euros, portée jusqu’à l’usure. '
      + 'Le musée l’expose précisément pour cela&nbsp;: un objet du quotidien concentre autant de décisions '
      + 'd’ingénierie qu’une pièce de haute technicité — simplement, personne ne les regarde.',
    situation: 'Un court de tennis municipal, un samedi matin. Le geste répété, la chaleur, le frottement.',
    secondLife: 'Le textile est le point faible du réemploi&nbsp;: une chaussette usée ne se répare pas. '
      + 'Ce que l’on peut mesurer, en revanche, c’est son coût climatique complet — il est publié ci-dessous.',
  },
  'velo-gravel': {
    cartel: 'Objet 02 · Collection « Du quotidien à l’exploit »',
    claim: 'La pièce la plus technique de la collection.',
    thesis: 'Un cadre aluminium, une transmission à douze vitesses, une géométrie calculée pour le confort '
      + 'sur plusieurs centaines de kilomètres. Onze kilos qui déplacent un corps humain plus loin et plus vite '
      + 'qu’aucune autre machine sans moteur.',
    situation: 'Une piste de graviers à l’aube, sacoches chargées, cinq heures devant soi.',
    secondLife: 'À l’inverse de la chaussette, ce vélo est conçu pour durer&nbsp;: cadre garanti à vie, '
      + 'pièces détachées référencées, atelier de réparation en magasin. C’est l’argument central de '
      + 'l’économie circulaire présentée en salle 04.',
  },
};

/**
 * Jargon → plain French. Used by the « débutant » reading level, which
 * annotates each term in place rather than hiding the original word.
 */
export const glossary = {
  gravel: 'vélo de route capable de rouler sur des chemins et des pistes de graviers',
  bikepacking: 'voyage à vélo en autonomie, avec des sacoches fixées au cadre',
  transmission: 'l’ensemble pédalier, chaîne et pignons qui transmet la force aux roues',
  cassette: 'le bloc de pignons fixé sur la roue arrière',
  'mono plateau': 'un seul plateau à l’avant, pour simplifier le changement de vitesses',
  'freins à disque hydrauliques': 'freins qui pincent un disque métallique, commandés par un liquide — plus puissants et stables par temps humide',
  tubeless: 'pneu monté sans chambre à air, qui se répare souvent tout seul',
  géométrie: 'les angles et longueurs du cadre, qui déterminent le confort et la stabilité',
  'douille de direction': 'le tube avant du cadre, dans lequel tourne la fourche',
  rendement: 'la part de votre effort réellement transformée en vitesse',
  bouclette: 'petites boucles de tissu tissées en relief, qui amortissent les frottements',
  élasthanne: 'fibre élastique qui fait tenir le vêtement en place',
  polyamide: 'fibre synthétique résistante à l’usure',
  'maintien du produit': 'la capacité du vêtement à rester en place pendant l’effort',
};

/**
 * Accessory suggestions, keyed on what the product data actually says. Each
 * one declares the condition that triggered it, so the page can show *why* it
 * was recommended rather than asserting it.
 */
export const accessories = {
  chaussettes: [
    { title: 'Chaussures de tennis', because: 'le produit est conçu pour « le joueur de tennis débutant »', room: 'earth' },
    { title: 'Lot de rechange', because: 'vendu par lots de 3 — l’usure est la contrainte principale', room: 'earth' },
    { title: 'Lessive textile technique', because: '5 symboles d’entretien sont publiés pour ce produit', room: 'earth' },
  ],
  'velo-gravel': [
    { title: 'Sacoches de bikepacking', because: 'la fiche cite explicitement « vos premières aventures en bikepacking »', room: 'earth' },
    { title: 'Casque route/gravel', because: 'usage sur piste et route ouverte', room: 'earth' },
    { title: 'Kit de réparation tubeless', because: 'le cadre accepte des pneus jusqu’à 50 mm, montés sans chambre', room: 'earth' },
    { title: 'Compteur GPS', because: 'sorties longues en autonomie', room: 'space' },
  ],
};

/**
 * Demo visitor reviews. NOT Decathlon data — see the warning at the top.
 * `topics` drives the relevance ranking in adapt.js: a beginner is shown
 * comfort and ease first, an expert components and durability.
 */
export const demoReviews = {
  chaussettes: [
    { demo: true, author: 'Visiteuse · Pau', rating: 5, topics: ['confort', 'débutant'], years: 1,
      text: 'Portées deux fois par semaine depuis un an, aucune irritation. Le renfort au talon se voit encore.' },
    { demo: true, author: 'Visiteur · Bayonne', rating: 4, topics: ['durabilité', 'expert'], years: 2,
      text: 'Après deux saisons la bouclette s’est tassée sous la pointe. Correct pour le prix, mais ce n’est pas une chaussette de compétition.' },
    { demo: true, author: 'Visiteur · Tarbes', rating: 5, topics: ['maintien', 'débutant'], years: 0.5,
      text: 'Elles ne glissent pas dans la chaussure, c’est la seule chose que je leur demandais.' },
    { demo: true, author: 'Visiteuse · Anglet', rating: 3, topics: ['taille', 'débutant'], years: 0.2,
      text: 'Le 39/42 taille un peu grand. Prendre en dessous si vous hésitez.' },
  ],
  'velo-gravel': [
    { demo: true, author: 'Visiteur · Oloron', rating: 5, topics: ['composants', 'expert'], years: 1,
      text: 'La SRAM Apex 12v passe sans faute même sous charge. La cassette 11/44 suffit largement dans les cols pyrénéens.' },
    { demo: true, author: 'Visiteuse · Pau', rating: 4, topics: ['confort', 'débutant'], years: 0.5,
      text: 'Première sortie de 60 km sans douleur au dos. La position est bien plus droite qu’un vélo de route.' },
    { demo: true, author: 'Visiteur · Mont-de-Marsan', rating: 4, topics: ['durabilité', 'réparabilité', 'expert'], years: 2,
      text: 'Deux ans, 9 000 km. Roulement de direction changé en atelier, pièce trouvée en vingt minutes. C’est ce que je demande à un vélo.' },
    { demo: true, author: 'Visiteur · Biarritz', rating: 3, topics: ['poids', 'expert'], years: 1,
      text: '11,3 kg, cela se sent au démarrage. Le cadre alu fait le prix, pas la performance pure.' },
    { demo: true, author: 'Visiteuse · Lourdes', rating: 5, topics: ['débutant', 'taille'], years: 0.3,
      text: 'Je ne savais pas quelle taille prendre, le guide en magasin m’a mise sur un M. Parfait pour 1 m 72.' },
  ],
};
