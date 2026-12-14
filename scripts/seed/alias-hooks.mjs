// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Lets plain Node resolve the app's "@/…" imports (src/lib/domain/*) so the seed build runs the real assistant engine.
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const SRC = path.resolve(import.meta.dirname, '../../src')

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const rel = specifier.slice(2)
      const file = path.join(SRC, path.extname(rel) ? rel : `${rel}.js`)
      return nextResolve(pathToFileURL(file).href, context)
    }
    // extensionless relative imports inside src (Next resolves them; plain Node needs the .js)
    if (specifier.startsWith('.') && !path.extname(specifier) && context.parentURL?.includes('/src/')) {
      return nextResolve(`${specifier}.js`, context)
    }
    return nextResolve(specifier, context)
  },
})
