import { languages } from './i18n'
import type { Lang } from './model'

const words = {
  channels: ['Pricing & channels', 'Precio y canales', 'Prix et canaux'],
  create: ['Create a backup', 'Crear respaldo', 'Créer une sauvegarde'],
  restore: [
    'Restore a backup',
    'Restaurar respaldo',
    'Restaurer une sauvegarde',
  ],
  password: ['Password', 'Contraseña', 'Mot de passe'],
  repeat: [
    'Confirm password',
    'Confirmar contraseña',
    'Confirmer le mot de passe',
  ],
  noReset: [
    'Use a long, unique password. If you lose it, the file can’t be recovered.',
    'Usa una contraseña larga y única. Si la pierdes, no podrás recuperar el archivo.',
    'Choisissez un mot de passe long et unique. Si vous le perdez, vous ne pourrez pas récupérer le fichier.',
  ],
  passwordEmpty: [
    'Enter a password.',
    'Escribe una contraseña.',
    'Entrez un mot de passe.',
  ],
  mismatch: [
    'The passwords don’t match.',
    'Las contraseñas no coinciden.',
    'Les mots de passe ne correspondent pas.',
  ],
  app: [
    'Choose a backup created in IdeaProof.',
    'Elige un respaldo creado en IdeaProof.',
    'Choisissez une sauvegarde créée dans IdeaProof.',
  ],
  version: [
    'This version of the backup isn’t supported.',
    'Esta versión del respaldo no es compatible.',
    'Cette version du fichier de sauvegarde n’est pas prise en charge.',
  ],
  damaged: [
    'The password is incorrect or the file is damaged. Your session is unchanged.',
    'La contraseña es incorrecta o el archivo está dañado. Tu sesión sigue intacta.',
    'Le mot de passe est incorrect ou le fichier est endommagé. Votre session est intacte.',
  ],
  unavailable: [
    'Encryption is unavailable. Use a browser with Web Crypto over HTTPS or open the installed app.',
    'El cifrado no está disponible. Usa un navegador con Web Crypto en HTTPS o abre la app instalada.',
    'Le chiffrement n’est pas disponible. Utilisez un navigateur compatible avec Web Crypto sur HTTPS ou ouvrez l’appli installée.',
  ],
  error: [
    'Couldn’t create the backup. Your session is unchanged.',
    'No se pudo crear el respaldo. Tu sesión sigue intacta.',
    'Impossible de créer la sauvegarde. Votre session est intacte.',
  ],
  select: [
    'Choose at least one idea.',
    'Selecciona al menos una idea.',
    'Sélectionnez au moins une idée.',
  ],
  ideas: ['Ideas to include', 'Ideas a incluir', 'Idées à inclure'],
  resources: [
    'Each file includes the selected idea details, prices, costs, available hours, budget, currency and conversion history.',
    'Incluye los detalles, precios y costos de las ideas elegidas, horas disponibles, presupuesto, moneda e historial de conversiones.',
    'Le fichier contient les détails, les prix et les coûts des idées choisies, les heures disponibles, le budget, la devise et l’historique des conversions.',
  ],
  include: ['Also include', 'Incluir también', 'Inclure aussi'],
  matrix: [
    'Matrix, weights and evidence',
    'Matriz, pesos y evidencia',
    'Matrice, pondération et observations',
  ],
  plans: [
    '30-day plans and rules',
    'Planes de 30 días y reglas',
    'Plans de 30 jours et règles',
  ],
  lab: ['Channel assumptions', 'Supuestos por canal', 'Hypothèses par canal'],
  experiments: ['Experiments', 'Experimentos', 'Tests'],
  testHint: [
    'Selected experiments keep their notes and past results, even if you omit the current matrix.',
    'Los experimentos elegidos conservan sus notas y resultados anteriores aunque excluyas la matriz actual.',
    'Les tests choisis conservent leurs notes et leurs résultats antérieurs, même si vous excluez la matrice actuelle.',
  ],
  download: [
    'Download backup',
    'Descargar respaldo',
    'Télécharger la sauvegarde',
  ],
  file: [
    'Choose a .ideaproof file',
    'Elegir archivo .ideaproof',
    'Choisir un fichier .ideaproof',
  ],
  missingFile: [
    'Select a backup file.',
    'Selecciona un archivo de respaldo.',
    'Sélectionnez un fichier de sauvegarde.',
  ],
  private: [
    'The file opens on this device. You’ll see its contents before you decide whether to replace your session.',
    'El archivo se abre en este dispositivo. Podrás revisar el contenido antes de decidir si reemplazas tu sesión.',
    'Le fichier s’ouvre sur cet appareil. Vous pourrez vérifier son contenu avant de décider de remplacer votre session.',
  ],
  preview: ['Review backup', 'Revisar respaldo', 'Vérifier la sauvegarde'],
  previewTitle: [
    'What will be restored',
    'Lo que se restaurará',
    'Contenu à restaurer',
  ],
  warning: [
    'Replacing the session removes everything currently open, including any ideas or sections missing from the file.',
    'Al reemplazar la sesión se perderá todo lo que tienes abierto, incluidas las ideas y secciones que no estén en el archivo.',
    'Le remplacement effacera la session ouverte, y compris les idées et les sections absentes du fichier.',
  ],
  saved: [
    'Saving is on. This also replaces the saved copy in this browser.',
    'El guardado está activo. También se reemplazará la copia de este navegador.',
    'L’enregistrement est activé. La copie enregistrée dans ce navigateur sera aussi remplacée.',
  ],
  memory: [
    'Your restored session will stay in memory only.',
    'La sesión restaurada quedará solo en memoria.',
    'La session restaurée restera en mémoire seulement.',
  ],
  confirm: ['Replace session', 'Reemplazar sesión', 'Remplacer la session'],
  working: [
    'Working locally…',
    'Procesando en el dispositivo…',
    'Traitement sur cet appareil…',
  ],
  included: ['Included', 'Incluido', 'Inclus'],
  notIncluded: ['Not included', 'No incluido', 'Non inclus'],
  pending: ['Pending', 'Pendiente', 'En cours'],
  completed: ['Completed', 'Concluido', 'Terminé'],
} satisfies Record<string, [string, string, string]>
export function backupCopy(lang: Lang) {
  return (key: keyof typeof words) => words[key][languages.indexOf(lang)]
}
