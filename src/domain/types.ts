export type ISODate = string // YYYY-MM-DD, date locale
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7 // 1 = lundi
export type DayClass = 'repos' | 'facile' | 'moyen' | 'dur' | 'sommet'
export type Light = 'vert' | 'orange' | 'rouge' | 'inconnu'

export interface ClubSlot {
  weekday: Weekday
  start: string // HH:MM
  end: string // HH:MM
}

export interface Profile {
  birthYear: number
  startWeightKg: number
  targetWeightKg: number
  weightPlanStart: ISODate
  gainKgPerWeek: number
  fightFormat: { rounds: number; roundSec: number; restSec: number }
  clubSlots: ClubSlot[]
  soloEarliest: Record<Weekday, string | null>
  restDay: Weekday
  shoulderRestriction: boolean
  partnerAvailable: boolean
  /** Premier jour d'entraînement : rien n'est prévu ni supposé avant. */
  startDate?: ISODate
  /** Mobilité du matin : niveau atteint (1 à 3) et depuis quand. */
  mobLevel?: MobLevel
  mobLevelSince?: ISODate
}

export type MobVersion = 'express' | 'quotidienne' | 'approfondie'
export type MobLevel = 1 | 2 | 3

/** Détail d'une routine de mobilité du matin (rangé dans SessionLog.mob). */
export interface MobSession {
  version: MobVersion
  level: MobLevel
  /** Exercices cochés (ids) et nombre d'exercices prévus. */
  done: string[]
  total: number
  /** Après la routine : 1 = très raide, 5 = très libre. */
  ease?: 1 | 2 | 3 | 4 | 5
  /** Contrôle ressenti : 1 = je compense partout, 5 = chaque articulation bouge seule. */
  control?: 1 | 2 | 3 | 4 | 5
  /** Exercices difficiles (ids). */
  hard?: string[]
  note?: string
}

/** Bilan de mobilité : un résultat par test (g = gauche, d = droite, v = valeur unique). */
export interface MobResult {
  g?: number
  d?: number
  v?: number
}
export interface MobilityTest {
  id: string
  date: ISODate
  results: Record<string, MobResult>
  note?: string
}

export interface PainEntry {
  zone: 'main' | 'epaule' | 'autre'
  score: number
  /** Pour la zone « autre » : ce qui fait mal (genou, dos…). */
  note?: string
}

export interface MorningCheck {
  date: ISODate
  sleepH: number
  muscle: 1 | 2 | 3 | 4 | 5
  energy: 1 | 2 | 3 | 4 | 5
  mood: 1 | 2 | 3 | 4 | 5
  weightKg?: number
  sick: boolean
  headSymptoms: boolean
  busyDay: boolean
  pains: PainEntry[]
}

export interface Sparring {
  rounds: number
  intensity: 1 | 2 | 3 | 4
  headContact: boolean
  firstAttacks?: number
  guard?: 0 | 1 | 2
  distance?: 0 | 1 | 2
}

export interface SessionLog {
  id: string
  date: ISODate
  origin: 'club' | 'solo'
  templateCode?: string
  durationMin: number
  rpe: number
  plannedRpe?: number
  sparring?: Sparring
  pains: PainEntry[]
  estimated?: boolean
  overrideOfLight?: Light
  mob?: MobSession
}

export interface MedicalEvent {
  id: string
  date: ISODate
  type: 'points' | 'abandon' | 'ko' | 'rsc_tete' | 'perte_connaissance' | 'blessure'
  clearedByDoctor?: boolean
}

export type FitnessKind = '1km' | '3km' | '5km' | 'sac' | 'rounds'

/** Test physique. 1km/3km/5km : secondes. sac : coups sur 3 × 30 s. rounds : rounds de 3 min tenus. */
export interface FitnessTest {
  id: string
  date: ISODate
  kind: FitnessKind
  value: number
}

export interface Lock {
  kind:
    | 'aucune_opposition'
    | 'aucune_boxe'
    | 'pas_de_frappe_lourde'
    | 'pas_au_dessus_tete'
    | 'repos'
  until: ISODate | null
  reason: string
}
