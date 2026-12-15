import type { Criterion, Lang } from './model'

type MatrixCopy = {
  title: string
  ideaCount: (count: number) => string
  noIdeas: string
  ideaHeading: string
  scoreHeading: string
  evidenceHeading: string
  actionHeading: string
  scoreValue: (score: number | null) => string
  evidenceValue: (count: number) => string
  evidenceLabel: (count: number) => string
  editIdea: (name: string) => string
  criteriaTitle: string
  criteriaFor: (name: string) => string
  noSelectedIdea: string
  scoreScale: string
  rateCriterion: (criterion: string, value: number) => string
  unknown: string
  unknownHelp: string
  directionHigher: string
  directionLower: string
  directionShorter: string
  directionEasier: string
  groups: {
    market: string
    economics: string
    execution: string
    fit: string
  }
  criterionHelp: string
  weights: string
  openWeights: string
  close: string
  weightDialogTitle: string
  weightDialogHelp: string
  weightShare: (percentage: string) => string
  weightScale: (criterion: string) => string
  zeroWeights: string
  cancel: string
  applyWeights: string
  tieLabel: string
}

const copy: Record<Lang, MatrixCopy> = {
  'en-CA': {
    title: 'Comparison of ideas',
    ideaCount: (count) => `${count}/5`,
    noIdeas: 'Ideas you add will appear here for comparison.',
    ideaHeading: 'Idea',
    scoreHeading: 'Score',
    evidenceHeading: 'Evidence',
    actionHeading: 'Actions',
    scoreValue: (score) => (score === null ? '—' : String(Math.round(score))),
    evidenceValue: (count) => `${count}/4`,
    evidenceLabel: (count) => `${count} of 4 evidence signals`,
    editIdea: (name) => `Edit ${name}`,
    criteriaTitle: 'Criteria',
    criteriaFor: (name) => `For ${name}`,
    noSelectedIdea: 'Select an idea to rate its criteria.',
    scoreScale: 'Rate from 1 to 5',
    rateCriterion: (criterion, value) => `Rate ${criterion} ${value} out of 5`,
    unknown: 'Unknown',
    unknownHelp: 'Unknown leaves this criterion unrated for now.',
    directionHigher: 'higher',
    directionLower: 'lower',
    directionShorter: 'faster first sale',
    directionEasier: 'easier',
    groups: {
      market: 'Market',
      economics: 'Economics',
      execution: 'Execution',
      fit: 'Fit and risk',
    },
    criterionHelp:
      '5 is the best rating. Use ? for unknowns. Only rated criteria count towards the score.',
    weights: 'Weights',
    openWeights: 'Adjust criterion weights',
    close: 'Close',
    weightDialogTitle: 'Criterion weights',
    weightDialogHelp:
      'Choose how much each criterion contributes to the total score. Shares are normalized automatically.',
    weightShare: (percentage) => `${percentage} of score`,
    weightScale: (criterion) => `${criterion} weight`,
    zeroWeights: 'Set at least one criterion above zero.',
    cancel: 'Cancel',
    applyWeights: 'Apply weights',
    tieLabel: 'Tie',
  },
  'es-MX': {
    title: 'Comparación de ideas',
    ideaCount: (count) => `${count}/5`,
    noIdeas: 'Las ideas que agregues aparecerán aquí para compararlas.',
    ideaHeading: 'Idea',
    scoreHeading: 'Puntaje',
    evidenceHeading: 'Evidencia',
    actionHeading: 'Acciones',
    scoreValue: (score) => (score === null ? '—' : String(Math.round(score))),
    evidenceValue: (count) => `${count}/4`,
    evidenceLabel: (count) => `${count} de 4 señales de evidencia`,
    editIdea: (name) => `Editar ${name}`,
    criteriaTitle: 'Criterios',
    criteriaFor: (name) => `Para ${name}`,
    noSelectedIdea: 'Selecciona una idea para calificar sus criterios.',
    scoreScale: 'Califica del 1 al 5',
    rateCriterion: (criterion, value) =>
      `Calificar ${criterion} con ${value} de 5`,
    unknown: 'Sin definir',
    unknownHelp: 'Este criterio queda sin calificación.',
    directionHigher: 'mayor',
    directionLower: 'menor',
    directionShorter: 'menos tiempo',
    directionEasier: 'más fácil',
    groups: {
      market: 'Mercado',
      economics: 'Economía',
      execution: 'Ejecución',
      fit: 'Afinidad y riesgo',
    },
    criterionHelp:
      '5 es la mejor calificación. Usa ? si falta información. Solo cuentan los criterios calificados.',
    weights: 'Pesos',
    openWeights: 'Ajustar pesos de criterios',
    close: 'Cerrar',
    weightDialogTitle: 'Pesos de criterios',
    weightDialogHelp:
      'Elige cuánto aporta cada criterio al puntaje total. Las proporciones se normalizan automáticamente.',
    weightShare: (percentage) => `${percentage} del puntaje`,
    weightScale: (criterion) => `Peso de ${criterion}`,
    zeroWeights: 'Asigna un valor mayor que cero a por lo menos un criterio.',
    cancel: 'Cancelar',
    applyWeights: 'Aplicar pesos',
    tieLabel: 'Empate',
  },
  'fr-CA': {
    title: 'Comparaison des idées',
    ideaCount: (count) => `${count}/5`,
    noIdeas: 'Les idées que vous ajoutez apparaîtront ici pour comparaison.',
    ideaHeading: 'Idée',
    scoreHeading: 'Note',
    evidenceHeading: 'Observations',
    actionHeading: 'Actions',
    scoreValue: (score) => (score === null ? '—' : String(Math.round(score))),
    evidenceValue: (count) => `${count}/4`,
    evidenceLabel: (count) => `${count} types d’observations sur 4`,
    editIdea: (name) => `Modifier ${name}`,
    criteriaTitle: 'Critères',
    criteriaFor: (name) => `Pour ${name}`,
    noSelectedIdea: 'Sélectionnez une idée pour évaluer ses critères.',
    scoreScale: 'Évaluer de 1 à 5',
    rateCriterion: (criterion, value) =>
      `Évaluer ${criterion} à ${value} sur 5`,
    unknown: 'Inconnu',
    unknownHelp: 'Ce critère ne sera pas noté.',
    directionHigher: 'plus élevé',
    directionLower: 'plus faible',
    directionShorter: 'délai plus court',
    directionEasier: 'plus facile',
    groups: {
      market: 'Marché',
      economics: 'Économie',
      execution: 'Exécution',
      fit: 'Adéquation et risque',
    },
    criterionHelp:
      '5 est la meilleure note. Utilisez le ? en cas de doute. Seuls les critères notés comptent.',
    weights: 'Pondération',
    openWeights: 'Ajuster la pondération des critères',
    close: 'Fermer',
    weightDialogTitle: 'Pondération des critères',
    weightDialogHelp:
      'Choisissez la contribution de chaque critère au résultat total. Les proportions sont normalisées automatiquement.',
    weightShare: (percentage) => `${percentage} du résultat`,
    weightScale: (criterion) => `Poids de ${criterion}`,
    zeroWeights: 'Attribuez un poids positif à au moins un critère.',
    cancel: 'Annuler',
    applyWeights: 'Appliquer les poids',
    tieLabel: 'Égalité',
  },
}

const labels: Record<Lang, Record<Criterion, string>> = {
  'en-CA': {
    speed: 'Time to first sale',
    ease: 'Ease',
    demand: 'Demand',
    competition: 'Competition',
    margin: 'Margin',
    skills: 'Skills fit',
    scale: 'Scalability',
    risk: 'Risk',
  },
  'es-MX': {
    speed: 'Tiempo a primera venta',
    ease: 'Facilidad',
    demand: 'Demanda',
    competition: 'Competencia',
    margin: 'Margen',
    skills: 'Afinidad de habilidades',
    scale: 'Escalabilidad',
    risk: 'Riesgo',
  },
  'fr-CA': {
    speed: 'Délai avant la première vente',
    ease: 'Facilité',
    demand: 'Demande',
    competition: 'Concurrence',
    margin: 'Marge',
    skills: 'Adéquation des compétences',
    scale: 'Potentiel de croissance',
    risk: 'Risque',
  },
}

export function getMatrixCopy(lang: Lang): MatrixCopy {
  return copy[lang]
}

export function criterionLabels(lang: Lang): Record<Criterion, string> {
  return labels[lang]
}

export function criterionDirection(lang: Lang, criterion: Criterion): string {
  const text = copy[lang]
  if (criterion === 'speed') return text.directionShorter
  if (criterion === 'ease') return text.directionEasier
  if (criterion === 'competition' || criterion === 'risk')
    return text.directionLower
  return text.directionHigher
}
