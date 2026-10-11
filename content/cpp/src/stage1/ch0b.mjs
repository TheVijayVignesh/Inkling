// C++ Chapter 0, part 2: streams, string, vector (WP-CPP-01).
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-streams',
    lesson: {
      mentalModel: 'A stream picks how to print or read a value from its type: cout << x writes and returns the stream so calls chain, in >> x reads and can fail, getline reads a line, and istringstream/ostringstream do the same with strings. Test the read itself, never eof().',
      snippet: cpp`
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
      gotcha: 'while (!in.eof()) runs once too often, because the end-of-file flag is set only after a read has failed. Loop on the read: while (in >> x) or while (std::getline(in, line)).',
    },
    questions: [
      po('a', 1, 'Arithmetic inside a chain of << happens before the value is streamed. What does this program print?', cpp`
#include <iostream>
int main() {
  std::cout << "x" << 2 * 3 << "y" << 4 + 1 << '\n';
}`, ['Evaluate `2 * 3` and `4 + 1` first, then stream everything in order.']),
      po('b', 2, 'A >> read stops right after the last character it used. What does this program print?', cpp`
#include <iostream>
#include <sstream>
int main() {
  std::istringstream in("5 6\n");
  int a = 0, b = 0;
  in >> a;
  char c = in.get();
  in >> b;
  std::cout << a << '[' << c << ']' << b << '\n';
}`, ['`in.get()` reads exactly one character, whatever it is.']),
      mcq('c', 2, 'What does `std::endl` do that writing `\'\\n\'` does not?', [
        'It writes the newline in the terminal\'s own encoding',
        'It makes the output faster',
        'It flushes the stream as well as ending the line, which is slow if done on every line',
        'It is required before reading from `std::cin`',
      ], 2, ['The name stands for "end line"; the page for it lists a second effect.'],
        reason('cppreference std::endl: inserts a newline and flushes, "as if by os.put(os.widen(\'\\n\')) followed by os.flush()"; the page says it may significantly degrade output performance when used in place of \'\\n\'.')),
      mcq('d', 3, 'The text is `"abc"` and the program runs `int n = 5; in >> n;`. What is true afterwards?', [
        'n is still 5 and the stream is fine',
        'An exception is thrown',
        'n is 97, the code of the letter a',
        'The stream is in a fail state and n is 0',
      ], 3, ['The text does not look like an integer. What does the lesson say a failed read stores?'],
        { checks: [{ code: cpp`
#include <iostream>
#include <sstream>
int main() {
  std::istringstream in("abc");
  int n = 5;
  in >> n;
  std::cout << in.fail() << ' ' << n << '\n';
}`, output: '1 0' }] }, cpp`
std::istringstream in("abc");
int n = 5;
in >> n;`),
      sa('e', 3, 'Which member function of `std::ostringstream` returns the text collected so far as a `std::string`?', ['str', 'str()', '.str()', 'os.str()'], ['It has a three-letter name.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <sstream>
int main() {
  std::ostringstream os;
  os << 3 << '-' << 4;
  std::cout << os.str() << '\n';
}`, output: '3-4' }] }),
      fix('f', 4, 'The program should print 3, the number of values in the text. Which line is wrong?', cpp`
#include <iostream>
#include <sstream>
int main() {
  std::istringstream in("4 5 6\n");
  int x = 0, count = 0;
  while (!in.eof()) { in >> x; ++count; }
  std::cout << count << '\n';
}`, [6], ['Think about when the end-of-file flag becomes true.'], { line: 6, text: '  while (in >> x) ++count;' }, '3'),
      mcq('g', 4, 'The standard input holds the text `3 4 x 5`. What does this program, which sums with a loop on `std::cin >> x`, print?', [
        '12',
        '7',
        'Nothing: it loops forever on the `x`',
        '0',
      ], 1, ['What happens to the stream at the `x`, and what does the loop condition do with a failed stream?'],
        { checks: [{ code: cpp`
#include <iostream>
int main() {
  int x = 0, sum = 0;
  while (std::cin >> x) sum += x;
  std::cout << sum << '\n';
}`, stdin: '3 4 x 5\n', output: '7' }] }, cpp`
#include <iostream>
int main() {
  int x = 0, sum = 0;
  while (std::cin >> x) sum += x;
  std::cout << sum << '\n';
}`),
    ],
  },

  {
    concept: 'cpp-string',
    lesson: {
      mentalModel: 'std::string owns its text and copies by value: += joins, == compares contents, find returns npos when absent, substr makes a new string. [] is unchecked and at() is checked; string_view borrows text without owning it and must not outlive it; c_str() hands text to C.',
      snippet: cpp`
#include <iostream>
#include <string>
int main() {
  std::string s = "key=value";
  std::size_t pos = s.find('=');
  std::cout << s.substr(0, pos) << ' ' << s.substr(pos + 1) << '\n';
  std::cout << (s.find('#') == std::string::npos) << '\n';
}`,
      gotcha: 'A string_view (or the pointer from c_str()) of a string that dies first dangles: std::string_view v = std::string("temp"); is dead after that statement.',
    },
    questions: [
      po('a', 1, 'A copy of a string is independent of the original. What does this program print?', cpp`
#include <iostream>
#include <string>
int main() {
  std::string a = "go";
  std::string b = a + "!";
  a += "al";
  std::cout << a << ' ' << b << ' ' << a.size() << '\n';
}`, ['`a + "!"` builds a new string; it does not change `a`.']),
      po('b', 2, 'find returns a position; substr cuts from it. What does this program print?', cpp`
#include <iostream>
#include <string>
int main() {
  std::string path = "dir/file.txt";
  std::size_t slash = path.find('/');
  std::string ext = path.substr(path.find('.') + 1);
  std::cout << slash << ' ' << ext << '\n';
}`, ['Count positions from 0: d is 0.']),
      mcq('c', 2, 'A `std::string s` holds `"cat"`. What does `s[10]` do?', [
        'Undefined behaviour: the index is not checked',
        'Throws std::out_of_range',
        'Returns \'\\0\' safely',
        'Does not compile',
      ], 0, ['Which of the two access functions checks the index?'],
        reason('cppreference basic_string::operator[]: "If pos > size() is true, the behavior is undefined" (until C++26); only at() is bounds-checked. s[s.size()] alone is defined (the terminating zero).')),
      po('d', 3, 'A string_view looks at the original characters instead of copying them. What does this program print?', cpp`
#include <iostream>
#include <string>
#include <string_view>
int main() {
  std::string s = "hello world";
  std::string_view v = s;
  v.remove_prefix(6);
  s[6] = 'W';
  std::cout << v << ' ' << v.size() << '\n';
}`, ['The view was made before the change to `s[6]`, but it refers to the same characters.']),
      sa('e', 3, 'A function only reads text. Which parameter type avoids a copy and accepts both string literals and `std::string` objects? Name the type.', ['string_view', 'std::string_view'], ['It is a pointer plus a length.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <string>
#include <string_view>
std::size_t length(std::string_view v) { return v.size(); }
int main() {
  std::string s = "four";
  std::cout << length("lit") << length(s) << '\n';
}`, output: '34' }] }),
      fix('f', 3, 'The program should print the part after the first comma, so `a b,c`. Which line is wrong?', cpp`
#include <iostream>
#include <string>
int main() {
  std::string s = "a,b,c";
  std::size_t pos = s.find(',');
  std::string rest = s.substr(pos);
  std::cout << s.substr(0, pos) << ' ' << rest << '\n';
}`, [6], ['`substr(pos)` starts at the comma itself.'], { line: 6, text: '  std::string rest = s.substr(pos + 1);' }, 'a b,c'),
      fix('g', 4, 'The program should print `Hello, dear Ada`, but it does not compile. Which line is wrong?', cpp`
#include <iostream>
#include <string>
int main() {
  std::string name = "Ada";
  std::string greeting = "Hello, " + "dear " + name;
  std::cout << greeting << '\n';
}`, [5], ['Two string literals are not `std::string` objects.'], { line: 5, text: '  std::string greeting = std::string("Hello, ") + "dear " + name;' }, 'Hello, dear Ada'),
      mcq('h', 4, 'Which view is dangling right after its declaration line (so using it is undefined behaviour)?', [
        '`a`, the view of the local string `s`',
        '`b`, the view of the string returned by `make()`',
        '`c`, the view of the string literal',
        'None: a string_view always keeps its text alive',
      ], 1, ['The returned string is a temporary. When is a temporary destroyed?'],
        reason('cppreference basic_string_view: "it is the programmer\'s responsibility to ensure that std::string_view does not outlive the pointed-to character array"; its own example of a dangling view is one made from a std::string temporary, destroyed at the end of the statement. A literal has static storage and s outlives a.'),
        cpp`
std::string make() { return "temp"; }
int main() {
  std::string s = "abc";
  std::string_view a = s;
  std::string_view b = make();
  std::string_view c = "lit";
}`),
    ],
  },

  {
    concept: 'cpp-vector',
    lesson: {
      mentalModel: 'std::vector owns a heap array that grows with push_back and frees itself. size() counts elements, capacity() is room, reserve(n) raises only the capacity; erase and insert shift later elements and invalidate iterators. std::array is a fixed size, std::span a non-owning view, and size() is unsigned.',
      snippet: cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {5, 6};
  v.push_back(v[0] + v[1]);
  for (int x : v) std::cout << x << ' ';
  std::cout << "size " << v.size() << '\n';
}`,
      gotcha: 'A reference, pointer or iterator into a vector dangles when push_back reallocates, and erase inside a loop skips the element that moved into the erased slot.',
    },
    questions: [
      po('a', 1, 'push_back adds at the end and the new element can use the old ones. What does this program print?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {2, 4};
  v.push_back(10);
  v.push_back(v[0] * 3);
  for (int x : v) std::cout << x << ' ';
  std::cout << v.size() << '\n';
}`, ['`v[0]` is 2 when the last `push_back` runs.']),
      po('b', 2, 'erase removes by position and insert adds before one. What does this program print?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {1, 2, 3, 4, 5};
  v.erase(v.begin() + 3);
  v.insert(v.begin(), 9);
  for (int x : v) std::cout << x << ' ';
  std::cout << '\n';
}`, ['`v.begin() + 3` is the element with index 3.']),
      mcq('c', 2, 'An empty `std::vector<int> v` runs `v.reserve(50);`. What is true afterwards?', [
        '`size()` is 50',
        '`capacity()` is exactly the old size',
        '`size()` is 0 and `capacity()` is at least 50',
        '`v[49]` is a valid element',
      ], 2, ['`reserve` makes room; it does not add elements.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v;
  v.reserve(50);
  std::cout << v.size() << ' ' << (v.capacity() >= 50) << '\n';
}`, output: '0 1' }] }),
      po('d', 3, 'A span is a window onto the original elements. What does this program print?', cpp`
#include <iostream>
#include <span>
int main() {
  int raw[4] = {1, 2, 3, 4};
  std::span<int> all(raw);
  all[0] = 10;
  std::span<int> mid = all.subspan(1, 2);
  mid[0] = 20;
  std::cout << raw[0] << ' ' << raw[1] << ' ' << mid.size() << '\n';
}`, ['Writing through a span writes the original array.']),
      sa('e', 3, 'Which C++20 function returns the size of a container as a signed number, so that `x - 1` on an empty vector gives -1 instead of wrapping? Give its name.', ['ssize', 'std::ssize', 'ssize()', 'std::ssize()'], ['The name is `size` with one more letter in front.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <iterator>
#include <vector>
int main() {
  std::vector<int> v;
  std::cout << std::ssize(v) - 1 << '\n';
}`, output: '-1' }] }),
      fix('f', 3, 'The program should remove every even number and print `1`. Which line is wrong?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {2, 4, 6, 1};
  std::size_t i = 0;
  while (i < v.size()) {
    if (v[i] % 2 == 0) v.erase(v.begin() + i);
    ++i;
  }
  for (int x : v) std::cout << x << ' ';
  std::cout << '\n';
}`, [8], ['After an erase, the next element has moved into slot `i`.'], { line: 8, text: '    else ++i;' }, '1'),
      fix('g', 4, 'The program should append a 0 to every row and print `23`. Which line is wrong?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<std::vector<int>> grid = {{1}, {2, 3}};
  for (std::vector<int> row : grid) row.push_back(0);
  std::cout << grid[0].size() << grid[1].size() << '\n';
}`, [5], ['The loop variable is a copy of each row.'], { line: 5, text: '  for (std::vector<int>& row : grid) row.push_back(0);' }, '23'),
    ],
  },
];
