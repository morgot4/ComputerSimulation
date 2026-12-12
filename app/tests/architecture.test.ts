import { readdirSync, readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { key } from '../src/domain'

test('Node without DOM and no browser imports inside core', () => {
  expect(typeof document).toBe('undefined')
  expect(key('run', 'one-pixel-v1')).toBe('one-pixel-v1')
  for (const file of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    if (/^(views|adapters)[/\\]|^main\./.test(file) || !file.endsWith('.ts')) continue
    const code = readFileSync('src/' + file, 'utf8')
    for (const [, path] of code.matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)) {
      expect(path, file).toMatch(/^\./)
      expect(path, file).not.toMatch(/\/(views|adapters|main)(\b|\/)/)
    }
  }
})
