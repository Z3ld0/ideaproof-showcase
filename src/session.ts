import { convert } from './engine'
import {
  criteria,
  type Idea,
  type Conversion,
  type Lang,
  type Money,
  type Resources,
  type Weights,
  type Ratings,
} from './model'
import { languages } from './i18n'
import type { Experiment } from './experiments'
import { convertLab, type ChannelLab } from './channels'

export type Rule = 'go' | 'pivot' | 'stop'
export type Progress = {
  checks: boolean[]
  cap: bigint
  rules: Partial<Record<Rule, string>>
  experiments?: Experiment[]
  lab?: ChannelLab
}
export interface Session {
  resources: Resources
  ideas: Idea[]
  weights: Weights
  plans: Record<string, Progress>
  conversions: Conversion[]
  demo: boolean
}
export const newPlan = (): Progress => ({ checks: [], cap: 0n, rules: {} })
export function blank(currency: string, icon: number): Idea {
  return {
    id: crypto.randomUUID(),
    icon,
    name: '',
    audience: '',
    problem: '',
    offer: '',
    skills: '',
    hours: null,
    price: null,
    variable: null,
    fixed: null,
    quote: null,
    quoteCurrency: currency,
    ratings: Object.fromEntries(criteria.map((key) => [key, null])) as Ratings,
    evidence: { interviews: 0, alternatives: 0, quotes: 0, sales: 0 },
  }
}
export function empty(currency: string): Session {
  return {
    resources: { currency, hours: null, budget: null },
    ideas: [],
    plans: {},
    demo: false,
    conversions: [],
    weights: Object.fromEntries(criteria.map((key) => [key, 1])) as Weights,
  }
}

const samples = [
  [
    [
      'Coffee subscription',
      'Small offices',
      'The coffee runs out before anyone orders more.',
      'Deliver freshly roasted coffee every Monday.',
      'Sourcing and logistics',
    ],
    [
      'Suscripción de café',
      'Oficinas pequeñas',
      'El café se acaba antes de hacer el pedido.',
      'Entregar café recién tostado cada lunes.',
      'Compras y logística',
    ],
    [
      'Abonnement café',
      'Petits bureaux',
      'On manque de café avant de passer la prochaine commande.',
      'Livrer du café fraîchement torréfié chaque lundi.',
      'Approvisionnement et logistique',
    ],
  ],
  [
    [
      'Website design',
      'Local businesses',
      'Opening hours and menus are hard to find.',
      'Publish a one-page site.',
      'Design and coding',
    ],
    [
      'Diseño de sitios web',
      'Negocios locales',
      'Es difícil encontrar sus horarios y menús.',
      'Publicar un sitio de una página.',
      'Diseño y programación',
    ],
    [
      'Création de sites Web',
      'Commerces de quartier',
      'Les horaires et les menus sont difficiles à trouver.',
      'Créer un site d’une page.',
      'Conception et programmation',
    ],
  ],
  [
    [
      'Product photography',
      'Online shops',
      'Photos do not show the textures.',
      'Offer a short studio session.',
      'Lighting and editing',
    ],
    [
      'Fotografía de producto',
      'Tiendas en línea',
      'Las fotos no muestran las texturas.',
      'Ofrecer una sesión breve en estudio.',
      'Iluminación y edición',
    ],
    [
      'Photos de produits',
      'Boutiques en ligne',
      'Les textures ressortent mal sur les photos.',
      'Offrir une courte séance en studio.',
      'Éclairage et retouche',
    ],
  ],
]
const fields = ['name', 'audience', 'problem', 'offer', 'skills'] as const
export function localizeDemo(session: Session, from: Lang, to: Lang): Session {
  if (!session.demo) return session
  return {
    ...session,
    ideas: session.ideas.map((idea) => {
      const sample = samples.find((_, i) => idea.id === 'sample-' + i)
      if (!sample) return idea
      const result = { ...idea }
      fields.forEach((key, i) => {
        if (result[key] === sample[languages.indexOf(from)][i])
          result[key] = sample[languages.indexOf(to)][i]
      })
      return result
    }),
  }
}
export function demo(lang: Lang): Session {
  const s = empty('CAD')
  s.demo = true
  s.resources = { budget: 150000n, hours: 12, currency: 'CAD' }
  s.plans['sample-0'] = { ...newPlan(), checks: [true, true] }
  s.ideas = samples.map((sample, icon) => {
    const [name, audience, problem, offer, skills] =
      sample[languages.indexOf(lang)]
    const [hours, price, variable, fixed, interviews, alternatives, quotes] = [
      [8, 50000n, 20000n, 100000n, 6, 3, 1],
      [10, 80000n, 12000n, 30000n, 4, 2, 0],
      [6, 24000n, 9000n, 72000n, 2, 0, 0],
    ][icon]
    const scores = [
      [5, 4, 4, 3, 5, 5, 4, 4],
      [4, 4, 4, 2, 5, 4, 4, 4],
      [3, 3, 4, 3, 3, 4, 3, 3],
    ][icon]
    return {
      ...blank('CAD', icon),
      id: 'sample-' + icon,
      name,
      audience,
      problem,
      offer,
      skills,
      hours: Number(hours),
      price: BigInt(price),
      variable: BigInt(variable),
      fixed: BigInt(fixed),
      quote: icon === 0 ? 20000n : null,
      evidence: {
        interviews: Number(interviews),
        alternatives: Number(alternatives),
        quotes: Number(quotes),
        sales: 0,
      },
      ratings: Object.fromEntries(
        criteria.map((key, i) => [key, scores[i]]),
      ) as Ratings,
    }
  })
  return s
}

export function convertSession(s: Session, fx: Conversion): Session {
  if (fx.from !== s.resources.currency) throw new RangeError('ISO 4217')
  const amount = (v: Money) => (v === null ? null : convert(v, fx))
  return {
    ...s,
    conversions: [...s.conversions, fx],
    resources: {
      ...s.resources,
      currency: fx.to,
      budget: amount(s.resources.budget),
    },
    ideas: s.ideas.map((i) => ({
      ...i,
      price: amount(i.price),
      variable: amount(i.variable),
      fixed: amount(i.fixed),
      quoteCurrency: i.quote === null ? fx.to : i.quoteCurrency,
    })),
    plans: Object.fromEntries(
      Object.entries(s.plans).map(([id, p]) => [
        id,
        {
          ...p,
          cap: convert(p.cap, fx),
          ...(p.lab ? { lab: convertLab(p.lab, fx) } : {}),
        },
      ]),
    ),
  }
}
