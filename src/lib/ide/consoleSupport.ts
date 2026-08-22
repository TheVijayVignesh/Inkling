// What the console can do with a repo's files (pure, unit-tested): a sample import line for the help text, whether
// the repo is CommonJS, and the npm packages / Node built-ins it uses (the console loads those a repo bundles, M9).
const JS = /\.(m?js|cjs)$/;
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)(['"])([^'"]+)\1/g;
const EXPORT = /\bexport\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/;

export interface ConsoleSupport {
  example: string;
  commonJs: boolean;
  packages: string[];
}

export function consoleSupport(files: Record<string, string>): ConsoleSupport {
  const js = Object.keys(files).filter((f) => JS.test(f)).sort();
  const packages = new Set<string>();
  let commonJs = false;
  for (const f of js) {
    const src = files[f];
    if (/\bmodule\.exports\b|\brequire\s*\(\s*['"]/.test(src) && !/^\s*(import|export)\s/m.test(src)) commonJs = true;
    for (const m of src.matchAll(IMPORT)) {
      const spec = m[2];
      if (!spec.startsWith('.') && !spec.startsWith('/')) packages.add(spec.replace(/^node:/, '').split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/'));
    }
  }
  // Prefer an entry-like file that exports something, so the sample line actually runs.
  const pref = (f: string) => (/(^|\/)(index|main)\.m?js$/.test(f) ? 0 : /^src\//.test(f) ? 1 : 2) + (/(^|\/)tests?\//.test(f) ? 5 : 0);
  let example = '';
  for (const f of [...js].sort((a, b) => pref(a) - pref(b))) {
    const name = EXPORT.exec(files[f])?.[1];
    if (name && !commonJs) {
      example = `import { ${name} } from './${f}';`;
      break;
    }
  }
  if (!example && commonJs) {
    const main = js.find((f) => /(^|\/)index\.js$/.test(f) && !/tests?\//.test(f)) ?? js[0];
    if (main) example = `const lib = require('./${main.replace(/\.js$/, '')}');`;
  }
  return { example, commonJs, packages: [...packages].sort() };
}
