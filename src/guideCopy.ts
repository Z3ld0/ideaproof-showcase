import type { Lang } from './model'

type GuideCopy = {
  start: string
  replay: string
  own: string
  next: string
  back: string
  skip: string
  exit: string
  restart: string
  guide: string
  step: string
  example: string
  confidence: string
  increase: string
  decrease: string
  changed: string
  addHint: string
  assumption: string
  apply: string
  steps: Array<{ title: string; why: string }>
}

const copy: Record<Lang, GuideCopy> = {
  'en-CA': {
    start: 'See how it works',
    replay: 'Replay the guide',
    own: 'Use my data',
    next: 'Next',
    back: 'Back',
    skip: 'Skip',
    exit: 'Exit guide',
    restart: 'Restart guide',
    guide: 'Guide',
    step: 'Step',
    example: 'Fictional · separate from your data',
    confidence: 'Evidence coverage',
    increase: 'Add one',
    decrease: 'Remove one',
    changed:
      'Coverage rose from 1/4 to 2/4. You still have no quotes or sales.',
    addHint: 'Add an interview to move forward.',
    assumption:
      'The score cannot predict sales. Find out if a restaurant will book at this price.',
    apply:
      'For your own idea, record what you saw and ask for a booking before spending.',
    steps: [
      {
        title: 'Rate demand for menu photos',
        why: 'Choose 1 to 5, or ? if you’re unsure. Your estimate changes the score while the evidence stays the same.',
      },
      {
        title: 'Add an interview',
        why: 'One alternative is already on record. Use + to add the first interview. Each type of evidence counts once.',
      },
      {
        title: 'Read the evidence',
        why: '2/4 means you have interviews and alternatives. It says nothing about the odds of a sale. Open the plan to test your price.',
      },
      {
        title: 'Run a low-cost test',
        why: 'Try the offer below and tick off each action.',
      },
    ],
  },
  'es-MX': {
    start: 'Ver cómo funciona',
    replay: 'Volver a ver la guía',
    own: 'Usar mis datos',
    next: 'Siguiente',
    back: 'Atrás',
    skip: 'Omitir',
    exit: 'Salir de la guía',
    restart: 'Reiniciar guía',
    guide: 'Guía',
    step: 'Paso',
    example: 'Ejemplo ficticio, separado de tus datos',
    confidence: 'Cobertura de evidencia',
    increase: 'Agregar uno',
    decrease: 'Quitar uno',
    changed:
      'La cobertura pasó de 1/4 a 2/4. Aún no hay cotizaciones ni ventas.',
    addHint: 'Añade una entrevista para avanzar.',
    assumption:
      'El puntaje no predice ventas. Falta comprobar si un restaurante reservaría a ese precio.',
    apply:
      'Con tu idea, registra lo que observes y pide una reserva antes de gastar.',
    steps: [
      {
        title: 'Califica la demanda de fotos de menú',
        why: 'Elige del 1 al 5 o pulsa «?» si tienes dudas. Tu estimación cambia el puntaje y la evidencia sigue igual.',
      },
      {
        title: 'Registra una entrevista',
        why: 'Ya observaste una alternativa. Pulsa + para agregar la primera entrevista. Cada tipo de evidencia cuenta una sola vez.',
      },
      {
        title: 'Interpreta la evidencia',
        why: '2/4 significa que registraste entrevistas y alternativas. Esa cifra no predice ventas. Abre el plan para probar tu precio.',
      },
      {
        title: 'Prueba antes de gastar',
        why: 'Prueba la oferta y marca cada acción al completarla.',
      },
    ],
  },
  'fr-CA': {
    start: 'Voir comment ça marche',
    replay: 'Revoir le guide',
    own: 'Utiliser mes données',
    next: 'Suivant',
    back: 'Précédent',
    skip: 'Passer',
    exit: 'Quitter le guide',
    restart: 'Recommencer le guide',
    guide: 'Guide',
    step: 'Étape',
    example: 'Exemple fictif, séparé de vos données',
    confidence: 'Couverture des observations',
    increase: 'Ajouter une unité',
    decrease: 'Retirer une unité',
    changed:
      'La couverture passe de 1/4 à 2/4. Vous n’avez encore ni devis ni vente.',
    addHint: 'Ajoutez une entrevue pour avancer.',
    assumption:
      'La note ne prédit pas les ventes. Reste à vérifier si un restaurant réserverait à ce prix.',
    apply:
      'Pour votre projet, notez vos observations et demandez une réservation avant de dépenser.',
    steps: [
      {
        title: 'Évaluez la demande de photos de menu',
        why: 'Choisissez une note de 1 à 5 ou « ? » en cas de doute. La note change, mais les observations restent les mêmes.',
      },
      {
        title: 'Ajoutez une entrevue',
        why: 'Une solution de rechange a déjà été relevée. Ajoutez une entrevue avec le bouton +. Chaque catégorie compte une seule fois.',
      },
      {
        title: 'Lisez les observations',
        why: '2/4 désigne deux types d’observations, les entrevues et les solutions de rechange. Ce chiffre ne prédit pas les ventes. Ouvrez le plan.',
      },
      {
        title: 'Testez avant de dépenser',
        why: 'Testez l’offre et cochez les actions réalisées.',
      },
    ],
  },
}

export function guideCopy(lang: Lang): GuideCopy {
  return copy[lang]
}
