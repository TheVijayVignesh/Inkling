import { describe, expect, it } from 'vitest';
import { nativeListing, snippetFiles } from '../../src/lib/lesson/snippet';

describe('nativeListing: a C or C++ snippet that lists several files', () => {
  const LIST = '// util.h\nint twice(int);\n\n// main.c\n#include "util.h"\nint main(void) { return twice(2); }\n';
  it('splits at the // name.ext header lines and finds the file with main', () => {
    const l = nativeListing(LIST)!;
    expect(l.files).toEqual({ 'util.h': 'int twice(int);\n', 'main.c': '#include "util.h"\nint main(void) { return twice(2); }\n' });
    expect(l.mains).toEqual(['main.c']);
  });
  it('records where each file starts in the listing, so a diagnostic maps back to the line shown', () => {
    const l = nativeListing(LIST)!;
    expect(l.offsets).toEqual({ 'util.h': 1, 'main.c': 4 });
    // main.c line 2 is listing line 6
    expect(l.offsets['main.c'] + 2).toBe(6);
  });
  it('takes .cpp and .hpp headers, and a first-line // std= comment before the first header', () => {
    const l = nativeListing('// std=c++23\n// a.hpp\nstruct A {};\n// main.cpp\nint main() {}\n')!;
    expect(Object.keys(l.files)).toEqual(['a.hpp', 'main.cpp']);
    expect(l.offsets).toEqual({ 'a.hpp': 2, 'main.cpp': 4 });
  });
  it('is null for an ordinary snippet (one header, code first, duplicate names)', () => {
    expect(nativeListing('#include <stdio.h>\n// main.c\nint main(void){}\n// util.h\n')).toBeNull();
    expect(nativeListing('// main.c\nint main(void){}\n')).toBeNull();
    expect(nativeListing('// a.c\nint a;\n// a.c\nint b;\n')).toBeNull();
    expect(nativeListing('int main(void) { return 0; } // note.c\n')).toBeNull();
  });
  it('leaves the JavaScript listing rule alone', () => {
    expect(snippetFiles('// a.js\nexport const a = 1;\n// main.js\nimport "./a.js";\n')).not.toBeNull();
    expect(snippetFiles(LIST)).toBeNull();
  });
});
