// Bibliothèque d'exercices (données seulement, aucune logique).
// Sources : Recherche-entrainement-boxe §4 et §7.3, Recherche-complements (mental, cardio), Profil-boxeur.

export type Equipment = 'sac' | 'corde' | 'elastique' | 'salle' | 'aucun' | 'partenaire' | 'miroir'
export type ExerciseTag = 'garde' | 'distance' | 'mental' | 'cardio' | 'force' | 'mobilite' | 'technique' | 'jambes'

export interface Exercise {
  id: string
  name: string
  howTo: string[]
  mistakes: string[]
  intensity: { rpe: number; cue: string }
  equipment: Equipment[]
  tags: ExerciseTag[]
  overhead?: boolean
  heavyPunch?: boolean
  opposition?: boolean
}

const list: Exercise[] = [
  // ── Échauffements ──────────────────────────────────────────────
  {
    id: 'echauffement_corde',
    name: 'Corde à sauter',
    howTo: [
      'Saute sur l’avant des pieds, genoux souples.',
      'Les poignets font tourner la corde, pas les épaules.',
      'Round 1 calme. Ensuite, accélère 10 s toutes les 30 s.',
    ],
    mistakes: ['Sauter trop haut.', 'Tourner la corde avec les bras tendus.'],
    intensity: { rpe: 3, cue: 'Facile : tu peux parler en phrases.' },
    equipment: ['corde'],
    tags: ['cardio', 'jambes'],
  },
  {
    id: 'echauffement_general',
    name: 'Échauffement général',
    howTo: [
      '2 min de trot sur place ou de marche rapide.',
      'Cercles de chevilles, genoux, hanches : 10 de chaque côté.',
      'Cercles de bras sous la hauteur des épaules, puis 10 montées de genoux.',
    ],
    mistakes: ['Partir trop vite.', 'Sauter la mobilité des hanches.'],
    intensity: { rpe: 2, cue: 'Très facile : tu respires par le nez.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'echauffement_force',
    name: 'Échauffement muscu',
    howTo: [
      '3 min de vélo ou de corde, tranquille.',
      '10 squats au poids du corps, 10 fentes arrière, 10 pompes scapulaires.',
      'Avant chaque exercice lourd : 2 séries légères (barre vide, puis la moitié de ta charge).',
    ],
    mistakes: ['Attaquer la charge de travail à froid.', 'Faire les séries d’approche trop dures.'],
    intensity: { rpe: 3, cue: 'Facile : tu commences à chauffer, sans souffler.' },
    equipment: ['salle'],
    tags: ['mobilite', 'force'],
  },
  {
    id: 'echauffement_doux',
    name: 'Mise en route douce',
    howTo: [
      'Marche 2 min, épaules relâchées.',
      'Roule les épaules en arrière 10 fois, sans lever les bras.',
      'Tourne doucement la tête à droite puis à gauche, 5 fois.',
    ],
    mistakes: ['Forcer une amplitude qui fait mal.'],
    intensity: { rpe: 1, cue: 'Aucun effort : tu pourrais chanter.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'echauffement_epaules',
    name: 'Réveil des épaules à l’élastique',
    howTo: [
      'Élastique à hauteur de poitrine, bras tendus : écarte-le 15 fois.',
      'Coude collé au corps, plié à 90° : tourne l’avant-bras vers l’extérieur, 12 fois par bras.',
      'Finis par 10 pompes scapulaires (bras tendus, rapproche puis écarte les omoplates).',
    ],
    mistakes: ['Hausser les épaules vers les oreilles.', 'Lever les bras au-dessus de la tête.'],
    intensity: { rpe: 2, cue: 'Léger : aucune brûlure, aucune douleur.' },
    equipment: ['elastique'],
    tags: ['mobilite'],
  },

  // ── Retour au calme ────────────────────────────────────────────
  {
    id: 'retour_calme',
    name: 'Retour au calme',
    howTo: [
      'Marche 2 min, bras relâchés.',
      'Étire mollets, cuisses et fessiers : 30 s chacun, sans rebond.',
      'Finis par 6 respirations lentes : inspire 4 s, expire 6 s.',
    ],
    mistakes: ['S’asseoir direct après l’effort.', 'Étirer en forçant.'],
    intensity: { rpe: 1, cue: 'Ton souffle redevient normal.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'respiration_4_6',
    name: 'Respiration 4-6',
    howTo: [
      'Assis ou allongé, une main sur le ventre.',
      'Inspire par le nez 4 s : le ventre gonfle.',
      'Expire par la bouche 6 s, lentement, comme dans une paille.',
      'Environ 6 respirations par minute. À faire tous les jours.',
    ],
    mistakes: ['Bloquer la respiration entre deux cycles.', 'Gonfler la poitrine au lieu du ventre.'],
    intensity: { rpe: 0, cue: 'Aucun effort : tu te sens ralentir.' },
    equipment: ['aucun'],
    tags: ['mental'],
  },

  // ── Garde ──────────────────────────────────────────────────────
  {
    id: 'shadow_retour_joue',
    name: 'Shadow « retour joue »',
    howTo: [
      'Shadow normal, en garde, sur tes appuis.',
      'Après chaque coup, le gant revient toucher ta joue avant le coup suivant.',
      'L’autre main ne bouge pas : elle reste collée à la joue.',
      'Combinaisons de 3 coups maximum.',
    ],
    mistakes: ['Ramener le gant à la poitrine au lieu de la joue.', 'Baisser la main arrière quand tu lances le jab.'],
    intensity: { rpe: 4, cue: 'Rythme moyen : tu peux parler par phrases courtes.' },
    equipment: ['aucun'],
    tags: ['garde', 'technique'],
  },
  {
    id: 'shadow_miroir_tete_genou',
    name: 'Shadow au miroir : tête derrière le genou',
    howTo: [
      'Place-toi de profil ou de trois quarts face au miroir.',
      'Lance tes coups lentement et regarde ta tête.',
      'Ta tête ne dépasse jamais ton genou avant.',
      'Accélère seulement quand c’est bon 10 fois de suite.',
    ],
    mistakes: ['Pencher le buste en avant pour aller chercher la cible.', 'Regarder ses gants au lieu de sa tête.'],
    intensity: { rpe: 3, cue: 'Lent et propre : tu peux parler en phrases.' },
    equipment: ['miroir'],
    tags: ['garde', 'technique'],
  },
  {
    id: 'garde_collee_30s',
    name: 'Garde collée',
    howTo: [
      'Round de shadow ou de sac au rythme normal.',
      'Les 30 dernières secondes : gants collés aux joues, coudes collés aux côtes.',
      'Continue à bouger et à frapper court, sans jamais décoller la garde.',
    ],
    mistakes: ['Laisser tomber les mains avec la fatigue.', 'S’arrêter de bouger les pieds.'],
    intensity: { rpe: 5, cue: 'Tu souffles, mais tu peux dire 5 ou 6 mots.' },
    equipment: ['aucun'],
    tags: ['garde', 'technique'],
  },
  {
    id: 'sac_finir_defense',
    name: 'Sac : finir sur une défense',
    howTo: [
      'Lance une combinaison de 2-3 coups au sac.',
      'Finis toujours par une défense : esquive, pas en arrière ou blocage.',
      'Reviens en garde, gants aux joues, avant la combinaison suivante.',
    ],
    mistakes: ['Rester planté devant le sac après le dernier coup.', 'Oublier la défense quand tu fatigues.'],
    intensity: { rpe: 5, cue: 'Moyen : tu peux dire 5 ou 6 mots, pas une phrase.' },
    equipment: ['sac'],
    tags: ['garde', 'technique'],
    heavyPunch: true,
  },
  {
    id: 'frite_piscine',
    name: 'Frite de piscine',
    howTo: [
      'Gants et protège-dents. Ton partenaire tient une frite de piscine, face à toi.',
      'Tu boxes en shadow devant lui.',
      'Dès qu’une main descend, il te tape la tête avec la frite.',
      'Change de rôle à chaque round.',
    ],
    mistakes: ['Le partenaire tape trop fort ou en continu.', 'Fermer les yeux quand la frite arrive.'],
    intensity: { rpe: 4, cue: 'Rythme moyen : tu peux parler par phrases courtes.' },
    equipment: ['partenaire'],
    tags: ['garde', 'technique'],
    opposition: true,
  },
  {
    id: 'un_pour_un',
    name: 'Un pour un',
    howTo: [
      'Face à face, gants et protège-dents, à distance de jab.',
      'Tu lances un coup. Ton partenaire répond par un jab lent.',
      'Tu dois être revenu en garde avant que son jab arrive.',
      'Touches légères uniquement. Change de rôle à chaque round.',
    ],
    mistakes: ['Lancer le coup suivant avant de bloquer le jab.', 'Accélérer jusqu’au vrai sparring.'],
    intensity: { rpe: 4, cue: 'Contrôlé : tu peux parler par phrases courtes.' },
    equipment: ['partenaire'],
    tags: ['garde', 'technique'],
    opposition: true,
  },

  // ── Distance ───────────────────────────────────────────────────
  {
    id: 'entree_feinte_sortie',
    name: 'Entrer, frapper, ressortir',
    howTo: [
      'Pars de loin, hors de portée.',
      'Entre avec une feinte ou un jab, lance 1 ou 2 coups.',
      'Ressors tout de suite en garde, en pas arrière ou en angle.',
      'Compte 2 s hors de portée, puis recommence.',
    ],
    mistakes: ['Rester à mi-distance après l’attaque.', 'Ressortir en baissant les mains.'],
    intensity: { rpe: 5, cue: 'Tu souffles : 5 ou 6 mots maximum.' },
    equipment: ['aucun', 'sac'],
    tags: ['distance', 'garde', 'technique'],
  },
  {
    id: 'jab_de_loin',
    name: 'Jab de loin',
    howTo: [
      'Mets-toi au bout de ton jab, à peine à portée.',
      'Lance le jab en avançant le pied avant, puis reviens.',
      'Vise à travers la cible, pas sur elle.',
      'Varie : jab simple, double jab, jab au corps.',
    ],
    mistakes: ['Pencher la tête en avant pour toucher.', 'Laisser la main arrière descendre.'],
    intensity: { rpe: 4, cue: 'Rythme moyen : tu peux parler par phrases courtes.' },
    equipment: ['aucun', 'sac'],
    tags: ['distance', 'technique'],
  },
  {
    id: 'sac_zones_distance',
    name: 'Sac par zones de distance',
    howTo: [
      'Round 1 : distance longue, jabs et directs seulement.',
      'Round 2 : distance intermédiaire, combinaisons de 2-3 coups.',
      'Round 3 : distance courte, crochets et uppercuts, tête hors de l’axe.',
      'Round 4 : libre, avec un changement d’angle après chaque combinaison.',
    ],
    mistakes: ['Rester à la même distance tout le round.', 'Pousser le sac au lieu de le frapper.'],
    intensity: { rpe: 6, cue: 'Soutenu : tu peux dire 4 ou 5 mots.' },
    equipment: ['sac'],
    tags: ['distance', 'technique'],
    heavyPunch: true,
  },
  {
    id: 'shadow_jab_premier',
    name: 'Shadow : j’attaque le premier',
    howTo: [
      'Imagine un adversaire précis devant toi.',
      'À chaque reprise d’échange, tu lances le jab en premier, dans les 2 s.',
      'Enchaîne 2 coups, puis sors en angle.',
      'Dis-toi « jab d’abord » avant chaque attaque.',
    ],
    mistakes: ['Attendre que l’adversaire imaginaire attaque.', 'Se jeter avec la tête en avant.'],
    intensity: { rpe: 5, cue: 'Moyen : tu peux dire 5 ou 6 mots.' },
    equipment: ['aucun'],
    tags: ['mental', 'distance', 'technique'],
  },

  // ── Jeu de jambes ──────────────────────────────────────────────
  {
    id: 'carre_boxe',
    name: 'Carré boxe',
    howTo: [
      'Trace un carré de 2 m au sol.',
      'Avance, recule, va à gauche, va à droite, toujours en garde.',
      'Le pied qui part en premier est celui du côté où tu vas.',
      'Les pieds ne se croisent jamais et ne se collent jamais.',
    ],
    mistakes: ['Sauter au lieu de glisser.', 'Baisser la garde en se déplaçant.'],
    intensity: { rpe: 4, cue: 'Tu peux parler par phrases courtes.' },
    equipment: ['aucun'],
    tags: ['jambes', 'distance'],
  },
  {
    id: 'echelle_rythme',
    name: 'Échelle de rythme',
    howTo: [
      'Trace 8 cases au sol (craie ou scotch), ou utilise une échelle.',
      'Traverse en pas rapides, sur l’avant des pieds.',
      'Varie : 2 pieds par case, pas latéraux, entrée-sortie.',
      'Finis chaque passage en garde, avec un jab.',
    ],
    mistakes: ['Regarder ses pieds tout le temps.', 'Taper les talons.'],
    intensity: { rpe: 4, cue: 'Vif mais court : tu reprends ton souffle en revenant.' },
    equipment: ['aucun'],
    tags: ['jambes'],
  },
  {
    id: 'shadow_angles',
    name: 'Shadow : pas de côté et pivot',
    howTo: [
      'Lance un jab-direct.',
      'Sors en pas de côté vers la gauche, ou en pivot sur le pied avant.',
      'Tu te retrouves face au flanc de l’adversaire imaginaire : enchaîne un coup.',
    ],
    mistakes: ['Reculer en ligne droite.', 'Pivoter sur le talon.'],
    intensity: { rpe: 4, cue: 'Rythme moyen : tu peux parler par phrases courtes.' },
    equipment: ['aucun'],
    tags: ['jambes', 'distance', 'technique'],
  },

  // ── Avec partenaire ────────────────────────────────────────────
  {
    id: 'pattes_ours_combinaisons',
    name: 'Pattes d’ours : combinaisons',
    howTo: [
      'Ton partenaire annonce une combinaison de 2-3 coups et présente les pattes.',
      'Tu frappes à travers les pattes, puis reviens en garde.',
      'Il te renvoie un coup lent de temps en temps : défends. Protège-dents en bouche.',
    ],
    mistakes: ['Frapper sans attendre l’annonce.', 'Combinaisons trop longues.'],
    intensity: { rpe: 6, cue: 'Soutenu : 4 ou 5 mots maximum.' },
    equipment: ['partenaire'],
    tags: ['technique', 'garde'],
    opposition: true,
  },
  {
    id: 'pattes_ours_attaque_premier',
    name: 'Pattes d’ours : oser attaquer',
    howTo: [
      'Ton partenaire bouge sans annoncer.',
      'Dès qu’il s’arrête, tu attaques le premier dans la seconde.',
      'Double jab, puis 1 ou 2 coups, puis sortie en angle.',
      'Il compte tes attaques : vise 6 par round.',
    ],
    mistakes: ['Attendre qu’il présente les pattes.', 'Attaquer en se jetant, la tête devant.'],
    intensity: { rpe: 6, cue: 'Soutenu : 4 ou 5 mots maximum.' },
    equipment: ['partenaire'],
    tags: ['mental', 'distance', 'technique'],
  },
  {
    id: 'yeux_ouverts_suisse',
    name: 'Yeux ouverts (progression suisse)',
    howTo: [
      'Protège-dents. Tu mets les mains dans le dos.',
      'Ton partenaire te fait de petites tapes : ventre, épaules, front. Jamais près des yeux.',
      'Toi, tu gardes les yeux ouverts et tu dis à voix haute la force de chaque tape.',
      'Rôles inversés toutes les minutes.',
      '8 tapes sur 10 les yeux ouverts : passe au degré suivant (distance qui change, puis riposte).',
    ],
    mistakes: ['Taper fort : ce sont des touches légères.', 'Tourner la tête ou fermer les yeux quand la tape arrive.'],
    intensity: { rpe: 3, cue: 'Calme : tu peux parler en phrases.' },
    equipment: ['partenaire'],
    tags: ['mental', 'garde'],
    opposition: true,
  },

  // ── Cardio ─────────────────────────────────────────────────────
  {
    id: 'footing_facile',
    name: 'Footing facile',
    howTo: [
      'Cours à une allure où tu peux parler en phrases.',
      'Si tu ne peux plus parler, ralentis ou marche 30 s.',
      'Garde le même parcours pour comparer d’une semaine à l’autre.',
    ],
    mistakes: ['Transformer le footing en course chronométrée.', 'Courir à l’allure de tes 5 km.'],
    intensity: { rpe: 3, cue: 'Facile : tu peux parler en phrases.' },
    equipment: ['aucun'],
    tags: ['cardio'],
  },
  {
    id: 'intervalles_4x4',
    name: 'Intervalles longs 4 × 4 min',
    howTo: [
      'Cours 4 min vite, à une allure que tu peux tenir jusqu’au bout.',
      'Récupère 3 min en trottinant lentement.',
      'Les 4 répétitions doivent avoir la même allure.',
      'Arrête si tu ne peux plus tenir l’allure à la 2e.',
    ],
    mistakes: ['Partir à fond sur la 1re et exploser.', 'Marcher pendant la récup.'],
    intensity: { rpe: 9, cue: 'Très dur : 2 mots maximum.' },
    equipment: ['aucun'],
    tags: ['cardio'],
  },
  {
    id: 'sprint_sac_3s',
    name: 'Sprints de frappe au sac',
    howTo: [
      'Un round = 14 fois : 3 s à fond au sac, 10 s de repos.',
      'Pendant les 3 s, enchaîne directs le plus vite possible, à pleine force.',
      'Pendant les 10 s, reste en garde et bouge les pieds.',
      'Mains bandées, gants bien serrés.',
    ],
    mistakes: ['Frapper sans bandes.', 'Baisser la garde pendant le repos.'],
    intensity: { rpe: 10, cue: 'À fond, impossible de parler.' },
    equipment: ['sac'],
    tags: ['cardio'],
    heavyPunch: true,
  },
  {
    id: 'rounds_rythme_combat',
    name: 'Rounds au rythme du combat',
    howTo: [
      'Protège-dents en bouche, comme en combat.',
      'Boxe au sac à l’effort d’un vrai combat, du début à la fin du round.',
      'À la fin du round et à la fin de la minute de repos, note ta fréquence cardiaque.',
      'Garde collée les 30 dernières secondes.',
    ],
    mistakes: ['Finir le round en marchant.', 'Partir trop vite au round 1.'],
    intensity: { rpe: 8, cue: 'Dur : 3 mots maximum.' },
    equipment: ['sac'],
    tags: ['cardio', 'garde'],
    heavyPunch: true,
  },

  // ── Force : fondations ─────────────────────────────────────────
  {
    id: 'goblet_squat',
    name: 'Goblet squat',
    howTo: [
      'Tiens un haltère contre ta poitrine, coudes vers le bas.',
      'Pieds largeur d’épaules, pointes un peu ouvertes.',
      'Descends en poussant les genoux vers l’extérieur, dos droit, jusqu’à cuisses parallèles.',
      'Remonte en poussant dans tout le pied. 3 séries de 10-12.',
    ],
    mistakes: ['Talons qui décollent.', 'Genoux qui rentrent vers l’intérieur.', 'Dos qui s’arrondit en bas.'],
    intensity: { rpe: 6, cue: 'Il te reste 2-3 répétitions en réserve à la fin de la série.' },
    equipment: ['salle'],
    tags: ['force', 'jambes'],
  },
  {
    id: 'pompes',
    name: 'Pompes',
    howTo: [
      'Mains un peu plus larges que les épaules, corps gainé de la tête aux talons.',
      'Descends jusqu’à ce que la poitrine frôle le sol, coudes à 45° du corps.',
      'Pousse fort pour remonter. 3 séries de 10-12.',
    ],
    mistakes: ['Bassin qui s’affaisse.', 'Coudes écartés à 90°.', 'Demi-amplitude.'],
    intensity: { rpe: 6, cue: 'Il te reste 2-3 répétitions en réserve.' },
    equipment: ['aucun'],
    tags: ['force'],
  },
  {
    id: 'souleve_terre_roumain',
    name: 'Soulevé de terre roumain',
    howTo: [
      'Debout, haltères ou barre devant les cuisses, genoux légèrement fléchis.',
      'Pousse les fesses en arrière, la charge glisse le long des jambes.',
      'Descends jusqu’à sentir l’arrière des cuisses tirer, dos plat.',
      'Remonte en serrant les fessiers. 3 séries de 10-12, charge légère.',
    ],
    mistakes: ['Arrondir le dos.', 'Plier les genoux comme un squat.', 'Éloigner la charge des jambes.'],
    intensity: { rpe: 6, cue: 'Il te reste 2-3 répétitions en réserve.' },
    equipment: ['salle'],
    tags: ['force', 'jambes'],
  },
  {
    id: 'rowing_elastique',
    name: 'Rowing à l’élastique',
    howTo: [
      'Accroche l’élastique à hauteur de poitrine, bras tendus devant toi.',
      'Tire les coudes vers l’arrière, le long du corps.',
      'Serre les omoplates 1 s, puis reviens lentement. 3 séries de 12-15.',
    ],
    mistakes: ['Hausser les épaules.', 'Tirer avec le dos qui se cambre.'],
    intensity: { rpe: 5, cue: 'Ça travaille, mais tu restes propre jusqu’à la fin.' },
    equipment: ['elastique'],
    tags: ['force', 'mobilite'],
  },
  {
    id: 'fentes_arriere',
    name: 'Fentes arrière',
    howTo: [
      'Debout, fais un grand pas en arrière.',
      'Descends jusqu’à ce que le genou arrière frôle le sol.',
      'Pousse sur le pied avant pour revenir. 2 séries de 8 par jambe.',
    ],
    mistakes: ['Genou avant qui part vers l’intérieur.', 'Buste penché en avant.'],
    intensity: { rpe: 6, cue: 'Il te reste 2-3 répétitions en réserve.' },
    equipment: ['aucun', 'salle'],
    tags: ['force', 'jambes'],
  },
  {
    id: 'gainage_planche',
    name: 'Planche',
    howTo: [
      'Sur les avant-bras, coudes sous les épaules.',
      'Corps droit des épaules aux talons, fessiers serrés.',
      'Respire normalement pendant 30 s.',
    ],
    mistakes: ['Fesses trop hautes ou bassin qui tombe.', 'Bloquer la respiration.'],
    intensity: { rpe: 5, cue: 'Ça tremble à la fin, sans perdre la position.' },
    equipment: ['aucun'],
    tags: ['force'],
  },

  // ── Force : niveau force ───────────────────────────────────────
  {
    id: 'squat_barre',
    name: 'Squat à la barre',
    howTo: [
      'Dans un rack, barres de sécurité réglées juste sous le bas du mouvement. Sinon, prends des haltères.',
      'Barre sur le haut du dos, pas sur la nuque. Mains serrées sur la barre.',
      'Inspire, gaine le ventre, descends en poussant les genoux vers l’extérieur.',
      'Descends jusqu’à cuisses parallèles ou sur une box.',
      'Remonte fort en expirant. 4 séries de 5-8.',
    ],
    mistakes: ['Talons qui décollent.', 'Dos qui s’arrondit en bas.', 'Charger avant que la technique soit propre.'],
    intensity: { rpe: 7, cue: 'Lourd : il te reste 1-2 répétitions en réserve.' },
    equipment: ['salle'],
    tags: ['force', 'jambes'],
  },
  {
    id: 'souleve_trap_bar',
    name: 'Soulevé de terre à la trap bar',
    howTo: [
      'Place-toi au centre de la trap bar, pieds largeur de hanches.',
      'Descends fesses en arrière, dos plat, attrape les poignées.',
      'Pousse le sol avec les jambes pour te redresser.',
      'Redescends en contrôlant. 3 séries de 5-8.',
    ],
    mistakes: ['Tirer avec le dos rond.', 'Lâcher la charge à la descente.'],
    intensity: { rpe: 7, cue: 'Lourd : il te reste 1-2 répétitions en réserve.' },
    equipment: ['salle'],
    tags: ['force', 'jambes'],
  },
  {
    id: 'developpe_sol',
    name: 'Développé au sol aux haltères',
    howTo: [
      'Allongé au sol, genoux pliés, un haltère dans chaque main.',
      'Coudes posés au sol à 45° du corps.',
      'Pousse les haltères vers le plafond, vite, puis redescends lentement.',
      '3 séries de 5-8. Arrête si l’épaule gêne.',
    ],
    mistakes: ['Coudes écartés à 90°.', 'Faire rebondir les coudes au sol.'],
    intensity: { rpe: 7, cue: 'Lourd : il te reste 1-2 répétitions en réserve.' },
    equipment: ['salle'],
    tags: ['force'],
  },
  {
    id: 'rowing_haltere',
    name: 'Rowing haltère à un bras',
    howTo: [
      'Une main et un genou sur un banc, dos plat.',
      'Tire l’haltère vers la hanche, coude le long du corps.',
      'Redescends lentement. 3 séries de 8 par bras.',
    ],
    mistakes: ['Tourner le buste pour tricher.', 'Tirer vers l’épaule au lieu de la hanche.'],
    intensity: { rpe: 6, cue: 'Il te reste 2-3 répétitions en réserve.' },
    equipment: ['salle'],
    tags: ['force'],
  },
  {
    id: 'pallof_elastique',
    name: 'Pallof press à l’élastique',
    howTo: [
      'Élastique accroché sur le côté, à hauteur de poitrine.',
      'Tiens-le contre ta poitrine, debout en garde.',
      'Tends les bras devant toi sans laisser le buste tourner. Tiens 2 s, reviens.',
      '2-3 séries de 10 par côté.',
    ],
    mistakes: ['Laisser l’élastique te faire tourner.', 'Cambrer le dos.'],
    intensity: { rpe: 5, cue: 'Ça travaille, sans perdre la position.' },
    equipment: ['elastique'],
    tags: ['force'],
  },
  {
    id: 'tractions',
    name: 'Tractions',
    howTo: [
      'Suspendu à la barre, mains un peu plus larges que les épaules.',
      'Abaisse d’abord les épaules, puis tire la poitrine vers la barre.',
      'Redescends lentement, bras presque tendus. 3 séries de 5-8.',
    ],
    mistakes: ['Se balancer.', 'Hausser les épaules en bas.'],
    intensity: { rpe: 7, cue: 'Il te reste 1-2 répétitions en réserve.' },
    equipment: ['salle'],
    tags: ['force'],
    overhead: true,
  },
  {
    id: 'developpe_militaire',
    name: 'Développé militaire aux haltères',
    howTo: [
      'Debout, haltères à hauteur d’épaules, ventre gainé.',
      'Pousse les haltères au-dessus de la tête sans cambrer.',
      'Redescends lentement aux épaules. 3 séries de 6-8.',
    ],
    mistakes: ['Cambrer le bas du dos.', 'Pousser vers l’avant au lieu de vers le haut.'],
    intensity: { rpe: 7, cue: 'Il te reste 1-2 répétitions en réserve.' },
    equipment: ['salle'],
    tags: ['force'],
    overhead: true,
  },

  // ── Mobilité et prévention (épaule, cou, poignets) ─────────────
  {
    id: 'pompes_scapulaires',
    name: 'Pompes scapulaires',
    howTo: [
      'En position de pompe, bras tendus (ou à genoux pour plus doux).',
      'Sans plier les coudes, laisse les omoplates se rapprocher.',
      'Puis pousse le sol pour les écarter, le haut du dos s’arrondit un peu. 10-12 fois.',
    ],
    mistakes: ['Plier les coudes.', 'Laisser le bassin tomber.'],
    intensity: { rpe: 2, cue: 'Léger : aucune douleur.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'rotation_externe_elastique',
    name: 'Rotation externe à l’élastique',
    howTo: [
      'Élastique accroché à hauteur de coude, sur le côté.',
      'Coude collé au corps, plié à 90° (une serviette roulée sous le bras aide).',
      'Tourne l’avant-bras vers l’extérieur, lentement, puis reviens. 12-15 par bras.',
    ],
    mistakes: ['Décoller le coude du corps.', 'Prendre un élastique trop dur.'],
    intensity: { rpe: 2, cue: 'Léger : tu sens le muscle, aucune douleur.' },
    equipment: ['elastique'],
    tags: ['mobilite'],
  },
  {
    id: 'ecarte_elastique',
    name: 'Écarté à l’élastique',
    howTo: [
      'Élastique tenu à deux mains devant toi, bras tendus à hauteur de poitrine.',
      'Écarte les bras en serrant les omoplates.',
      'Reviens lentement. 12-15 fois. Les bras ne montent jamais plus haut que les épaules.',
    ],
    mistakes: ['Hausser les épaules.', 'Plier les coudes.'],
    intensity: { rpe: 2, cue: 'Léger : aucune douleur.' },
    equipment: ['elastique'],
    tags: ['mobilite'],
  },
  {
    id: 'etirement_petit_pectoral',
    name: 'Étirement du petit pectoral',
    howTo: [
      'Avant-bras contre un encadrement de porte, coude sous la hauteur de l’épaule.',
      'Avance doucement le buste jusqu’à sentir un étirement devant l’épaule.',
      'Tiens 30-45 s en respirant. Change de côté.',
    ],
    mistakes: ['Lever le coude au-dessus de l’épaule.', 'Forcer jusqu’à la douleur.'],
    intensity: { rpe: 1, cue: 'Doux : un étirement, jamais une douleur.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'livre_ouvert',
    name: 'Livre ouvert (haut du dos)',
    howTo: [
      'Allongé sur le côté, genoux pliés, bras tendus devant toi l’un sur l’autre.',
      'Ouvre le bras du dessus vers l’arrière, en suivant ta main des yeux.',
      'Garde les genoux collés. Reviens. 8 par côté.',
    ],
    mistakes: ['Laisser les genoux se décoller.', 'Forcer l’épaule vers le sol.'],
    intensity: { rpe: 1, cue: 'Doux : tu respires lentement.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'cou_isometrique',
    name: 'Cou en isométrie',
    howTo: [
      'Assis, dos droit. Pose ta main sur ton front.',
      'Pousse la tête contre la main sans bouger : 10 s, à moitié de ta force.',
      'Même chose vers l’arrière, à gauche, à droite. 3 fois 10 s par direction.',
    ],
    mistakes: ['Pousser à fond.', 'Bloquer la respiration.'],
    intensity: { rpe: 2, cue: 'Moitié de ta force, sans douleur.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'poignets_mobilite',
    name: 'Mobilité des poignets',
    howTo: [
      'Cercles de poignets, 10 dans chaque sens.',
      'À quatre pattes, doigts vers l’avant puis vers tes genoux : balance doucement le poids, 10 fois.',
      'Serre et ouvre les poings 20 fois.',
    ],
    mistakes: ['Mettre tout le poids d’un coup.'],
    intensity: { rpe: 1, cue: 'Doux : aucune douleur.' },
    equipment: ['aucun'],
    tags: ['mobilite'],
  },
  {
    id: 'mobilite_hanches_chevilles',
    name: 'Mobilité hanches et chevilles',
    howTo: [
      'Fente basse, genou arrière au sol : avance doucement le bassin, 30 s par côté.',
      'Genou au mur, pied à 10 cm : avance le genou sans décoller le talon, 10 fois par côté.',
      'Squat profond tenu 30 s, en t’aidant d’un support si besoin.',
    ],
    mistakes: ['Cambrer le dos en fente.', 'Décoller le talon.'],
    intensity: { rpe: 1, cue: 'Doux : tu peux parler normalement.' },
    equipment: ['aucun'],
    tags: ['mobilite', 'jambes'],
  },
  {
    id: 'marche_active',
    name: 'Marche active (ou nage tranquille)',
    howTo: [
      'Marche d’un bon pas dehors, ou nage tranquillement.',
      'Respire par le nez si tu peux.',
      'Le but : faire circuler le sang, pas te fatiguer.',
    ],
    mistakes: ['Transformer la marche en footing.'],
    intensity: { rpe: 2, cue: 'Très facile : tu pourrais téléphoner.' },
    equipment: ['aucun'],
    tags: ['cardio', 'mobilite'],
  },

  // ── Mental ─────────────────────────────────────────────────────
  {
    id: 'imagerie_combat',
    name: 'Imagerie de combat',
    howTo: [
      'Assis, yeux fermés. Respire lentement 1 min.',
      'Vois-toi monter sur le ring : bruit, lumière, odeur du gant.',
      'La cloche sonne. Tu lances le jab le premier.',
      'Tu prends un coup : yeux ouverts, tu réponds par 2 coups.',
      'Rejoue la scène 3 ou 4 fois, comme si tu y étais.',
    ],
    mistakes: ['Regarder la scène de l’extérieur comme un film.', 'Imaginer seulement les moments faciles.'],
    intensity: { rpe: 0, cue: 'Aucun effort physique : concentration totale.' },
    equipment: ['aucun'],
    tags: ['mental'],
  },
  {
    id: 'mots_cles_attaque',
    name: 'Mots-clés d’attaque',
    howTo: [
      'Choisis 2 mots-clés courts : « jab d’abord », « yeux sur lui ».',
      'Écris ton plan en 3 règles : SI la cloche sonne ALORS double jab dans les 5 s.',
      'SI je prends un coup ALORS je réponds par 2 coups. SI je me fige ALORS je souffle et je jab.',
      'Dis tes mots-clés à voix basse en faisant 1 min de shadow.',
    ],
    mistakes: ['Se dire « n’aie pas peur » : ajoute une consigne, ne te bats pas contre ta pensée.', 'Choisir plus de 3 règles.'],
    intensity: { rpe: 1, cue: 'Calme : tu peux parler normalement.' },
    equipment: ['aucun'],
    tags: ['mental'],
  },
  {
    id: 'routine_entree',
    name: 'Routine d’entrée (2 min)',
    howTo: [
      '6 respirations lentes : inspire 4 s, expire 6 s.',
      'Dis-toi : « Je suis prêt, c’est de l’énergie. »',
      'Répète tes 2 mots-clés.',
      'Décide ta première action (par exemple : double jab).',
      'Fais la même routine avant chaque sparring et chaque combat.',
    ],
    mistakes: ['Changer la routine à chaque fois.', 'Essayer de supprimer le stress au lieu de l’utiliser.'],
    intensity: { rpe: 1, cue: 'Calme et prêt : ton cœur peut battre vite, c’est normal.' },
    equipment: ['aucun'],
    tags: ['mental'],
  },
]

// ── Mobilité du matin (Programme-mobilite) : tous les gestes restent sous la hauteur des épaules ──
const MOB_CUE = 'Ça tire doucement, jamais de douleur'
const mob = (id: string, name: string, howTo: string[], mistakes: string[], equipment: Equipment[] = ['aucun']): Exercise => ({
  id,
  name,
  howTo,
  mistakes,
  intensity: { rpe: 2, cue: MOB_CUE },
  equipment,
  tags: ['mobilite'],
})

const MOBILITY: Exercise[] = [
  mob('chat_vache', 'Chat-vache', [
    'À quatre pattes, mains sous les épaules, genoux sous les hanches.',
    'Expire en arrondissant le dos, menton vers la poitrine.',
    'Inspire en creusant doucement le dos, regard devant toi.',
    'Bouge lentement, une vertèbre après l’autre.',
  ], ['Aller trop vite.', 'Forcer le creux du dos.']),
  mob('fente_basse', 'Fente basse (fléchisseurs de hanche)', [
    'Un genou au sol sur un coussin, l’autre pied devant, mains sur les hanches.',
    'Serre la fesse du côté du genou au sol et avance doucement le bassin.',
    'Garde le buste droit et respire lentement. Change de côté.',
  ], ['Cambrer le bas du dos.', 'Pousser jusqu’à la douleur du genou.']),
  mob('hanches_90_90', 'Hanches en 90/90', [
    'Assis au sol, une jambe pliée devant à 90°, l’autre pliée sur le côté à 90°.',
    'Garde le dos droit et penche le buste vers le pied avant.',
    'Les mains restent au sol ou sur la jambe. Respire lentement. Change de côté.',
  ], ['S’arrondir le dos.', 'Se forcer si le genou tire.']),
  mob('pont_fessier', 'Pont fessier lent', [
    'Allongé sur le dos, genoux pliés, pieds à plat, bras le long du corps.',
    'Pousse dans les talons et monte le bassin en 3 s.',
    'Serre les fesses en haut, puis redescends en 3 s.',
  ], ['Creuser le bas du dos.', 'Monter trop vite.']),
  mob('figure_4', 'Figure 4 allongé (fessier)', [
    'Allongé sur le dos, genoux pliés. Pose une cheville sur l’autre genou.',
    'Prends le dessous de la cuisse du bas et rapproche-la doucement de toi.',
    'Les épaules restent au sol. Respire lentement. Change de côté.',
  ], ['Tirer d’un coup.', 'Soulever la tête et les épaules.']),
  mob('posture_enfant', 'Posture de l’enfant', [
    'À genoux, assieds-toi sur les talons, genoux écartés.',
    'Penche le buste vers l’avant, front vers le sol, bras le long du corps.',
    'Relâche le dos et expire lentement.',
  ], ['Se forcer si les genoux tirent.', 'Bloquer sa respiration.']),
  mob('extension_haut_dos_coussin', 'Extension du haut du dos sur un coussin roulé', [
    'Allongé sur le dos, coussin roulé sous le haut du dos, genoux pliés.',
    'Mains derrière la nuque, coudes devant toi, sous la hauteur des épaules.',
    'Laisse le haut du dos s’ouvrir doucement sur le coussin. Respire lentement.',
  ], ['Creuser le bas du dos.', 'Tirer sur la nuque.']),
  mob('cercles_epaules', 'Cercles d’épaules', [
    'Debout, bras relâchés le long du corps.',
    'Monte les épaules vers les oreilles, roule-les en arrière puis relâche.',
    'Fais des grands cercles lents. Les bras ne bougent pas.',
  ], ['Raidir les bras.', 'Faire des cercles trop petits et rapides.']),
  mob('pompes_scapulaires_mur', 'Pompes scapulaires au mur', [
    'Face au mur, mains à plat à hauteur de poitrine, bras tendus.',
    'Sans plier les coudes, rapproche les omoplates, puis écarte-les.',
    'Seules les omoplates bougent. Mouvement lent.',
  ], ['Plier les coudes.', 'Monter les mains plus haut que les épaules.']),
  mob('etirement_pectoraux_mur', 'Étirement des pectoraux au mur (bras en bas)', [
    'À côté d’un mur, avant-bras contre le mur, coude à hauteur de la taille.',
    'Tourne doucement le buste à l’opposé du mur jusqu’à sentir un étirement devant l’épaule.',
    'Le bras reste bas. Respire lentement. Change de côté.',
  ], ['Monter le coude au niveau de l’épaule.', 'Forcer jusqu’à la douleur.']),
  mob('rentrer_menton', 'Rentrer le menton (double menton)', [
    'Assis ou debout, regard droit devant, dos droit.',
    'Recule doucement la tête en rentrant le menton, comme pour faire un double menton.',
    'Tiens 3 s, relâche, recommence.',
  ], ['Baisser la tête.', 'Forcer le mouvement.']),
  mob('cercles_chevilles', 'Cercles de chevilles', [
    'Debout en appui sur une main, ou assis, lève un pied du sol.',
    'Dessine des grands cercles avec le bout du pied, dans un sens puis dans l’autre.',
    'Change de côté.',
  ], ['Bouger la jambe entière.', 'Faire de petits cercles.']),
  mob('genou_au_mur', 'Genou au mur (cheville)', [
    'Face au mur, un pied à 10 cm du mur, l’autre en arrière.',
    'Avance le genou vers le mur sans décoller le talon.',
    'Reviens, recommence doucement. Change de côté.',
  ], ['Décoller le talon.', 'Laisser le genou partir vers l’intérieur.']),
  mob('etirement_mollet_mur', 'Étirement du mollet au mur', [
    'Face au mur, mains à hauteur de poitrine, une jambe tendue derrière.',
    'Talon arrière au sol, avance le bassin vers le mur.',
    'Tiens en respirant. Change de côté.',
  ], ['Décoller le talon arrière.', 'Plier la jambe arrière.']),
  mob('ischios_marche', 'Ischios debout, jambe tendue sur une marche', [
    'Pose le talon d’une jambe tendue sur une marche, orteils vers le haut.',
    'Penche le buste vers l’avant, dos droit, mains sur la cuisse.',
    'Tiens en respirant. Change de côté.',
  ], ['Arrondir le dos.', 'Verrouiller le genou en force.']),
  mob('squat_profond_tenu', 'Squat profond tenu', [
    'Pieds un peu plus larges que le bassin, pointes légèrement ouvertes.',
    'Tiens-toi à un meuble stable devant toi, à hauteur de poitrine, et descends le plus bas possible.',
    'Talons au sol, dos droit, respire lentement.',
  ], ['Décoller les talons.', 'Laisser les genoux rentrer vers l’intérieur.']),
  mob('montees_pointes', 'Montées sur pointes lentes', [
    'Debout, pieds largeur de bassin, une main sur un mur ou un meuble.',
    'Monte lentement sur la pointe des pieds en 2 s.',
    'Redescends en 2 s, sans poser brutalement les talons.',
  ], ['Aller trop vite.', 'Rouler les chevilles vers l’extérieur.']),
  mob('sautillements_legers', 'Petits sautillements légers sur place', [
    'Debout, genoux souples, bras relâchés le long du corps.',
    'Fais de tout petits sauts sur l’avant des pieds, comme pour réveiller les jambes.',
    'Reste léger et silencieux.',
  ], ['Sauter trop haut.', 'Retomber les jambes raides.']),
  mob('rotations_cou', 'Rotations du cou très lentes', [
    'Debout ou assis, dos droit, épaules relâchées.',
    'Fais passer l’oreille vers l’épaule, puis le menton vers la poitrine, très lentement.',
    'Fais un demi-cercle d’un côté à l’autre, sans aller en arrière.',
  ], ['Renverser la tête en arrière.', 'Aller vite.']),
  mob('etirement_lateral_cou', 'Étirement latéral du cou', [
    'Assis, dos droit, épaules basses.',
    'Penche l’oreille vers l’épaule du même côté, sans lever l’épaule.',
    'Respire lentement. Change de côté.',
  ], ['Lever l’épaule vers l’oreille.', 'Tirer sur la tête avec la main.']),
  mob('flexion_extension_poignets', 'Flexion et extension des poignets', [
    'Bras devant toi sous la hauteur des épaules, ou coudes posés sur une table.',
    'Plie les poignets vers le bas, puis vers le haut, lentement.',
    'Garde les doigts détendus.',
  ], ['Aller trop vite.', 'Forcer avec l’autre main.']),
  mob('etirement_avant_bras_mur', 'Étirement des avant-bras au mur', [
    'Face au mur, paume à plat sur le mur à hauteur de taille, doigts vers le bas.',
    'Tourne doucement le corps pour étirer l’avant-bras.',
    'Respire lentement. Change de côté.',
  ], ['Monter la main à hauteur d’épaule.', 'Forcer jusqu’à la douleur.']),
  mob('ouvrir_fermer_mains', 'Ouvrir-fermer les mains fort', [
    'Bras devant toi, sous la hauteur des épaules.',
    'Serre les poings fort, 1 s.',
    'Ouvre grand les doigts, en les écartant. Recommence.',
  ], ['Aller trop vite.', 'Serrer en bloquant la respiration.']),
  mob('cercles_poignets', 'Cercles de poignets', [
    'Bras devant toi sous la hauteur des épaules, poings fermés.',
    'Dessine des grands cercles avec les poignets, dans un sens puis dans l’autre.',
    'Les avant-bras restent immobiles.',
  ], ['Bouger tout le bras.', 'Faire des cercles trop petits.']),
  mob('rotations_garde', 'Rotations en garde, debout, lentes', [
    'Debout en garde, poings à hauteur du menton.',
    'Tourne lentement le buste d’un côté, puis de l’autre, en pivotant sur les pieds.',
    'Les bras suivent le buste, sans lever les coudes.',
  ], ['Tourner trop vite.', 'Bloquer la respiration.']),
  mob('fente_rotation_buste', 'Fente avec rotation du buste', [
    'Fais une fente avant, mains sur les hanches.',
    'Tourne lentement le buste vers la jambe avant.',
    'Reviens au centre. Garde le bassin stable. Change de côté.',
  ], ['Pencher le buste en avant.', 'Laisser le genou rentrer vers l’intérieur.']),
  mob('inclinaison_laterale', 'Inclinaison latérale debout', [
    'Debout, pieds largeur de bassin, une main sur la hanche.',
    'Penche le buste sur le côté, l’autre main glisse le long de la jambe.',
    'Respire lentement. Change de côté.',
  ], ['Pencher vers l’avant.', 'Monter le bras plus haut que l’épaule.']),
  mob('scorpion_sol', 'Scorpion au sol', [
    'Allongé sur le ventre, bras écartés sur les côtés à hauteur d’épaule.',
    'Plie un genou et amène le pied vers la fesse opposée, en tournant le bassin.',
    'Reviens lentement, change de côté. Les épaules restent au sol.',
  ], ['Décoller les épaules du sol.', 'Aller trop vite.']),
  mob('bird_dog', 'Bird-dog', [
    'À quatre pattes, mains sous les épaules, dos plat.',
    'Tends un bras devant toi, à hauteur d’épaule au plus, et la jambe opposée derrière.',
    'Tiens 2 s, reviens, change de côté.',
  ], ['Cambrer le bas du dos.', 'Monter le bras plus haut que l’épaule.']),
  mob('papillon', 'Papillon assis', [
    'Assis, plantes de pieds l’une contre l’autre, genoux écartés.',
    'Tiens tes pieds avec tes mains, dos droit.',
    'Penche doucement le buste vers l’avant et relâche les genoux.',
  ], ['S’arrondir le dos.', 'Appuyer sur les genoux.']),
  mob('grenouille', 'Grenouille (à quatre pattes)', [
    'À quatre pattes, écarte les genoux le plus possible, pieds en arrière.',
    'Pose les avant-bras au sol et recule doucement le bassin.',
    'Respire lentement, sans forcer.',
  ], ['Forcer l’écart des genoux.', 'Creuser le bas du dos.']),
  mob('fente_laterale', 'Fente latérale lente (cosaque)', [
    'Pieds très écartés, pointes légèrement ouvertes, mains devant la poitrine.',
    'Plie une jambe en transférant le poids de ce côté, l’autre jambe reste tendue.',
    'Talon au sol, dos droit. Reviens lentement et change de côté.',
  ], ['Décoller le talon de la jambe pliée.', 'Arrondir le dos.']),
  mob('transitions_90_90', 'Transitions 90/90', [
    'Assis, genoux pliés, jambes en 90/90 d’un côté.',
    'Fais pivoter les deux genoux de l’autre côté, sans les mains si possible.',
    'Passe lentement d’un côté à l’autre, dos droit.',
  ], ['Aller trop vite.', 'Se pencher en arrière.']),
  mob('enroule_debout', 'Enroulé debout', [
    'Debout, pieds largeur de bassin, genoux souples.',
    'Descends vertèbre par vertèbre, menton vers la poitrine, bras qui pendent.',
    'Reste relâché en bas, puis remonte lentement.',
  ], ['Descendre d’un bloc.', 'Bloquer les genoux.']),
]

export const EXERCISES: Record<string, Exercise> = Object.fromEntries([...list, ...MOBILITY].map((e) => [e.id, e]))
