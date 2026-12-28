// The symbol index for Rust files (scripts/indexing/rs-index.mjs: the Lezer Rust grammar), merged by scripts/indexing/content-index.mjs.
import { describe, expect, it } from 'vitest';
import { buildContentIndex, innermostAt } from '../../scripts/indexing/content-index.mjs';
import { indexRustFiles, isRustFile } from '../../scripts/indexing/rs-index.mjs';
import { findDefinition } from '../../src/lib/ide/symbols';
import { symbolDepths } from '../../src/lib/ide/outline';
import type { Repo, SymbolIndex } from '../../src/lib/types';

const files: Record<string, string> = {
  'Cargo.toml': '[package]\nname = "calc"\nversion = "0.1.0"\nedition = "2024"\n',
  'src/main.rs': [
    'mod lexer;',
    'use crate::lexer::{Token, lex as tokenize};',
    'use std::collections::HashMap;',
    '',
    'fn main() {',
    '    let toks: Vec<Token> = tokenize("1+2");',
    '    println!("{}", toks.len());',
    '}',
  ].join('\n'),
  'src/lexer.rs': [
    '/// A token.',
    '#[derive(Debug, Clone)]',
    'pub enum Token {',
    '    Num(i64),',
    '    Plus,',
    '}',
    '',
    'pub struct Lexer { pos: usize }',
    '',
    'impl Lexer {',
    '    pub fn new() -> Self { Lexer { pos: 0 } }',
    '    fn bump(&mut self) { self.pos += 1; }',
    '}',
    '',
    'pub trait Scan { fn scan(&self) -> usize; }',
    'impl Scan for Lexer { fn scan(&self) -> usize { self.pos } }',
    'impl std::fmt::Display for Lexer {',
    '    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result { write!(f, "{}", self.pos) }',
    '}',
    '',
    'pub fn lex(s: &str) -> Vec<Token> {',
    '    let mut l = Lexer::new();',
    '    l.bump();',
    '    s.chars().map(|_| Token::Plus).collect()',
    '}',
    '',
    'macro_rules! sq { ($x:expr) => { $x * $x }; }',
    'pub const LIMIT: usize = 8;',
    'type Tokens = Vec<Token>;',
    '',
    '#[cfg(test)]',
    'mod tests {',
    '    use super::*;',
    '    #[test]',
    '    fn lexes() { assert_eq!(lex("+").len(), sq!(1)); }',
    '}',
  ].join('\n'),
};

describe('rs-index', () => {
  const idx = indexRustFiles(files);
  const sym = (file: string, name: string, parent?: string) => idx[file].symbols.find((s) => s.name === name && (parent === undefined || s.parent === parent));

  it('indexes only .rs files', () => {
    expect(Object.keys(idx).sort()).toEqual(['src/lexer.rs', 'src/main.rs']);
    expect(isRustFile('a/b.rs') && !isRustFile('Cargo.toml')).toBe(true);
  });

  it('finds items with their kinds, ranges (attributes and doc comments included) and pub', () => {
    expect(sym('src/lexer.rs', 'Token')).toEqual({ name: 'Token', kind: 'enum', range: [1, 6], exported: true });
    expect(sym('src/lexer.rs', 'Plus')).toMatchObject({ kind: 'variable', parent: 'Token', range: [5, 5] });
    expect(sym('src/lexer.rs', 'Lexer')).toMatchObject({ kind: 'struct', exported: true });
    expect(sym('src/lexer.rs', 'pos')).toMatchObject({ kind: 'variable', parent: 'Lexer', exported: false });
    expect(sym('src/lexer.rs', 'new')).toMatchObject({ kind: 'method', parent: 'Lexer', exported: true, range: [11, 11] });
    expect(sym('src/lexer.rs', 'bump')).toMatchObject({ kind: 'method', parent: 'Lexer', exported: false });
    expect(sym('src/lexer.rs', 'Scan')).toMatchObject({ kind: 'trait' });
    expect(sym('src/lexer.rs', 'scan', 'Scan')).toMatchObject({ kind: 'method' });
    expect(sym('src/lexer.rs', 'scan', 'Lexer')).toMatchObject({ kind: 'method' });
    expect(sym('src/lexer.rs', 'fmt')).toMatchObject({ kind: 'method', parent: 'Lexer', range: [18, 18] });
    expect(sym('src/lexer.rs', 'lex')).toEqual({ name: 'lex', kind: 'function', range: [21, 25], exported: true });
    expect(sym('src/lexer.rs', 'sq')).toMatchObject({ kind: 'macro' });
    expect(sym('src/lexer.rs', 'LIMIT')).toMatchObject({ kind: 'variable', exported: true });
    expect(sym('src/lexer.rs', 'Tokens')).toMatchObject({ kind: 'typedef' });
    expect(sym('src/lexer.rs', 'tests')).toMatchObject({ kind: 'namespace', range: [31, 36] });
    expect(sym('src/lexer.rs', 'lexes')).toMatchObject({ kind: 'function', parent: 'tests', range: [34, 35] });
    expect(sym('src/main.rs', 'main')).toEqual({ name: 'main', kind: 'function', range: [5, 8], exported: false });
  });

  it('resolves mod declarations and use paths to repo files; std stays unresolved', () => {
    expect(idx['src/main.rs'].imports).toEqual([
      { source: 'mod lexer', names: ['lexer'], resolvedFile: 'src/lexer.rs' },
      { source: 'crate::lexer::Token', names: ['Token'], resolvedFile: 'src/lexer.rs' },
      { source: 'crate::lexer::lex', names: ['tokenize'], resolvedFile: 'src/lexer.rs' },
      { source: 'std::collections::HashMap', names: ['HashMap'] },
    ]);
  });

  it('records references to repo names, never the declaring token', () => {
    const refs = idx['src/lexer.rs'].refs;
    expect(refs).toContainEqual({ name: 'Lexer', line: 22, col: 17 });
    expect(refs).toContainEqual({ name: 'bump', line: 23, col: 7 });
    expect(refs.some((r) => r.name === 'lex' && r.line === 21)).toBe(false);
    expect(idx['src/main.rs'].refs).toContainEqual({ name: 'tokenize', line: 6, col: 28 });
  });

  it('works through buildContentIndex: defs, the innermost symbol, go to definition, and the outline nests methods under their type', () => {
    const index = buildContentIndex(files) as SymbolIndex;
    expect(index.defs.lex).toEqual([{ file: 'src/lexer.rs', range: [21, 25] }]);
    expect(innermostAt(index, 'src/lexer.rs', 23)).toBe('lex');
    expect(innermostAt(index, 'src/lexer.rs', 12)).toBe('bump');
    const repo = { id: 'rust-x', language: 'rust', sizeTier: 'small', files, symbolIndex: index } as Repo;
    expect(findDefinition(repo, 'src/main.rs', 'Token').map((h) => h.file)).toEqual(['src/lexer.rs']);
    const syms = index.files['src/lexer.rs'].symbols;
    const depth = Object.fromEntries(syms.map((s, i) => [`${s.parent ?? ''}.${s.name}`, symbolDepths(syms)[i]]));
    expect(depth['.Lexer']).toBe(0);
    expect(depth['Lexer.bump']).toBe(1);
    expect(depth['Scan.scan']).toBe(1);
  });
});
