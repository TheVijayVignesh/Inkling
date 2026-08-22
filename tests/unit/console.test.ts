import { describe, expect, it } from 'vitest';
import { consoleSupport } from '../../src/lib/ide/consoleSupport';
import { snippetFiles } from '../../src/lib/lesson/snippet';

describe('console support for a repo', () => {
  it('ES module repo: a runnable sample import, no packages', () => {
    const s = consoleSupport({ 'src/index.js': 'export function sortSlots() {}\n', 'README.md': '# x' });
    expect(s).toEqual({ example: "import { sortSlots } from './src/index.js';", commonJs: false, packages: [] });
  });
  it('CommonJS repo: a require sample and the packages it cannot load', () => {
    const s = consoleSupport({
      'lib/index.js': "var parse = require('./parse');\nmodule.exports = { parse };\n",
      'lib/parse.js': "module.exports = function () {};\n",
      'test/parse.js': "var test = require('tape');\nvar fs = require('node:fs');\n",
    });
    expect(s.commonJs).toBe(true);
    expect(s.example).toBe("const lib = require('./lib/index');");
    expect(s.packages).toEqual(['fs', 'tape']);
  });
});

describe('multi-file lesson snippets', () => {
  it('splits a // name.js listing into modules with the last file as entry', () => {
    const f = snippetFiles('// counter.js\nexport let count = 0;\n\n// main.js\nimport { count } from "./counter.js";\nconsole.log(count);\n');
    expect(f).toEqual({ entry: 'import { count } from "./counter.js";\nconsole.log(count);\n', modules: { 'counter.js': 'export let count = 0;\n' } });
  });
  it('leaves ordinary snippets alone (a leading comment is not a file listing)', () => {
    expect(snippetFiles('const a = 1;\n// note.js\nconsole.log(a);')).toBeNull();
    expect(snippetFiles('// only.js\nconsole.log(1);')).toBeNull();
  });
});
