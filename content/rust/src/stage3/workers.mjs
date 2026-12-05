import { lineOf, probe, probeBin, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s3-workers';
const f = (p) => repoFile(ID, p);
const POOL = f('src/pool.rs');
const STATS = f('src/stats.rs');
const RUNNER = f('src/runner.rs');
const CLI = f('src/cli.rs');
const MAIN = f('src/main.rs');
const nth = (text, s) => text.split('\n')[lineOf(text, s) - 1];

const lock = lineOf(POOL, 'while let Ok(Message::Run(job)) = receiver.lock().unwrap().recv() {');
const mid = lineOf(STATS, 'f64::from(sorted[mid])');
const [medA, medB] = spanOf(STATS, 'fn middle(');
const [dropA, dropB] = spanOf(POOL, 'fn drop(');
const [spA, spB] = spanOf(POOL, 'fn spawn(');
const [rjA, rjB] = spanOf(RUNNER, 'pub fn run_jobs(');

const pool = (uses, body, output, extra) => probeBin(`use workers::pool::ThreadPool;\n${uses}`, `let pool = ThreadPool::new(1);\n${body}`, output, extra);

export default {
  id: ID,
  stage: 3,
  sizeTier: 'medium',
  runs: [
    { mode: 'run', args: ['run', 'inputs.txt', '3'], output: "job 0 alpha    checksum 121539069\njob 1 bravo    checksum 122627369\njob 2 charlie  checksum 2481878097\njob 3 delta    checksum 124097623\njob 4 echo     checksum 4030886\njob 5 foxtrot  checksum 1071132433\njob 6 golf     checksum 4102115\njob 7 hotel    checksum 128096851\n8 jobs on 3 workers: min 4030886, max 2481878097, mean 507188055.4, median 124097623.0" },
    { mode: 'run', args: ['count', 'words.txt', '2'], output: "  4 the\n  3 fresh\n  2 baker\n  2 rolls\n  2 six\n13 distinct words" },
    { mode: 'run', args: ['handshake'], output: 'unpaired: the second job never got a worker while the first was waiting' },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A thread pool built from `std` alone, and programs that use it. `ThreadPool` starts a fixed number of workers that share the receiving end of one channel behind an `Arc<Mutex<..>>`; `execute` sends a boxed closure, and dropping the pool shuts the workers down after the queued jobs. On top of it, `run_jobs` checksums a list of inputs and returns the results in input order, `count_words` splits a text between workers and merges partial counts, and `handshake` tests whether two jobs can really run at the same time. The output of every command is arranged to be the same on every run. The README states the rules. The Study console shows four recorded runs and the tests.',
    files: [
      { path: 'src/lib.rs', role: 'Declares the modules and describes how the pool, the runner and the summary fit together.' },
      { path: 'src/job.rs', role: 'The `Job` type (a boxed closure that is `Send`) and the checksum the jobs compute.' },
      { path: 'src/pool.rs', role: '`ThreadPool`, its workers, the `Message` type and the `Drop` that stops and joins the workers.' },
      { path: 'src/runner.rs', role: '`run_jobs`, which collects results over a channel in input order, and the `handshake` experiment.' },
      { path: 'src/pipeline.rs', role: '`count_words`, which counts words in parallel and merges the partial maps, and `top`.' },
      { path: 'src/stats.rs', role: '`Summary`: count, smallest, largest, mean and median of the checksums.' },
      { path: 'src/cli.rs', role: 'Parses the command line into a `Cli` value and its errors, with unit tests.' },
      { path: 'src/main.rs', role: 'Runs the parsed command and prints the results, the summary or the error.' },
      { path: 'tests/pool.rs', role: 'Integration tests of shutdown, an empty pool, result order and the summary.' },
      { path: 'tests/pipeline.rs', role: 'Integration tests of the word count for different numbers of workers.' },
    ],
    lessons: ['rust-threads', 'rust-sync', 'rust-send-sync', 'rust-closures', 'rust-trait-objects', 'rust-drop-raii', 'rust-interior-mutability'],
    lookFor: [
      'Compare each recorded run with the rules of the README, and note which output could differ from one run to the next and what makes it stable.',
      'For every `lock()`, find out how long the guard lives: where it is created, what is done while it is held, and where it is dropped.',
      'For every channel, list who holds a sender, who holds the receiver, and what ends the loop that reads from it.',
      'Check each statistic against its definition in the README with a small example that you work out by hand.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-sync', 'rust-interior-mutability', 'rust-threads'],
      file: 'README.md',
      prompt: 'In the recorded run of the handshake, the second job never gets a worker while the first one is waiting, although the pool has two workers. Click the line in a worker thread that keeps the other workers from receiving while a job is being run.',
      answerKey: { file: 'src/pool.rs', range: [lock, lock] },
      hints: ['A temporary in the head of a `while let` lives until the end of the loop body. What is that temporary here?'],
      difficulty: 5,
      verify: {
        fix: { file: 'src/pool.rs', line: lock, text: '            while let Ok(Message::Run(job)) = { let message = receiver.lock().unwrap().recv(); message } {' },
        check: probeBin('use std::time::Duration;\nuse workers::runner::handshake;', 'println!("{:?}", handshake(Duration::from_millis(300)));', 'Paired'),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-numbers', 'rust-collections', 'rust-option'],
      file: 'inputs.txt',
      prompt: 'The README says the median of an even number of results is the mean of the two centre values. The recorded run on inputs.txt has eight results, yet the median it reports is one of the checksums itself. Click the function that computes the median.',
      answerKey: { file: 'src/stats.rs', name: 'middle' },
      hints: ['Which index does the function use for a slice of length eight, and which two values should have been used?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/stats.rs', line: mid, text: '    if sorted.len() % 2 == 0 { (f64::from(sorted[mid - 1]) + f64::from(sorted[mid])) / 2.0 } else { f64::from(sorted[mid]) }' },
        check: probeBin('use workers::stats::Summary;', 'println!("{}", Summary::of(&[1, 2, 3, 10]).unwrap().median);', '2.5'),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-threads', 'rust-drop-raii', 'rust-modules-cargo'],
      file: 'src/main.rs',
      prompt: 'The program is asked to checksum a two-line file on two workers. Arrange the functions below, all called by the first thread, in the order in which each one is entered for the first time.',
      answerKey: {
        steps: [
          { file: 'src/main.rs', name: 'main' },
          { file: 'src/cli.rs', name: 'parse' },
          { file: 'src/main.rs', name: 'run' },
          { file: 'src/runner.rs', name: 'run_jobs' },
          { file: 'src/pool.rs', name: 'new' },
          { file: 'src/pool.rs', name: 'spawn' },
          { file: 'src/pool.rs', name: 'execute' },
          { file: 'src/pool.rs', name: 'drop' },
          { file: 'src/stats.rs', name: 'of' },
        ],
      },
      hints: ['The summary is printed after the results are collected, and the results are collected after the pool has been dropped.'],
      difficulty: 4,
      verify: {
        trace: {
          args: ['run', 'two.txt', '2'],
          files: { 'two.txt': 'a\nb\n' },
          probes: [
            probe('src/main.rs', nth(MAIN, 'fn main() -> ExitCode {'), 'main'),
            probe('src/cli.rs', nth(CLI, 'pub fn parse('), 'parse'),
            probe('src/main.rs', nth(MAIN, 'fn run('), 'run'),
            probe('src/runner.rs', nth(RUNNER, 'pub fn run_jobs('), 'run_jobs'),
            probe('src/pool.rs', nth(POOL, '    pub fn new('), 'new'),
            probe('src/pool.rs', nth(POOL, '    fn spawn('), 'spawn'),
            probe('src/pool.rs', nth(POOL, '    pub fn execute<F: FnOnce()'), 'execute'),
            probe('src/pool.rs', nth(POOL, '    fn drop('), 'drop'),
            probe('src/stats.rs', nth(STATS, '    pub fn of('), 'of'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['rust-drop-raii', 'rust-sync', 'rust-threads'],
      file: 'src/pool.rs',
      prompt: 'A `ThreadPool` is dropped while some of its jobs are still waiting in the queue. What happens, and why?',
      choices: [
        'The waiting jobs are thrown away, and the workers that are busy are joined.',
        'The threads are detached and keep running until the process exits, so the jobs may or may not finish.',
        'A single `Stop` message is sent, and the first worker to see it stops the others.',
        'One `Stop` message per worker is queued behind the waiting jobs, and every worker is joined, so all the queued jobs have run when the drop returns.',
      ],
      answerKey: { correct: 3 },
      hints: ['Messages in a channel are received in the order they were sent. Where do the `Stop` messages go?'],
      difficulty: 4,
      verify: {
        checks: [
          pool('use std::sync::atomic::{AtomicUsize, Ordering};\nuse std::sync::Arc;\nuse std::thread;\nuse std::time::Duration;', 'let done = Arc::new(AtomicUsize::new(0));\nfor _ in 0..12 {\n    let done = Arc::clone(&done);\n    pool.execute(move || {\n        thread::sleep(Duration::from_millis(5));\n        done.fetch_add(1, Ordering::SeqCst);\n    });\n}\ndrop(pool);\nprintln!("{}", done.load(Ordering::SeqCst));', '12'),
        ],
      },
    },
    {
      key: 'q5',
      type: 'multi_select',
      concepts: ['rust-send-sync', 'rust-closures', 'rust-threads'],
      file: 'src/job.rs',
      prompt: 'A job is a closure that must be `Send` and `\'static`. Which of these can be given to `execute`? Select all that apply.',
      choices: [
        'A closure that moves in an `Arc<Mutex<Vec<i32>>>`.',
        'A closure that moves in an `Rc<String>`.',
        'A closure that moves in the sending end of an `mpsc` channel.',
        'A closure that only borrows a local variable of the caller.',
        'A closure that moves in a `Cell<i32>`.',
      ],
      answerKey: { correct: [0, 2, 4] },
      hints: ['`Send` is about moving a value to another thread; `\'static` is about how long the closure may be borrowed from.'],
      difficulty: 5,
      verify: {
        checks: [
          pool('use std::sync::{Arc, Mutex};', 'let shared = Arc::new(Mutex::new(vec![1]));\nlet inner = Arc::clone(&shared);\npool.execute(move || inner.lock().unwrap().push(2));\ndrop(pool);\nprintln!("{:?}", shared.lock().unwrap());', '[1, 2]'),
          pool('use std::rc::Rc;', 'let text = Rc::new(String::from("x"));\npool.execute(move || println!("{text}"));', undefined, { error: { code: 'E0277' } }),
          pool('use std::sync::mpsc;', 'let (tx, rx) = mpsc::channel();\npool.execute(move || tx.send(7).unwrap());\ndrop(pool);\nprintln!("{}", rx.recv().unwrap());', '7'),
          pool('', 'let n = 5;\npool.execute(|| println!("{n}"));', undefined, { error: { code: 'E0373' } }),
          pool('use std::cell::Cell;', 'let cell = Cell::new(1);\npool.execute(move || {\n    cell.set(2);\n    println!("{}", cell.get());\n});\ndrop(pool);', '2'),
        ],
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['rust-threads', 'rust-sync', 'rust-drop-raii', 'rust-send-sync'],
      file: 'src/lib.rs',
      task: 'codebase-summary',
      prompt: 'Summarise this crate for a new maintainer: how the pool shares work between its threads and shuts down, how results get from the workers back to the caller in a stable order, what the other modules do with the pool, and which two rules of the README the current code breaks.',
      rubric: [
        { id: 'pool', point: 'Says the workers share one mpsc Receiver wrapped in Arc<Mutex<..>>, each taking the next Message (Run job or Stop), execute sends boxed Send + \'static closures, and Drop sends one Stop per worker behind the queued jobs and joins every worker, so all queued jobs finish.', weight: 2 },
        { id: 'results', point: 'Says results travel over a second channel: every job holds a clone of the sender, the caller drops its own sender and the pool, then collects until the channel closes and sorts by job id, so the output order does not depend on which worker finishes first.', weight: 2 },
        { id: 'others', point: 'Says pipeline.rs splits the lines between workers, counts words per part and merges the partial maps, runner.rs also has the handshake experiment, stats.rs summarises checksums, and cli.rs parses the command line into a Cli value.', weight: 1 },
        { id: 'lock', point: 'Says the worker loop is `while let Ok(..) = receiver.lock().unwrap().recv()`, so the MutexGuard temporary lives for the whole loop body while the job runs: other workers cannot receive, jobs run one at a time, and the handshake is unpaired; the guard must be dropped before the job is run.', weight: 3 },
        { id: 'median', point: 'Says the helper that computes the median returns the upper centre element for an even number of values instead of the mean of the two middle values that the README requires.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          pool: `src/pool.rs: spawn ${spA}-${spB} (shared receiver, Message), execute, Drop ${dropA}-${dropB} (one Stop per worker, then join)`,
          results: `src/runner.rs:${rjA}-${rjB} (sender clones in the jobs, drop(sender), drop(pool), receiver.iter(), sort_by_key)`,
          others: 'src/pipeline.rs count_words/top, src/runner.rs handshake, src/stats.rs Summary, src/cli.rs parse',
          lock: `src/pool.rs:${lock}; the recorded handshake prints "unpaired"`,
          median: `src/stats.rs:${mid} inside middle ${medA}-${medB}; the recorded run on inputs.txt reports a checksum as its median`,
        },
      },
    },
  ],
};
