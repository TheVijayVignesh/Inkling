// C++ Chapter 2, part 2: smart pointers and lifetime (WP-CPP-23). Predict-output keys are filled by the build (src/keys.json).
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-smart-pointers',
    lesson: {
      mentalModel: 'std::unique_ptr owns one object and deletes it at scope end; it is move-only, so ownership transfers with std::move and factories return it. A unique_ptr by value means "I own it", while a raw T* or T& parameter only looks. Custom deleters wrap C handles, shared_ptr shares by reference count, and a weak_ptr (read with lock()) breaks shared_ptr cycles.',
      snippet: cpp`
#include <iostream>
#include <memory>
struct Res {
  explicit Res(int n) : n_(n) { std::cout << "open" << n_ << ' '; }
  ~Res() { std::cout << "close" << n_ << ' '; }
  int n_;
};
std::unique_ptr<Res> make(int n) { return std::make_unique<Res>(n); }
int main() {
  auto a = make(2);
  auto b = std::move(a);
  std::cout << (a ? "full " : "empty ") << (b ? "full" : "empty") << '\n';
}`,
      gotcha: 'Keep raw new and delete out of application code. Pass T& or T* to functions that only use the object, keep shared_ptr for genuinely shared ownership, and never build two owning pointers from one raw pointer.',
    },
    questions: [
      po('a', 1, 'Each `unique_ptr` deletes its object when its scope ends. What does this program print?', cpp`
#include <iostream>
#include <memory>
struct Res {
  explicit Res(int n) : n_(n) { std::cout << "on" << n_ << ' '; }
  ~Res() { std::cout << "off" << n_ << ' '; }
  int n_;
};
int main() {
  auto x = std::make_unique<Res>(1);
  {
    auto y = std::make_unique<Res>(2);
    std::cout << "inner ";
  }
  std::cout << "outer\n";
}`, ['The inner block ends before the `outer` line is printed.']),
      mcq('b', 2, 'Which parameter type tells the reader that the function takes ownership of the widget?', [
        'Widget*',
        'const Widget&',
        'Widget&',
        'std::unique_ptr<Widget>',
      ], 3, ['Only one of these can own an object; the caller must `std::move` into it.'],
        { checks: [{ code: cpp`
#include <memory>
void take(std::unique_ptr<int>) {}
int main() {
  auto p = std::make_unique<int>(1);
  take(p);
}`, error: { line: 5, contains: 'deleted' } }] }),
      po('c', 2, 'A moved-from `unique_ptr` is empty. What does this program print?', cpp`
#include <iostream>
#include <memory>
#include <utility>
#include <vector>
int main() {
  std::vector<std::unique_ptr<int>> v;
  auto p = std::make_unique<int>(3);
  v.push_back(std::move(p));
  v.push_back(std::make_unique<int>(4));
  std::cout << v.size() << ' ' << (p == nullptr) << ' ' << *v[0] + *v[1] << '\n';
}`, ['`p == nullptr` is 1 when `p` owns nothing.']),
      multi('d', 3, 'Here `p` is a non-empty `std::unique_ptr<Res>`. Select all true statements.', [
        '`p.get()` returns a raw pointer while `p` keeps ownership',
        '`auto q = p;` copies the pointer and shares ownership between `p` and `q`',
        '`p.release()` deletes the object and empties `p`',
        'A function that only looks at the object can take `Res*` or `Res&` instead of the smart pointer',
        'If `p` is still non-empty when its scope ends, the object is deleted',
      ], [0, 3, 4], ['One of the false ones does not compile; the other leaves you holding a raw pointer.'],
        { checks: [{ code: cpp`
#include <memory>
int main() {
  auto p = std::make_unique<int>(1);
  auto q = p;
}`, error: { line: 4, contains: 'deleted' } }, { code: cpp`
#include <iostream>
#include <memory>
int main() {
  auto p = std::make_unique<int>(6);
  int* raw = p.get();
  std::cout << *raw << (p != nullptr) << '\n';
}`, output: '61' }] }),
      po('e', 3, 'Count the owners at each step. What does this program print?', cpp`
#include <iostream>
#include <memory>
int main() {
  auto a = std::make_shared<int>(5);
  auto b = a;
  std::cout << a.use_count();
  {
    auto c = b;
    std::cout << ' ' << a.use_count();
  }
  b.reset();
  std::cout << ' ' << a.use_count() << ' ' << *a << '\n';
}`, ['`reset()` makes `b` give up its share; `c` is gone at the closing brace.']),
      sa('f', 3, 'Which member function of `std::weak_ptr` gives you a `std::shared_ptr` that is empty if the object has already been destroyed?', ['lock', 'lock()', 'weak_ptr::lock', 'the lock function'], ['It "locks" the object alive for as long as you hold the result.'],
        reason('cppreference weak_ptr: lock() returns a shared_ptr that manages the object, or an empty shared_ptr if it has been destroyed. The lesson sample calls b->prev.lock()->name.')),
      fix('g', 4, 'The `Res` should be closed when `main` ends, so the program should print `on4 work off4`. Which line is wrong?', cpp`
#include <iostream>
#include <memory>
struct Res {
  explicit Res(int n) : n_(n) { std::cout << "on" << n_ << ' '; }
  ~Res() { std::cout << "off" << n_ << ' '; }
  int n_;
};
int main() {
  Res* r = new Res(4);
  std::cout << "work\n";
}`, [9], ['Nothing ever calls `delete r`, and there is a type for exactly this.'], { line: 9, text: '  auto r = std::make_unique<Res>(4);' }, 'on4 work\noff4'),
      fix('h', 4, 'Both objects should be destroyed at the end of `main`, so the program should print `parent gone` and then `child gone`. Which line is wrong?', cpp`
#include <iostream>
#include <memory>
struct Child;
struct Parent {
  std::shared_ptr<Child> kid;
  ~Parent() { std::cout << "parent gone\n"; }
};
struct Child {
  std::shared_ptr<Parent> mom;
  ~Child() { std::cout << "child gone\n"; }
};
int main() {
  auto p = std::make_shared<Parent>();
  p->kid = std::make_shared<Child>();
  p->kid->mom = p;
}`, [9], ['The child must not count as an owner of its parent.'], { line: 9, text: '  std::weak_ptr<Parent> mom;' }, 'parent gone\nchild gone'),
    ],
  },

  {
    concept: 'cpp-lifetime',
    lesson: {
      mentalModel: 'An object lives from the end of its initialisation to the start of its destructor; a pointer or reference to it afterwards dangles, and using it is undefined behaviour. A temporary dies at the end of the full expression unless it is bound directly to a const& or &&. Views, c_str() pointers and iterators borrow; vector growth invalidates all of them and erase invalidates from the erased element on.',
      snippet: cpp`
#include <iostream>
struct Tag {
  explicit Tag(char c) : c_(c) { std::cout << '+' << c_ << ' '; }
  ~Tag() { std::cout << '-' << c_ << ' '; }
  char c_;
};
int main() {
  Tag('x');
  const Tag& r = Tag('y');
  std::cout << "mid " << r.c_ << ' ';
}`,
      gotcha: 'A dangling read often appears to work, and a debug build can hide a bug a release build shows. Ask of every reference and pointer: what object does it name, and when does that object end?',
    },
    questions: [
      po('a', 1, 'A temporary is destroyed at the end of its statement. What does this program print?', cpp`
#include <iostream>
struct Mark {
  explicit Mark(char c) : c_(c) { std::cout << '+' << c_ << ' '; }
  ~Mark() { std::cout << '-' << c_ << ' '; }
  char c_;
};
int main() {
  {
    Mark a('p');
    Mark('q');
    std::cout << "mid ";
  }
  std::cout << '\n';
}`, ['The unnamed `Mark(\'q\')` lives only until its semicolon.']),
      mcq('b', 2, 'The function `make()` returns a `std::string` by value. After which declaration is `r` dangling at the next statement?', [
        'const std::string& r = make();',
        'std::string_view r = make();',
        'std::string&& r = make();',
        'const int& r = 5;',
      ], 1, ['Which of these four keeps the temporary alive, and which only borrows from it?'],
        { checks: [{ code: cpp`
#include <iostream>
#include <string>
std::string make() { return "ok"; }
int main() {
  const std::string& a = make();
  std::string&& b = make();
  const int& c = 5;
  std::cout << a << b << c << '\n';
}`, output: 'okok5' }] }),
      mcq('c', 2, 'A reference `int& first = v[0];` is taken from a `std::vector<int> v`, then `v.push_back(4);` runs. What is true of `first`?', [
        'It is always valid: references to elements never change',
        'It is always invalid after any `push_back`',
        'It stays valid only if no reallocation happened; if `size()` was equal to `capacity()` it dangles and using it is undefined behaviour',
        'It is valid but now refers to the new last element',
      ], 2, ['Growing past the capacity moves all elements to new memory.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {1, 2, 3};
  v.reserve(8);
  int& first = v[0];
  v.push_back(4);
  first = 9;
  std::cout << v[0] << ' ' << v.size() << '\n';
}`, output: '9 4' }] }),
      po('d', 3, 'The capacity is fixed before the iterator is taken. What does this program print? (`capacity() >= 10` prints 1 when true.)', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {4, 5, 6};
  v.reserve(10);
  auto it = v.begin() + 1;
  v.push_back(7);
  v.push_back(8);
  *it += 100;
  std::cout << v[1] << ' ' << v.size() << ' ' << (v.capacity() >= 10) << '\n';
}`, ['Five elements fit in a capacity of at least ten, so nothing moved.']),
      multi('e', 3, 'Which of these statements are undefined behaviour? Select all that apply.', [
        '`std::vector<int> v(3); int x = v[3];`',
        '`int a[2] = {0, 0}; int y = a[1];`',
        '`std::vector<int> v{1}; int z = *v.end();`',
        '`int n; int m = n + 1;` (n never assigned)',
        '`unsigned u = 4000000000u; u += 1000000000u;`',
      ], [0, 2, 3], ['One is in range, and unsigned arithmetic wraps by definition.'],
        reason('cppreference undefined behavior and vector: operator[] past the end and dereferencing end() are undefined; reading an uninitialised int is undefined (indeterminate value); unsigned overflow is defined to wrap modulo 2^N; a[1] on a two-element array is in range.')),
      sa('f', 3, 'What do we call a pointer or reference that still refers to an object whose lifetime has ended?', ['dangling', 'dangling pointer', 'dangling reference', 'a dangling pointer', 'a dangling reference'], ['Use the adjective that the lesson uses.'],
        reason('The lesson and cppreference lifetime define a dangling reference (or pointer) as one that refers to an object whose lifetime has ended.')),
      po('g', 4, 'A temporary bound to a `const` reference lives as long as the reference; others die at the end of their statement. What does this program print?', cpp`
#include <iostream>
struct Tag {
  explicit Tag(char c) : c_(c) { std::cout << '+' << c_ << ' '; }
  ~Tag() { std::cout << '-' << c_ << ' '; }
  char c_;
};
Tag make(char c) { return Tag(c); }
int main() {
  Tag a('a');
  make('b');
  const Tag& r = make('c');
  Tag d('d');
  std::cout << "end ";
}`, ['Locals die in reverse order of construction, and `r` keeps its temporary alive until the end of `main`.']),
      mcq('h', 4, 'The pointer `a` was taken from `name.c_str()`, and then `name += "chen";` runs on the line below it. Which statement is correct?', [
        'The pointer stays valid, because `name` is still alive',
        'The pointer may be invalid, because modifying the string can invalidate pointers from `c_str()`',
        'The pointer is invalid at once, because `c_str()` returns a temporary copy',
        'The pointer is valid until the end of the statement that called `c_str()`',
      ], 1, ['The lesson says a borrowed pointer is valid while the owner lives and is unchanged.'],
        reason('cppreference basic_string::c_str: the pointer may be invalidated by calling non-const member functions on the string (excluding operator[], at(), front(), back(), begin(), end() and the like), such as operator+=; lesson cpp-lifetime says the same of c_str() pointers.'), cpp`
std::string name = "kit";
const char* a = name.c_str();
name += "chen";
std::cout << a;`),
    ],
  },
];
