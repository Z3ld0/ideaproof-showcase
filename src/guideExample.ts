import { digits } from './currencies'
import type { Idea, Lang, Ratings } from './model'
import { blank, empty, newPlan } from './session'
import type { Session } from './session'

const copy = {
  'en-CA': {
    name: 'Restaurant menu photos',
    audience: 'Independent restaurants with online menus',
    problem:
      'Guests hesitate when menu photos do not match the dishes they receive.',
    offer: 'I photograph your menu dishes and deliver ready-to-post photos.',
    skills: 'Food styling, natural-light photography, and image editing',
  },
  'es-MX': {
    name: 'Fotos para menús de restaurantes',
    audience: 'Restaurantes independientes con menú en línea',
    problem:
      'Las fotos del menú no muestran cómo llegan los platillos y la gente duda antes de pedir.',
    offer:
      'Fotografío los platillos de tu menú y te entrego fotos listas para publicar.',
    skills: 'Composición de alimentos, luz natural y edición de imagen',
  },
  'fr-CA': {
    name: 'Photos pour menus de restaurants',
    audience: 'Restaurants indépendants avec menu en ligne',
    problem:
      'Les photos du menu ne reflètent pas les plats servis, ce qui fait hésiter la clientèle.',
    offer:
      'Je photographie vos plats et vous livre des photos prêtes à publier.',
    skills: 'Mise en valeur des aliments, lumière naturelle et retouche',
  },
} satisfies Record<
  Lang,
  {
    name: string
    audience: string
    problem: string
    offer: string
    skills: string
  }
>

/** Build a fresh, localized guide scenario without loading or sharing user data. */
export function guideExample(
  lang: Lang,
  currency: string,
  demand: number | null,
  interviews: number,
): Session {
  if (
    demand !== null &&
    (!Number.isInteger(demand) || demand < 1 || demand > 5)
  ) {
    throw new RangeError('Demand rating must be null or an integer from 1 to 5')
  }
  if (!Number.isInteger(interviews) || interviews < 0)
    throw new RangeError('Interview count must be a non-negative integer')

  const scale = 10n ** BigInt(digits(currency))
  const session = empty(currency)
  const idea: Idea = {
    ...blank(currency, 2),
    id: 'guide',
    ...copy[lang],
    hours: 2,
    price: 500n * scale,
    variable: 200n * scale,
    fixed: 0n,
    quote: null,
    quoteCurrency: currency,
    ratings: {
      speed: 4,
      ease: 4,
      demand,
      competition: 4,
      margin: 4,
      skills: 4,
      scale: 3,
      risk: 4,
    } satisfies Ratings,
    evidence: { interviews, alternatives: 1, quotes: 0, sales: 0 },
  }

  session.demo = true
  session.resources = { currency, hours: 4, budget: 0n }
  session.ideas = [idea]
  session.plans = {
    guide: { ...newPlan(), checks: [interviews > 0, true], cap: 0n },
  }
  return session
}
