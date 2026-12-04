/**
 * Points d'intérêt du « Time Freeze ». Positions en pourcentage du schéma
 * (components/video/diagrams.js). Faits issus des pages des agences.
 */

export const HOTSPOT_SETS = {
  jwst: {
    title: 'Télescope spatial James Webb',
    diagram: 'jwst',
    hotspots: [
      {
        id: 'jwst-mirror', x: 50, y: 30, title: 'Miroir primaire',
        facts: [
          '6,5 m de diamètre : le plus grand miroir jamais envoyé dans l’espace.',
          '18 segments hexagonaux en béryllium, recouverts d’une fine couche d’or qui réfléchit très bien l’infrarouge.',
          'Plié comme un origami pour tenir dans la coiffe d’Ariane 5, puis déployé dans l’espace.',
        ],
        source: { label: 'NASA — Webb Mirrors', url: 'https://science.nasa.gov/mission/webb/mirrors/' },
      },
      {
        id: 'jwst-sunshield', x: 50, y: 78, title: 'Pare-soleil',
        facts: [
          'Cinq couches de Kapton, chacune aussi fine qu’un cheveu, de la taille d’un court de tennis (environ 21 × 14 m).',
          'Il crée un écart d’environ 300 °C entre la face exposée au Soleil et la face froide.',
          'Le froid est indispensable : un télescope infrarouge chaud serait « aveuglé » par sa propre chaleur.',
        ],
        source: { label: 'NASA — Webb Sunshield', url: 'https://science.nasa.gov/mission/webb/sunshield/' },
      },
      {
        id: 'jwst-instruments', x: 50, y: 57, title: 'Instruments scientifiques',
        facts: [
          'NIRCam (caméra proche infrarouge), NIRSpec (spectrographe), MIRI (infrarouge moyen) et NIRISS/FGS (Canada).',
          'MIRI est refroidi à environ 7 kelvins (−266 °C) par un cryoréfrigérateur.',
          'Les spectrographes analysent la lumière pour révéler la composition des atmosphères d’exoplanètes.',
        ],
        source: { label: 'NASA — Webb Instruments', url: 'https://science.nasa.gov/mission/webb/instruments/' },
      },
    ],
  },
  falcon9: {
    title: 'Falcon 9 — premier étage',
    diagram: 'falcon9',
    hotspots: [
      {
        id: 'f9-stage', x: 50, y: 40, title: 'Premier étage',
        facts: [
          'Il propulse la fusée pendant les premières minutes, puis se sépare et revient sur Terre.',
          'Premier retour réussi le 21 décembre 2015 ; certains premiers étages ont depuis volé plus de vingt fois.',
          'Quatre ailerons en grille en titane orientent sa descente dans l’atmosphère.',
        ],
        source: { label: 'SpaceX — Falcon 9', url: 'https://www.spacex.com/vehicles/falcon-9/' },
      },
      {
        id: 'f9-engines', x: 50, y: 88, title: 'Moteurs Merlin',
        facts: [
          'Neuf moteurs Merlin disposés en « octaweb » : huit en cercle autour d’un moteur central.',
          'Ils brûlent du kérosène (RP-1) et de l’oxygène liquide.',
          'Pour atterrir, le premier étage rallume une partie de ses moteurs afin de freiner.',
        ],
        source: { label: 'SpaceX — Falcon 9', url: 'https://www.spacex.com/vehicles/falcon-9/' },
      },
      {
        id: 'f9-legs', x: 28, y: 92, title: 'Jambes d’atterrissage',
        facts: [
          'Quatre jambes repliées le long du premier étage pendant la montée.',
          'Elles se déploient juste avant le contact avec le sol ou avec une barge en mer.',
          'Elles sont fabriquées en fibre de carbone et en nid d’abeilles d’aluminium, pour être légères.',
        ],
        source: { label: 'SpaceX — Falcon 9', url: 'https://www.spacex.com/vehicles/falcon-9/' },
      },
    ],
  },
  orion: {
    title: 'Vaisseau Orion',
    diagram: 'orion',
    hotspots: [
      {
        id: 'orion-crew', x: 50, y: 22, title: 'Module d’équipage',
        facts: [
          'Il accueille jusqu’à quatre astronautes ; c’est la seule partie qui revient sur Terre.',
          'Son bouclier thermique d’environ 5 m de diamètre encaisse le retour à près de 40 000 km/h.',
          'Pour Artemis II, il a ramené l’équipage jusqu’à l’amerrissage du 10 avril 2026.',
        ],
        source: { label: 'NASA — Orion', url: 'https://www.nasa.gov/humans-in-space/orion-spacecraft/' },
      },
      {
        id: 'orion-esm', x: 50, y: 58, title: 'Module de service européen',
        facts: [
          'Construit par Airbus pour l’Agence spatiale européenne.',
          'Il fournit la propulsion, l’électricité, l’eau, l’oxygène et la régulation thermique.',
          'Il se détache avant la rentrée et se consume dans l’atmosphère.',
        ],
        source: { label: 'ESA — European Service Module', url: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Orion' },
      },
      {
        id: 'orion-solar', x: 15, y: 58, title: 'Panneaux solaires',
        facts: [
          'Quatre ailes solaires d’environ 7 m chacune, déployées en forme de X.',
          'Environ 15 000 cellules solaires produisent une puissance d’environ 11 kW.',
          'Elles peuvent s’orienter pour suivre le Soleil.',
        ],
        source: { label: 'ESA — European Service Module', url: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Orion' },
      },
    ],
  },
};
