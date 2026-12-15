import { afterEach, describe, expect, it, vi } from 'vitest'
import { BackupError, openBackup, sealBackup } from '../src/backupCrypto.js'

const MAGIC = new TextEncoder().encode('IDEAPROOF')
const VERSION_OFFSET = MAGIC.byteLength
const SALT_OFFSET = VERSION_OFFSET + 1
const SALT_LENGTH = 16
const IV_OFFSET = SALT_OFFSET + SALT_LENGTH
const IV_LENGTH = 12
const HEADER_LENGTH = IV_OFFSET + IV_LENGTH

afterEach(() => {
  vi.unstubAllGlobals()
})

function bytesContain(haystack: Uint8Array, needle: Uint8Array): boolean {
  for (
    let start = 0;
    start <= haystack.byteLength - needle.byteLength;
    start += 1
  ) {
    let matches = true
    for (let index = 0; index < needle.byteLength; index += 1) {
      if (haystack[start + index] !== needle[index]) {
        matches = false
        break
      }
    }
    if (matches) return true
  }
  return false
}

async function backupError(promise: Promise<unknown>): Promise<BackupError> {
  try {
    await promise
  } catch (error) {
    expect(error).toBeInstanceOf(BackupError)
    return error as BackupError
  }
  throw new Error('Expected a BackupError.')
}

describe('encrypted backups', () => {
  it('round-trips empty and Unicode text without writing content in clear', async () => {
    const password = '  café 🔐  '
    const plaintext = JSON.stringify({
      name: 'Nube privada',
      idea: 'Café frío para oficinas 🌙',
      notes: 'αβγ, 你好, مرحبا',
    })
    const file = await sealBackup(plaintext, password)

    expect(file).toBeInstanceOf(Uint8Array)
    expect(String.fromCharCode(...file.subarray(0, MAGIC.byteLength))).toBe(
      'IDEAPROOF',
    )
    expect(file[VERSION_OFFSET]).toBe(1)
    expect(file.byteLength).toBeGreaterThan(HEADER_LENGTH)
    expect(bytesContain(file, new TextEncoder().encode('Nube privada'))).toBe(
      false,
    )
    expect(
      bytesContain(file, new TextEncoder().encode('Café frío para oficinas')),
    ).toBe(false)
    expect(await openBackup(file, password)).toBe(plaintext)
    expect(await openBackup(await sealBackup('', password), password)).toBe('')
  })

  it('uses independent random salt and IV values for each file', async () => {
    const first = await sealBackup('same text', 'password')
    const second = await sealBackup('same text', 'password')

    expect(first.subarray(SALT_OFFSET, IV_OFFSET)).not.toEqual(
      second.subarray(SALT_OFFSET, IV_OFFSET),
    )
    expect(first.subarray(IV_OFFSET, HEADER_LENGTH)).not.toEqual(
      second.subarray(IV_OFFSET, HEADER_LENGTH),
    )
  })

  it('rejects empty passwords but preserves whitespace in non-empty passwords', async () => {
    await expect(sealBackup('text', '')).rejects.toMatchObject({
      code: 'password',
    })
    const file = await sealBackup('text', ' ')
    await expect(openBackup(file, ' ')).resolves.toBe('text')
    await expect(openBackup(file, '')).rejects.toMatchObject({
      code: 'password',
    })
  })

  it('reports a foreign app and unsupported format versions separately', async () => {
    const file = await sealBackup('text', 'password')

    const foreign = new Uint8Array(file)
    foreign[0] ^= 0xff
    await expect(openBackup(foreign, 'password')).rejects.toMatchObject({
      code: 'app',
    })

    const newerVersion = new Uint8Array(file)
    newerVersion[VERSION_OFFSET] = 2
    await expect(openBackup(newerVersion, 'password')).rejects.toMatchObject({
      code: 'version',
    })
  })

  it('makes a wrong password and authentication failures indistinguishable', async () => {
    const file = await sealBackup('private backup content', 'correct horse')
    const tampered = new Uint8Array(file)
    tampered[tampered.byteLength - 1] ^= 0x01

    const wrongPasswordError = await backupError(
      openBackup(file, 'wrong horse'),
    )
    const damagedError = await backupError(
      openBackup(tampered, 'correct horse'),
    )
    expect(wrongPasswordError.code).toBe('damaged')
    expect(wrongPasswordError.message).toBe(damagedError.message)
    expect(damagedError.code).toBe('damaged')
  })

  it('authenticates salt and IV and rejects truncated or extended files', async () => {
    const file = await sealBackup('private backup content', 'password')

    const changedSalt = new Uint8Array(file)
    changedSalt[SALT_OFFSET] ^= 0x01
    await expect(openBackup(changedSalt, 'password')).rejects.toMatchObject({
      code: 'damaged',
    })

    const changedIv = new Uint8Array(file)
    changedIv[IV_OFFSET] ^= 0x01
    await expect(openBackup(changedIv, 'password')).rejects.toMatchObject({
      code: 'damaged',
    })

    await expect(
      openBackup(file.subarray(0, file.byteLength - 1), 'password'),
    ).rejects.toMatchObject({ code: 'damaged' })
    const extended = new Uint8Array(file.byteLength + 1)
    extended.set(file)
    extended[extended.byteLength - 1] = 1
    await expect(openBackup(extended, 'password')).rejects.toMatchObject({
      code: 'damaged',
    })
  })

  it('reports unavailable Web Crypto without falling back to a weaker implementation', async () => {
    const file = await sealBackup('text', 'password')
    vi.stubGlobal('crypto', undefined)
    await expect(sealBackup('text', 'password')).rejects.toMatchObject({
      code: 'unavailable',
    })
    await expect(openBackup(file, 'password')).rejects.toMatchObject({
      code: 'unavailable',
    })
  })
})
