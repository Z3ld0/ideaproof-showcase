export type Lang = 'en-CA' | 'es-MX' | 'fr-CA'
export const criteria = [
  'speed',
  'ease',
  'demand',
  'competition',
  'margin',
  'skills',
  'scale',
  'risk',
] as const
export type Criterion = (typeof criteria)[number]
export type Weights = Record<Criterion, number>
export type Ratings = Record<Criterion, number | null>
export const signals = [
  'interviews',
  'alternatives',
  'quotes',
  'sales',
] as const
export type Evidence = Record<(typeof signals)[number], number>
export type Money = bigint | null
export interface Idea {
  id: string
  name: string
  audience: string
  problem: string
  offer: string
  skills: string
  hours: number | null
  price: Money
  variable: Money
  fixed: Money
  quote: Money
  quoteCurrency: string
  ratings: Ratings
  evidence: Evidence
  icon: number
}
export interface Resources {
  currency: string
  hours: number | null
  budget: Money
}
export interface Row {
  idea: Idea
  score: number | null
  coverage: number
  rank: number | null
  tied: boolean
}
export type Reason =
  | 'empty'
  | 'weights'
  | 'ratings'
  | 'resources'
  | 'budget'
  | 'hours'
  | 'evidence'
  | 'unequal'
  | 'tie'
  | 'ready'
export interface Result {
  rows: Row[]
  winner: string | null
  reason: Reason
}
export interface Conversion {
  from: string
  to: string
  rate: string
  date: string
  source: string
}
