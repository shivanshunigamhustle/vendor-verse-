const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')

const root = path.resolve(__dirname, '../..')
const requireBackend = createRequire(path.join(root, 'backend/package.json'))
const yaml = requireBackend('js-yaml')
const contracts = path.join(root, 'packages/api-contract')
const methods = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'])

function validate(document) {
  const errors = []
  const fail = (location, message) => errors.push(`${location}: ${message}`)
  if (!/^3\.1\.\d+$/.test(document?.openapi || '')) fail('openapi', 'expected an OpenAPI 3.1 version')
  if (!document?.info?.title || !document?.info?.version) fail('info', 'title and version are required')
  if (!document?.paths || typeof document.paths !== 'object') fail('paths', 'paths object is required')

  function resolve(ref) {
    if (!ref.startsWith('#/')) return undefined
    return ref.slice(2).split('/').map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'))
      .reduce((target, part) => target && typeof target === 'object' ? target[part] : undefined, document)
  }
  function walk(value, location) {
    if (!value || typeof value !== 'object') return
    if (typeof value.$ref === 'string') {
      if (!value.$ref.startsWith('#/')) fail(location, `unsupported external reference ${value.$ref}`)
      else {
        const parts = value.$ref.slice(2).split('/').map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'))
        let target = document
        for (const part of parts) {
          if (!target || typeof target !== 'object' || !Object.hasOwn(target, part)) {
            fail(location, `unresolved reference ${value.$ref}`)
            break
          }
          target = target[part]
        }
      }
    }
    for (const [key, child] of Object.entries(value)) walk(child, `${location}/${key}`)
  }
  walk(document, '#')

  const ids = new Set()
  for (const [route, item] of Object.entries(document?.paths || {})) {
    if (!route.startsWith('/')) fail(route, 'path must start with /')
    for (const [method, operation] of Object.entries(item || {})) {
      if (!methods.has(method)) continue
      const location = `${method.toUpperCase()} ${route}`
      if (!operation || typeof operation !== 'object') { fail(location, 'operation must be an object'); continue }
      if (operation.operationId) {
        if (ids.has(operation.operationId)) fail(location, `duplicate operationId ${operation.operationId}`)
        ids.add(operation.operationId)
      }
      if (!operation.responses || !Object.keys(operation.responses).length) fail(location, 'at least one response is required')
      const params = [...(item.parameters || []), ...(operation.parameters || [])]
        .map(param => param.$ref ? resolve(param.$ref) : param).filter(Boolean)
      for (const [, name] of route.matchAll(/\{([^}]+)\}/g)) {
        if (!params.some(param => param.in === 'path' && param.name === name && param.required === true)) {
          fail(location, `path parameter ${name} must be declared and required`)
        }
      }
    }
  }
  return errors
}

const files = fs.readdirSync(contracts).filter(file => file.endsWith('.openapi.yaml')).sort()
test('contract directory contains OpenAPI files', () => assert.ok(files.length > 0))
for (const file of files) {
  test(file, () => {
    const document = yaml.load(fs.readFileSync(path.join(contracts, file), 'utf8'))
    assert.deepEqual(validate(document), [])
  })
}

test('validator detects broken references, duplicate IDs and missing path parameters', () => {
  const errors = validate({ openapi: '3.1.0', info: { title: 'Test', version: '1' }, paths: {
    '/things/{id}': { get: { operationId: 'same', responses: { 200: { $ref: '#/missing' } } }, post: { operationId: 'same', responses: { 200: {} } } },
  } })
  assert.ok(errors.some(error => error.includes('unresolved reference')))
  assert.ok(errors.some(error => error.includes('duplicate operationId')))
  assert.ok(errors.some(error => error.includes('path parameter id')))
})
