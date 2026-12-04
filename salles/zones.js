/**
 * Contenu des salles intérieures : une zone par innovation.
 *
 * tag : 'histoire' (fait établi, daté et sourcé) ou 'vision' (scénario
 * imaginé par le musée, toujours signalé comme tel au visiteur).
 * model : nom d'une fonction de artifacts.js.
 * speech : ce que dit le guide-hologramme en arrivant dans la zone.
 */

export const ROOMS = {
  ai: {
    guide: 'ADA',
    intro: 'Bonjour, je suis ADA, l’hologramme de la salle 01. Je vais vous montrer comment les machines ont appris à jouer, à voir et à parler.',
    zones: [
      {
        year: '1997', title: 'Deep Blue bat Kasparov', who: 'IBM', tag: 'histoire', model: 'chessKing',
        speech: 'En 1997, l’ordinateur Deep Blue d’IBM bat le champion du monde d’échecs Garry Kasparov. Pour la première fois, une machine domine l’humain dans un jeu considéré comme le sommet de l’intelligence.',
        facts: ['Score final : 3,5 à 2,5', 'Environ 200 millions de positions calculées par seconde'],
      },
      {
        year: '2016', title: 'AlphaGo et le coup 37', who: 'DeepMind · Demis Hassabis', tag: 'histoire', model: 'goBoard',
        speech: 'En 2016, AlphaGo bat Lee Sedol au jeu de go, quatre parties à une. Contrairement à Deep Blue, il a appris en jouant des millions de parties. Son célèbre coup 37 a surpris tous les experts.',
        facts: ['Le go compte plus de positions possibles que d’atomes dans l’univers observable', 'Apprentissage par renforcement'],
      },
      {
        year: '2022', title: 'L’IA qui converse', who: 'OpenAI · architecture Transformer de Google', tag: 'histoire', model: 'chatBubbles',
        speech: 'Fin 2022, ChatGPT ouvre l’IA générative au grand public. Il repose sur l’architecture Transformer, publiée par Google en 2017. En cinq jours, un million de personnes l’essaient.',
        facts: ['Article fondateur : « Attention Is All You Need » (2017)', '1 million d’utilisateurs en environ 5 jours'],
      },
      {
        year: '2040', title: 'Le collègue IA', who: 'Vision du musée', tag: 'vision', model: 'neuralNet',
        speech: 'Voici une vision imaginée pour 2040 : des IA qui travaillent avec les chercheurs comme de véritables collègues, et qui expliquent toujours leur raisonnement. Ce n’est pas une prédiction, c’est une question : quel futur voulons-nous ?',
        facts: ['Scénario imaginaire', 'Enjeux : transparence, contrôle humain, énergie'],
      },
    ],
  },

  health: {
    guide: 'HYGIE',
    intro: 'Bienvenue, je suis HYGIE, l’hologramme de la salle 02. Ensemble, suivons les découvertes qui ont prolongé et protégé nos vies.',
    zones: [
      {
        year: '1928', title: 'La pénicilline', who: 'Alexander Fleming', tag: 'histoire', model: 'petriDish',
        speech: 'En 1928, Alexander Fleming remarque qu’une moisissure tue les bactéries autour d’elle, dans une boîte de culture oubliée. C’est la pénicilline, le premier antibiotique.',
        facts: ['Prix Nobel de médecine 1945', 'Production de masse pendant la Seconde Guerre mondiale'],
      },
      {
        year: '2003', title: 'Le génome humain', who: 'Projet génome humain · consortium international', tag: 'histoire', model: 'dnaHelix',
        speech: 'En 2003, après treize ans de travail, le Projet génome humain publie l’essentiel de notre ADN : environ trois milliards de lettres, qui forment le mode d’emploi du corps humain.',
        facts: ['Environ 3 milliards de paires de bases', 'Séquence vraiment complète obtenue en 2022'],
      },
      {
        year: '2020', title: 'Les vaccins à ARN messager', who: 'Katalin Karikó & Drew Weissman', tag: 'histoire', model: 'vaccine',
        speech: 'Fin 2020, les premiers vaccins à ARN messager sont autorisés contre la COVID-19. Ils reposent sur trente ans de recherche, récompensés par le prix Nobel de médecine 2023.',
        facts: ['Prix Nobel de médecine 2023', 'Le vaccin apprend aux cellules à reconnaître le virus'],
      },
      {
        year: '2040', title: 'Les nanorobots soignants', who: 'Vision du musée', tag: 'vision', model: 'nanobots',
        speech: 'Imaginons 2040 : des robots plus petits qu’une cellule déposeraient un médicament exactement là où il faut. C’est un scénario imaginé, qui pose aussi la question de l’accès aux soins pour tous.',
        facts: ['Scénario imaginaire', 'Enjeux : sécurité, éthique, égalité d’accès'],
      },
    ],
  },

  // Salle « Électronique » conservée mais non utilisée : la porte 03 mène
  // désormais à l'Orbital Museum 2046 (orbital/). Réactivable en remettant
  // l'id 'electronics' dans exhibitData (musee.js).
  electronics: {
    guide: 'VOLTA',
    intro: 'Bienvenue dans la salle 03 ! Je suis VOLTA, votre guide holographique. Du minuscule transistor jusqu’à la Tesla qui vole, suivez-moi : utilisez les flèches pour passer d’une zone à l’autre.',
    zones: [
      {
        year: '1947', title: 'Le transistor', who: 'John Bardeen, Walter Brattain & William Shockley · Bell Labs', tag: 'histoire', model: 'transistor',
        speech: 'Tout commence en 1947, aux laboratoires Bell. Trois chercheurs inventent le transistor, un petit interrupteur électronique sans pièce mobile. C’est la brique de base de tous les appareils que vous utilisez aujourd’hui.',
        facts: ['Prix Nobel de physique 1956', 'Remplace les tubes à vide, gros et fragiles'],
      },
      {
        year: '1971', title: 'Le premier microprocesseur', who: 'Federico Faggin, Ted Hoff, Stanley Mazor & Masatoshi Shima · Intel', tag: 'histoire', model: 'microchip',
        speech: 'En 1971, Intel commercialise le 4004, le premier microprocesseur : tout un ordinateur sur une seule puce, avec deux mille trois cents transistors. Les puces d’aujourd’hui en comptent plus de cent milliards.',
        facts: ['2 300 transistors', 'Conçu à l’origine pour une calculatrice japonaise Busicom'],
      },
      {
        year: '2007', title: 'Le smartphone tactile', who: 'Apple · présenté par Steve Jobs', tag: 'histoire', model: 'smartphone',
        speech: 'Le 9 janvier 2007, Steve Jobs présente l’iPhone : un téléphone, un baladeur et un navigateur internet réunis derrière un écran multitouch. Le smartphone devient l’ordinateur que l’on garde dans sa poche.',
        facts: ['Présenté au salon Macworld 2007', 'Écran tactile multipoint, sans clavier physique'],
      },
      {
        year: '2008', title: 'Tesla Roadster & batterie lithium-ion', who: 'Tesla Motors · Martin Eberhard, Marc Tarpenning, Elon Musk', tag: 'histoire', model: 'roadster',
        speech: 'En 2008, Tesla lance le Roadster, une voiture de sport cent pour cent électrique. Son secret : environ six mille huit cents petites cellules lithium-ion, la batterie de nos téléphones. Elle parcourt près de quatre cents kilomètres par charge.',
        facts: ['Environ 6 800 cellules lithium-ion', 'Batterie lithium-ion : prix Nobel de chimie 2019'],
      },
      {
        year: '2012', title: 'Les puces d’intelligence artificielle', who: 'NVIDIA · Jensen Huang', tag: 'histoire', model: 'aiChip',
        speech: 'En 2012, le réseau de neurones AlexNet est entraîné sur deux cartes graphiques. On découvre que ces puces, faites pour les jeux vidéo, sont parfaites pour l’IA. Une seule puce d’IA récente contient plus de deux cents milliards de transistors.',
        facts: ['AlexNet : 2 cartes graphiques GTX 580', 'Puce Blackwell (2024) : 208 milliards de transistors'],
      },
      {
        year: '2026', title: 'La Tesla qui vole', who: 'Tesla · Elon Musk (projet annoncé)', tag: 'vision', model: 'flyingCar',
        speech: 'Et voici la vision de 2026 : la première Tesla qui vole ! Elon Musk a évoqué un nouveau Roadster capable de décoller. Notre musée l’imagine avec quatre rotors carénés, une batterie ultra-dense et un pilotage assisté par IA. Attention : c’est une projection en hologramme. Elle deviendra de l’histoire le jour où elle volera vraiment !',
        facts: ['Projection imaginée par le musée', 'Défis : bruit, autonomie, sécurité aérienne'],
      },
    ],
  },

  earth: {
    guide: 'GAÏA',
    intro: 'Bonjour, je suis GAÏA, l’hologramme de la salle 04. Voyons comment l’humanité apprend à réparer et à alimenter sa planète.',
    zones: [
      {
        year: '1987', title: 'Sauver la couche d’ozone', who: 'Protocole de Montréal · tous les pays de l’ONU', tag: 'histoire', model: 'ozoneGlobe',
        speech: 'En 1987, le monde entier signe le Protocole de Montréal pour abandonner les gaz qui détruisaient la couche d’ozone. Ça marche : la couche se reconstitue lentement, et devrait guérir au-dessus de l’Antarctique vers 2066.',
        facts: ['Ratifié par tous les pays de l’ONU', 'Retour attendu vers 2066 au-dessus de l’Antarctique'],
      },
      {
        year: '2020', title: 'Le solaire devient bon marché', who: 'Chercheurs et industriels du monde entier', tag: 'histoire', model: 'solarPanels',
        speech: 'Entre 2010 et 2020, le coût de l’électricité solaire à grande échelle a chuté d’environ quatre-vingt-cinq pour cent. Le soleil est devenu l’une des sources d’électricité les moins chères de l’histoire.',
        facts: ['Environ −85 % de coût en 10 ans (IRENA)', 'Première source de nouvelles capacités électriques'],
      },
      {
        year: '2022', title: 'L’ignition de la fusion', who: 'National Ignition Facility · Lawrence Livermore', tag: 'histoire', model: 'fusionChamber',
        speech: 'Le 5 décembre 2022, en Californie, cent quatre-vingt-douze lasers frappent une minuscule capsule. Pour la première fois, la fusion produit plus d’énergie que celle apportée par les lasers.',
        facts: ['192 lasers', '3,15 MJ produits pour 2,05 MJ envoyés'],
      },
      {
        year: '2046', title: 'La ville régénérative', who: 'Vision du musée', tag: 'vision', model: 'greenCity',
        speech: 'Imaginons une ville de 2046 qui produit plus d’énergie qu’elle n’en consomme, végétalisée et sobre. C’est une vision : à nous de décider si elle devient réalité.',
        facts: ['Scénario imaginaire', 'Énergie, biodiversité, sobriété'],
      },
    ],
  },
};
