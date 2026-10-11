// C++ Chapter 0, part 2: streams, strings, vector (WP-CPP-01). Sources for these concepts are listed in ch0.mjs.
import { cpp, guess, explain, explainErr, watch, gotcha, recap } from '../helpers.mjs';

export default {
  // ---------------------------------------------------------------- streams
  'cpp-streams': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
int main() {
  std::cout << "sum " << 1 + 2 << '\n';
}`,
      ['sum 3', 'sum 12', 'sum 1 + 2'],
      0,
      'sum 3',
      '`1 + 2` is evaluated first (`+` binds tighter than `<<`), then the value 3 is streamed as text.',
    ),
    explain(
      'cout, << and no format strings',
      "In C you pick `%d` or `%s` to match each argument. A C++ stream picks the output code from the argument's type. `std::cout << x` writes `x` and returns the stream itself, so the calls chain left to right. `std::cerr` writes to the error stream. `'\\n'` ends a line. Streams show a `bool` as 1 or 0 unless you insert `std::boolalpha`. For `printf`-style layout, `<iomanip>` gives `std::fixed` and `std::setprecision(2)` (two decimals), `std::setw(5)` (width 5) and `std::hex`. C++23 adds `std::print(\"{}\\n\", x)` (header `<print>`), a format-string form like `printf` but type-checked; this track uses streams.",
      cpp`
#include <iomanip>
#include <iostream>
int main() {
  int n = 3;
  double d = 2.5;
  std::cout << "n=" << n << " d=" << d << ' ' << true << '\n';
  std::cout << std::boolalpha << true << '\n';
  std::cout << std::fixed << std::setprecision(2) << d << '\n';
}`,
      { output: 'n=3 d=2.5 1\ntrue\n2.50' },
    ),
    explain(
      'Reading with >> and when it fails',
      "`in >> x` skips whitespace, then reads text that fits the type of `x`. If it cannot, it sets the stream's fail state: the stream converts to `false` and every later read does nothing until you clear it, and since C++11 `x` is set to 0. So the safe pattern tests the read itself, `if (in >> x)`. `std::cin` works the same way as the `std::istringstream` used here, a stream that reads from a string, so the example needs no keyboard.",
      cpp`
#include <iostream>
#include <sstream>
int main() {
  std::istringstream in("12 abc");
  int a = 0, b = 7;
  if (in >> a) std::cout << "a=" << a << '\n';
  if (!(in >> b)) std::cout << "failed, b=" << b << '\n';
}`,
      { output: 'a=12\nfailed, b=0' },
    ),
    explain(
      'getline and the left-over newline',
      "`std::getline(in, line)` reads a whole line (up to the newline, which it discards). After `in >> n`, the newline that ended the number is still waiting, so the next `getline` returns an empty line. Skip it first with `in.ignore(256, '\\n')`, which discards up to 256 characters or through the next newline. A `getline` loop, `while (std::getline(in, line))`, reads every line, because the call itself reports success or failure.",
      cpp`
#include <iostream>
#include <sstream>
#include <string>
int main() {
  std::istringstream in("3\nhello world\n");
  int n = 0;
  std::string line;
  in >> n;
  std::getline(in, line);
  std::cout << '[' << line << "]\n";
  std::getline(in, line);
  std::cout << '[' << line << "]\n";
}`,
      { output: '[]\n[hello world]' },
    ),
    explain(
      'String streams build text',
      "An `std::ostringstream` is a stream that collects what you write into a string; `.str()` returns it. It replaces `sprintf` and its buffer-size worries: the text grows as needed and you format with the same `<<` as for `cout`. An `std::istringstream` is the mirror image, used above for parsing a line of text. Both live in `<sstream>`.",
      cpp`
#include <iostream>
#include <sstream>
int main() {
  std::ostringstream os;
  os << "x=" << 5 << ", y=" << 2.5;
  std::string text = os.str();
  std::cout << text << " (" << text.size() << " chars)\n";
}`,
      { output: 'x=5, y=2.5 (10 chars)' },
    ),
    explain(
      "'\\n', endl and speed",
      "`std::endl` writes a newline and flushes the stream, forcing the text out at once. Flushing on every line is slow when you print a lot, so write `'\\n'` and flush only when you need to (before reading input, or for a log you must not lose). Another C++ speed trick: `std::ios::sync_with_stdio(false);` stops `cout` and `printf` sharing one buffer, which makes `cout` faster but means you must not mix the two styles in one program.",
      cpp`
#include <iostream>
int main() {
  std::ios::sync_with_stdio(false);
  std::cout << "one\n";
  std::cout << "two" << std::endl;
  std::cout << "three" << std::flush << '\n';
}`,
      { output: 'one\ntwo\nthree' },
    ),
    watch('Watch the reads: `in >> n` takes the digits, `getline` takes the rest of that same line (empty), and the next `getline` takes the whole second line. It prints `[]` and then `[hello world]`.'),
    gotcha('Never write `while (!in.eof())`. The end-of-file flag is set only after a read has already failed, so the loop body runs one time too many with a stale or zero value. Loop on the read itself: `while (in >> x)` or `while (std::getline(in, line))`.'),
    recap(
      '`<<` picks the output from the type and chains because it returns the stream.',
      '`in >> x` can fail; test it with `if (in >> x)`, and a failed read stores 0.',
      '`getline` reads a line; after `>>` the newline is still there until you `ignore` it.',
      '`ostringstream` builds strings; prefer `\'\\n\'` to `endl`.',
    ),
  ],

  // ---------------------------------------------------------------- string
  'cpp-string': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <string>
int main() {
  std::string a = "hi";
  std::string b = a;
  b += "!";
  std::cout << a << ' ' << b << '\n';
}`,
      ['hi hi!', 'hi! hi!', 'hi hi'],
      0,
      'hi hi!',
      '`std::string b = a` makes an independent copy, so changing `b` leaves `a` alone. That is value semantics: Java and Python would share one object here.',
    ),
    explain(
      'A string is a value',
      "`std::string` owns its characters and grows as needed; no `char` buffer, no `strcpy`, no length bookkeeping. Copying makes a new string, `+` and `+=` join, `==` and `<` compare contents (not addresses), and `size()` is the length without the terminator. `+` needs a `std::string` on at least one side: `\"a\" + \"b\"` does not compile, because both are `const char[]`, while `std::string(\"a\") + \"b\"` does. Coming from C: `char*` pointing at text becomes `std::string`; there is no `strlen`, no `strcat`, and no overflow to guard.",
      cpp`
#include <iostream>
#include <string>
int main() {
  std::string s = "abc";
  std::string t = s;
  t[0] = 'X';
  s += t;
  std::cout << s << ' ' << t << ' ' << (s == "abcXbc") << ' ' << s.size() << '\n';
}`,
      { output: 'abcXbc Xbc 1 6' },
    ),
    explain(
      'find, npos and substr',
      "`s.find(x)` returns the index of the first match, or the special value `std::string::npos` when there is none. `npos` is the largest `size_t` (an unsigned type), so test with `== std::string::npos`, never `< 0`. `s.substr(pos, len)` returns a new string from `pos` of at most `len` characters; with no `len` it runs to the end. This is the C++ way to split `key=value`. `s.erase(pos, n)` and `s.insert(pos, text)` edit in place.",
      cpp`
#include <iostream>
#include <string>
int main() {
  std::string s = "key=value";
  std::size_t pos = s.find('=');
  std::cout << s.substr(0, pos) << ' ' << s.substr(pos + 1) << '\n';
  std::cout << (s.find('#') == std::string::npos) << '\n';
}`,
      { output: 'key value\n1' },
    ),
    explain(
      '[] against at()',
      "`s[i]` does not check `i`. For `i > size()` it is undefined behaviour (in the C++ standard); on this runner the read silently returns whatever is in memory. `s.at(i)` checks and signals an error: normal C++ throws `std::out_of_range`, and in this runner (exceptions are off) it stops the program with a message. `s[s.size()]` is allowed to read: it is the terminating zero. Use `at()` while learning and where an index comes from input.",
      cpp`
#include <iostream>
#include <string>
int main() {
  std::string s = "cat";
  std::cout << s.at(0) << s[1] << s.back() << '\n';
  std::cout << (s[s.size()] == '\0') << '\n';
}`,
      { output: 'cat\n1' },
    ),
    explain(
      'string_view: a window, not a copy',
      "`std::string_view` (C++17) is a pointer plus a length that looks at characters someone else owns. It copies nothing, so it is the right type for a function that only reads text, and it accepts literals, `std::string` and other views. It does not own the text and does not promise a zero terminator. `remove_prefix(n)` moves the start forward. The trap: a view of a temporary string dangles once that string is destroyed.",
      cpp`
#include <iostream>
#include <string>
#include <string_view>
int count_a(std::string_view v) {
  int n = 0;
  for (char c : v) if (c == 'a') n++;
  return n;
}
int main() {
  std::string s = "banana";
  std::string_view v = s;
  v.remove_prefix(3);
  std::cout << count_a("data") << count_a(s) << count_a(v) << '\n';
}`,
      { output: '232' },
    ),
    explain(
      'c_str(), bytes and small helpers',
      "A C function wants `const char*`: `s.c_str()` gives one, valid until `s` changes or dies. A `std::string` can hold a zero byte inside, so its `size()` can differ from `strlen(s.c_str())`. Strings are bytes, not characters: `\"café\"` in UTF-8 has 5 bytes. `std::to_string(42)` makes text from a number; `starts_with` (C++20) and `contains` (C++23) test content; `std::stoi` parses an int (its errors stop the program here).",
      cpp`
#include <cstring>
#include <iostream>
#include <string>
int main() {
  std::string a("ab\0cd", 5);
  std::string b = "café";
  std::cout << a.size() << ' ' << std::strlen(a.c_str()) << ' ' << b.size() << '\n';
  std::cout << std::to_string(42) + "!" << ' ' << b.starts_with("caf") << ' ' << b.contains("fé") << '\n';
}`,
      { output: '5 2 5\n42! 1 1' },
    ),
    explain(
      'Reading text with a cursor (recursive descent)',
      "A parser reads text with a cursor: an index `pos` that only moves forward. Recursive descent writes one function per grammar rule, and a rule first calls the rule that binds tighter. Below, `expr` is terms joined by `+`, `term` is factors joined by `*`, and `factor` is a digit or a bracketed `expr`. Because `term` runs inside `expr`, `*` wins over `+` with no extra code, and brackets recurse. Each function consumes what it recognises and leaves `pos` on the next character, so an error can report where. Real parsers also skip spaces and report errors.",
      cpp`
#include <iostream>
#include <string>
std::string s = "2+3*(4+1)";
std::size_t pos = 0;
int expr();
int factor() {
  if (s[pos] == '(') { ++pos; int v = expr(); ++pos; return v; }
  return s[pos++] - '0';
}
int term() {
  int v = factor();
  while (pos < s.size() && s[pos] == '*') { ++pos; v *= factor(); }
  return v;
}
int expr() {
  int v = term();
  while (pos < s.size() && s[pos] == '+') { ++pos; v += term(); }
  return v;
}
int main() { std::cout << expr() << '\n'; }`,
      { output: '17' },
    ),
    watch('Watch `find` locate the `=`: position 3. `substr(0, 3)` is the part before it, and `substr(4)` the rest. It prints `key value`.'),
    gotcha("Do not keep a `string_view` (or the pointer from `c_str()`) of a string that dies first: `std::string_view v = std::string(\"temp\");` leaves `v` dangling at the end of that statement, and using it is undefined behaviour. In older code you will see `const std::string&` parameters where a `string_view` fits better, and `char buf[N]` with `strcpy` where `std::string` is safe."),
    recap(
      '`std::string` owns and copies its text; `+=`, `==`, `size()` work on contents.',
      '`find` returns `npos` when absent; compare with `std::string::npos`.',
      '`s[i]` is unchecked, `s.at(i)` is checked; `string_view` borrows text without owning it.',
      '`c_str()` hands text to C code; a string is bytes, and `size()` counts them.',
    ),
  ],

  // ---------------------------------------------------------------- vector
  'cpp-vector': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {1, 2, 3};
  v.push_back(4);
  std::cout << v.size() << ' ' << v[3] << '\n';
}`,
      ['4 4', '3 4', '4 3'],
      0,
      '4 4',
      '`push_back` adds an element at the end, so the size becomes 4 and the new element has index 3.',
    ),
    explain(
      'vector: the array that grows',
      "`std::vector<T>` (`<int>` names the element type; Chapter 5 explains the mechanism) owns a heap array and its length, and grows when you add. It replaces the C pattern of `malloc` plus a count plus `realloc`, and it frees itself. `push_back(x)` appends, `size()` counts, `v[i]` reads an element, and a range-for, `for (int x : v)`, visits each one. A plain `int x` is a copy of the element; `int& x` makes `x` another name for the element (the next lesson explains references).",
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {5, 6};
  v.push_back(v[0] + v[1]);
  for (int x : v) std::cout << x << ' ';
  std::cout << "size " << v.size() << '\n';
}`,
      { output: '5 6 11 size 3' },
    ),
    explain(
      'size, capacity and reserve',
      "`size()` is how many elements you have; `capacity()` is how many fit before the vector must move to a bigger block. When the block is full, `push_back` allocates a larger one, copies or moves everything, and frees the old one; how much bigger is up to the library, so never print capacity numbers. `reserve(n)` raises the capacity up front and does not change the size. Do it when you know the count, to avoid repeated moves. `v.resize(n)` changes the size itself: it adds zeros (for `int`) or drops the extras. `v.at(i)` is the checked `[]`, `v.clear()` empties the vector and `v.swap(w)` trades contents with `w`.",
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v;
  v.reserve(10);
  std::cout << v.size() << ' ' << (v.capacity() >= 10) << '\n';
  for (int i = 0; i < 10; i++) v.push_back(i);
  std::cout << v.size() << ' ' << (v.capacity() >= v.size()) << '\n';
}`,
      { output: '0 1\n10 1' },
    ),
    explain(
      'Insert, erase and their cost',
      "`v.erase(v.begin() + i)` removes element `i`, and `v.insert(v.begin() + i, x)` puts `x` before position `i`. Both shift every later element, so they cost time proportional to the size, and they invalidate iterators and references at or after the change. `v.begin() + i` is an iterator: a position object that acts like a pointer. `emplace_back(args)` builds the new element in place instead of copying a finished one. A vector is the default container; pick another only for a measured reason.",
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {1, 2, 3, 4};
  v.erase(v.begin() + 1);
  v.insert(v.begin() + 2, 9);
  v.emplace_back(7);
  for (int x : v) std::cout << x << ' ';
  std::cout << '\n';
}`,
      { output: '1 3 9 4 7' },
    ),
    explain(
      'array and span',
      "`std::array<T, N>` is a fixed-size array that knows its size and sits inside the object, with no heap. `std::span<T>` (C++20) is a non-owning view of contiguous elements: a pointer plus a length, accepted from a vector, an `std::array` or a C array, so one function serves all three. `subspan(start, count)` is a smaller window. Like `[]` on a vector, `[]` on a span does not check the index.",
      cpp`
#include <array>
#include <iostream>
#include <span>
#include <vector>
int sum(std::span<const int> s) {
  int t = 0;
  for (int x : s) t += x;
  return t;
}
int main() {
  std::vector<int> v = {1, 2, 3};
  std::array<int, 2> a = {10, 20};
  int c[4] = {1, 1, 1, 1};
  std::cout << sum(v) << ' ' << sum(a) << ' ' << sum(c) << ' ' << sum(std::span<const int>(c).subspan(1, 2)) << '\n';
}`,
      { output: '6 30 4 2' },
    ),
    explain(
      'size_t and signed trouble',
      "`size()` returns an unsigned type (`size_t`, 4 bytes on this runner), so `v.size() - 1` on an empty vector wraps around to the largest value instead of -1. A loop `for (size_t i = v.size() - 1; i >= 0; --i)` never ends, because an unsigned number is never below 0. Comparing a signed `int` with `size()` draws a compiler warning. C++20's `std::ssize(v)` returns a signed size, which makes expressions such as `std::ssize(v) - 1` safe.",
      cpp`
#include <iostream>
#include <iterator>
#include <vector>
int main() {
  std::vector<int> v;
  std::cout << (v.size() - 1 > 1000) << ' ' << std::ssize(v) - 1 << '\n';
}`,
      { output: '1 -1' },
    ),
    watch('Watch the loop: it visits each element of the vector in order and prints it, then the program prints the final size. It prints `5 6 11 size 3`.'),
    gotcha("A reference, pointer or iterator into a vector is invalidated when `push_back` makes it reallocate: `int& first = v[0]; v.push_back(1);` leaves `first` dangling, the same bug as a stale pointer after `realloc` in C. Erasing inside a loop is the other classic: after `erase(i)` the next element has moved into slot `i`, so do not advance. Older code wrote `std::vector<int>::iterator it` loops; `auto` and range-for replace them."),
    recap(
      'A vector owns its heap array, grows with `push_back`, and frees itself.',
      '`size()` counts elements, `capacity()` is room; `reserve(n)` changes only capacity.',
      '`erase` and `insert` shift later elements and invalidate iterators at or after the change.',
      '`size()` is unsigned: `v.size() - 1` wraps when empty; `std::span` views any contiguous run.',
    ),
  ],
};
