import { languages } from './i18n'
import type { Lang } from './model'

const words = {
  create: [
    'Save next experiment',
    'Guardar próximo experimento',
    'Enregistrer le prochain test',
  ],
  next: ['Next experiment', 'Próximo experimento', 'Prochain test'],
  intro: [
    'Decide what you’ll try and what would count as a success.',
    'Define qué vas a probar y cómo sabrás si funcionó.',
    'Précisez ce que vous allez essayer et ce qui vous permettra de juger du résultat.',
  ],
  edit: ['Edit experiment', 'Editar experimento', 'Modifier le test'],
  remove: ['Delete experiment', 'Borrar experimento', 'Supprimer le test'],
  removeHint: [
    'This removes the entry. Evidence and ratings already applied to the matrix stay in place.',
    'Se borrará el registro. La matriz conservará la evidencia y las calificaciones que ya aplicaste.',
    'Cette entrée sera supprimée. Les observations et les notes déjà ajoutées à la matrice seront conservées.',
  ],
  log: ['Record result', 'Registrar resultado', 'Consigner le résultat'],
  history: ['Experiment log', 'Registro de experimentos', 'Journal des tests'],
  action: ['What will you do?', '¿Qué vas a hacer?', 'Qu’allez-vous faire?'],
  example: [
    'Talk to potential customers',
    'Hablar con posibles clientes',
    'Discuter avec des clients potentiels',
  ],
  day: ['Experiment date', 'Fecha del experimento', 'Date du test'],
  limit: ['Spending limit', 'Tope de gasto', 'Plafond de dépenses'],
  planCap: ['30-day limit', 'Tope de 30 días', 'Plafond sur 30 jours'],
  raise: [
    'Raise the 30-day limit to',
    'Subir el tope de 30 días a',
    'Porter le plafond sur 30 jours à',
  ],
  signal: ['Success signal', 'Señal de éxito', 'Signe de réussite'],
  signalHint: [
    'Someone asks for a written quote',
    'Alguien pide una cotización por escrito',
    'Une personne demande une soumission écrite',
  ],
  rules: [
    'Your decision rule',
    'Tu regla de decisión',
    'Votre règle de décision',
  ],
  met: ['If the signal appears', 'Si se cumple', 'Si le signe est observé'],
  missed: ['If it doesn’t', 'Si no se cumple', 'Sinon'],
  unclear: ['If it’s unclear', 'Si no es concluyente', 'En cas de doute'],
  choose: ['Choose', 'Elige', 'Choisir'],
  errorAction: [
    'Describe a concrete action.',
    'Escribe una acción concreta.',
    'Indiquez une action précise.',
  ],
  errorDate: [
    'Enter a valid date.',
    'Indica una fecha válida.',
    'Entrez une date valide.',
  ],
  errorCap: [
    'Enter a valid amount of zero or more.',
    'Escribe un monto válido de cero o más.',
    'Entrez un montant valide égal ou supérieur à zéro.',
  ],
  errorBudget: [
    'This exceeds the budget. Set a budget first or enter a lower limit.',
    'Rebasas el presupuesto. Define uno o reduce el tope.',
    'Ce montant dépasse le budget. Fixez un budget ou réduisez le plafond.',
  ],
  errorSignal: [
    'Describe an observable sign of success.',
    'Escribe una señal de éxito que puedas observar.',
    'Indiquez un signe de réussite observable.',
  ],
  errorDecisions: [
    'Choose what to do for each outcome.',
    'Elige qué hacer para cada resultado.',
    'Choisissez quoi faire dans chaque cas.',
  ],
  errorRaise: [
    'Confirm the new 30-day limit or reduce the amount.',
    'Confirma el nuevo tope de 30 días o reduce el monto.',
    'Confirmez le nouveau plafond sur 30 jours ou réduisez le montant.',
  ],
  stale: [
    'The original limit is outside the current plan. Edit the experiment before spending.',
    'El tope original ya no cabe en el plan actual. Edita el experimento antes de gastar.',
    'Le plafond initial ne respecte plus le plan actuel. Modifiez le test avant de dépenser.',
  ],
  changed: [
    'The currency changed. Enter a new limit in the current currency.',
    'Cambió la moneda. Escribe otro tope en la moneda actual.',
    'La devise a changé. Indiquez un nouveau plafond dans la devise actuelle.',
  ],
  calendar: [
    'Add to calendar',
    'Llevar al calendario',
    'Ajouter au calendrier',
  ],
  download: ['Download .ics', 'Descargar .ics', 'Télécharger le .ics'],
  time: ['Local time', 'Hora local', 'Heure locale'],
  zone: ['Time zone', 'Zona horaria', 'Fuseau horaire'],
  alarm: [
    'Include a calendar alert',
    'Incluir alarma del calendario',
    'Ajouter une alerte au calendrier',
  ],
  minutes: [
    'Minutes before the event (0 for the start)',
    'Minutos antes del evento (0 para el inicio)',
    'Minutes avant le début (0 pour une alerte au début)',
  ],
  privacy: [
    'The title is neutral. Your idea, action, amounts and notes stay out of the file.',
    'El título es neutro. El archivo omite tu idea, acción, montos y notas.',
    'Le titre est neutre. Le fichier exclut votre idée, votre action, vos montants et vos notes.',
  ],
  import: [
    'Open the file and add the event to your calendar. Your calendar handles alerts.',
    'Abre el archivo y agrega el evento a tu calendario. Tu calendario gestiona las alarmas.',
    'Ouvrez le fichier et ajoutez l’événement à votre calendrier. Celui-ci gère les alertes.',
  ],
  independent: [
    'Editing or deleting this experiment won’t change a calendar event you’ve imported.',
    'Editar o borrar el experimento no cambia la copia importada al calendario.',
    'Si vous modifiez ou supprimez ce test, la copie importée dans votre calendrier restera intacte.',
  ],
  badTime: [
    'Enter a valid date and time for this time zone.',
    'Elige una fecha y hora válidas en esta zona horaria.',
    'Choisissez une date et une heure valides dans ce fuseau horaire.',
  ],
  badAlarm: [
    'Enter a whole number of minutes, zero or more.',
    'Indica los minutos con un número entero de cero o más.',
    'Entrez un nombre entier de minutes égal ou supérieur à zéro.',
  ],
  remember: [
    'Save this session on this device',
    'Guardar esta sesión en este dispositivo',
    'Enregistrer cette session sur cet appareil',
  ],
  rememberHint: [
    'Includes all ideas, amounts, notes and future changes in this browser. Anyone using this profile can see them.',
    'Incluye todas las ideas, montos, notas y cambios posteriores en este navegador. Quien use este perfil podrá verlos.',
    'Ce navigateur conservera les idées, les montants, les notes et les modifications à venir. Les personnes qui utilisent ce profil pourront les voir.',
  ],
  saved: [
    'Saved on this device',
    'Guardado en este dispositivo',
    'Enregistré sur cet appareil',
  ],
  forget: [
    'Delete saved copy',
    'Borrar copia del dispositivo',
    'Supprimer la copie locale',
  ],
  forgetHint: [
    'This stops automatic saving and removes the local copy. Your work stays in this tab until you close or reload it.',
    'Se desactivará el guardado y se borrará la copia local. Tu trabajo seguirá en esta pestaña hasta que la cierres o recargues.',
    'L’enregistrement automatique cessera et la copie locale sera supprimée. Votre travail restera dans cet onglet jusqu’à sa fermeture ou son rechargement.',
  ],
  clear: [
    'Clear experiment log',
    'Borrar registros de experimentos',
    'Effacer le journal des tests',
  ],
  clearHint: [
    'Remove pending and completed experiments for all ideas, including the copy saved in this browser. Ideas, applied ratings, evidence and preferences stay as they are.',
    'Se borrarán los experimentos pendientes y concluidos de todas las ideas, incluso de la copia de este navegador. Se conservan las ideas, las calificaciones aplicadas, la evidencia y las preferencias.',
    'Les tests en cours et terminés de toutes les idées seront effacés, y compris dans la copie de ce navigateur. Les idées, les notes attribuées, les observations et les préférences seront conservées.',
  ],
  storageError: [
    'The browser couldn’t update the local copy. It may still contain older data. Export your changes before reloading.',
    'El navegador no pudo actualizar la copia local. Puede conservar datos anteriores. Exporta los cambios antes de recargar.',
    'Le navigateur n’a pas pu mettre à jour la copie locale. Elle peut contenir des données antérieures. Exportez vos modifications avant de recharger la page.',
  ],
  readError: [
    'Couldn’t read the saved session. The sample is open.',
    'No se pudo leer la sesión guardada. Se abrió el ejemplo.',
    'Impossible de lire la session enregistrée. L’exemple est ouvert.',
  ],
  result: ['Result', 'Resultado', 'Résultat'],
  notes: ['What happened', 'Qué ocurrió', 'Ce qui s’est passé'],
  before: ['Before', 'Antes', 'Avant'],
  after: ['After', 'Después', 'Après'],
  recommendation: ['Recommendation', 'Recomendación', 'Recommandation'],
  confidence: [
    'Confidence (evidence types)',
    'Confianza (tipos de evidencia)',
    'Confiance (types d’observations)',
  ],
  outcomeMet: ['Signal observed', 'Se cumplió', 'Signe observé'],
  outcomeMissed: ['Signal not observed', 'No se cumplió', 'Signe non observé'],
  outcomeUnclear: ['Inconclusive', 'Inconcluso', 'Résultat non concluant'],
} satisfies Record<string, [string, string, string]>
export function experimentCopy(lang: Lang) {
  return (key: keyof typeof words) => words[key][languages.indexOf(lang)]
}
