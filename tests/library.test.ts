import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../src/library/exercises'
import { TEMPLATES } from '../src/library/templates'

const templates = Object.values(TEMPLATES)
const exercises = Object.values(EXERCISES)

const WARMUPS = ['echauffement_corde', 'echauffement_general', 'echauffement_force', 'echauffement_doux']
const COOLDOWNS = ['retour_calme', 'respiration_4_6']

// Exercices à deux où le partenaire ne te frappe jamais (il tient les pattes, il bouge).
const NON_CONTACT_PARTNER = ['pattes_ours_attaque_premier']

const MANDATORY = [
  'shadow_retour_joue',
  'shadow_miroir_tete_genou',
  'sac_finir_defense',
  'garde_collee_30s',
  'frite_piscine',
  'un_pour_un',
  'entree_feinte_sortie',
  'sac_zones_distance',
  'jab_de_loin',
  'respiration_4_6',
  'imagerie_combat',
  'mots_cles_attaque',
]

const REQUIRED_TEMPLATES = [
  'T1_garde',
  'T2_distance',
  'T3_jambes',
  'T4_pattes_partenaire',
  'C1_footing',
  'C2_4x4',
  'C4_sprints_sac',
  'C6_rythme_combat',
  'F1_fondations',
  'F2_force',
  'P1_mobilite_epaule',
  'M1_routine_mentale',
  'R1_recup',
]

const stepsSec = (code: string) =>
  TEMPLATES[code].steps.reduce((s, st) => s + st.rounds * (st.workSec + st.restSec), 0)

describe('bibliothèque d’exercices', () => {
  it('contient tous les exercices obligatoires', () => {
    for (const id of MANDATORY) expect(EXERCISES[id], id).toBeDefined()
  })

  it('la clé correspond à l’id', () => {
    for (const [key, ex] of Object.entries(EXERCISES)) expect(ex.id).toBe(key)
  })

  it('chaque exercice est expliqué : ≥ 2 étapes, ≥ 1 erreur, intensité décrite', () => {
    for (const ex of exercises) {
      expect(ex.howTo.length, ex.id).toBeGreaterThanOrEqual(2)
      expect(ex.howTo.length, ex.id).toBeLessThanOrEqual(5)
      expect(ex.mistakes.length, ex.id).toBeGreaterThanOrEqual(1)
      expect(ex.mistakes.length, ex.id).toBeLessThanOrEqual(3)
      expect(ex.intensity.cue.trim(), ex.id).not.toBe('')
      expect(ex.intensity.rpe, ex.id).toBeGreaterThanOrEqual(0)
      expect(ex.intensity.rpe, ex.id).toBeLessThanOrEqual(10)
      expect(ex.equipment.length, ex.id).toBeGreaterThan(0)
      expect(ex.tags.length, ex.id).toBeGreaterThan(0)
    }
  })

  it('un exercice avec partenaire est marqué opposition, sauf s’il ne te frappe jamais', () => {
    for (const ex of exercises.filter((e) => e.equipment.includes('partenaire'))) {
      if (NON_CONTACT_PARTNER.includes(ex.id)) expect(ex.opposition, ex.id).toBeFalsy()
      else expect(ex.opposition, ex.id).toBe(true)
    }
  })

  it('les consignes d’intensité durcissent avec l’effort', () => {
    // Plus l'effort monte, moins tu peux parler / moins il te reste de répétitions.
    const talk = (cue: string): number | null => {
      if (/impossible de parler/.test(cue)) return 0
      const m = cue.match(/(\d+)(?: ou (\d+))? mots/)
      if (m) return Number(m[2] ?? m[1])
      if (/phrases courtes/.test(cue)) return 10
      if (/en phrases/.test(cue)) return 20
      return null
    }
    const reserve = (cue: string): number | null => {
      const m = cue.match(/(\d+)-(\d+) répétitions en réserve/)
      return m ? Number(m[2]) : null
    }
    for (const scale of [talk, reserve]) {
      const rated = exercises
        .map((e) => ({ id: e.id, rpe: e.intensity.rpe, level: scale(e.intensity.cue) }))
        .filter((r) => r.level !== null)
      for (const a of rated) {
        for (const b of rated) {
          if (a.rpe > b.rpe) expect(a.level!, `${a.id} (rpe ${a.rpe}) vs ${b.id} (rpe ${b.rpe})`).toBeLessThan(b.level!)
        }
      }
    }
  })

  it('un exercice d’opposition demande un partenaire', () => {
    for (const ex of exercises.filter((e) => e.opposition)) {
      expect(ex.equipment, ex.id).toContain('partenaire')
    }
  })
})

describe('modèles de séance', () => {
  it('contient tous les modèles obligatoires et une version courte pour chacun sauf la récup', () => {
    for (const code of REQUIRED_TEMPLATES) {
      expect(TEMPLATES[code], code).toBeDefined()
      if (TEMPLATES[code].quality !== 'recup') expect(TEMPLATES[code].short, code).toBe(`${code}_court`)
    }
  })

  it('la clé correspond au code', () => {
    for (const [key, t] of Object.entries(TEMPLATES)) expect(t.code).toBe(key)
  })

  it('chaque étape renvoie à un exercice existant', () => {
    for (const t of templates) {
      for (const s of t.steps) expect(EXERCISES[s.exerciseId], `${t.code} → ${s.exerciseId}`).toBeDefined()
    }
  })

  it('commence par un échauffement et finit par un retour au calme', () => {
    // La mobilité du matin (MOB…) est elle-même l'échauffement : exemptée.
    for (const t of templates.filter((t) => !t.code.startsWith('MOB'))) {
      expect(WARMUPS, t.code).toContain(t.steps[0].exerciseId)
      expect(COOLDOWNS, t.code).toContain(t.steps[t.steps.length - 1].exerciseId)
    }
  })

  it('le cardio dur est classé dur ou sommet', () => {
    for (const t of templates.filter((t) => t.quality === 'cardio_dur')) {
      expect(['dur', 'sommet'], t.code).toContain(t.dayClass)
    }
  })

  it('la classe du jour suit l’effort cible', () => {
    for (const t of templates) {
      const expected = t.rpeTarget >= 8 ? 'sommet' : t.rpeTarget >= 7 ? 'dur' : t.rpeTarget >= 5 ? 'moyen' : 'facile'
      expect(t.dayClass, t.code).toBe(expected)
    }
  })

  it('chaque version courte existe et dure moins longtemps', () => {
    for (const t of templates.filter((t) => t.short)) {
      const s = TEMPLATES[t.short!]
      expect(s, t.code).toBeDefined()
      expect(s.durationMin, t.code).toBeLessThan(t.durationMin)
      expect(s.quality, t.code).toBe(t.quality)
    }
  })

  it('la durée annoncée colle aux étapes (± 15 %)', () => {
    for (const t of templates) {
      const min = stepsSec(t.code) / 60
      expect(Math.abs(min - t.durationMin) / t.durationMin, t.code).toBeLessThanOrEqual(0.15)
    }
  })


  it('la mobilité d’épaule ne charge jamais au-dessus de la tête ni ne frappe fort', () => {
    for (const code of ['P1_mobilite_epaule', 'P1_mobilite_epaule_court']) {
      for (const s of TEMPLATES[code].steps) {
        expect(EXERCISES[s.exerciseId].overhead, s.exerciseId).toBeFalsy()
        expect(EXERCISES[s.exerciseId].heavyPunch, s.exerciseId).toBeFalsy()
      }
    }
  })

  it('les rounds de boxe au format combat durent 3 min avec 1 min de repos', () => {
    for (const code of ['C6_rythme_combat', 'T2_distance']) {
      const boxing = TEMPLATES[code].steps.filter((s) => EXERCISES[s.exerciseId].tags.includes('technique') || s.exerciseId === 'rounds_rythme_combat')
      for (const s of boxing) {
        expect(s.workSec, `${code} → ${s.exerciseId}`).toBe(180)
        expect(s.restSec, `${code} → ${s.exerciseId}`).toBe(60)
      }
    }
  })
})

describe('mobilité du matin', () => {
  const mobs = templates.filter((t) => t.code.startsWith('MOB'))

  it('7 routines MOB1…MOB7, faciles, effort 2, bras sous les épaules', () => {
    expect(mobs.map((t) => t.code)).toEqual(['MOB1', 'MOB2', 'MOB3', 'MOB4', 'MOB5', 'MOB6', 'MOB7'])
    for (const t of mobs) {
      expect(t.quality).toBe('mobilite')
      expect(t.dayClass).toBe('facile')
      expect(t.rpeTarget).toBe(2)
      expect(t.title).toMatch(/^Mobilité du matin · Jour \d · /)
      expect(t.steps.length).toBe(7)
      for (const s of t.steps) {
        const e = EXERCISES[s.exerciseId]
        expect(e.overhead, s.exerciseId).toBeFalsy()
        expect(e.heavyPunch, s.exerciseId).toBeFalsy()
        expect(e.opposition, s.exerciseId).toBeFalsy()
        expect([...e.howTo, ...e.mistakes].join(' ').toLowerCase(), s.exerciseId).not.toMatch(/au-dessus de la t[êe]te|bras tendus en l.air/)
      }
    }
  })

  it('un côté = 2 rounds de 30 s avec « Change de côté »', () => {
    for (const s of mobs.flatMap((t) => t.steps).filter((s) => s.rounds === 2)) {
      expect(s.workSec).toBe(30)
      expect(s.restSec).toBe(5)
      expect(s.cue).toBe('Change de côté')
    }
  })
})
