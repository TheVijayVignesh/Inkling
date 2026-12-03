// Nesting depth of each symbol in a file's outline, from the indexer's `parent` names.
import type { FileSymbols } from '../types';

type Sym = FileSymbols['symbols'][number];

/** Kinds that can hold members; a same-named symbol of one of these is the parent in preference to anything else. */
const CONTAINER_KINDS = new Set<Sym['kind']>(['class', 'struct', 'enum', 'namespace', 'typedef', 'template', 'trait']);

/**
 * The symbol that `s.parent` names, or undefined if this file does not define it.
 * Names collide (an out-of-class `Json::Json` constructor is `{ name: 'Json', parent: 'Json' }`),
 * so a symbol is never its own parent and a method is never anyone's: a method named like the parent is its constructor.
 */
function parentOf(symbols: Sym[], s: Sym): Sym | undefined {
  const named = symbols.filter((x) => x !== s && x.kind !== 'method' && x.name === s.parent);
  return named.find((x) => CONTAINER_KINDS.has(x.kind)) ?? named[0];
}

/**
 * Indent level per symbol: the number of `parent` links up to the top, counting a parent that is not defined in
 * this file (members of a class declared in a header sit one level in). Stops on a cycle, so bad data cannot hang the outline.
 */
export function symbolDepths(symbols: Sym[]): number[] {
  return symbols.map((s) => {
    const seen = new Set<Sym>([s]);
    let depth = 0;
    for (let cur: Sym | undefined = s; cur?.parent; ) {
      depth++;
      cur = parentOf(symbols, cur);
      if (!cur || seen.has(cur)) break;
      seen.add(cur);
    }
    return depth;
  });
}
