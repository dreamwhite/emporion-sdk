import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import AdmZip from 'adm-zip'
import {
  assertHtmlSnapshot,
  createMockCategory,
  createMockProduct,
  loadCommonJsRenderer,
  runBlockRenderer,
  runFieldRenderer,
  verifyBlockConfig,
  verifyPackage,
} from './index'

test('composable package verification reports the missing contribution entry', (context) => {
  const root = mkdtempSync(path.join(tmpdir(), 'emporion-testkit-'))
  context.after(() => rmSync(root, { recursive: true, force: true }))
  const file = path.join(root, 'composable.zip')
  const zip = new AdmZip()
  zip.addFile('composable/manifest.json', readFileSync(new URL(
    '../../plugin-sdk/fixtures/composable/manifest.json', import.meta.url,
  )))
  zip.writeZip(file)
  assert.ok(verifyPackage(file).issues.some((issue) => issue.path === 'contributions[0].entry'))
  zip.addFile('composable/runtime/banner.cjs', Buffer.from('exports.render = () => "<p>banner</p>"'))
  zip.writeZip(file)
  assert.equal(verifyPackage(file).valid, true)
})

test('block renderer receives frozen mock data and HTML is sanitized', async () => {
  const html = await runBlockRenderer({
    module: {
      render(props, context) {
        assert.equal(Object.isFrozen(props), true)
        assert.equal(Object.isFrozen(context), true)
        assert.equal(Object.isFrozen(context.data.products), true)
        return `<section onclick="bad()"><h2>${props.title}</h2><p>${context.data.products[0].name}</p></section>`
      },
    },
    props: { title: 'Featured' },
    context: { data: { products: [createMockProduct()] } },
  })
  assertHtmlSnapshot(html, '<section><h2>Featured</h2><p>Product</p></section>')
})

test('field renderer and sandbox expose only the render contract', async () => {
  const sandboxModule = loadCommonJsRenderer({
    sourceCode: 'module.exports.render = function (input) { return `<span>${input.value}</span>` }',
  })
  assert.equal(sandboxModule.render({ value: 'ok' }), '<span>ok</span>')

  const html = await runFieldRenderer({
    module: { render: (input) => `<span>${String(input.value)}</span>` },
    input: {
      rendererKey: 'badge',
      field: { id: 'badge', label: 'Badge', type: 'text' },
      product: { id: 'product-1', slug: 'product' },
      value: 'A',
      context: {},
    },
  })
  assert.equal(html, '<span>A</span>')
})

test('config verification applies defaults and mock helpers are deterministic', () => {
  const result = verifyBlockConfig({
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'Default' },
        count: { type: 'number', default: 2 },
      },
    },
    input: { count: '3' },
  })
  assert.equal(result.valid, true)
  assert.deepEqual(result.config, { title: 'Default', count: 3 })
  assert.equal(createMockCategory().id, 'category-1')
})
