// Build-time Tailwind CSS for the static pages in public/.
//
// The three tool pages (video, youtube, language-learning) used to load
// https://cdn.tailwindcss.com at runtime, which the production CSP blocks.
// This script compiles the same utility classes ahead of time with the
// project's installed tailwindcss 3.4 + postcss + autoprefixer, so the pages
// can reference a local stylesheet (/static-pages.css) instead.
//
// No network access: everything runs from node_modules.

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

const ENTRY = path.join(root, 'src', 'styles', 'static-pages.css')
const OUTPUT = path.join(root, 'public', 'static-pages.css')
const TAILWIND_CONFIG = path.join(root, 'tailwind.config.js')

async function main() {
  const css = await readFile(ENTRY, 'utf8')

  const result = await postcss([
    tailwindcss({ config: TAILWIND_CONFIG }),
    autoprefixer,
  ]).process(css, { from: ENTRY, to: OUTPUT })

  await mkdir(path.dirname(OUTPUT), { recursive: true })
  await writeFile(OUTPUT, result.css, 'utf8')
  console.log(`static-pages.css written (${result.css.length} bytes) to ${path.relative(root, OUTPUT)}`)
}

main().catch((err) => {
  console.error('build-static-css failed:', err)
  process.exit(1)
})
