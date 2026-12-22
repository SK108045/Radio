const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const ts = require('typescript')

const root = path.resolve(__dirname, '..')

function load(file, overrides = {}) {
  const module = { exports: {} }
  const output = ts.transpileModule(require('node:fs').readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText

  const localRequire = name => {
    if (name === 'server-only') return {}
    if (Object.hasOwn(overrides, name)) return overrides[name]
    return require(name)
  }

  new Function('require', 'module', 'exports', output)(localRequire, module, module.exports)
  return module.exports
}

test('private artist signup invitations match only their stored one-time hash', () => {
  const { digest, verifyArtistInviteToken } = load(path.join(root, 'lib/sales-security.ts'))
  const token = 'A'.repeat(43)
  const storedHash = digest(token)

  assert.equal(verifyArtistInviteToken(token, storedHash), true)
  assert.equal(verifyArtistInviteToken('B'.repeat(43), storedHash), false)
  assert.equal(verifyArtistInviteToken('short', storedHash), false)
  assert.equal(verifyArtistInviteToken(token, null), false)
  assert.equal(verifyArtistInviteToken(token, 'not-a-hash'), false)
})

test('new artist slugs are URL-safe and normalized', () => {
  const { artistSlug } = load(path.join(root, 'lib/sales-security.ts'))

  assert.equal(artistSlug('new_artist'), 'new_artist')
  assert.equal(artistSlug('THE_ARTIST_24'), 'the_artist_24')
  assert.equal(artistSlug('djkidkev'), 'djkidkev')
  assert.equal(artistSlug('new artist'), null)
  assert.equal(artistSlug('_artist'), null)
  assert.equal(artistSlug('artist_'), null)
  assert.equal(artistSlug('artist__name'), null)
  assert.equal(artistSlug('../artist'), null)
  assert.equal(artistSlug(''), null)
  assert.equal(artistSlug('a'.repeat(81)), null)
})

test('staff manager signs a scoped HttpOnly session and rejects tampering', async () => {
  const previousSecret = process.env.SALES_ARTIST_MANAGER_SECRET
  const previousNodeEnv = process.env.NODE_ENV
  const sessionCookies = new Map()
  const deletedCookies = []
  const cookieStore = {
    get: name => sessionCookies.has(name) ? { value: sessionCookies.get(name).value } : undefined,
    set: (name, value, options) => sessionCookies.set(name, { value, options }),
    delete: cookie => {
      const name = typeof cookie === 'string' ? cookie : cookie.name
      sessionCookies.delete(name)
      deletedCookies.push(cookie)
    },
  }

  process.env.SALES_ARTIST_MANAGER_SECRET = 'unit-test-only-staff-secret-minimum-32-characters'
  process.env.NODE_ENV = 'production'

  try {
    const auth = load(path.join(root, 'lib/sales-manager-auth.ts'), {
      'next/headers': { cookies: async () => cookieStore },
    })

    assert.equal(auth.isSalesManagerConfigured(), true)
    assert.equal(auth.verifySalesManagerPassword('unit-test-only-staff-secret-minimum-32-characters'), true)
    assert.equal(auth.verifySalesManagerPassword('wrong-password'), false)
    assert.equal(await auth.hasSalesManagerSession(), false)

    await auth.setSalesManagerSession()
    const issued = sessionCookies.get('rieng_artist_manager')
    assert.ok(issued)
    assert.equal(issued.options.httpOnly, true)
    assert.equal(issued.options.secure, true)
    assert.equal(issued.options.sameSite, 'strict')
    assert.equal(issued.options.path, '/sales/artist-manager')
    assert.equal(issued.options.maxAge, 8 * 60 * 60)
    assert.equal(await auth.hasSalesManagerSession(), true)

    const parts = issued.value.split('.')
    parts[2] = (parts[2][0] === 'a' ? 'b' : 'a') + parts[2].slice(1)
    cookieStore.set('rieng_artist_manager', parts.join('.'), issued.options)
    assert.equal(await auth.hasSalesManagerSession(), false)

    await auth.clearSalesManagerSession()
    assert.equal(await auth.hasSalesManagerSession(), false)
    assert.deepEqual(deletedCookies.at(-1), { name: 'rieng_artist_manager', path: '/sales/artist-manager' })
  } finally {
    if (previousSecret === undefined) delete process.env.SALES_ARTIST_MANAGER_SECRET
    else process.env.SALES_ARTIST_MANAGER_SECRET = previousSecret
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previousNodeEnv
  }
})

test('staff manager stays disabled without a strong server secret', async () => {
  const previousSecret = process.env.SALES_ARTIST_MANAGER_SECRET
  const previousNodeEnv = process.env.NODE_ENV
  const sessionCookies = new Map()
  const cookieStore = {
    get: name => sessionCookies.has(name) ? { value: sessionCookies.get(name).value } : undefined,
    set: (name, value, options) => sessionCookies.set(name, { value, options }),
    delete: name => sessionCookies.delete(typeof name === 'string' ? name : name.name),
  }

  try {
    delete process.env.SALES_ARTIST_MANAGER_SECRET
    const auth = load(path.join(root, 'lib/sales-manager-auth.ts'), {
      'next/headers': { cookies: async () => cookieStore },
    })
    assert.equal(auth.isSalesManagerConfigured(), false)
    assert.equal(auth.verifySalesManagerPassword('anything'), false)
    assert.equal(await auth.hasSalesManagerSession(), false)
    await assert.rejects(auth.setSalesManagerSession(), /Staff access is not configured/)
  } finally {
    if (previousSecret === undefined) delete process.env.SALES_ARTIST_MANAGER_SECRET
    else process.env.SALES_ARTIST_MANAGER_SECRET = previousSecret
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previousNodeEnv
  }
})
