import snapshot from './iso4217.json'
import type { Lang } from './model'

const catalogue: Record<string, number> = snapshot.currencies
export const priority = ['CAD', 'USD', 'MXN', 'EUR']
export const codes = [
  ...priority,
  ...Object.keys(catalogue).filter((code) => !priority.includes(code)),
]
export const published = snapshot.published
export function digits(code: string): number {
  if (!Object.hasOwn(catalogue, code)) throw new RangeError('ISO 4217')
  return catalogue[code]
}

const recent: Record<string, Record<Lang, string>> = {
  ZWG: {
    'en-CA': 'Zimbabwean gold',
    'es-MX': 'oro de Zimbabue',
    'fr-CA': 'or du Zimbabwe',
  },
  VED: {
    'en-CA': 'Venezuelan bolívar (digital)',
    'es-MX': 'bolívar digital venezolano',
    'fr-CA': 'bolivar numérique vénézuélien',
  },
  XCG: {
    'en-CA': 'Caribbean guilder',
    'es-MX': 'florín caribeño',
    'fr-CA': 'florin des Caraïbes',
  },
  SLE: {
    'en-CA': 'Sierra Leonean leone',
    'es-MX': 'leona de Sierra Leona',
    'fr-CA': 'leone sierra-léonais',
  },
}
const names = new Map<Lang, Intl.DisplayNames>()
export function currencyName(code: string, lang: Lang) {
  if (!names.has(lang))
    names.set(lang, new Intl.DisplayNames(lang, { type: 'currency' }))
  return recent[code]?.[lang] ?? names.get(lang)!.of(code) ?? code
}
