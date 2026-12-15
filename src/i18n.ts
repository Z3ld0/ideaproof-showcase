import type { Lang } from './model'

export const languages: Lang[] = ['en-CA', 'es-MX', 'fr-CA']
export const languageNames = [
  'English (Canada)',
  'Español (México)',
  'Français (Canada)',
]
export function browserLanguage(preferences: readonly string[]): Lang {
  for (const pref of preferences) {
    const match = languages.find((lang) =>
      lang.startsWith(pref.split('-')[0].toLowerCase() + '-'),
    )
    if (match) return match
  }
  return 'en-CA'
}

const words = {
  subtitle: [
    'Side project validator',
    'Validador de ideas de negocio',
    'Validateur d’idées de projet',
  ],
  desc: [
    'Compare ideas, choose a low-cost experiment and plan your next 30 days.',
    'Compara ideas, elige una prueba económica y planea los próximos 30 días.',
    'Comparez vos idées, choisissez un test peu coûteux et planifiez les 30 prochains jours.',
  ],
  desk: ['Workbench', 'Mesa de pruebas', 'Banc d’essai'],
  plan: ['30-day plan', 'Plan de 30 días', 'Plan de 30 jours'],
  main: ['Main navigation', 'Navegación principal', 'Navigation principale'],
  lang: ['Language', 'Idioma', 'Langue'],
  currency: ['Currency', 'Moneda', 'Devise'],
  example: ['Sample data', 'Demo ficticia', 'Exemple fictif'],
  load: ['Load sample data', 'Cargar demo ficticia', 'Charger l’exemple'],
  fresh: ['Start fresh', 'Empezar de cero', 'Repartir à zéro'],
  reset: ['Clear data', 'Borrar datos', 'Effacer les données'],
  confirmClear: [
    'This replaces your ideas, amounts, progress and experiments and removes any saved copy in this browser. Export first to keep a copy.',
    'Se reemplazarán las ideas, los montos, el avance y los experimentos. También se borrará la copia de este navegador si la guardaste. Exporta antes para conservar una copia.',
    'Les idées, les montants, la progression et les tests seront remplacés. La copie enregistrée dans ce navigateur sera supprimée. Exportez votre session pour en garder une copie.',
  ],
  edit: ['Edit idea', 'Editar idea', 'Modifier l’idée'],
  add: ['New idea', 'Nueva idea', 'Nouvelle idée'],
  remove: ['Delete idea', 'Eliminar idea', 'Supprimer l’idée'],
  removePrompt: [
    'Delete this idea, its plan and its experiment log?',
    '¿Eliminar esta idea, su plan y sus experimentos?',
    'Supprimer cette idée, son plan et son journal des tests?',
  ],
  emptyTitle: [
    'What would you like to test?',
    '¿Qué te gustaría probar?',
    'Quelle idée voulez-vous tester?',
  ],
  emptyHint: [
    'Add an idea to design your first test. You can compare up to five.',
    'Agrega una idea para diseñar tu primera prueba. Puedes comparar hasta cinco.',
    'Ajoutez une idée pour préparer un premier test. Vous pouvez en comparer jusqu’à cinq.',
  ],
  export: ['Export', 'Exportar', 'Exporter'],
  save: ['Save', 'Guardar', 'Enregistrer'],
  cancel: ['Cancel', 'Cancelar', 'Annuler'],
  close: ['Close', 'Cerrar', 'Fermer'],
  options: ['More options', 'Más opciones', 'Autres options'],
  next: ['Next experiment', 'Próximo experimento', 'Prochain test'],
  step: ['Next step', 'Siguiente paso', 'Prochaine étape'],
  seePlan: [
    'View 30-day plan',
    'Ver plan de 30 días',
    'Voir le plan de 30 jours',
  ],
  reason: ['Decision', 'Decisión', 'Décision'],
  week: ['Week', 'Semana', 'Semaine'],
  days: ['Days', 'Días', 'Jours'],
  goal: ['Decision criteria', 'Criterios de decisión', 'Critères de décision'],
  go: ['Continue', 'Seguir', 'Poursuivre'],
  pivot: ['Change', 'Cambiar', 'Adapter'],
  stop: ['Stop', 'Parar', 'Arrêter'],
  goHint: [
    'An order fits my budget and leaves a positive contribution.',
    'Recibo un pedido que cabe en mi presupuesto y deja una contribución positiva.',
    'Une commande respecte mon budget et dégage une marge sur coûts variables positive.',
  ],
  pivotHint: [
    'People describe a problem but turn down the offer. Test a different format.',
    'El público reconoce el problema, pero rechaza la oferta. Probaré otro formato.',
    'Les gens signalent un problème, mais déclinent l’offre. J’essaierai un autre format.',
  ],
  stopHint: [
    'Stop before I exceed my spending or time limit.',
    'Me detengo antes de rebasar el límite de gasto o de tiempo.',
    'J’arrête avant de dépasser mon budget ou le temps disponible.',
  ],
  cap: ['Spending limit', 'Tope de gasto', 'Plafond de dépenses'],
  capHint: [
    'For all 30 days. Start at zero and stay within your budget.',
    'Para los 30 días. Empieza en cero y respeta tu presupuesto.',
    'Pour les 30 jours. Commencez à zéro et respectez votre budget.',
  ],
  done: ['Completed', 'Completadas', 'Tâches terminées'],
  finish: ['Review your results', 'Revisa los resultados', 'Faites le bilan'],
  finishHint: [
    'Use the decision criteria and record what actually happened.',
    'Aplica los criterios de decisión y registra lo que sucedió.',
    'Appliquez les critères de décision et consignez vos observations.',
  ],
  resources: ['Your resources', 'Tus recursos', 'Vos ressources'],
  budget: ['Budget', 'Presupuesto', 'Budget'],
  perWeek: ['h/week', 'h/semana', 'h/sem.'],
  available: [
    'Hours available per week',
    'Horas disponibles por semana',
    'Heures disponibles par semaine',
  ],
  needed: [
    'Hours needed per week',
    'Horas necesarias por semana',
    'Heures requises par semaine',
  ],
  resourceHint: [
    'These limits apply to each alternative. We compare fixed costs and weekly hours against them.',
    'Estos límites se aplican a cada alternativa. Los comparamos con sus costos fijos y sus horas semanales.',
    'Ces limites s’appliquent à chaque option. On les compare aux coûts fixes et aux heures requises par semaine.',
  ],
  idea: ['Idea', 'Idea', 'Idée'],
  name: ['Idea name', 'Nombre de la idea', 'Nom de l’idée'],
  audience: ['Target audience', 'Público', 'Clientèle cible'],
  problem: ['Problem', 'Problema', 'Problème'],
  offer: ['Offer', 'Oferta', 'Offre'],
  skills: ['Your skills', 'Tus habilidades', 'Vos compétences'],
  finances: ['Unit economics', 'Costos y margen', 'Rentabilité'],
  price: ['Sale price', 'Precio de venta', 'Prix de vente'],
  variable: [
    'Variable cost per sale',
    'Costo variable por venta',
    'Coût variable par vente',
  ],
  fixed: ['Total fixed costs', 'Costos fijos totales', 'Total des coûts fixes'],
  contribution: [
    'Contribution per sale',
    'Contribución por venta',
    'Marge par vente',
  ],
  margin: [
    'Contribution margin',
    'Margen de contribución',
    'Taux de marge sur coûts variables',
  ],
  breakEven: [
    'Break-even point',
    'Punto de equilibrio',
    'Seuil de rentabilité',
  ],
  noBreak: [
    'No break-even point with a zero or negative contribution.',
    'Con contribución nula o negativa no hay punto de equilibrio.',
    'Avec une marge nulle ou négative, le seuil de rentabilité est hors d’atteinte.',
  ],
  incomplete: [
    'Enter price, variable cost and fixed costs to estimate break-even.',
    'Ingresa precio, costo variable y costos fijos para estimar el punto de equilibrio.',
    'Indiquez le prix, le coût variable et les coûts fixes pour estimer le seuil de rentabilité.',
  ],
  first: [
    'A first sale may not cover your fixed costs.',
    'La primera venta puede no cubrir tus costos fijos.',
    'Une première vente ne couvre pas forcément les coûts fixes.',
  ],
  evidence: ['Evidence', 'Evidencia', 'Observations'],
  interviews: ['Interviews', 'Entrevistas', 'Entrevues'],
  alternatives: [
    'Alternatives observed',
    'Alternativas observadas',
    'Solutions observées',
  ],
  quotes: ['Quotes', 'Cotizaciones', 'Devis'],
  sales: ['Sales', 'Ventas', 'Ventes'],
  sale: ['sale', 'venta', 'vente'],
  records: [
    'Record counts only. Leave out names and contact details.',
    'Anota solo cantidades. Omite nombres y datos de contacto.',
    'Inscrivez seulement les quantités. Omettez les noms et les coordonnées.',
  ],
  quote: ['Quoted amount', 'Monto cotizado', 'Montant du devis'],
  quoteCurrency: [
    'Quote currency',
    'Moneda de la cotización',
    'Devise du devis',
  ],
  quoteNote: [
    'Reference only. Quotes keep their original currency and are excluded from costs. Clear the amount before changing its currency.',
    'Solo como referencia. Las cotizaciones conservan su moneda original y se excluyen de los costos. Borra el monto para cambiar su moneda.',
    'À titre indicatif. Les devis restent dans leur devise d’origine et sont exclus des coûts. Effacez le montant pour changer la devise.',
  ],
  optional: [
    'Leave unknown values blank.',
    'Deja en blanco los datos que desconozcas.',
    'Laissez les valeurs inconnues en blanc.',
  ],
  invalid: [
    'Check the number format and decimal places.',
    'Revisa el formato del número y sus decimales.',
    'Vérifiez le format du nombre et les décimales.',
  ],
  integer: [
    'Enter a non-negative whole number.',
    'Escribe un número entero no negativo.',
    'Entrez un nombre entier positif ou nul.',
  ],
  hoursError: [
    'Enter weekly hours between 0 and 168.',
    'Ingresa entre 0 y 168 horas por semana.',
    'Entrez entre 0 et 168 heures par semaine.',
  ],
  required: [
    'This field is required.',
    'Este campo es obligatorio.',
    'Ce champ est obligatoire.',
  ],
  aboveCap: [
    'Enter a spending limit within your budget.',
    'Ingresa un tope que no supere tu presupuesto.',
    'Indiquez un plafond qui respecte votre budget.',
  ],
  search: [
    'Search by code or name',
    'Buscar por código o nombre',
    'Rechercher un code ou un nom',
  ],
  none: ['No matches', 'Sin resultados', 'Aucun résultat'],
  change: ['Change currency', 'Cambiar moneda', 'Changer de devise'],
  fxNote: [
    'Start fresh or convert the budget, prices, costs, plan limits and channel estimates. Quotes and saved experiments keep their original currency.',
    'Empieza de cero o convierte el presupuesto, precios, costos, topes del plan y estimaciones por canal. Las cotizaciones y los experimentos guardados conservan su moneda original.',
    'Repartez à zéro ou convertissez le budget, les prix, les coûts, les plafonds du plan et les estimations par canal. Les devis et les tests enregistrés conservent leur devise d’origine.',
  ],
  rate: ['Exchange rate', 'Tipo de cambio', 'Taux de change'],
  date: ['Date (YYYY-MM-DD)', 'Fecha (AAAA-MM-DD)', 'Date (AAAA-MM-JJ)'],
  source: ['Rate source', 'Origen del tipo de cambio', 'Source du taux'],
  convert: [
    'Confirm conversion',
    'Confirmar conversión',
    'Confirmer la conversion',
  ],
  fxError: [
    'Provide a positive rate, a valid date and a source.',
    'Indica una tasa positiva, una fecha válida y el origen.',
    'Indiquez un taux positif, une date valide et une source.',
  ],
  help: ['How it works', 'Cómo funciona', 'Mode d’emploi'],
  about: [
    'Scores reflect your estimates. Coverage counts the types of evidence you have recorded. A sale shows a purchase, not repeat demand.',
    'El puntaje refleja tus estimaciones. La cobertura cuenta los tipos de evidencia registrados. Una venta acredita una compra, pero no demuestra demanda recurrente.',
    'La note reflète vos estimations. La couverture indique combien de types d’observations vous avez consignés. Une vente ne garantit pas une demande durable.',
  ],
  rules: [
    'Priority requires comparable evidence, recorded sales, complete weighted ratings, enough time and budget, and a unique top score. Otherwise, test the main uncertainty first.',
    'Para priorizar se requieren evidencias comparables, ventas registradas, criterios con peso completos, tiempo y presupuesto suficientes y un primer lugar sin empate. Si falta algo, prueba primero la principal incertidumbre.',
    'Pour établir une priorité, il faut des observations comparables, des ventes, des critères pondérés remplis, assez de temps et d’argent et une note en tête sans égalité. Sinon, vérifiez d’abord le point le plus incertain.',
  ],
  privacy: [
    'Your work stays in this tab until you close or reload it. You can opt in to saving this session in your browser from the 30-day plan, or export a copy.',
    'Tu trabajo se queda en esta pestaña hasta que la cierres o recargues. Desde el plan de 30 días puedes activar el guardado en este navegador o exportar una copia.',
    'Votre travail reste dans cet onglet jusqu’à sa fermeture ou son rechargement. Dans le plan de 30 jours, vous pouvez activer l’enregistrement dans ce navigateur ou exporter une copie.',
  ],
  by: ['By Yediel Cojuc', 'Por Yediel Cojuc', 'Par Yediel Cojuc'],
  install: ['Install IdeaProof', 'Instalar IdeaProof', 'Installer IdeaProof'],
  ios: [
    'On iPhone, open this page in Safari. Tap Share, then Add to Home Screen and Add.',
    'En iPhone, abre esta página en Safari. Toca Compartir, luego Agregar a pantalla de inicio y Agregar.',
    'Sur iPhone, ouvrez cette page dans Safari. Touchez Partager, puis Sur l’écran d’accueil et Ajouter.',
  ],
  android: [
    'On Android, choose Install app from the browser menu when available.',
    'En Android, elige Instalar aplicación en el menú del navegador cuando esté disponible.',
    'Sur Android, choisissez Installer l’application dans le menu du navigateur si l’option est offerte.',
  ],
  offline: [
    'Ready offline',
    'Disponible sin conexión',
    'Accessible hors ligne',
  ],
  local: ['In memory only', 'Solo en memoria', 'En mémoire seulement'],
  newVersion: [
    'Update available',
    'Actualización disponible',
    'Mise à jour disponible',
  ],
  reload: ['Reload', 'Recargar', 'Recharger'],
  later: ['Later', 'Más tarde', 'Plus tard'],
  retry: [
    'Could not update. Try again.',
    'No se pudo actualizar. Vuelve a intentarlo.',
    'La mise à jour a échoué. Réessayez.',
  ],
  warning: [
    'Reloading clears unsaved changes. Export first to keep a copy.',
    'Recargar borra los cambios sin guardar. Exporta antes para conservar una copia.',
    'Le rechargement efface les modifications non enregistrées. Exportez-les pour en garder une copie.',
  ],
  unknown: ['Unknown', 'Sin datos', 'Inconnu'],
  tied: ['Tie', 'Empate', 'Égalité'],
  score: ['Score', 'Puntaje', 'Note'],
  weightsLabel: ['Weights', 'Pesos', 'Pondération'],
  coverage: [
    'Evidence coverage',
    'Cobertura de evidencia',
    'Couverture des observations',
  ],
  ratingsLabel: ['Ratings', 'Calificaciones', 'Évaluations'],
  priority: ['Priority', 'Prioridad', 'Priorité'],
  report: ['Session report', 'Informe de sesión', 'Rapport de session'],
  exportHint: [
    'TXT and JSON reports are unencrypted. Choose a password-protected backup to restore your session later.',
    'Los informes TXT y JSON se descargan sin cifrar. Para restaurar tu sesión después, crea un respaldo con contraseña.',
    'Les rapports TXT et JSON ne sont pas chiffrés. Pour restaurer votre session plus tard, créez une sauvegarde protégée par mot de passe.',
  ],
  data: ['Structured data', 'Datos estructurados', 'Données structurées'],
} satisfies Record<string, [string, string, string]>

export type Key = keyof typeof words
export type T = (key: Key) => string
export const translate =
  (lang: Lang): T =>
  (key) =>
    words[key][languages.indexOf(lang)]
