const MAGIC = new Uint8Array([
  0x49, 0x44, 0x45, 0x41, 0x50, 0x52, 0x4f, 0x4f, 0x46,
])
const FORMAT_VERSION = 1
const SALT_LENGTH = 16
const IV_LENGTH = 12
const TAG_LENGTH_BITS = 128
const TAG_LENGTH_BYTES = TAG_LENGTH_BITS / 8
const ITERATIONS = 600_000
const VERSION_OFFSET = MAGIC.byteLength
const SALT_OFFSET = VERSION_OFFSET + 1
const IV_OFFSET = SALT_OFFSET + SALT_LENGTH
const HEADER_LENGTH = IV_OFFSET + IV_LENGTH
const MIN_FILE_LENGTH = HEADER_LENGTH + TAG_LENGTH_BYTES
const DAMAGED_MESSAGE = 'Backup is damaged or the password is incorrect.'

const encoder = new TextEncoder()

export type BackupErrorCode =
  'app' | 'version' | 'password' | 'damaged' | 'unavailable'

export class BackupError extends Error {
  readonly code: BackupErrorCode

  constructor(code: BackupErrorCode, message: string) {
    super(message)
    this.name = 'BackupError'
    this.code = code
  }
}

function invalidPassword(): BackupError {
  return new BackupError('password', 'A non-empty password is required.')
}

function damagedBackup(): BackupError {
  return new BackupError('damaged', DAMAGED_MESSAGE)
}

function unavailableCrypto(): BackupError {
  return new BackupError(
    'unavailable',
    'Secure browser cryptography is unavailable.',
  )
}

function validatePassword(password: string): void {
  if (typeof password !== 'string' || password.length === 0)
    throw invalidPassword()
}

function getWebCrypto(): Crypto {
  const webCrypto = globalThis.crypto
  if (
    !webCrypto ||
    !webCrypto.subtle ||
    typeof webCrypto.getRandomValues !== 'function'
  ) {
    throw unavailableCrypto()
  }
  return webCrypto
}

function copyBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy
}

function copyBuffer(bytes: Uint8Array): ArrayBuffer {
  return copyBytes(bytes).buffer
}

function randomBytes(
  webCrypto: Crypto,
  length: number,
): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(length)
  webCrypto.getRandomValues(bytes)
  return bytes
}

async function deriveBackupKey(
  webCrypto: Crypto,
  password: string,
  salt: Uint8Array,
  usages: KeyUsage[],
): Promise<CryptoKey> {
  const passwordKey = await webCrypto.subtle.importKey(
    'raw',
    copyBuffer(encoder.encode(password)),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return webCrypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: copyBuffer(salt),
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    passwordKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usages,
  )
}

function equalPrefix(bytes: Uint8Array, prefix: Uint8Array): boolean {
  if (bytes.byteLength < prefix.byteLength) return false
  for (let index = 0; index < prefix.byteLength; index += 1) {
    if (bytes[index] !== prefix[index]) return false
  }
  return true
}

export async function sealBackup(
  plaintext: string,
  password: string,
): Promise<Uint8Array<ArrayBuffer>> {
  validatePassword(password)
  if (typeof plaintext !== 'string')
    throw new TypeError('Backup plaintext must be a string.')

  let webCrypto: Crypto
  try {
    webCrypto = getWebCrypto()
  } catch (error) {
    if (error instanceof BackupError) throw error
    throw unavailableCrypto()
  }

  try {
    const salt = randomBytes(webCrypto, SALT_LENGTH)
    const iv = randomBytes(webCrypto, IV_LENGTH)
    const header = new Uint8Array(HEADER_LENGTH)
    header.set(MAGIC, 0)
    header[VERSION_OFFSET] = FORMAT_VERSION
    header.set(salt, SALT_OFFSET)
    header.set(iv, IV_OFFSET)

    const key = await deriveBackupKey(webCrypto, password, salt, ['encrypt'])
    const ciphertext = await webCrypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: copyBuffer(iv),
        additionalData: copyBuffer(header),
        tagLength: TAG_LENGTH_BITS,
      },
      key,
      copyBuffer(encoder.encode(plaintext)),
    )

    const file = new Uint8Array(HEADER_LENGTH + ciphertext.byteLength)
    file.set(header, 0)
    file.set(new Uint8Array(ciphertext), HEADER_LENGTH)
    return file
  } catch {
    throw unavailableCrypto()
  }
}

export async function openBackup(
  bytes: Uint8Array,
  password: string,
): Promise<string> {
  validatePassword(password)

  let file: Uint8Array<ArrayBuffer>
  try {
    if (!(bytes instanceof Uint8Array)) throw damagedBackup()
    file = copyBytes(bytes)
  } catch {
    throw damagedBackup()
  }

  if (file.byteLength < MAGIC.byteLength) throw damagedBackup()
  if (!equalPrefix(file, MAGIC)) {
    throw new BackupError('app', 'This file is not an IdeaProof backup.')
  }
  if (file.byteLength <= VERSION_OFFSET) throw damagedBackup()
  if (file[VERSION_OFFSET] !== FORMAT_VERSION) {
    throw new BackupError(
      'version',
      'This IdeaProof backup version is not supported.',
    )
  }
  if (file.byteLength < MIN_FILE_LENGTH) throw damagedBackup()

  let webCrypto: Crypto
  try {
    webCrypto = getWebCrypto()
  } catch (error) {
    if (error instanceof BackupError) throw error
    throw unavailableCrypto()
  }

  const header = file.subarray(0, HEADER_LENGTH)
  const salt = file.subarray(SALT_OFFSET, IV_OFFSET)
  const iv = file.subarray(IV_OFFSET, HEADER_LENGTH)
  const ciphertext = file.subarray(HEADER_LENGTH)

  let key: CryptoKey
  try {
    key = await deriveBackupKey(webCrypto, password, salt, ['decrypt'])
  } catch {
    throw unavailableCrypto()
  }

  try {
    const plaintext = await webCrypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: copyBuffer(iv),
        additionalData: copyBuffer(header),
        tagLength: TAG_LENGTH_BITS,
      },
      key,
      copyBuffer(ciphertext),
    )
    return new TextDecoder('utf-8', { fatal: true }).decode(plaintext)
  } catch {
    throw damagedBackup()
  }
}
