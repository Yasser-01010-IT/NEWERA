/**
 * Guided tour: the 11 destinations in chronological order, from the
 * verified history (2006) to the imagined future (2046), with what the guide
 * NOVA says at each stop.
 */

export interface TourStop {
  id: string;
  /** Short label of the date, shown on the tour track. */
  when: string;
  /** Phrase dite pendant le voyage vers la destination. */
  travel: string;
  /** Consigne pendant l'exposition : où regarder, où cliquer. */
  look: string;
  /** Annonce d'un changement de période (histoire → projection → fiction). */
  chapter?: string;
}

export const TOUR: TourStop[] = [
  { id: 'earth', when: '2006', travel: 'Tout commence sur Terre, en 2006. Je vous y emmène.', look: 'Regardez la séquence. Ensuite, touchez le point ① sur l’objet pour en savoir plus.', chapter: 'Partie 1 · Histoire vérifiée (2006 → 2026)' },
  { id: 'comet', when: '2014', travel: '2014 : une sonde européenne rattrape une comète.', look: 'Suivez le petit atterrisseur Philae : il va rebondir. Touchez ① ou ② pour les détails.' },
  { id: 'pluto', when: '2015', travel: 'Juillet 2015 : après neuf ans de voyage, New Horizons atteint Pluton.', look: 'Suivez la sonde de la Terre jusqu’à Pluton, puis cherchez le cœur de glace.' },
  { id: 'falcon9', when: 'fin 2015', travel: 'Décembre 2015 : pour la première fois, une fusée revient se poser.', look: 'Regardez le décollage puis le retour. Vous pouvez tourner autour de la fusée en glissant.' },
  { id: 'mars', when: 'avril 2021', travel: 'Avril 2021 : un hélicoptère vole sur Mars.', look: 'Après le vol automatique, c’est à vous : pilotez avec les boutons à droite ou les flèches du clavier.' },
  { id: 'jwst', when: 'déc. 2021', travel: 'Décembre 2021 : le télescope James Webb part dans l’espace.', look: 'Regardez le télescope se déplier, puis touchez ① pour voir le miroir.' },
  { id: 'dart', when: '2022', travel: '2022 : l’humanité dévie un astéroïde, volontairement.', look: 'Attention à l’impact ! Ensuite, comparez l’orbite avant et après.' },
  { id: 'moon', when: '2019 → 2025', travel: 'La Lune redevient une destination : robots chinois, indien et américain s’y posent.', look: 'Les épingles lumineuses montrent les sites d’atterrissage. La Lune va se retourner pour montrer sa face cachée.' },
  { id: 'artemis', when: 'avril 2026', travel: 'Avril 2026 : quatre astronautes repartent autour de la Lune.', look: 'Suivez la boucle : Orion contourne la Lune sans s’y poser. C’est un survol.' },
  { id: 'future-moon', when: '≈ 2030', travel: 'Nous quittons l’histoire. Voici une projection : un retour sur la Lune annoncé par les agences.', look: 'D’abord ce qui est prévu, puis une fiction : des habitats imaginés par le musée.', chapter: 'Partie 2 · Projections annoncées (2027 → 2035)' },
  { id: 'future-mars', when: '2046', travel: 'Attention : à partir d’ici, c’est un futur imaginé. Bienvenue sur Mars en 2046.', look: 'Cette colonie est une fiction. Touchez ② pour comprendre le vrai défi : les radiations.', chapter: 'Partie 3 · Futur imaginé (2036 → 2046)' },
];

export const TOUR_IDS = TOUR.map(s => s.id);
