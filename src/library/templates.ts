// Modèles de séance (données seulement, aucune logique).
// Codes : Recherche-entrainement-boxe §7.3. Rounds de boxe au format du combat : 3 min, 1 min de repos.
import type { DayClass } from '../domain/types'

export interface Step {
  exerciseId: string
  rounds: number
  workSec: number
  restSec: number
  cue?: string
}

export interface SessionTemplate {
  code: string
  title: string
  quality: 'technique' | 'cardio_dur' | 'cardio_facile' | 'force' | 'mobilite' | 'mental' | 'recup'
  dayClass: DayClass
  rpeTarget: number
  durationMin: number
  steps: Step[]
  short?: string
}

const GARDE_COLLEE = '30 dernières secondes : garde collée.'

const list: SessionTemplate[] = [
  // ── T1 : shadow à thème, garde ─────────────────────────────────
  {
    code: 'T1_garde',
    title: 'Shadow à thème : la garde',
    quality: 'technique',
    dayClass: 'facile',
    rpeTarget: 4,
    durationMin: 42,
    short: 'T1_garde_court',
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 3, workSec: 180, restSec: 60, cue: 'Round 1 calme, puis accélère 10 s toutes les 30 s.' },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'shadow_retour_joue', rounds: 2, workSec: 180, restSec: 60, cue: GARDE_COLLEE },
      { exerciseId: 'shadow_miroir_tete_genou', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'shadow_jab_premier', rounds: 1, workSec: 180, restSec: 60, cue: GARDE_COLLEE },
      { exerciseId: 'garde_collee_30s', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'T1_garde_court',
    title: 'Shadow à thème : la garde (court)',
    quality: 'technique',
    dayClass: 'facile',
    rpeTarget: 4,
    durationMin: 24,
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'shadow_retour_joue', rounds: 1, workSec: 180, restSec: 60, cue: GARDE_COLLEE },
      { exerciseId: 'shadow_miroir_tete_genou', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'garde_collee_30s', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── T2 : sac par zones de distance ─────────────────────────────
  {
    code: 'T2_distance',
    title: 'Sac par zones de distance',
    quality: 'technique',
    dayClass: 'moyen',
    rpeTarget: 6,
    durationMin: 54,
    short: 'T2_distance_court',
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 3, workSec: 180, restSec: 60, cue: 'Round 1 calme, puis accélère 10 s toutes les 30 s.' },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'jab_de_loin', rounds: 1, workSec: 180, restSec: 60, cue: 'En shadow : trouve ta distance de jab.' },
      { exerciseId: 'entree_feinte_sortie', rounds: 2, workSec: 180, restSec: 60, cue: GARDE_COLLEE },
      { exerciseId: 'sac_zones_distance', rounds: 4, workSec: 180, restSec: 60, cue: 'Longue, intermédiaire, courte, puis libre avec changements d’angle.' },
      { exerciseId: 'sac_finir_defense', rounds: 1, workSec: 180, restSec: 60, cue: GARDE_COLLEE },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'T2_distance_court',
    title: 'Sac par zones de distance (court)',
    quality: 'technique',
    dayClass: 'moyen',
    rpeTarget: 6,
    durationMin: 35,
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'jab_de_loin', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'entree_feinte_sortie', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'sac_zones_distance', rounds: 3, workSec: 180, restSec: 60, cue: 'Longue, intermédiaire, courte.' },
      { exerciseId: 'sac_finir_defense', rounds: 1, workSec: 180, restSec: 60, cue: GARDE_COLLEE },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── T3 : jeu de jambes ─────────────────────────────────────────
  {
    code: 'T3_jambes',
    title: 'Jeu de jambes',
    quality: 'technique',
    dayClass: 'facile',
    rpeTarget: 4,
    durationMin: 43,
    short: 'T3_jambes_court',
    steps: [
      { exerciseId: 'echauffement_general', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'carre_boxe', rounds: 3, workSec: 180, restSec: 60 },
      { exerciseId: 'echelle_rythme', rounds: 3, workSec: 120, restSec: 60 },
      { exerciseId: 'shadow_angles', rounds: 2, workSec: 180, restSec: 60, cue: GARDE_COLLEE },
      { exerciseId: 'entree_feinte_sortie', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'T3_jambes_court',
    title: 'Jeu de jambes (court)',
    quality: 'technique',
    dayClass: 'facile',
    rpeTarget: 4,
    durationMin: 26,
    steps: [
      { exerciseId: 'echauffement_general', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'carre_boxe', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'echelle_rythme', rounds: 2, workSec: 120, restSec: 60 },
      { exerciseId: 'shadow_angles', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── T4 : pattes d'ours avec partenaire ─────────────────────────
  {
    code: 'T4_pattes_partenaire',
    title: 'Pattes d’ours avec un partenaire',
    quality: 'technique',
    dayClass: 'moyen',
    rpeTarget: 6,
    durationMin: 60,
    short: 'T4_pattes_partenaire_court',
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'pattes_ours_combinaisons', rounds: 3, workSec: 180, restSec: 60 },
      { exerciseId: 'pattes_ours_attaque_premier', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'un_pour_un', rounds: 2, workSec: 180, restSec: 60, cue: 'Un round chacun dans chaque rôle.' },
      { exerciseId: 'frite_piscine', rounds: 2, workSec: 120, restSec: 60, cue: 'Un round chacun dans chaque rôle.' },
      { exerciseId: 'yeux_ouverts_suisse', rounds: 6, workSec: 60, restSec: 15, cue: 'Change de rôle à chaque minute.' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'T4_pattes_partenaire_court',
    title: 'Pattes d’ours avec un partenaire (court)',
    quality: 'technique',
    dayClass: 'moyen',
    rpeTarget: 6,
    durationMin: 35,
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'pattes_ours_combinaisons', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'pattes_ours_attaque_premier', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'un_pour_un', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'frite_piscine', rounds: 1, workSec: 120, restSec: 60 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── C1 : aérobie facile ────────────────────────────────────────
  {
    code: 'C1_footing',
    title: 'Footing facile',
    quality: 'cardio_facile',
    dayClass: 'facile',
    rpeTarget: 3,
    durationMin: 40,
    short: 'C1_footing_court',
    steps: [
      { exerciseId: 'echauffement_general', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'footing_facile', rounds: 1, workSec: 1800, restSec: 0 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'C1_footing_court',
    title: 'Footing facile (court)',
    quality: 'cardio_facile',
    dayClass: 'facile',
    rpeTarget: 3,
    durationMin: 26,
    steps: [
      { exerciseId: 'echauffement_general', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'footing_facile', rounds: 1, workSec: 1080, restSec: 0 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── C2 : intervalles longs ─────────────────────────────────────
  {
    code: 'C2_4x4',
    title: 'Intervalles 4 × 4 min',
    quality: 'cardio_dur',
    dayClass: 'sommet',
    rpeTarget: 9,
    durationMin: 48,
    short: 'C2_4x4_court',
    steps: [
      { exerciseId: 'echauffement_general', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'footing_facile', rounds: 1, workSec: 600, restSec: 0, cue: '10 min très facile pour monter en température.' },
      { exerciseId: 'intervalles_4x4', rounds: 4, workSec: 240, restSec: 180, cue: 'Récup : trottine lentement, ne marche pas.' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'C2_4x4_court',
    title: 'Intervalles 3 × 4 min (court)',
    quality: 'cardio_dur',
    dayClass: 'sommet',
    rpeTarget: 9,
    durationMin: 32,
    steps: [
      { exerciseId: 'echauffement_general', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'footing_facile', rounds: 1, workSec: 180, restSec: 0 },
      { exerciseId: 'intervalles_4x4', rounds: 3, workSec: 240, restSec: 180, cue: 'Récup : trottine lentement, ne marche pas.' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── C4 : sprints de frappe au sac ──────────────────────────────
  {
    code: 'C4_sprints_sac',
    title: 'Sprints de frappe au sac',
    quality: 'cardio_dur',
    dayClass: 'sommet',
    rpeTarget: 9,
    durationMin: 34,
    short: 'C4_sprints_sac_court',
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'shadow_retour_joue', rounds: 1, workSec: 180, restSec: 60, cue: 'Monte en vitesse petit à petit.' },
      { exerciseId: 'sprint_sac_3s', rounds: 3, workSec: 182, restSec: 60, cue: '14 × (3 s à fond / 10 s de repos).' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'C4_sprints_sac_court',
    title: 'Sprints de frappe au sac (court)',
    quality: 'cardio_dur',
    dayClass: 'sommet',
    rpeTarget: 9,
    durationMin: 22,
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 1, workSec: 180, restSec: 60 },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 180, restSec: 0 },
      { exerciseId: 'shadow_retour_joue', rounds: 1, workSec: 180, restSec: 60, cue: 'Monte en vitesse petit à petit.' },
      { exerciseId: 'sprint_sac_3s', rounds: 2, workSec: 182, restSec: 60, cue: '14 × (3 s à fond / 10 s de repos).' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── C6 : rythme de combat ──────────────────────────────────────
  {
    code: 'C6_rythme_combat',
    title: 'Rythme de combat 3 × 3 min',
    quality: 'cardio_dur',
    dayClass: 'sommet',
    rpeTarget: 8,
    durationMin: 42,
    short: 'C6_rythme_combat_court',
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 3, workSec: 180, restSec: 60, cue: 'Round 1 calme, puis accélère 10 s toutes les 30 s.' },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'shadow_retour_joue', rounds: 2, workSec: 180, restSec: 60, cue: 'Monte en vitesse petit à petit.' },
      { exerciseId: 'rounds_rythme_combat', rounds: 3, workSec: 180, restSec: 60, cue: 'Protège-dents. Note ta FC en fin de round et en fin de repos.' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'C6_rythme_combat_court',
    title: 'Rythme de combat (court)',
    quality: 'cardio_dur',
    dayClass: 'sommet',
    rpeTarget: 8,
    durationMin: 26,
    steps: [
      { exerciseId: 'echauffement_corde', rounds: 2, workSec: 180, restSec: 60 },
      { exerciseId: 'echauffement_epaules', rounds: 1, workSec: 180, restSec: 0 },
      { exerciseId: 'shadow_retour_joue', rounds: 1, workSec: 180, restSec: 60, cue: 'Monte en vitesse petit à petit.' },
      { exerciseId: 'rounds_rythme_combat', rounds: 2, workSec: 180, restSec: 60, cue: 'Protège-dents. Note ta FC en fin de round et en fin de repos.' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── F1 : force, fondations ─────────────────────────────────────
  // workSec ≈ durée d'une série, restSec = repos entre séries.
  {
    code: 'F1_fondations',
    title: 'Force : fondations',
    quality: 'force',
    dayClass: 'moyen',
    rpeTarget: 6,
    durationMin: 45,
    short: 'F1_fondations_court',
    steps: [
      { exerciseId: 'echauffement_force', rounds: 1, workSec: 480, restSec: 0 },
      { exerciseId: 'goblet_squat', rounds: 3, workSec: 45, restSec: 90, cue: '10-12 répétitions.' },
      { exerciseId: 'pompes', rounds: 3, workSec: 40, restSec: 90, cue: '10-12 répétitions.' },
      { exerciseId: 'souleve_terre_roumain', rounds: 3, workSec: 45, restSec: 90, cue: '10-12 répétitions, charge légère.' },
      { exerciseId: 'rowing_elastique', rounds: 3, workSec: 40, restSec: 60, cue: '12-15 répétitions.' },
      { exerciseId: 'fentes_arriere', rounds: 2, workSec: 50, restSec: 60, cue: '8 par jambe.' },
      { exerciseId: 'gainage_planche', rounds: 3, workSec: 30, restSec: 30 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'F1_fondations_court',
    title: 'Force : fondations (court)',
    quality: 'force',
    dayClass: 'moyen',
    rpeTarget: 6,
    durationMin: 27,
    steps: [
      { exerciseId: 'echauffement_force', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'goblet_squat', rounds: 2, workSec: 45, restSec: 90, cue: '10-12 répétitions.' },
      { exerciseId: 'pompes', rounds: 2, workSec: 40, restSec: 90, cue: '10-12 répétitions.' },
      { exerciseId: 'souleve_terre_roumain', rounds: 2, workSec: 45, restSec: 90, cue: '10-12 répétitions, charge légère.' },
      { exerciseId: 'rowing_elastique', rounds: 2, workSec: 40, restSec: 60, cue: '12-15 répétitions.' },
      { exerciseId: 'gainage_planche', rounds: 2, workSec: 30, restSec: 30 },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── F2 : force ─────────────────────────────────────────────────
  {
    code: 'F2_force',
    title: 'Force : charges lourdes',
    quality: 'force',
    dayClass: 'dur',
    rpeTarget: 7,
    durationMin: 45,
    short: 'F2_force_court',
    steps: [
      { exerciseId: 'echauffement_force', rounds: 1, workSec: 480, restSec: 0 },
      { exerciseId: 'squat_barre', rounds: 4, workSec: 30, restSec: 120, cue: '5-8 répétitions.' },
      { exerciseId: 'souleve_trap_bar', rounds: 3, workSec: 30, restSec: 120, cue: '5-8 répétitions.' },
      { exerciseId: 'developpe_sol', rounds: 3, workSec: 30, restSec: 90, cue: '5-8 répétitions, pousse vite.' },
      { exerciseId: 'rowing_haltere', rounds: 3, workSec: 35, restSec: 75, cue: '8 par bras.' },
      { exerciseId: 'pallof_elastique', rounds: 2, workSec: 30, restSec: 45, cue: '10 par côté.' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'F2_force_court',
    title: 'Force : charges lourdes (court)',
    quality: 'force',
    dayClass: 'dur',
    rpeTarget: 7,
    durationMin: 28,
    steps: [
      { exerciseId: 'echauffement_force', rounds: 1, workSec: 300, restSec: 0 },
      { exerciseId: 'squat_barre', rounds: 3, workSec: 30, restSec: 120, cue: '5-8 répétitions.' },
      { exerciseId: 'souleve_trap_bar', rounds: 2, workSec: 30, restSec: 120, cue: '5-8 répétitions.' },
      { exerciseId: 'developpe_sol', rounds: 2, workSec: 30, restSec: 90, cue: '5-8 répétitions, pousse vite.' },
      { exerciseId: 'rowing_haltere', rounds: 2, workSec: 35, restSec: 75, cue: '8 par bras.' },
      { exerciseId: 'retour_calme', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── P1 : mobilité d'épaule (prévention, rien au-dessus de la tête) ──
  {
    code: 'P1_mobilite_epaule',
    title: 'Mobilité d’épaule et prévention',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 18,
    short: 'P1_mobilite_epaule_court',
    steps: [
      { exerciseId: 'echauffement_doux', rounds: 1, workSec: 120, restSec: 0 },
      { exerciseId: 'pompes_scapulaires', rounds: 2, workSec: 30, restSec: 15 },
      { exerciseId: 'rotation_externe_elastique', rounds: 3, workSec: 30, restSec: 15 },
      { exerciseId: 'ecarte_elastique', rounds: 3, workSec: 30, restSec: 15 },
      { exerciseId: 'etirement_petit_pectoral', rounds: 2, workSec: 45, restSec: 15, cue: 'Un côté par série.' },
      { exerciseId: 'livre_ouvert', rounds: 2, workSec: 45, restSec: 15, cue: 'Un côté par série.' },
      { exerciseId: 'cou_isometrique', rounds: 4, workSec: 30, restSec: 15, cue: 'Une direction par série : 3 × 10 s.' },
      { exerciseId: 'poignets_mobilite', rounds: 1, workSec: 90, restSec: 0 },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 120, restSec: 0 },
    ],
  },
  {
    code: 'P1_mobilite_epaule_court',
    title: 'Mobilité d’épaule (court)',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 10,
    steps: [
      { exerciseId: 'echauffement_doux', rounds: 1, workSec: 60, restSec: 0 },
      { exerciseId: 'rotation_externe_elastique', rounds: 2, workSec: 30, restSec: 15 },
      { exerciseId: 'ecarte_elastique', rounds: 2, workSec: 30, restSec: 15 },
      { exerciseId: 'etirement_petit_pectoral', rounds: 1, workSec: 60, restSec: 0, cue: '30 s par côté.' },
      { exerciseId: 'livre_ouvert', rounds: 1, workSec: 60, restSec: 0, cue: '30 s par côté.' },
      { exerciseId: 'cou_isometrique', rounds: 4, workSec: 30, restSec: 10, cue: 'Une direction par série : 3 × 10 s.' },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 60, restSec: 0 },
    ],
  },

  // ── M1 : mental ────────────────────────────────────────────────
  {
    code: 'M1_routine_mentale',
    title: 'Mental : oser attaquer',
    quality: 'mental',
    dayClass: 'facile',
    rpeTarget: 1,
    durationMin: 22,
    short: 'M1_routine_mentale_court',
    steps: [
      { exerciseId: 'echauffement_doux', rounds: 1, workSec: 120, restSec: 0 },
      { exerciseId: 'imagerie_combat', rounds: 1, workSec: 600, restSec: 0 },
      { exerciseId: 'mots_cles_attaque', rounds: 1, workSec: 180, restSec: 0 },
      { exerciseId: 'routine_entree', rounds: 1, workSec: 120, restSec: 0, cue: 'Répète-la comme avant un vrai combat.' },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },
  {
    code: 'M1_routine_mentale_court',
    title: 'Mental : oser attaquer (court)',
    quality: 'mental',
    dayClass: 'facile',
    rpeTarget: 1,
    durationMin: 12,
    steps: [
      { exerciseId: 'echauffement_doux', rounds: 1, workSec: 60, restSec: 0 },
      { exerciseId: 'imagerie_combat', rounds: 1, workSec: 360, restSec: 0 },
      { exerciseId: 'routine_entree', rounds: 1, workSec: 120, restSec: 0 },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 180, restSec: 0 },
    ],
  },

  // ── R1 : récupération ──────────────────────────────────────────
  {
    code: 'R1_recup',
    title: 'Récupération active',
    quality: 'recup',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 38,
    steps: [
      { exerciseId: 'echauffement_doux', rounds: 1, workSec: 180, restSec: 0 },
      { exerciseId: 'marche_active', rounds: 1, workSec: 1200, restSec: 0 },
      { exerciseId: 'mobilite_hanches_chevilles', rounds: 1, workSec: 420, restSec: 0 },
      { exerciseId: 'livre_ouvert', rounds: 2, workSec: 60, restSec: 15 },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 300, restSec: 0 },
    ],
  },

  // ── Mobilité du matin : cycle de 7 routines (~10 min), jamais d'effort, bras sous les épaules ──
  {
    code: 'MOB1',
    title: 'Mobilité du matin · Jour 1 · Hanches et bas du dos',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 9,
    steps: [
      { exerciseId: 'chat_vache', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'fente_basse', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'hanches_90_90', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'pont_fessier', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'figure_4', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'posture_enfant', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 60, restSec: 30 },
    ],
  },
  {
    code: 'MOB2',
    title: 'Mobilité du matin · Jour 2 · Haut du dos et épaules (doux)',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 9,
    steps: [
      { exerciseId: 'livre_ouvert', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'chat_vache', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'extension_haut_dos_coussin', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'cercles_epaules', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'pompes_scapulaires_mur', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'etirement_pectoraux_mur', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'rentrer_menton', rounds: 1, workSec: 45, restSec: 30 },
    ],
  },
  {
    code: 'MOB3',
    title: 'Mobilité du matin · Jour 3 · Chevilles, mollets et jambes',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 9,
    steps: [
      { exerciseId: 'cercles_chevilles', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'genou_au_mur', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'etirement_mollet_mur', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'ischios_marche', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'squat_profond_tenu', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'montees_pointes', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'sautillements_legers', rounds: 1, workSec: 60, restSec: 30 },
    ],
  },
  {
    code: 'MOB4',
    title: 'Mobilité du matin · Jour 4 · Cou, poignets et mains',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 9,
    steps: [
      { exerciseId: 'rotations_cou', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'etirement_lateral_cou', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'flexion_extension_poignets', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'etirement_avant_bras_mur', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'ouvrir_fermer_mains', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'cercles_poignets', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 60, restSec: 30 },
    ],
  },
  {
    code: 'MOB5',
    title: 'Mobilité du matin · Jour 5 · Rotation et tronc',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 9,
    steps: [
      { exerciseId: 'rotations_garde', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'fente_rotation_buste', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'inclinaison_laterale', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'scorpion_sol', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'chat_vache', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'bird_dog', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 60, restSec: 30 },
    ],
  },
  {
    code: 'MOB6',
    title: 'Mobilité du matin · Jour 6 · Hanches et adducteurs',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 9,
    steps: [
      { exerciseId: 'papillon', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'grenouille', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'fente_laterale', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'fente_basse', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'transitions_90_90', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'pont_fessier', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'posture_enfant', rounds: 1, workSec: 45, restSec: 30 },
    ],
  },
  {
    code: 'MOB7',
    title: 'Mobilité du matin · Jour 7 · Corps entier, récupération',
    quality: 'mobilite',
    dayClass: 'facile',
    rpeTarget: 2,
    durationMin: 10,
    steps: [
      { exerciseId: 'enroule_debout', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'squat_profond_tenu', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'livre_ouvert', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'fente_basse', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'figure_4', rounds: 2, workSec: 30, restSec: 5, cue: 'Change de côté' },
      { exerciseId: 'chat_vache', rounds: 1, workSec: 45, restSec: 30 },
      { exerciseId: 'respiration_4_6', rounds: 1, workSec: 120, restSec: 30 },
    ],
  },
]

export const TEMPLATES: Record<string, SessionTemplate> = Object.fromEntries(list.map((t) => [t.code, t]))
