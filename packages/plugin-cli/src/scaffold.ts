import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { CreateOptions } from './types'

const ID_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/

const titleCase = (id: string): string =>
  id.split('-').map((part) => part ? `${part[0].toUpperCase()}${part.slice(1)}` : '').join(' ')

const prepare = async (kind: string, options: CreateOptions): Promise<string> => {
  if (!ID_PATTERN.test(options.id)) throw new Error('ID must be lowercase kebab-case')
  const root = path.resolve(options.cwd ?? process.cwd(), options.target ?? options.id)
  if (existsSync(root)) {
    if (!options.force) throw new Error(`Target already exists: ${root}`)
    await rm(root, { recursive: true, force: true })
  }
  await mkdir(path.join(root, 'src'), { recursive: true })
  await writeFile(path.join(root, 'README.md'), `# ${options.name ?? titleCase(options.id)}\n\nEmporion ${kind} SDK v1 artifact.\n`, 'utf8')
  return root
}

const writeJson = (filePath: string, value: unknown): Promise<void> =>
  writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8')

export const createBlock = async (options: CreateOptions): Promise<string> => {
  const root = await prepare('block provider', options)
  const name = options.name ?? titleCase(options.id)
  await writeJson(path.join(root, 'manifest.json'), {
    manifestSchemaVersion: '1.0',
    id: options.id,
    name,
    version: '1.0.0',
    platformApiVersion: '1.0.0',
    minRunnerVersion: '1.0.0',
    entry: 'index.cjs',
    hostService: 'cms-service',
    capabilities: [`block-provider:${options.id}@v1`],
    requestedPermissions: { externalHosts: [], data: [] },
    blockMetadata: {
      type: options.id,
      category: 'content',
      label: name,
      runtimeMode: 'storefront-runtime',
      storefrontLayout: 'contained',
      version: '1.0.0',
      configVersion: 1,
      defaultConfig: { title: name },
      schema: {
        type: 'object',
        required: ['title'],
        properties: {
          title: {
            type: 'string',
            title: 'Title',
            default: name,
            'x-builder': { fieldType: 'text' },
          },
        },
      },
    },
  })
  await writeFile(
    path.join(root, 'src', 'index.ts'),
    `import { defineBlockRenderer } from '@emporion/plugin-sdk'\n\nexport const { render } = defineBlockRenderer<{ title: string }, Record<string, never>>({\n  render(props) {\n    const title = String(props.title).replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character] ?? character)\n    return \`<section><h2>\${title}</h2></section>\`\n  },\n})\n`,
    'utf8',
  )
  return root
}

export const createCatalogProvider = async (options: CreateOptions): Promise<string> => {
  const root = await prepare('catalog field provider', options)
  const name = options.name ?? titleCase(options.id)
  await writeJson(path.join(root, 'manifest.json'), {
    manifestSchemaVersion: '1.0',
    id: options.id,
    name,
    version: '1.0.0',
    platformApiVersion: '1.0.0',
    minRunnerVersion: '1.0.0',
    entry: 'index.cjs',
    hostService: 'catalog-service',
    capabilities: [`catalog-field-provider:${options.id}@v1`],
    requestedPermissions: { externalHosts: [], data: [] },
    catalogMetadata: {
      productType: { key: options.id, displayLabel: name },
      productFields: [{ id: 'example', displayLabel: 'Example', type: 'text' }],
      layoutSections: [],
    },
  })
  await writeFile(path.join(root, 'src', 'index.ts'), 'export default {}\n', 'utf8')
  return root
}

export const createProductType = async (options: CreateOptions): Promise<string> => {
  const root = await prepare('Product Type package', options)
  const name = options.name ?? titleCase(options.id)
  await writeJson(path.join(root, 'manifest.json'), {
    formatVersion: '1.0',
    type: 'product-type-package',
    productTypeKey: options.id,
    displayLabel: name,
    version: '1.0.0',
    includesRenderers: false,
    bundledRenderers: [],
  })
  await writeJson(path.join(root, 'product-type.json'), {
    key: options.id,
    displayLabel: name,
    version: '1.0.0',
    fields: [{ id: 'example', displayLabel: 'Example', type: 'text' }],
    layoutSections: [],
  })
  await rm(path.join(root, 'src'), { recursive: true, force: true })
  return root
}

export const createRenderer = async (options: CreateOptions): Promise<string> => {
  const root = await prepare('field renderer', options)
  const name = options.name ?? titleCase(options.id)
  await writeJson(path.join(root, 'manifest.json'), {
    formatVersion: '1.0',
    type: 'renderer-package',
    rendererKey: options.id,
    name,
    description: `${name} field renderer`,
    version: '1.0.0',
    entry: 'index.cjs',
    supportedFieldTypes: ['text'],
    surfaces: ['storefront'],
  })
  await writeFile(
    path.join(root, 'src', 'index.ts'),
    `import { defineFieldRenderer } from '@emporion/plugin-sdk'\n\nexport const { render } = defineFieldRenderer({\n  render(input) {\n    const value = String(input.value ?? '').replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character] ?? character)\n    return \`<span>\${value}</span>\`\n  },\n})\n`,
    'utf8',
  )
  return root
}
