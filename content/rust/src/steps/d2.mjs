// Deferred item D-2 · rust-unsafe-deep: MaybeUninit, transmute, FFI (unsafe extern in edition 2024), unsafe impl Send, pointer provenance.
// Facts follow the Rustonomicon, the Reference (external blocks, behavior considered undefined), the std docs (MaybeUninit, mem::transmute,
// pointer::with_addr and the ptr module's provenance section) and the error index (E0512, E0277). There is no Miri on the build machine: every
// program here is sound and is compiled and run; undefined behaviour is described, never run.
import { L, guess, explain, watch, gotcha, recap, book, std, reference, errorCode } from '../lib.mjs';

export const sources = {
  'rust-unsafe-deep': [{ title: 'The Rustonomicon', url: 'https://doc.rust-lang.org/nomicon/' }, std('std/mem/union.MaybeUninit.html', 'MaybeUninit'), std('std/mem/fn.transmute.html', 'mem::transmute'), reference('items/external-blocks.html', 'External blocks')],
};

export const externPlain = L('extern "C" {', '    fn abs(x: i32) -> i32;', '}', 'fn main() {', '    println!("{}", unsafe { abs(-7) });', '}');

export const cLenSnippet = L(
  'use std::ffi::{CString, c_char};',
  '',
  'unsafe extern "C" {',
  '    fn strlen(s: *const c_char) -> usize;',
  '}',
  '',
  'fn c_len(s: &str) -> Option<usize> {',
  '    let c = CString::new(s).ok()?;',
  '    // SAFETY: c is a live, NUL-terminated C string for the whole call.',
  '    Some(unsafe { strlen(c.as_ptr()) })',
  '}',
  '',
  'fn main() {',
  '    println!("{:?} {:?}", c_len("inkling"), c_len("a\\0b"));',
  '}',
);

export const uninitProg = L(
  'use std::mem::MaybeUninit;',
  '',
  'fn main() {',
  '    let mut slot = MaybeUninit::<[u32; 3]>::uninit();',
  '    let p = slot.as_mut_ptr() as *mut u32;',
  '    // SAFETY: the three writes fill every item of the array.',
  '    let arr = unsafe {',
  '        for i in 0..3 {',
  '            p.add(i).write(i as u32 * 10);',
  '        }',
  '        slot.assume_init()',
  '    };',
  '    println!("{:?}", arr);',
  '}',
);

export const lightProg = L(
  'use std::mem::transmute;',
  '#[repr(u8)]',
  '#[derive(Debug)]',
  '#[allow(dead_code)]',
  'enum Light { Red = 0, Green = 1 }',
  'fn from_byte(b: u8) -> Option<Light> {',
  '    if b <= 1 {',
  '        // SAFETY: Light is repr(u8) and 0 and 1 are exactly its discriminants.',
  '        Some(unsafe { transmute::<u8, Light>(b) })',
  '    } else {',
  '        None',
  '    }',
  '}',
  'fn main() {',
  '    println!("{:?} {:?}", from_byte(1), from_byte(7));',
  '}',
);

export const ffiProg = L(
  'use std::ffi::{CString, c_char};',
  '',
  'unsafe extern "C" {',
  '    pub safe fn sqrt(x: f64) -> f64;',
  '    pub unsafe fn strlen(s: *const c_char) -> usize;',
  '}',
  '',
  'fn main() {',
  '    let text = CString::new("inkling").unwrap();',
  '    // SAFETY: text is a live, NUL-terminated C string.',
  '    let n = unsafe { strlen(text.as_ptr()) };',
  '    println!("{} {n}", sqrt(9.0));',
  '}',
);

export const ptrProg = L(
  'fn main() {',
  '    let a = [10, 20, 30];',
  '    let start = a.as_ptr();',
  '    // SAFETY: one past the end may be formed, never read.',
  '    let end = unsafe { start.add(a.len()) };',
  '    let q = start.with_addr(start.addr() + size_of::<i32>());',
  '    // SAFETY: q keeps the provenance of start and points at item 1.',
  '    println!("{} {}", unsafe { end.offset_from(start) }, unsafe { *q });',
  '}',
);

export const sendShort = L(
  'use std::thread;',
  'struct SendPtr(*mut i32);',
  '// SAFETY: moving the pointer is harmless; the only use is the unsafe set, whose callers keep a slot to one thread.',
  'unsafe impl Send for SendPtr {}',
  'impl SendPtr {',
  '    unsafe fn set(&self, v: i32) { unsafe { *self.0 = v } } // caller: the slot is live, not shared',
  '}',
  'fn main() {',
  '    let mut data = [0; 3];',
  '    let base = data.as_mut_ptr();',
  '    thread::scope(|s| {',
  '        for i in 0..3 {',
  '            let p = SendPtr(unsafe { base.add(i) });',
  '            s.spawn(move || unsafe { p.set(i as i32 + 1) }); // SAFETY: slot i is this thread\'s alone',
  '        }',
  '    });',
  '    println!("{:?}", data);',
  '}',
);

export const sendField = L(
  'use std::thread;',
  '',
  'struct SendPtr(*mut i32);',
  'unsafe impl Send for SendPtr {}',
  '',
  'fn main() {',
  '    let mut x = 0;',
  '    let p = SendPtr(&mut x);',
  '    thread::scope(|s| {',
  '        s.spawn(move || unsafe { *p.0 = 5 });',
  '    });',
  '    println!("{x}");',
  '}',
);

export default {
  'rust-unsafe-deep': [
    guess(
      'A guess first. This declares a C function the 2021 way, without `unsafe` on the block. What happens when it is built with edition 2024?',
      externPlain,
      ['It shows 7', 'rustc rejects the block: extern blocks must be unsafe', 'It builds, then panics', 'It shows -7'],
      1,
      'In edition 2024 the declaration itself is a promise (the signature must match the real C function), so the block must say `unsafe extern "C" { ... }`. The old form is a hard error, not a warning. The call still needs its own `unsafe` unless the item is marked `safe fn`.',
      undefined,
      { error: { contains: 'extern blocks must be unsafe', line: 1 } },
    ),
    explain(
      'MaybeUninit: memory you fill in pieces',
      '`MaybeUninit<T>` is a slot that may hold garbage, and the type system knows it: creating one is safe, reading it as a `T` is not. You write every part (`write`, or through `as_mut_ptr()`), and only then call `assume_init`, which is your promise that all of it is set. Calling it early, or reading an uninitialised integer any other way, is undefined behaviour. Do not use the deprecated `mem::uninitialized`. Real uses: filling an array from a loop or an FFI call without first writing dummy values.',
      uninitProg,
      '[0, 10, 20]',
    ),
    explain(
      'transmute: the compiler checks only the size',
      '`transmute::<A, B>(a)` reinterprets the bytes of `a` as a `B`. rustc checks that both have the same size (E0512 otherwise) and nothing more: that the bits are a valid `B` is your promise. Most uses have a safe name (`f32::to_bits`, `u32::from_le_bytes`; rustc even warns "unnecessary transmute"). A fair use is a byte into a `#[repr(u8)]` enum after checking it is a discriminant. Any other byte makes an invalid enum, which is undefined behaviour, so the check before the transmute is the safety argument.',
      lightProg,
      'Some(Green) None',
    ),
    explain(
      'FFI: every declaration is a promise',
      'Foreign code is outside the compiler\'s sight, so the signature you write is trusted. Edition 2024 requires `unsafe extern "C" { }`, and each item says how it is called: `safe fn` only when every possible argument is fine (C\'s `sqrt` returns NaN for a negative number), `unsafe fn` otherwise. C\'s `abs` looks harmless but is not: `abs(INT_MIN)` is undefined behaviour in C, so it could not be declared `safe fn`. Types must match C: `c_char`, `usize`, raw pointers, never `String` or `&str`. A Rust string needs a trailing NUL, so build a `CString` and keep it alive while C holds its pointer. A `pub unsafe fn` documents its contract under `# Safety`.',
      ffiProg,
      '3 7',
    ),
    explain(
      'Pointer provenance: an address is not enough',
      'A pointer is an address plus provenance: the right to touch one particular allocation. `add(n)` must stay inside that allocation or end one item past it (you may form that pointer, never read it); going further is undefined behaviour even if you never dereference. An integer carries no provenance: `ptr::without_provenance` makes a pointer that may not be read, and an `as` cast from an integer works only if the original\'s provenance was exposed earlier (by an `as usize` cast), under rules the std docs call much less solid. Use `with_addr` and `map_addr`, which keep the original\'s provenance. Two objects that happen to sit side by side are still two allocations.',
      ptrProg,
      '3 20',
    ),
    explain(
      'unsafe impl Send: the justification is the code',
      '`unsafe impl Send for T {}` promises the compiler that moving a `T` to another thread is sound; it is how a raw-pointer wrapper crosses threads. Write the argument next to it: what the pointer refers to, why that outlives the threads, and why no two threads touch the same item. Here `thread::scope` guarantees the array outlives its threads and each thread gets its own slot. `set` is an `unsafe fn` because anyone can build a `SendPtr` from any pointer: a safe `set` would let safe code write through a dangling one. Without the argument the `unsafe` is just a silenced error.',
      sendShort,
      '[1, 2, 3]',
    ),
    watch(
      'Follow the snippet. `c_len` first builds a `CString`: that fails with an error for text that contains a NUL byte, so "a\\0b" returns `None` and never reaches C. For "inkling" the `CString` owns seven bytes plus the terminator and stays alive to the end of the function, so the pointer handed to `strlen` is valid for the whole call and C counts 7.',
      'Some(7) None',
    ),
    gotcha(
      'Even with `unsafe impl Send for SendPtr`, this is E0277. A closure captures only the fields it names, so `move || *p.0 = 5` captures the raw pointer `p.0`, not the wrapper `p`, and a bare `*mut i32` is not `Send`. Make the closure use the whole wrapper: call a method on `p`, or write `let p = p;` as the closure\'s first statement.',
      sendField,
      undefined,
      { code: 'E0277', line: 10 },
    ),
    recap(
      'MaybeUninit is a slot that may be garbage: write every part, then assume_init. transmute checks the size (E0512) and nothing else; prefer to_bits, from_le_bytes or a checked conversion.',
      'Edition 2024 FFI: unsafe extern "C" blocks, safe fn or unsafe fn per item, C types, a CString kept alive, a # Safety section on a pub unsafe fn.',
      'A pointer carries provenance: stay inside the allocation (or one past) and use with_addr rather than rebuilding a pointer from an integer.',
      'unsafe impl Send is a promise with an argument; a closure using p.0 captures the field, not the wrapper (E0277).',
    ),
  ],
};
