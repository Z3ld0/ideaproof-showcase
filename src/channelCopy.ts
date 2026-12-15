import type { Channel } from './channels'
import type { Lang } from './model'

export type ChannelField =
  | 'price'
  | 'volume'
  | 'variable'
  | 'flatFee'
  | 'feePercent'
  | 'shipping'
  | 'hours'
  | 'fixed'

type ChannelCopy = {
  names: Record<Channel, string>
  title: string
  idea: string
  recordedSales: string
  recordedSalesHint: string
  showResults: string
  editor: string
  fields: Record<ChannelField, string>
  estimateHint: string
  results: string
  commission: string
  contribution: string
  breakEven: string
  notReachable: string
  total: string
  perHour: string
  missing: string
  pending: string
  missingHypothesis: (fields: string[]) => string
  experimentHint: string
  prepareExperiment: string
  saveLab: string
  invalidDraft: string
  invalidChannels: (names: string[]) => string
  invalidMoney: string
  invalidVolume: string
  invalidPercent: string
  invalidHours: string
}

const copy: Record<Lang, ChannelCopy> = {
  'en-CA': {
    names: {
      direct: 'Direct sales',
      marketplace: 'Marketplace',
      wholesale: 'Wholesale',
    },
    title: 'Channel comparison',
    idea: 'Idea',
    recordedSales: 'Sales recorded',
    recordedSalesHint:
      'Select a channel to edit its estimates. Only sales entered as evidence count as recorded sales.',
    showResults: 'Compare results',
    editor: 'Assumptions for this channel',
    fields: {
      price: 'Sale price per unit',
      volume: 'Estimated sales volume',
      variable: 'Variable cost per sale',
      flatFee: 'Fixed commission per sale',
      feePercent: 'Commission on price',
      shipping: 'Shipping you pay per sale',
      hours: 'Total hours',
      fixed: 'Total fixed costs',
    },
    estimateHint:
      'Enter zero for costs that don’t apply. Use total hours for the estimated volume.',
    results: 'Channel estimates',
    commission: 'Commission per sale',
    contribution: 'Contribution per sale',
    breakEven: 'Break-even units',
    notReachable: 'Not reachable',
    total: 'Result at estimated volume',
    perHour: 'Result per hour',
    missing: 'Not enough data',
    pending:
      'Another experiment is already pending. Save this comparison or finish that experiment before starting another.',
    missingHypothesis: (fields) =>
      `Complete the assumptions below to prepare an experiment. Missing fields are ${fields.join(', ')}.`,
    experimentHint:
      'This opens an experiment draft. It does not save an experiment.',
    prepareExperiment: 'Prepare experiment',
    saveLab: 'Save comparison',
    invalidDraft: 'Fix the invalid fields before saving.',
    invalidChannels: (names) =>
      `Fix invalid fields in ${names.join(', ')} before saving.`,
    invalidMoney: 'Enter an amount of zero or more.',
    invalidVolume: 'Enter a whole number of zero or more.',
    invalidPercent: 'Enter a percentage from 0 to 100.',
    invalidHours: 'Enter a number greater than zero.',
  },
  'es-MX': {
    names: {
      direct: 'Venta directa',
      marketplace: 'Marketplace',
      wholesale: 'Mayoreo',
    },
    title: 'Comparar canales',
    idea: 'Idea',
    recordedSales: 'Ventas registradas',
    recordedSalesHint:
      'Elige un canal para editar sus estimaciones. Solo cuentan como ventas las que registras en la evidencia.',
    showResults: 'Comparar resultados',
    editor: 'Supuestos de este canal',
    fields: {
      price: 'Precio de venta por unidad',
      volume: 'Volumen de ventas estimado',
      variable: 'Costo variable por venta',
      flatFee: 'Comisión fija por venta',
      feePercent: 'Comisión sobre el precio',
      shipping: 'Envío a tu cargo por venta',
      hours: 'Horas totales',
      fixed: 'Costos fijos totales',
    },
    estimateHint:
      'Escribe cero en los costos que no apliquen. Usa las horas totales para el volumen estimado.',
    results: 'Estimaciones por canal',
    commission: 'Comisión por venta',
    contribution: 'Contribución por venta',
    breakEven: 'Punto de equilibrio (ventas)',
    notReachable: 'No alcanzable',
    total: 'Resultado al volumen estimado',
    perHour: 'Resultado por hora',
    missing: 'Faltan datos',
    pending:
      'Ya hay otro experimento pendiente. Guarda esta comparación o termina ese experimento antes de iniciar otro.',
    missingHypothesis: (fields) =>
      `Completa los supuestos para preparar un experimento. Faltan ${fields.join(', ')}.`,
    experimentHint:
      'Se abrirá un borrador de experimento. No se guardará todavía.',
    prepareExperiment: 'Preparar experimento',
    saveLab: 'Guardar comparación',
    invalidDraft: 'Corrige los campos inválidos antes de guardar.',
    invalidChannels: (names) =>
      `Corrige los campos inválidos de ${names.join(', ')} antes de guardar.`,
    invalidMoney: 'Ingresa un importe mayor o igual a cero.',
    invalidVolume: 'Ingresa un número entero mayor o igual a cero.',
    invalidPercent: 'Ingresa un porcentaje de 0 a 100.',
    invalidHours: 'Ingresa un número mayor que cero.',
  },
  'fr-CA': {
    names: {
      direct: 'Vente directe',
      marketplace: 'Place de marché',
      wholesale: 'Vente en gros',
    },
    title: 'Comparer les canaux',
    idea: 'Idée',
    recordedSales: 'Ventes consignées',
    recordedSalesHint:
      'Choisissez un canal pour modifier les estimations. Seules les ventes saisies dans les observations sont comptabilisées.',
    showResults: 'Comparer les résultats',
    editor: 'Hypothèses pour ce canal',
    fields: {
      price: 'Prix de vente par unité',
      volume: 'Volume de ventes estimé',
      variable: 'Coût variable par vente',
      flatFee: 'Commission fixe par vente',
      feePercent: 'Commission sur le prix',
      shipping: 'Livraison à votre charge par vente',
      hours: 'Heures totales',
      fixed: 'Coûts fixes totaux',
    },
    estimateHint:
      'Inscrivez zéro pour les coûts sans objet. Indiquez les heures totales pour le volume estimé.',
    results: 'Estimations par canal',
    commission: 'Commission par vente',
    contribution: 'Marge par vente',
    breakEven: 'Seuil de rentabilité (ventes)',
    notReachable: 'Inatteignable',
    total: 'Résultat au volume estimé',
    perHour: 'Résultat par heure',
    missing: 'Données manquantes',
    pending:
      'Un test est déjà en cours. Vous pouvez enregistrer la comparaison ou terminer ce test avant d’en préparer un autre.',
    missingHypothesis: (fields) =>
      `Pour préparer un test, complétez les champs suivants. ${fields.join(', ')}.`,
    experimentHint: 'Vous pourrez revoir le test avant de l’enregistrer.',
    prepareExperiment: 'Préparer un test',
    saveLab: 'Enregistrer la comparaison',
    invalidDraft: 'Corrigez les champs invalides avant l’enregistrement.',
    invalidChannels: (names) =>
      `Corrigez les champs invalides de ${names.join(', ')} avant l’enregistrement.`,
    invalidMoney: 'Saisissez un montant égal ou supérieur à zéro.',
    invalidVolume: 'Saisissez un nombre entier égal ou supérieur à zéro.',
    invalidPercent: 'Saisissez un pourcentage de 0 à 100.',
    invalidHours: 'Saisissez un nombre supérieur à zéro.',
  },
}

export function channelNames(lang: Lang): Record<Channel, string> {
  return copy[lang].names
}

export function channelCopy(lang: Lang): ChannelCopy {
  return copy[lang]
}
