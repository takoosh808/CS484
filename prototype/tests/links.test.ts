/* Every relative link in the project's Markdown files must point to a file that exists. */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const prototype = fileURLToPath(new URL('..', import.meta.url))
const files = [
  join(prototype, '..', 'README.md'),
  join(prototype, 'README.md'),
  ...readdirSync(join(prototype, 'docs'))
    .filter((name) => name.endsWith('.md'))
    .map((name) => join(prototype, 'docs', name)),
].filter(existsSync)

describe('documentation links', () => {
  it.each(files.map((file) => [file.slice(prototype.length) || file, file]))('%s has no broken links', (_name, file) => {
    const targets = [...readFileSync(file, 'utf8').matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1])
    const broken = targets.filter(
      (target) => !/^(https?:|#)/.test(target) && !existsSync(join(dirname(file), decodeURI(target.split('#')[0]))),
    )
    expect(broken).toEqual([])
  })
})
