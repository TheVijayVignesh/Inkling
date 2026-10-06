// C++ Chapter 2 · Value semantics and ownership, part 2: smart pointers and lifetime (WP-CPP-23). Every sample is compiled and run
// by build-stage1.mjs (-std=c++23 -fno-exceptions). Dangling pointers and invalidated iterators are described, never run.
import { cpp, guess, explain, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-smart-pointers': [
    cppref('cpp/memory/unique_ptr', 'std::unique_ptr'),
    cppref('cpp/memory/shared_ptr', 'std::shared_ptr'),
    cppref('cpp/memory/weak_ptr', 'std::weak_ptr'),
    cpg('rr-owner', 'R.20: use unique_ptr or shared_ptr to represent ownership'),
  ],
  'cpp-lifetime': [
    cppref('cpp/language/lifetime', 'Object lifetime and temporaries'),
    cppref('cpp/container/vector', 'std::vector (iterator invalidation)'),
    cppref('cpp/language/ub', 'Undefined behavior'),
    link('Clang: AddressSanitizer', 'https://clang.llvm.org/docs/AddressSanitizer.html'),
  ],
};


export default {
  // ---------------------------------------------------------------- smart pointers
  'cpp-smart-pointers': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <memory>
struct Res {
  explicit Res(int n) : n_(n) { std::cout << "open" << n_ << ' '; }
  ~Res() { std::cout << "close" << n_ << ' '; }
  int n_;
};
int main() {
  auto p = std::make_unique<Res>(1);
  std::cout << "work ";
}`,
      ['open1 work', 'open1 work close1', 'work open1 close1'],
      1,
      'open1 work close1',
      'The `unique_ptr` owns the `Res` and is an ordinary local: when `main` ends, its destructor deletes the object. No `delete` appears anywhere in the program.',
    ),
    explain(
      'unique_ptr: one owner, released automatically',
      "A `std::unique_ptr<T>` (header `<memory>`) owns one heap object and deletes it when the pointer itself is destroyed. `std::make_unique<T>(args)` builds the object and returns the pointer, so you never write `new`. Use `->` and `*` like a raw pointer. It costs no more than a raw pointer. Rule: code you write uses smart pointers for ownership and keeps raw `new` and `delete` inside the few classes (such as the `Cell` of the last lessons) that exist to manage memory.",
      cpp`
#include <iostream>
#include <memory>
struct Res {
  explicit Res(int n) : n_(n) { std::cout << "open" << n_ << ' '; }
  ~Res() { std::cout << "close" << n_ << ' '; }
  int n_;
};
void use() {
  auto p = std::make_unique<Res>(1);
  std::cout << "using " << p->n_ << ' ';
}
int main() {
  use();
  std::cout << '\n';
}`,
      { output: 'open1 using 1 close1' },
    ),
    explain(
      'Move-only: ownership moves, it is never copied',
      "Two owners of one object would delete it twice, so `unique_ptr` has no copy: `auto b = a;` does not compile. Ownership moves with `std::move`, and the source becomes empty, a null pointer, which for `unique_ptr` is fully specified. Returning a `unique_ptr` from a function hands ownership to the caller, with no `std::move` needed. This makes factories safe: the return type says \"you own this\". A pointer tests as `false` when empty.",
      cpp`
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
      { output: 'open2 empty full\nclose2' },
    ),
    explain(
      'Owning versus observing',
      "The type tells who is responsible. A `unique_ptr` parameter taken by value means \"I take ownership\"; the caller must `std::move` into it. A raw `T*` or a `T&` parameter means \"I only look\": it must never `delete` it or keep it past the call. `p.get()` hands out a raw pointer while `p` keeps ownership. `p.release()` gives up ownership without deleting, so you now own the raw pointer: avoid it. `p.reset()` deletes now and leaves `p` empty.",
      cpp`
#include <iostream>
#include <memory>
struct Res {
  explicit Res(int n) : n_(n) { std::cout << "open" << n_ << ' '; }
  ~Res() { std::cout << "close" << n_ << ' '; }
  int n_;
};
void show(const Res* r) { std::cout << "see" << r->n_ << ' '; }
void take(std::unique_ptr<Res> r) { std::cout << "took" << r->n_ << ' '; }
int main() {
  auto p = std::make_unique<Res>(3);
  show(p.get());
  take(std::move(p));
  std::cout << (p ? "has" : "none") << '\n';
}`,
      { output: 'open3 see3 took3 close3 none' },
    ),
    explain(
      'Custom deleters and arrays',
      "A `unique_ptr` can run any cleanup, not just `delete`: give it a second template argument, the deleter. This wraps a C handle (`fopen`/`fclose`, `malloc`/`free`) in RAII. The sample uses a stand-in C-style pair of functions, because this runner has no files. `unique_ptr<int[]>` owns an array and calls `delete[]`, but a `std::vector` is almost always better. In older code you will see `std::auto_ptr`, a pre-C++11 type that \"copied\" by moving; it was removed in C++17.",
      cpp`
#include <iostream>
#include <memory>
struct Handle { int id; };
Handle* h_open(int id) { std::cout << "open" << id << ' '; return new Handle{id}; }
void h_close(Handle* h) { std::cout << "close" << h->id << ' '; delete h; }
int main() {
  std::unique_ptr<Handle, decltype(&h_close)> h(h_open(7), &h_close);
  auto arr = std::make_unique<int[]>(3);
  arr[1] = 4;
  std::cout << arr[0] + arr[1] << ' ';
}`,
      { output: 'open7 4 close7' },
    ),
    explain(
      'shared_ptr: shared ownership by counting',
      "`std::shared_ptr<T>` can be copied. Every copy shares the object and a reference count; the object is deleted when the last owner goes. `use_count()` shows the count. `std::make_shared<T>(args)` allocates the object and its count together. The count update is thread-safe; the object itself is not. Reach for it only when ownership is truly shared, with no single natural owner; otherwise `unique_ptr` is cheaper and clearer. Coming from Java or Python: `shared_ptr` is the closest thing to their references, but the count is visible and the object dies at a known moment.",
      cpp`
#include <iostream>
#include <memory>
int main() {
  auto a = std::make_shared<int>(10);
  std::cout << a.use_count() << ' ';
  {
    auto b = a;
    std::cout << a.use_count() << ' ';
  }
  std::cout << a.use_count() << '\n';
}`,
      { output: '1 2 1' },
    ),
    explain(
      'weak_ptr breaks cycles',
      "If two objects hold `shared_ptr`s to each other, neither count ever reaches zero and neither is freed: a leak. A `std::weak_ptr` observes without counting. To use it, call `lock()`: you get a `shared_ptr`, empty if the object is already gone. The owning direction (a list's `next`) uses `shared_ptr`; the back-pointer (`prev`) uses `weak_ptr`. In the sample, `a` and `b` are both freed at the end. With `prev` as a `shared_ptr` the program would print only `a`, and nothing would be freed.",
      cpp`
#include <iostream>
#include <memory>
struct Node {
  explicit Node(const char* n) : name(n) {}
  ~Node() { std::cout << "free " << name << ' '; }
  const char* name;
  std::shared_ptr<Node> next;
  std::weak_ptr<Node> prev;
};
int main() {
  auto a = std::make_shared<Node>("a");
  auto b = std::make_shared<Node>("b");
  a->next = b;
  b->prev = a;
  std::cout << b->prev.lock()->name << ' ';
}`,
      { output: 'a free a free b' },
    ),
    watch('Watch the ownership move: `make(2)` builds the `Res`, `std::move(a)` hands it to `b`, `a` is now empty and the object closes when `b` ends. It prints `open2 empty full` and then `close2`.'),
    gotcha("A smart pointer is not a licence to wrap everything: pass `T&` or `T*` to functions that only use the object, and keep `shared_ptr` for genuinely shared ownership. Never make two owning pointers from one raw pointer (`shared_ptr<T>(raw)` twice): each deletes it. In older code you will see raw `new` and `delete` and `auto_ptr`; Chapter 2 code should show neither."),
    recap(
      '`std::unique_ptr` owns one object, deletes it at scope end, and is move-only; build it with `std::make_unique`.',
      'A `unique_ptr` by value means "I own it"; a raw `T*` or `T&` parameter only looks and never deletes.',
      'A custom deleter wraps a C handle; `shared_ptr` shares by reference count.',
      'A `shared_ptr` cycle leaks; the back-pointer is a `weak_ptr`, read with `lock()`.',
    ),
  ],

  // ---------------------------------------------------------------- lifetime
  'cpp-lifetime': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
struct Tag {
  explicit Tag(char c) : c_(c) { std::cout << '+' << c_ << ' '; }
  ~Tag() { std::cout << '-' << c_ << ' '; }
  char c_;
};
int main() {
  {
    Tag a('a');
    std::cout << "in ";
  }
  std::cout << "out\n";
}`,
      ['+a in -a out', '+a in out -a', 'in +a -a out'],
      0,
      '+a in -a out',
      '`a` is destroyed at the closing brace of its block, before `out` is printed.',
    ),
    explain(
      'Lifetime and dangling',
      "An object's lifetime starts when its initialisation finishes and ends when its destructor starts (or its storage is freed). A pointer or reference to an object that has ended is dangling, and using it is undefined behaviour: on this runner it usually still reads the old bytes, which is not a guarantee. The classic ways to get one: returning a reference or pointer to a local, keeping a pointer to an object from an inner block, storing `s.c_str()` or a `string_view` after `s` changes or dies. Coming from Java or Python: a garbage collector keeps anything referenced alive; C++ does not.",
      cpp`
#include <iostream>
struct Tag {
  explicit Tag(char c) : c_(c) { std::cout << '+' << c_ << ' '; }
  ~Tag() { std::cout << '-' << c_ << ' '; }
  char c_;
};
int main() {
  Tag outer('o');
  {
    Tag inner('i');
  }
  std::cout << "after\n";
}`,
      { output: '+o +i -i after\n-o' },
    ),
    explain(
      'Temporaries and lifetime extension',
      "A temporary, the unnamed object that `Tag('x')` creates, is destroyed at the end of the full expression, usually the next `;`. One rule extends it: binding a temporary straight to a `const T&` or a `T&&` keeps it alive as long as that reference. It works only for a direct binding. If the temporary goes through a function that returns a reference to it, the extension is lost and the reference dangles after the semicolon.",
      cpp`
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
      { output: '+x -x +y mid y -y' },
    ),
    explain(
      'Views and pointers into other objects',
      "`std::string_view`, `std::span`, a `char*` from `c_str()` and an iterator all borrow: they point into someone else's data and do not keep it alive. They are safe while the owner lives and is not changed. As a function parameter a view is fine even for a temporary argument, because the temporary lives to the end of the call's full expression. Stored, it dangles: `string_view v = name();` is dead at the `;` and `const char* p = name().c_str();` likewise. Growing the owner (`s += ...`) can also move its characters and invalidate the view.",
      cpp`
#include <iostream>
#include <string>
#include <string_view>
std::size_t letters(std::string_view v) { return v.size(); }
std::string name() { return "inkling"; }
int main() {
  std::cout << letters(name()) << ' ';
  std::string s = name();
  std::string_view v = s;
  std::cout << v.substr(0, 3) << '\n';
}`,
      { output: '7 ink' },
    ),
    explain(
      'Invalidation: erase and growth',
      "Container operations end the validity of iterators, pointers and references to elements. For a `vector`, `erase` invalidates the erased element and everything after it, and `push_back` or `insert` that makes the vector grow past its capacity moves all elements to new memory and invalidates every iterator, pointer and reference. `erase` returns an iterator to the next element: that return value is the one safe way to keep going, so a loop either erases and takes the result, or advances. Never do both.",
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {1, 2, 3, 4, 5, 6};
  for (auto it = v.begin(); it != v.end();) {
    if (*it % 2 == 0) it = v.erase(it);
    else ++it;
  }
  for (int x : v) std::cout << x << ' ';
  std::cout << '\n';
}`,
      { output: '1 3 5' },
    ),
    explain(
      'Growth, reserve, and finding these bugs',
      "A pointer into a vector survives `push_back` only while the size stays within the capacity; `reserve(n)` fixes the capacity up front. Without it, the sample's pointer may dangle at the second `push_back`. Other undefined behaviour you now know: `v[i]` past the end, `*v.end()`, an uninitialised read, signed overflow, `delete` on a `new[]` block. This runner reports none of them; on your own machine compile with `-fsanitize=address,undefined` and ask: who owns this, and how long does it live?",
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v;
  v.reserve(4);
  v.push_back(10);
  int* p = &v[0];
  v.push_back(20);
  v.push_back(30);
  std::cout << *p << ' ' << v.size() << '\n';
}`,
      { output: '10 3' },
    ),
    watch('Watch the lifetimes: `Tag(\'x\')` dies at its semicolon, while `r` keeps the `y` temporary alive until `main` ends. It prints `+x -x +y mid y -y`.'),
    gotcha("Do not trust \"it worked when I ran it\": a dangling read on this runner often returns the old value, and a debug build can hide the bug that a release build shows. Check each reference and pointer by asking what object it names and when that object ends. In older code you will see `const char* p = s.c_str();` kept in a member for later; that pointer is valid only until `s` changes."),
    recap(
      'An object lives from the end of its initialisation to the start of its destructor; anything pointing at it afterwards dangles.',
      'A temporary dies at the end of the full expression unless it is bound directly to a `const&` or `&&`.',
      'Views, `c_str()` pointers and iterators borrow; they are valid only while the owner lives and is unchanged.',
      '`vector` growth invalidates everything, `erase` invalidates from the erased element on, and `it = v.erase(it)` is the safe loop.',
    ),
  ],
};
