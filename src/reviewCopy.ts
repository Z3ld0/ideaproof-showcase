import type { Outcome } from './experiments'
import type { Lang } from './model'

type ReviewCopy = {
  title: string
  action: string
  signal: string
  outcome: string
  outcomes: Record<Outcome, string>
  outcomeRequired: string
  notes: string
  notesHint: string
  notesRequired: string
  observations: string
  observationsHint: string
  inconclusiveHint: string
  criteria: string
  criteriaHint: string
  noNewObservations: string
  preview: string
  confidenceHint: string
  before: string
  after: string
  score: string
  confidence: string
  tie: string
  decision: string
  recommendationTitle: string
  recommendation: (signal: string, outcome: Outcome, rule: string) => string
  invalidCounts: string
  invalidResult: string
  summary: string
}

const copy: Record<Lang, ReviewCopy> = {
  'en-CA': {
    title: 'Review experiment',
    action: 'Experiment',
    signal: 'Signal',
    outcome: 'Did you observe the signal?',
    outcomes: { met: 'Yes', missed: 'No', unclear: 'Inconclusive' },
    outcomeRequired: 'Choose a result.',
    notes: 'What happened',
    notesHint:
      'Required. Describe the result without names or contact details.',
    notesRequired: 'Add notes before saving.',
    observations: 'New observations',
    observationsHint:
      'Count only new observations. Enter a sale only if someone paid.',
    inconclusiveHint:
      'An inconclusive result cannot add observations or change ratings.',
    criteria: 'Which criteria have new evidence?',
    criteriaHint: 'Select a criterion to review its rating.',
    noNewObservations: 'Add at least one new observation to update criteria.',
    preview: 'Before and after',
    before: 'Before',
    after: 'After',
    score: 'Score',
    confidence: 'Confidence',
    confidenceHint:
      'Confidence counts distinct types of evidence. It does not predict sales.',
    tie: 'Tie',
    decision: 'Chosen rule',
    recommendationTitle: 'Recommendation for this experiment',
    recommendation: (signal, outcome, rule) => {
      const result = {
        met: 'You observed the signal',
        missed: 'You didn’t observe the signal',
        unclear: 'You couldn’t confirm the signal',
      }[outcome]
      return `${result} “${signal}”. You chose “${rule}” for this outcome.`
    },
    invalidCounts: 'Enter whole-number counts of zero or more.',
    invalidResult:
      'The result could not be calculated. Check the counts and ratings.',
    summary: 'Experiment result',
  },
  'es-MX': {
    title: 'Revisar experimento',
    action: 'Experimento',
    signal: 'Señal',
    outcome: '¿Se cumplió la señal de éxito?',
    outcomes: {
      met: 'Se cumplió',
      missed: 'No se cumplió',
      unclear: 'Inconcluso',
    },
    outcomeRequired: 'Elige un resultado.',
    notes: 'Qué ocurrió',
    notesHint:
      'Obligatorio. Describe el resultado sin nombres ni datos de contacto.',
    notesRequired: 'Agrega notas antes de guardar.',
    observations: 'Observaciones nuevas',
    observationsHint:
      'Cuenta solo las observaciones nuevas. Registra una venta solo si recibiste un pago.',
    inconclusiveHint:
      'Un resultado inconcluso no agrega observaciones ni cambia calificaciones.',
    criteria: '¿Qué criterios tienen evidencia nueva?',
    criteriaHint: 'Selecciona un criterio para revisar su calificación.',
    noNewObservations:
      'Agrega al menos una observación nueva para actualizar criterios.',
    preview: 'Antes y después',
    before: 'Antes',
    after: 'Después',
    score: 'Puntaje',
    confidence: 'Confianza',
    confidenceHint:
      'La confianza cuenta los tipos de evidencia registrados. No predice ventas.',
    tie: 'Empate',
    decision: 'Regla elegida',
    recommendationTitle: 'Recomendación para este experimento',
    recommendation: (signal, outcome, rule) => {
      const result = {
        met: 'se cumplió',
        missed: 'no se cumplió',
        unclear: 'quedó inconclusa',
      }[outcome]
      return `La señal «${signal}» ${result}. Para este resultado elegiste «${rule}».`
    },
    invalidCounts: 'Ingresa cantidades enteras mayores o iguales a cero.',
    invalidResult:
      'No se pudo calcular el resultado. Revisa las cantidades y calificaciones.',
    summary: 'Resultado del experimento',
  },
  'fr-CA': {
    title: 'Bilan du test',
    action: 'Test',
    signal: 'Signe de réussite',
    outcome: 'Avez-vous observé ce signe?',
    outcomes: { met: 'Oui', missed: 'Non', unclear: 'Résultat non concluant' },
    outcomeRequired: 'Choisissez un résultat.',
    notes: 'Ce qui s’est passé',
    notesHint: 'Obligatoire. Décrivez le résultat sans noms ni coordonnées.',
    notesRequired: 'Ajoutez des notes avant d’enregistrer.',
    observations: 'Nouvelles observations',
    observationsHint:
      'Comptez uniquement les nouvelles observations. Inscrivez une vente seulement si vous avez reçu un paiement.',
    inconclusiveHint:
      'Si le résultat est non concluant, les observations et les notes restent inchangées.',
    criteria: 'Quels critères vos nouvelles observations concernent-elles?',
    criteriaHint: 'Sélectionnez un critère pour revoir sa note.',
    noNewObservations:
      'Ajoutez au moins une observation pour mettre les critères à jour.',
    preview: 'Avant et après',
    before: 'Avant',
    after: 'Après',
    score: 'Note',
    confidence: 'Confiance',
    confidenceHint:
      'Le niveau de confiance reflète la variété des observations. Il ne prédit pas les ventes.',
    tie: 'Égalité',
    decision: 'Règle choisie',
    recommendationTitle: 'Recommandation pour ce test',
    recommendation: (signal, outcome, rule) => {
      const result = {
        met: 'a été observé',
        missed: 'n’a pas été observé',
        unclear: 'reste indéterminé',
      }[outcome]
      return `Le signe « ${signal} » ${result}. Vous aviez choisi « ${rule} » dans ce cas.`
    },
    invalidCounts: 'Saisissez des nombres entiers égaux ou supérieurs à zéro.',
    invalidResult:
      'Impossible de calculer ce résultat. Vérifiez les quantités et les notes.',
    summary: 'Résultat du test',
  },
}

export function reviewCopy(lang: Lang): ReviewCopy {
  return copy[lang]
}
