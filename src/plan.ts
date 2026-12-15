import { languages, translate } from './i18n'
import { signals, type Idea, type Lang, type Reason, type Row } from './model'
import { formatMoney } from './engine'
import type { Progress } from './session'

const reasons: Record<Reason, string[]> = {
  empty: [
    'Add your first idea.',
    'Agrega tu primera idea.',
    'Ajoutez votre première idée.',
  ],
  weights: [
    'All weights are zero. Decide which constraint matters most.',
    'Todos los pesos están en cero. Define qué criterio te importa más.',
    'Tous les poids sont à zéro. Choisissez le critère qui compte le plus.',
  ],
  resources: [
    'Check your time and budget against the hours and fixed costs of each idea.',
    'Compara tu tiempo y presupuesto con las horas y costos fijos de cada idea.',
    'Comparez vos disponibilités et votre budget aux heures et aux coûts fixes de chaque idée.',
  ],
  budget: [
    'Some fixed costs exceed your budget. Find a smaller way to test first.',
    'Hay costos fijos que rebasan tu presupuesto. Prueba una versión más pequeña.',
    'Certains coûts fixes dépassent votre budget. Essayez une version plus modeste.',
  ],
  hours: [
    'Some ideas exceed your weekly hours. Time a smaller trial.',
    'Hay ideas que superan tus horas disponibles. Mide el tiempo de una prueba más pequeña.',
    'Certaines idées prennent trop de temps. Chronométrez un essai plus court.',
  ],
  evidence: [
    'No recorded sales yet. Test willingness to pay before investing.',
    'Todavía no hay ventas registradas. Comprueba si alguien pagaría antes de invertir.',
    'Aucune vente consignée. Vérifiez si la clientèle est prête à payer avant d’investir.',
  ],
  unequal: [
    'Evidence differs across ideas. Fill the gaps before picking a favourite.',
    'La evidencia es desigual. Completa lo que falta antes de elegir una idea.',
    'Les observations ne sont pas comparables. Comblez les lacunes avant de choisir.',
  ],
  ratings: [
    'Some weighted criteria are unknown. Check them before comparing scores.',
    'Faltan criterios con peso. Verifícalos antes de comparar puntajes.',
    'Certains critères pondérés restent à évaluer. Vérifiez-les avant de comparer les notes.',
  ],
  tie: [
    'The top scores are tied. Compare actual purchase commitments.',
    'Hay un empate en primer lugar. Compara compromisos reales de compra.',
    'Les meilleures notes sont à égalité. Comparez les engagements d’achat réels.',
  ],
  ready: [
    'Test this priority again before scaling up.',
    'Repite la prueba de la idea prioritaria antes de crecer.',
    'Testez de nouveau l’idée prioritaire avant de prendre de l’expansion.',
  ],
}
export function decision(lang: Lang, reason: Reason) {
  return reasons[reason][languages.indexOf(lang)]
}

export function experiment(
  lang: Lang,
  reason: Reason,
  i: Idea,
  progress: Progress,
  currency: string,
  rows: Row[],
) {
  const t = translate(lang)
  const l = languages.indexOf(lang)
  const audience = i.audience || t('audience').toLowerCase()
  const offer = i.offer || i.name
  const price =
    i.price === null
      ? ['a price', 'un precio', 'un prix'][l]
      : formatMoney(i.price, lang, currency)
  const titles = [
    [
      'Customer interviews',
      'Entrevistas exploratorias',
      'Entrevues exploratoires',
    ],
    ['Test the offer', 'Prueba de oferta', 'Test de l’offre'],
    ['Try a channel', 'Prueba de canal', 'Essai d’un canal'],
    ['Ask for a sale', 'Busca una venta', 'Première vente'],
  ]
  const tasks = [
    [
      `Ask people in your audience (${audience}) about the last time this came up. What did they do? What did it cost?`,
      `Pregunta a tu público (${audience}) por la última vez que tuvo el problema. ¿Qué hizo? ¿Cuánto le costó?`,
      `Invitez votre clientèle cible (${audience}) à raconter la dernière fois où le problème s’est posé. Qu’a-t-elle fait? À quel coût?`,
    ],
    [
      'Record the alternatives people actually used. Keep your pitch out of the conversation.',
      'Anota qué alternativas usaron. Evita presentar tu solución durante la entrevista.',
      'Notez les solutions déjà utilisées. Attendez avant de présenter votre offre.',
    ],
    [
      `“${offer}” Quote ${price} and a delivery date. Ask who would reserve a spot today.`,
      `«${offer}» Propón ${price} y una fecha de entrega. Pregunta quién reservaría hoy.`,
      `«\u00a0${offer}\u00a0» Proposez ${price} et une date de livraison. Demandez qui souhaite réserver dès maintenant.`,
    ],
    [
      'Ask for a reservation before buying supplies. Track quotes separately from paid orders.',
      'Pide una reserva antes de comprar insumos. Separa cotizaciones de pedidos pagados.',
      'Demandez une réservation avant d’acheter du matériel. Distinguez les devis des commandes payées.',
    ],
    [
      'Share the same offer in a free channel your audience already uses.',
      'Comparte la misma oferta en un canal gratuito que ya use tu público.',
      'Diffusez la même offre dans un canal gratuit que fréquente votre clientèle.',
    ],
    [
      'Compare replies, requests for quotes and time spent per channel.',
      'Compara respuestas, solicitudes de cotización y tiempo invertido por canal.',
      'Comparez les réponses, les demandes de devis et le temps consacré à chaque canal.',
    ],
    [
      'Ask for a paid pilot you can deliver within your limits. Only count a payment as a sale.',
      'Propón una prueba pagada que puedas entregar sin rebasar tus límites. Cuenta solo pagos como ventas.',
      'Proposez un essai payant que vous pouvez réaliser en respectant vos limites. Comptez uniquement les ventes payées.',
    ],
    [
      'On day 30, compare actual costs and sales with your decision criteria.',
      'El día 30, contrasta costos y ventas reales con tus criterios de decisión.',
      'Au jour 30, comparez les coûts et les ventes réels à vos critères de décision.',
    ],
  ].map((a) => a[l])
  const probes: Partial<Record<Reason, string[]>> = {
    budget: [
      'Ask what you can borrow or rent for a trial. Get a quote before buying.',
      'Averigua qué puedes pedir prestado o rentar para una prueba. Cotiza antes de comprar.',
      'Vérifiez ce que vous pouvez emprunter ou louer pour un essai. Demandez un devis avant d’acheter.',
    ],
    resources: [
      'Time a dry run and list the costs you cannot avoid. Compare both with your limits.',
      'Simula una entrega y mide cuánto tardas. Anota los gastos inevitables y compara ambos con tus límites.',
      'Simulez une livraison et chronométrez-la. Notez les frais incontournables et comparez le tout à vos limites.',
    ],
    hours: [
      'Time one delivery from start to finish. Cut a step and repeat it within your weekly hours.',
      'Cronometra una entrega completa. Quita un paso y repite la prueba dentro de tus horas disponibles.',
      'Chronométrez une livraison complète. Retirez une étape et refaites l’essai dans le temps disponible.',
    ],
    ratings: [
      'Check an unrated criterion with a quote or a timed trial.',
      'Verifica un criterio pendiente con una cotización o una prueba cronometrada.',
      'Vérifiez un critère à évaluer à l’aide d’un devis ou d’un essai chronométré.',
    ],
    weights: reasons.weights,
  }
  const probe = probes[reason]?.[l]
  if (probe) tasks[0] = probe + ' ' + tasks[0]
  if (reason === 'tie')
    tasks[3] = [
      'Offer the tied options under the same conditions. Compare paid orders.',
      'Presenta las opciones empatadas en las mismas condiciones. Compara los pedidos pagados.',
      'Présentez les options à égalité dans les mêmes conditions. Comparez les commandes payées.',
    ][l]
  if (reason === 'unequal') {
    const gaps = rows.flatMap((row) => {
      const missing = signals.filter(
        (k) =>
          !row.idea.evidence[k] && rows.some((other) => other.idea.evidence[k]),
      )
      return missing.length
        ? [row.idea.name + ' (' + missing.map(t).join(', ') + ')']
        : []
    })
    tasks[3] =
      [
        'Run comparable tests for',
        'Repite las pruebas que faltan para',
        'Faites les mêmes vérifications pour',
      ][l] +
      ' ' +
      gaps.join(' · ') +
      '. ' +
      tasks[3]
  }
  const weeks = titles.map((title, n) => ({
    title: title[l],
    range: ['1–7', '8–14', '15–21', '22–30'][n],
    tasks: tasks.slice(n * 2, n * 2 + 2),
  }))
  const first = tasks.findIndex((_, n) => !progress.checks[n])
  const complete = first === -1
  const week = complete ? 3 : Math.floor(first / 2)
  let title = complete ? t('finish') : weeks[week].title
  let body = complete ? t('finishHint') : tasks[first]
  if (first === 0 && probe) {
    title = [
      'Check feasibility',
      'Revisa la viabilidad',
      'Vérifiez la faisabilité',
    ][l]
    body = probe
  }
  return { weeks, title, body, week, complete }
}
