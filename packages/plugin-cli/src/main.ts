#!/usr/bin/env node
import path from 'node:path'
import {
  buildArtifact,
  createBlock,
  createCatalogProvider,
  createProductType,
  createRenderer,
  packArtifact,
  validateArtifact,
} from './index'

const parseOptions = (args: string[]) => {
  const positional: string[] = []
  const options: Record<string, string | boolean> = {}
  for (let index = 0; index < args.length; index += 1) {
    const item = args[index]
    if (!item.startsWith('--')) positional.push(item)
    else if (item === '--force') options.force = true
    else {
      const [key, inline] = item.slice(2).split('=')
      options[key] = inline ?? args[++index] ?? ''
    }
  }
  return { positional, options }
}

const usage = `Emporion Plugin CLI

emporion create block --id <id> [--name <name>] [--target <dir>]
emporion create catalog-provider --id <id>
emporion create product-type --id <id>
emporion create renderer --id <id>
emporion validate [dir]
emporion build [dir]
emporion pack [dir] [--out file.zip]
emporion inspect [dir]`

export const runCli = async (argv = process.argv.slice(2)): Promise<void> => {
  const { positional, options } = parseOptions(argv)
  const [command, subcommand] = positional
  const target = path.resolve(String(positional[1] || '.'))
  if (command === 'create') {
    const id = String(options.id || '')
    if (!id) throw new Error('--id is required')
    const input = {
      id,
      name: options.name ? String(options.name) : undefined,
      target: options.target ? path.resolve(String(options.target)) : undefined,
      force: options.force === true,
    }
    const creators = {
      block: createBlock,
      'catalog-provider': createCatalogProvider,
      'product-type': createProductType,
      renderer: createRenderer,
    }
    const creator = creators[subcommand as keyof typeof creators]
    if (!creator) throw new Error(`Unsupported create target "${subcommand}"`)
    console.log(await creator(input))
    return
  }
  if (command === 'build') {
    console.log((await buildArtifact(target)) ?? 'No build step required')
    return
  }
  if (command === 'validate' || command === 'inspect') {
    const validation = validateArtifact(target)
    if (command === 'inspect') console.log(JSON.stringify(validation, null, 2))
    else {
      for (const warning of validation.warnings) console.warn(`warning: ${warning}`)
      for (const error of validation.errors) console.error(`error: ${error}`)
      console.log(validation.valid ? 'Artifact is valid' : 'Artifact is invalid')
    }
    if (!validation.valid) process.exitCode = 1
    return
  }
  if (command === 'pack') {
    console.log(packArtifact(target, options.out ? String(options.out) : undefined))
    return
  }
  console.log(usage)
  if (command && command !== 'help' && command !== '--help') process.exitCode = 1
}

runCli().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
