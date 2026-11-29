// Dates lisibles en français (sans dépendre de la langue du navigateur).
import { weekdayOf } from '../domain/dates'
import type { ISODate } from '../domain/types'

export const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
export const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

const parts = (d: ISODate) => ({ day: Number(d.slice(8, 10)), month: Number(d.slice(5, 7)) - 1 })

/** « samedi 29 novembre » */
export function longDate(d: ISODate): string {
  const { day, month } = parts(d)
  return `${DAY_NAMES[weekdayOf(d) - 1]} ${day} ${MONTHS[month]}`
}

/** « 2 nov. » */
export function shortDate(d: ISODate): string {
  const { day, month } = parts(d)
  return `${day} ${MONTHS_SHORT[month]}`
}

/** « 24 – 30 nov. » ou « 29 déc. – 4 janv. » */
export function rangeDate(a: ISODate, b: ISODate): string {
  const pa = parts(a)
  return pa.month === parts(b).month ? `${pa.day} – ${shortDate(b)}` : `${shortDate(a)} – ${shortDate(b)}`
}
