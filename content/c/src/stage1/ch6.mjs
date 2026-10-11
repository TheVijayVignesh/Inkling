// C Chapter 6 · Beyond the browser (WP-C-456). Optional and read-only: the runner has no threads, signals, debuggers or sanitizers, so
// these lessons are docs-verified. Every claim in a check carries `verify: { docs, claim }` (listed in UNVERIFIED.json) or is settled by
// a compile verdict or a run on the runner; the snippets that can run (atomics on one thread, _Thread_local, layout) are run by the build.
import { po, mcq, multi, sa, fix, guess, reasoned, explain, explainErr, watch, gotcha, recap, cpp, man, ref } from '../lib.mjs';

const R = (s, ...v) => String.raw(s, ...v).replace(/^\n|\n$/g, '');
const E = [];
export default E;

const MEMORY_MODEL = 'https://en.cppreference.com/w/c/language/memory_model';
const MEMORY_ORDER = 'https://en.cppreference.com/w/c/atomic/memory_order';
const SIGNAL = 'https://en.cppreference.com/w/c/program/signal';
const COND_WAIT = 'https://man7.org/linux/man-pages/man3/pthread_cond_wait.3p.html';

// ------------------------------------------------------------ c-concurrency
E.push({
  concept: 'c-concurrency',
  lesson: {
    mentalModel:
      'Two conflicting accesses to the same memory location from different threads, with no synchronisation and not both atomic, are a data race, and a data race is undefined behaviour; volatile does not fix it. A mutex gives one thread at a time access to a group of variables, a condition variable lets a thread sleep until the state a mutex protects changes (re-check in a loop), and an atomic gives indivisible operations on one variable. memory_order_release and memory_order_acquire publish earlier writes along with a flag; seq_cst is the default. A signal handler may only assign to a volatile sig_atomic_t, use lock-free atomics, or call abort, _Exit, quick_exit. fork, read and pipes are POSIX, not ISO C.',
    snippet: R`
#include <stdatomic.h>
#include <stdio.h>

int main(void) {
  atomic_int hits = 0;
  for (int i = 0; i < 3; i++) atomic_fetch_add(&hits, 2);
  printf("%d\n", atomic_load(&hits));
  return 0;
}`,
    gotcha: 'A data race is undefined behaviour even when it "works" on your machine: the compiler may keep a shared variable in a register, reorder accesses, or tear a write. Neither volatile nor "it is only an int" makes it safe. The runner cannot create threads or signals, so everything you learn here must be tested on a real system, ideally under ThreadSanitizer.',
    sources: [
      ref('cppreference: memory model and data races', MEMORY_MODEL),
      ref('cppreference: memory_order', MEMORY_ORDER),
      ref('cppreference: signal and handler restrictions', SIGNAL),
      ref('POSIX: pthread_cond_wait (spurious wakeups)', COND_WAIT),
    ],
    steps: [
      reasoned(
        'Two threads each run counter++ 1000 times on a plain int, with no lock. What does the C standard say about the program?',
        ['The final value is always 2000', 'The final value is somewhere between 1000 and 2000, but the program is defined', 'The behaviour is undefined: it is a data race'],
        2,
        'counter++ reads and writes the same memory location in both threads with no synchronisation and no atomics. That is a data race, and the standard gives no meaning at all to a program with one: the result is not just a wrong count, the compiler may assume it never happens.',
        'cppreference memory model: a program with two conflicting evaluations has a data race unless both are atomic or one happens-before the other; if a data race occurs, the behavior is undefined.',
      ),
      explain(
        'Data races',
        'Two evaluations conflict when one writes a memory location and another reads or writes the same location. They form a data race unless both are atomic operations or one happens-before the other. A data race makes the whole program undefined. Threads may use different memory locations at the same time without any care. volatile is not synchronisation: it forces each access to happen but neither makes it atomic nor orders it against other threads, so a volatile counter shared by two threads is still a data race. Nothing on this page runs here: the runner cannot start threads.',
      ),
      explain(
        'Mutex, condition variable, atomic',
        'A mutex lets one thread at a time run a critical section, so a group of variables changes together; unlocking happens-before the next lock. A condition variable lets a thread sleep until another thread changes the state a mutex protects, and the wait must sit in a loop that re-tests the condition, because a wait may return spuriously. An atomic makes one variable indivisible without a lock. Two threads that lock two mutexes in opposite orders can deadlock: always lock in one order. The ISO library is <threads.h> (optional: __STDC_NO_THREADS__ means it is absent); POSIX offers pthreads. Single-threaded, an atomic counter behaves like an int, and the program prints `9 1`.',
        R`
#include <stdatomic.h>
#include <stdio.h>

int main(void) {
  atomic_int n = 0;
  atomic_fetch_add(&n, 5);
  int expected = 5;
  int swapped = atomic_compare_exchange_strong(&n, &expected, 9);
  printf("%d %d\n", atomic_load(&n), swapped);
  return 0;
}`,
        '9 1',
      ),
      explain(
        'Memory orders',
        'Every atomic operation takes a memory order, and the default, seq_cst, gives one total order everyone agrees on. relaxed guarantees only atomicity. A store with release and a load with acquire on the same variable synchronise: if the load sees the stored value, every write the storing thread made before the store is visible after the load. That is how a flag publishes data. Below it is shown on one thread, so only the order of the calls matters; with two threads the guarantee is what makes consume safe. The program prints `-1 42`.',
        R`
#include <stdatomic.h>
#include <stdio.h>
static int payload;
static atomic_int ready;
static void publish(void) {
  payload = 42;
  atomic_store_explicit(&ready, 1, memory_order_release);
}

static int consume(void) {
  return atomic_load_explicit(&ready, memory_order_acquire) ? payload : -1;
}

int main(void) {
  int before = consume();
  publish();
  printf("%d %d\n", before, consume());
  return 0;
}`,
        '-1 42',
      ),
      explain(
        'Signals',
        'A signal interrupts the program between two instructions. ISO C lets a handler do very little: assign to a static volatile sig_atomic_t, use lock-free atomics, or call abort, _Exit, quick_exit or signal for its own signal. Anything else (printf, malloc, free) is undefined, because the program may have been interrupted inside the same function. The usual pattern is to set a flag in the handler and act on it in main. POSIX adds a list of async-signal-safe functions, such as write, and recommends sigaction over signal. On this runner, including <signal.h> fails to compile: wasm lacks signal support.',
      ),
      explain(
        'POSIX versus ISO C, and the process environment',
        'The C standard knows streams, memory and strings; it does not know processes. fork, exec, read, write, pipe, getopt and sigaction are POSIX, and __attribute__ is a compiler extension. A process starts with argc and argv, an environment (getenv, or environ in POSIX), and ends with an exit status: only the low 8 bits (0 to 255) reach the parent, and EXIT_SUCCESS and EXIT_FAILURE are the portable names. Shells connect the standard streams of programs with pipes, so a C filter that reads stdin and writes stdout composes. Library functions with hidden state (strtok, rand) are unsafe across threads; errno is thread-local.',
      ),
      watch('Run it. atomic_fetch_add adds 2 three times, so it prints 6. On one thread an atomic looks like an int; its value shows with two threads, where the same loop on a plain int would be a data race and the program undefined.'),
      gotcha('A data race is undefined behaviour even when it seems to work: the compiler may keep a shared variable in a register, reorder accesses, or split a write. Neither volatile nor "it is only an int" makes it safe. Threads and signals cannot run in this runner, so test them on a real system, ideally under ThreadSanitizer. If you know Java: there is no synchronized keyword; Java gives racy code defined but weak behaviour, C makes it undefined, and you choose the primitive.'),
      recap(
        'A data race (conflicting accesses, no atomics, no happens-before) is undefined; volatile is not synchronisation.',
        'Mutexes protect groups of variables, condition variables wait in a loop, atomics make single variables indivisible; release/acquire publishes data, seq_cst is the default.',
        'A signal handler may only set a volatile sig_atomic_t, use lock-free atomics or call abort, _Exit and quick_exit; fork, pipes and sigaction are POSIX, not ISO C.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'When do two threads accessing the same int, one of them writing, form a data race?', ['Whenever the access is not synchronised and not both atomic', 'Only if both use volatile', 'Only on machines with several cores', 'Never, if the int is aligned'], 0, ['The definition mentions atomics and happens-before.'], {
      docs: MEMORY_MODEL,
      claim: 'If a data race occurs, the behavior of the program is undefined.',
    }),
    mcq('b', 2, 'A flag declared volatile int done is set by one thread and read in a loop by another, with no other synchronisation. What is true?', ['It is correct, because volatile makes each access atomic', 'It is correct, because volatile orders the accesses across threads', 'It is still a data race, because volatile gives neither atomicity nor ordering between threads', 'It is a compile error'], 2, ['The definition of a data race asks for atomic operations or happens-before; neither is volatile.'], {
      docs: MEMORY_MODEL,
      claim: 'two conflicting evaluations has a data race unless either both conflicting evaluations are atomic operations',
    }),
    mcq('c', 3, 'Which handler body is allowed by ISO C for an asynchronous signal?', ['printf("caught\\n");', 'free(buffer);', 'strcpy(msg, "x");', 'got = sig; where got is a static volatile sig_atomic_t'], 3, ['The standard allows very few operations in a handler.'], {
      docs: SIGNAL,
      claim: 'refers to any object with static or thread-local (since C11) storage duration that is not a lock-free atomic (since C11) other than by assigning to a static volatile sig_atomic_t.',
    }),
    sa('d', 3, 'What type must the flag have that a signal handler sets so that the main program can read it safely? Give the type name without volatile.', ['sig_atomic_t'], 'text', ['It is declared in <signal.h> and is the only type a handler may assign to portably.'], {
      docs: SIGNAL,
      claim: 'other than by assigning to a static volatile sig_atomic_t.',
    }),
    mcq('e', 4, 'Thread A writes payload = 42 and then does a release store of 1 to ready. Thread B does an acquire load of ready and reads 1. What is guaranteed about payload in thread B?', ['Nothing: payload is not atomic', 'It is 42, because the release store synchronises with the acquire load', 'It is 42 only with memory_order_relaxed', 'It is 42 only if both threads run on one core'], 1, ['The lesson shows release and acquire publishing writes along with the flag.'], {
      docs: MEMORY_ORDER,
      claim: 'All memory writes (including non-atomic and relaxed atomic) that happened-before the atomic store in thread A also happened-before the atomic load in thread B.',
    }),
    sa('f', 4, 'A thread waits on a condition variable inside a loop that re-tests its condition. What one word describes the kind of wakeup this protects against?', ['spurious', 'spurious wakeup', 'spurious wakeups', 'spurious wake-up'], 'text', ['The wait may return even though no thread signalled.'], {
      docs: COND_WAIT,
      claim: 'Spurious wakeups from the pthread_cond_timedwait() or pthread_cond_wait() functions may occur.',
    }),
    mcq('g', 4, 'Thread 1 locks mutex A and then B; thread 2 locks B and then A. What can happen, and what prevents it?', ['A deadlock, where each waits for the mutex the other holds; prevent it by locking in one agreed order', 'A data race on the mutexes; prevent it by making them volatile', 'Nothing: a mutex can always be locked twice', 'The compiler reorders the locks, so there is no problem'], 0, ['Each thread holds one mutex and waits for the other.'], {
      reasoning: 'Classic lock-order deadlock: each thread holds one mutex and blocks on the one the other holds; locking mutexes in a single global order removes the cycle (lesson: mutex, condition variable, atomic).',
    }),
  ],
});

// ------------------------------------------------------------ c-hardening
const ASAN_ALGO = 'https://github.com/google/sanitizers/wiki/AddressSanitizerAlgorithm';
const UBSAN = 'https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html';
const TSAN = 'https://clang.llvm.org/docs/ThreadSanitizer.html';
const ASAN = 'https://clang.llvm.org/docs/AddressSanitizer.html';
const CFI = 'https://clang.llvm.org/docs/ControlFlowIntegrity.html';
const ASLR = 'https://www.kernel.org/doc/html/latest/admin-guide/sysctl/kernel.html';
const FEATURE_TEST = 'https://man7.org/linux/man-pages/man7/feature_test_macros.7.html';
E.push({
  concept: 'c-hardening',
  lesson: {
    mentalModel:
      'AddressSanitizer maps every 8 bytes of memory to 1 shadow byte, poisons red zones around heap blocks and holds freed blocks in quarantine, and checks the shadow before each access; UndefinedBehaviorSanitizer checks overflow, shifts, nulls and alignment and has a trap mode with no runtime; MemorySanitizer finds uninitialised reads and ThreadSanitizer data races; libFuzzer feeds mutated input to a parser under sanitizers. Typical exploitable bugs are a stack or heap overflow, use after free, type confusion, an integer overflow that shrinks an allocation, and a format string. Mitigations (canaries, ASLR, non-executable stacks, CFI, _FORTIFY_SOURCE, hardened allocators) raise the cost of an exploit; none removes the bug.',
    snippet: R`
#include <stdio.h>
#include <string.h>

static int copy_checked(char *dst, size_t cap, const char *src) {
  size_t n = strlen(src);
  if (n >= cap) return -1;
  memcpy(dst, src, n + 1);
  return 0;
}

int main(void) {
  char buf[8];
  printf("%d %d\n", copy_checked(buf, sizeof buf, "short"), copy_checked(buf, 4, "toolong"));
  return 0;
}`,
    gotcha: 'A mitigation is not a fix: a canary, ASLR or a non-executable stack makes an exploit harder, and each can be bypassed (an information leak defeats ASLR and canaries). Sanitizers find bugs only on the inputs you run, so pair them with tests and fuzzing. None of these tools exist in this runner; the checks here test whether you can read about them correctly.',
    sources: [
      ref('AddressSanitizer algorithm: shadow memory, red zones, quarantine', ASAN_ALGO),
      ref('Clang: UndefinedBehaviorSanitizer', UBSAN),
      ref('Clang: control-flow integrity', CFI),
      ref('Linux man-pages: feature_test_macros (_FORTIFY_SOURCE levels)', FEATURE_TEST),
      ref('Clang: AddressSanitizer (typical slowdown, -O1)', 'https://clang.llvm.org/docs/AddressSanitizer.html'),
      ref('SEI CERT MEM07-C: ensure that the arguments to calloc() do not wrap', 'https://wiki.sei.cmu.edu/confluence/display/c/MEM07-C.+Ensure+that+the+arguments+to+calloc%28%29%2C+when+multiplied%2C+do+not+wrap'),
    ],
    steps: [
      reasoned(
        'A function has a local buffer, and a loop writes past its end until it overwrites the saved return address. Which defence notices this before the function returns?',
        ['A stack protector: a guard value between the buffer and the return address is checked on return', 'A memory leak detector', 'The type checker of the compiler'],
        0,
        'A stack protector places a guard value (a canary) after the local buffers when the function is entered and checks it before returning; a linear overflow that reaches the return address must first change the guard. It does not stop writes that skip over the guard, or overflows of heap blocks.',
        'GCC Instrumentation Options: -fstack-protector emits extra code to check for buffer overflows, such as stack smashing attacks; the guard is set on entry and checked on exit.',
      ),
      explain(
        'How AddressSanitizer works',
        'ASan builds the program so that every load and store first checks a shadow map. The shadow maps 8 bytes of application memory to 1 byte that says which of them are addressable. malloc places red zones (poisoned padding) around each block, so a small overflow lands in poison, and free puts the block in quarantine, poisoned and not reused for a while, so a use after free hits poison too. The report shows the access, and the allocation and free stacks. The typical slowdown is about 2x, plus some memory. Build with -fsanitize=address -g -O1.',
      ),
      explain(
        'Other sanitizers, and fuzzing',
        'UndefinedBehaviorSanitizer (-fsanitize=undefined) checks signed overflow, bad shifts, null pointers and misaligned access; -fsanitize-trap=undefined makes a failed check execute a trap instruction and needs no runtime library, which suits production. MemorySanitizer (-fsanitize=memory) finds reads of uninitialised memory, ThreadSanitizer (-fsanitize=thread) finds data races. A fuzzer such as libFuzzer calls your function LLVMFuzzerTestOneInput(data, size) with mutated inputs, guided by coverage, normally together with ASan and UBSan, and finds parser crashes. Static analysers (clang-tidy, scan-build) read the source without running it.',
      ),
      explain(
        'Classes of exploitable bugs',
        'A stack overflow overwrites a return address or neighbouring variables; a heap overflow corrupts the next block or the allocator\'s bookkeeping; use after free lets an attacker\'s data occupy memory that old pointers still use; type confusion treats an object as a different type; an integer overflow can make n * size wrap so that malloc is too small and a later copy overflows; a format-string bug (printf(user)) can read memory and, with %n, write it. The rule that stops the size bug is a check before the multiplication. The program prints `1 0`.',
        R`
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

static void *alloc_array(size_t n, size_t size) {
  if (size != 0 && n > SIZE_MAX / size) return NULL;
  return malloc(n * size);
}

int main(void) {
  void *ok = alloc_array(1000, 8);
  void *bad = alloc_array(SIZE_MAX / 2, 4);
  printf("%d %d\n", ok != NULL, bad != NULL);
  free(ok);
  return 0;
}`,
        '1 0',
      ),
      explain(
        'Mitigations, and what each does not stop',
        'A stack protector (canary) checks a guard value on return: it misses overflows that skip it. ASLR randomises where the stack, libraries and (at level 2) the heap are placed, so addresses are not fixed; an information leak reveals them. Non-executable stacks and heaps stop injected code from running, not the reuse of code already in the program. Control-flow integrity (CFI) checks indirect calls; Clang\'s schemes, except the kernel variant kcfi, need link-time optimisation (LTO). _FORTIFY_SOURCE adds lightweight checks to functions such as memcpy, only at -O1 or higher, and not every overflow is found. Hardened allocators make heap corruption harder. None of them removes the bug.',
      ),
      explain(
        'Secrets and the optimiser',
        'Code that clears a password buffer with memset right before it goes out of scope is a dead store: the optimiser may remove it because the buffer is never read again. To force the write, go through a volatile pointer (as below), or use memset_explicit (C23) or explicit_bzero where they exist: this runner declares neither by default. Constant-time code also avoids memcmp and branches on secret data, because their timing leaks the data. The program prints `0`.',
        R`
#include <stdio.h>

static void wipe(void *p, size_t n) {
  volatile unsigned char *v = p;
  while (n--) *v++ = 0;
}

int main(void) {
  char key[4] = "abc";
  wipe(key, sizeof key);
  printf("%d\n", key[0]);
  return 0;
}`,
        '0',
      ),
      watch('Run it. copy_checked refuses the second copy because "toolong" needs 8 bytes with its NUL and the capacity is 4, so it returns -1 and writes nothing; the first copy fits and returns 0. A check before the copy is the fix that every sanitizer report ends up recommending.'),
      gotcha('A mitigation is not a fix: a canary, ASLR or a non-executable stack makes an exploit harder, and an information leak defeats the first two. Sanitizers find bugs only on the inputs you run, so pair them with tests and fuzzing. None of these tools exist in this runner; the checks here test whether you can read about them correctly. If you know Java or Python: these bug classes cannot occur there, because every access is checked.'),
      recap(
        'ASan checks a shadow map, poisons red zones and quarantines freed blocks; UBSan has a trap mode; MSan finds uninitialised reads, TSan data races; fuzzers drive parsers under sanitizers.',
        'Overflows, use after free, type confusion, size-wrap and format strings are the classic classes; check n * size before malloc and never pass user text as a format.',
        'Canaries, ASLR, non-executable memory, CFI and _FORTIFY_SOURCE each stop part of an attack and none removes the bug; wipe secrets through volatile.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'Which compiler flag enables AddressSanitizer?', ['-fsanitize=thread', '-fsanitize=address', '-fsanitize=undefined', '-fsanitize=memory'], 1, ['The name after the equals sign is the name of the sanitizer.'], {
      docs: ASAN,
      claim: 'simply compile and link your program with -fsanitize=address flag',
    }),
    mcq('b', 2, 'What does adding -fsanitize-trap=undefined to an UndefinedBehaviorSanitizer build change?', ['A failed check executes a trap instruction and needs no sanitizer runtime library', 'A failed check prints a stack trace and carries on', 'The checks are skipped in release builds', 'It adds MemorySanitizer to the build'], 0, ['The option is named for the machine instruction it uses.'], {
      docs: UBSAN,
      claim: 'execute a trap instruction (doesn’t require UBSan run-time support)',
    }),
    mcq('c', 3, 'What does address space layout randomisation (ASLR) do?', ['It fills freed memory with random bytes', 'It removes buffer overflows from the program', 'It places the stack, libraries and other regions at random addresses, so an attacker cannot rely on fixed ones', 'It encrypts the executable file'], 2, ['It changes where things are, not what the program does.'], {
      docs: ASLR,
      claim: 'Make the addresses of mmap base, stack and VDSO page randomized.',
    }),
    sa('d', 3, 'Which sanitizer, by name, detects data races between threads?', ['ThreadSanitizer', 'TSan', 'thread sanitizer', 'tsan'], 'text', ['Its flag is -fsanitize=thread.'], {
      docs: TSAN,
      claim: 'ThreadSanitizer is a tool that detects data races.',
    }),
    mcq('e', 4, 'Which is a stated limitation of Clang\'s control-flow integrity schemes (all but kcfi, the variant for the Linux kernel)?', ['They only work on 32-bit targets', 'They cannot check indirect calls', 'They need ASan to run alongside', 'They rely on link-time optimisation, so the code must be built with LTO'], 3, ['The flags to use are -flto together with -fsanitize=cfi.'], {
      docs: CFI,
      claim: 'As currently implemented, all schemes except for kcfi rely on link-time optimization (LTO).',
    }),
    sa('f', 4, 'Level 1 of _FORTIFY_SOURCE only does its checks when the code is compiled with optimisation. Which compiler flag, at minimum, does the manual name?', ['-O1', 'O1'], 'text', ['The manual says "compiler optimization level 1".'], {
      docs: FEATURE_TEST,
      claim: 'If _FORTIFY_SOURCE is set to 1, with compiler optimization level 1 (gcc -O1) and above, checks that shouldn\'t change the behavior of conforming programs are performed.',
    }),
  ],
});

// ------------------------------------------------------------ c-low-level-craft
const LONGJMP = 'https://en.cppreference.com/w/c/program/longjmp';
const USERS_MANUAL = 'https://clang.llvm.org/docs/UsersManual.html';
const DREPPER = 'https://people.freebsd.org/~lstewart/articles/cpumemory.pdf';
const CLOCK = 'https://en.cppreference.com/w/c/chrono/clock';
E.push({
  concept: 'c-low-level-craft',
  lesson: {
    mentalModel:
      'longjmp returns to a setjmp in a function that is still active, abandons every frame in between without running cleanup, and leaves locals changed since the setjmp indeterminate unless they are volatile; this runner cannot compile <setjmp.h>. Hardware reads memory in cache lines (64 bytes is the norm), so a structure of arrays that touches only the field a loop needs moves less data than an array of structures. container_of recovers an enclosing struct from a pointer to its member with offsetof, and spare low bits of aligned pointers can carry tags. -ffast-math lets the compiler assume no NaN and reorder floating-point sums. Read compiler output with -S, and measure before optimising: clock() is processor time, and -O2 can delete the code you time.',
    snippet: R`
#include <stdint.h>
#include <stdio.h>

int main(void) {
  static int value = 9;
  uintptr_t tagged = (uintptr_t)&value | 1u;
  int *p = (int *)(tagged & ~(uintptr_t)1);
  printf("%d %d\n", *p, (int)(tagged & 1));
  return 0;
}`,
    gotcha: 'Low-level tricks trade safety for speed or compactness, and each one needs a reason you can state and a measurement or a standard clause behind it. Tagged pointers rely on alignment and on the pointer-to-integer conversion being reversible, which the standard leaves to the implementation; fast-math changes results; setjmp skips cleanup. Prefer the plain version until a profile says otherwise.',
    sources: [
      ref('cppreference: longjmp', LONGJMP),
      ref('Clang user manual: floating-point options such as -ffast-math', USERS_MANUAL),
      ref('Drepper: What every programmer should know about memory', DREPPER),
      ref('cppreference: clock', CLOCK),
    ],
    steps: [
      reasoned(
        'A function allocates a buffer with malloc, calls a helper, and the helper calls longjmp back to a setjmp in an outer function. Who frees the buffer?',
        ['longjmp runs the cleanup of the frames it leaves, so it is freed', 'Nobody: the frames are abandoned without any cleanup, so the buffer leaks unless it is tracked elsewhere', 'The next call to malloc'],
        1,
        'longjmp only restores the saved execution context: it does not return through the abandoned frames, and C has no destructors or finally blocks to run. Whatever those frames owned (memory, open files, locks) must be released by code that survives, which is why longjmp is used sparingly.',
        'cppreference longjmp: on the way up the stack longjmp does not deallocate any VLAs, memory leaks may occur if their lifetimes are terminated in this way; C has no destructors (C23 7.13).',
      ),
      explain(
        'setjmp and longjmp',
        'setjmp(env) saves the execution context and returns 0; a later longjmp(env, n) from deeper in the call stack jumps back there and makes that setjmp return n (1 if n is 0). The jump may only go up to a function that is still active; jumping after it has returned, or between threads, is undefined. Local variables changed after the setjmp are indeterminate after the jump unless they are volatile. Nothing between the two points is cleaned up. It is used for error recovery and simple coroutines. On this runner <setjmp.h> does not compile (it needs WebAssembly exception handling).',
      ),
      explain(
        'Layout and cache lines',
        'Memory moves between RAM and the processor in cache lines, and the norm is 64 bytes. A loop that reads one field of each element of an array of structures drags the other fields through the cache too. Splitting the data into a structure of arrays, one array per field, packs just the field you need. Two threads that write different variables on the same line slow each other down (false sharing). Sizes depend on the target: on this runner struct P { float x, y, z; int id; } is 16 bytes. Both loops give the same sum; the program prints `16 10.0 10.0`.',
        R`
#include <stdio.h>

struct P { float x, y, z; int id; };

int main(void) {
  struct P aos[4] = { { 1, 0, 0, 0 }, { 2, 0, 0, 1 }, { 3, 0, 0, 2 }, { 4, 0, 0, 3 } };
  float xs[4] = { 1, 2, 3, 4 };
  float sum_aos = 0, sum_soa = 0;
  for (int i = 0; i < 4; i++) { sum_aos += aos[i].x; sum_soa += xs[i]; }
  printf("%zu %.1f %.1f\n", sizeof(struct P), sum_aos, sum_soa);
  return 0;
}`,
        '16 10.0 10.0',
      ),
      explain(
        'Intrusive structures and tagged pointers',
        'An intrusive list puts the link inside the object: struct Job contains a struct Node link. A node pointer is turned back into its Job by subtracting the member offset, which is what container_of(ptr, type, member) does with offsetof; the Linux kernel is full of it. A flexible array member lets a header and its data share one allocation. Because aligned pointers have spare low bits, a pointer can carry a tag in them; the tag must be removed before use. The program prints `7`.',
        R`
#include <stddef.h>
#include <stdio.h>

#define container_of(ptr, type, member) ((type *)((char *)(ptr) - offsetof(type, member)))

struct Node { struct Node *next; };
struct Job { int id; struct Node link; };

int main(void) {
  struct Job j = { 7, { NULL } };
  struct Node *n = &j.link;
  struct Job *back = container_of(n, struct Job, link);
  printf("%d\n", back->id);
  return 0;
}`,
        '7',
      ),
      explain(
        'Floating point beyond the basics',
        'Below FLT_MIN a float does not jump to zero: gradual underflow gives subnormal numbers, so 1e-40f is positive but smaller than FLT_MIN. Compilers may fuse a * b + c into one fused multiply-add (-ffp-contract), which changes the rounding, and wide intermediates (FLT_EVAL_METHOD) did on some platforms. <fenv.h> reads and sets the rounding mode. -ffast-math lets the compiler assume floating-point obeys ordinary algebra and that no NaN or infinity occurs, so reordered sums and removed isnan tests can change results. Use integers or fixed point for money. The program prints `1 0`.',
        R`
#include <float.h>
#include <stdio.h>

int main(void) {
  volatile float tiny = 1e-40f;
  printf("%d %d\n", tiny > 0, tiny > FLT_MIN);
  return 0;
}`,
        '1 0',
      ),
      explain(
        'Reading compiler output, and measuring performance',
        'cc -S turns C into assembly, and on a site such as Compiler Explorer you can read it beside the source: look for whether a call was inlined, a branch removed or a loop vectorised. For WebAssembly, the text format (WAT) plays the same part. Measure before you optimise: clock() reports processor time, which is not wall time, and an optimiser can delete a timed computation whose result is never used. A common slowdown is O(n squared): strlen in a loop condition runs once per iteration. The first loop calls len 7 times and the second once; hits counts the iterations of both, so the program prints `7 1 12`.',
        R`
#include <stdio.h>

static int calls;
static size_t len(const char *s) { calls++; size_t n = 0; while (s[n]) n++; return n; }

int main(void) {
  const char *s = "abcdef";
  int hits = 0;
  for (size_t i = 0; i < len(s); i++) hits++;
  int slow = calls;
  calls = 0;
  size_t n = len(s);
  for (size_t i = 0; i < n; i++) hits++;
  printf("%d %d %d\n", slow, calls, hits);
  return 0;
}`,
        '7 1 12',
      ),
      watch('Run it. The address of value is aligned to 4, so its lowest bit is free: the program sets that bit as a tag, masks it off to get the pointer back, and reads the tag separately. It prints 9 1. This depends on the alignment and on the pointer-to-integer conversion being reversible, which the standard leaves to the implementation.'),
      gotcha('Low-level tricks trade safety for speed or compactness, and each needs a reason you can state and a measurement or a clause of the standard behind it. Tagged pointers depend on alignment and on pointer-to-integer conversions that the standard leaves to the implementation; fast-math changes results; setjmp skips cleanup. Prefer the plain version until a profile says otherwise.'),
      recap(
        'longjmp jumps back up to an active setjmp, abandons the frames in between with no cleanup, and leaves modified non-volatile locals indeterminate.',
        'Cache lines are 64 bytes, so a structure of arrays moves less data when a loop needs one field; container_of recovers a struct from a member with offsetof; tagged pointers use spare low bits.',
        'Subnormals and fast-math change floating-point results; read assembly with -S; measure with care, because clock() is processor time and -O2 can delete untimed work.',
      ),
    ],
  },
  questions: [
    mcq('a', 1, 'Where may longjmp jump to?', ['To any function in the program', 'To a setjmp in a function that has already returned', 'To a setjmp in another thread', 'To a setjmp in a function that is still active, further up the call stack'], 3, ['The lesson says only jumps up the call stack are allowed.'], {
      docs: LONGJMP,
      claim: 'If the function that called setjmp has exited (whether by return or by a different longjmp higher up the stack), the behavior is undefined. In other words, only long jumps up the call stack are allowed.',
    }),
    mcq('b', 2, 'A loop adds up only the x member of a million particles that each have x, y, z, a velocity and an id. Which data layout reads the least memory?', ['An array of structures, one struct per particle', 'A linked list of particles', 'A structure of arrays, with the x values stored together', 'It makes no difference: the cache loads one value at a time'], 2, ['Memory moves in cache lines of 64 bytes.'], {
      docs: DREPPER,
      claim: 'In early caches these lines were 32 bytes long; nowadays the norm is 64 bytes.',
    }),
    po('c', 2, 'container_of is used to get from a list node back to the job that contains it. What does this program print?', R`
#include <stddef.h>
#include <stdio.h>

#define container_of(ptr, type, member) ((type *)((char *)(ptr) - offsetof(type, member)))

struct Node { struct Node *next; };
struct Job { int id; char name[8]; struct Node link; };

int main(void) {
  struct Job jobs[2] = { { 3, "a", { NULL } }, { 5, "b", { NULL } } };
  jobs[0].link.next = &jobs[1].link;
  for (struct Node *n = &jobs[0].link; n; n = n->next) printf("%d\n", container_of(n, struct Job, link)->id);
  return 0;
}`, ['The list links the link members, and each step recovers the whole Job.']),
    sa('d', 3, 'A local variable is changed after setjmp and read after the longjmp. Which qualifier must it have to hold a defined value?', ['volatile'], 'text', ['The example on the cppreference page declares count with it.'], {
      docs: LONGJMP,
      claim: 'volatile int count = 0; // modified local vars in setjmp scope must be volatile',
    }),
    mcq('e', 3, 'What does -ffast-math allow the compiler to assume?', ['Aggressive, potentially lossy assumptions about floating-point math, such as ordinary algebraic rules and no NaN or infinity', 'That all floating-point values are exact', 'That every program is single-threaded', 'That integers never overflow'], 0, ['The name says what it trades away.'], {
      docs: USERS_MANUAL,
      claim: 'This option lets the compiler make aggressive, potentially-lossy assumptions about floating-point math.',
    }),
    sa('f', 4, 'The clock() function is often used to time code. What kind of time does it report: processor time or wall-clock time? Answer with the first two words.', ['processor time', 'cpu time'], 'text', ['The page says the value can advance faster or slower than the wall clock.'], {
      docs: CLOCK,
      claim: 'Returns the approximate processor time used by the process since the beginning of an implementation-defined era related to the program’s execution.',
    }),
    po('g', 4, 'strlen sits in a loop condition, and a counter records how often it runs. What does this program print?', R`
#include <stdio.h>
#include <string.h>

static int calls;
static size_t len(const char *s) {
  calls++;
  return strlen(s);
}

int main(void) {
  const char *t = "level";
  int hits = 0;
  for (size_t i = 0; i < len(t); i++) hits++;
  printf("%d %d\n", hits, calls);
  return 0;
}`, ['The condition runs once more than the body does.']),
  ],
});
