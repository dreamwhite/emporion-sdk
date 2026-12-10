import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

export const ARTIFACT_EXCLUDED_SEGMENTS = new Set([
  'node_modules',
  '.git',
  'coverage',
  'dist',
  'src',
  'tests',
  '__tests__',
])

const EXCLUDED_FILE_PATTERNS = [
  /^\.env(?:\.|$)/,
  /\.pem$/i,
  /\.key$/i,
  /\.log$/i,
  /\.tmp$/i,
  /\.test\.[cm]?[jt]sx?$/i,
  /\.spec\.[cm]?[jt]sx?$/i,
  /\.tsbuildinfo$/i,
  /^\.DS_Store$/,
]

export const listArtifactFiles = (root: string): string[] => {
  const files: string[] = []
  const visit = (directory: string): void => {
    for (const name of readdirSync(directory).sort()) {
      if (ARTIFACT_EXCLUDED_SEGMENTS.has(name) || EXCLUDED_FILE_PATTERNS.some((pattern) => pattern.test(name))) continue
      const absolute = path.join(directory, name)
      const relative = path.relative(root, absolute).split(path.sep).join('/')
      const stat = statSync(absolute)
      if (stat.isSymbolicLink()) throw new Error(`Symbolic links are not allowed in artifacts: ${relative}`)
      if (stat.isDirectory()) visit(absolute)
      else if (stat.isFile()) files.push(relative)
    }
  }
  visit(root)
  return files.sort()
}

export const readJson = (filePath: string): Record<string, unknown> =>
  JSON.parse(readFileSync(filePath, 'utf8')) as Record<string, unknown>

export const isSafeRelativePath = (value: string): boolean => {
  if (!value || path.isAbsolute(value) || value.includes('\\')) return false
  const normalized = path.posix.normalize(value)
  return normalized !== '..' && !normalized.startsWith('../')
}
