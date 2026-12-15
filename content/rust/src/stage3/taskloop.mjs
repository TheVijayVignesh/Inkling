import { lineOf, probe, probeBin, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s3-taskloop';
const f = (p) => repoFile(ID, p);
const CHAN = f('src/chan.rs');
const TIME = f('src/time.rs');
const EXEC = f('src/exec.rs');
const JOIN = f('src/join.rs');
const SCEN = f('src/scenarios.rs');
const MAIN = f('src/main.rs');
const nth = (text, s) => text.split('\n')[lineOf(text, s) - 1];

const wake = lineOf(CHAN, 'if !was_empty {');
const cmp = lineOf(TIME, '(self.deadline, self.seq).cmp(&(other.deadline, other.seq))');
const [cmpA, cmpB] = spanOf(TIME, 'fn cmp(');
const [sendA, sendB] = spanOf(CHAN, 'pub fn send(');
const [recvA, recvB] = spanOf(CHAN, 'fn poll(self: Pin<&mut Self>, cx: &mut Context<\'_>) -> Poll<Option<T>> {');
const [runA, runB] = spanOf(EXEC, 'pub fn run(');
const [pollA, pollB] = spanOf(EXEC, 'fn poll(&self, task');
const [wakeA, wakeB] = spanOf(EXEC, 'fn wake(');
const [advA, advB] = spanOf(TIME, 'pub(crate) fn advance(');

const spawner = (uses, body, output, extra) => probeBin(`use taskloop::exec::Executor;\n${uses}`, `let mut ex = Executor::new();\nlet sp = ex.spawner();\nlet clock = ex.clock();\n${body}`, output, extra);

export default {
  id: ID,
  stage: 3,
  sizeTier: 'medium',
  runs: [
    { mode: 'run', args: ['timers'], output: '[t=30] slow woke after 30\n[t=30] middle woke after 20\n[t=30] quick woke after 10\n3 finished, 0 stalled' },
    { mode: 'run', args: ['channel'], output: '[t=10] sent 1\n[t=20] sent 2\n[t=20] got 1\n[t=20] got 2\n[t=30] sent 3\n[t=30] got 3\n[t=30] closed\n2 finished, 0 stalled' },
    { mode: 'run', args: ['tree'], output: '[t= 0] parent starts\n[t= 0] child a starts\n[t= 0] child b starts\n[t=20] child a done\n[t=20] child b done\n[t=20] parent got 60\n3 finished, 0 stalled' },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A small async executor written on `std` alone, and three programs that run on it. `Spawner::spawn` boxes a future into a task; `Executor::run` polls the task at the front of a ready queue, and a `Waker` puts a waiting task back on that queue. When nothing is ready the executor asks the clock for the next timer and jumps virtual time to it, so nothing ever really sleeps and every run prints the same thing. A `JoinHandle` is a future for a task\'s result, and `chan` is an unbounded channel whose `recv` is a future. The README states the rules. The Study console shows three recorded runs and the tests.',
    files: [
      { path: 'src/lib.rs', role: 'Declares the modules and describes how the executor, the clock, the join handle and the channel fit together.' },
      { path: 'src/exec.rs', role: '`Executor`, `Spawner` and the `Task` whose `Wake` puts it back on the ready queue; `run` and `poll`.' },
      { path: 'src/time.rs', role: 'The virtual `Clock`, the `Sleep` future and the heap of timers that `advance` takes from.' },
      { path: 'src/join.rs', role: '`JoinHandle`, the slot a finished task stores its result in, and the waker of whoever waits for it.' },
      { path: 'src/chan.rs', role: '`channel`, `Sender::send` and the `Recv` future, which stores a waker when the queue is empty.' },
      { path: 'src/scenarios.rs', role: 'The three programs (`timers`, `channel`, `tree`) and the timestamped `Log` they print.' },
      { path: 'src/main.rs', role: 'Runs the scenario named on the command line and prints its lines and the report.' },
      { path: 'tests/exec.rs', role: 'Integration tests of join results, spawn order, a single sleep and the channel.' },
    ],
    lessons: ['rust-async', 'rust-async-deep', 'rust-send-sync', 'rust-sync', 'rust-box-rc', 'rust-trait-objects', 'rust-drop-raii'],
    lookFor: [
      'Compare each recorded run with the rules of the README, line by line, and mark every line whose timestamp or order disagrees.',
      'For every wake, find who calls it, under which condition, and what the woken task will do next.',
      'For every ordered collection (a queue, a heap), find out which element comes out first and which trait or call decides that.',
      'For every future, list what it keeps while it waits, and which of those values would stop it being `Send`.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-async', 'rust-async-deep', 'rust-sync'],
      file: 'README.md',
      prompt: 'In the recorded run of `channel`, the consumer prints `got 1` at t=20, although `sent 1` was printed at t=10. The README says a value is received at the time it was sent. Click the line that decides whether the waiting receiver is woken when a value arrives.',
      answerKey: { file: 'src/chan.rs', range: [wake, wake] },
      hints: ['When the consumer first polls, the queue is empty and it stores its waker. Which send finds the queue empty before it pushes?'],
      difficulty: 4,
      verify: {
        fix: { file: 'src/chan.rs', line: wake, text: '        if was_empty || state.waker.is_some() {' },
        check: probeBin('use taskloop::scenarios::channel;', 'let out = channel();\nprintln!("{}", out.lines.iter().find(|l| l.contains("got 1")).unwrap());', '[t=10] got 1', { allowWarnings: true }),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-traits', 'rust-std-traits', 'rust-async'],
      file: 'src/scenarios.rs',
      prompt: 'In the recorded run of `timers`, the task that sleeps 30 ticks wakes first, and all three tasks report t=30. The README says timers fire in the order of their deadlines. Click the function that decides which timer comes out of the heap first.',
      answerKey: { file: 'src/time.rs', name: 'cmp' },
      hints: ['A BinaryHeap pops the greatest element. Which timer does `cmp` call the greatest?'],
      difficulty: 4,
      verify: {
        fix: { file: 'src/time.rs', line: cmp, text: '        (other.deadline, other.seq).cmp(&(self.deadline, self.seq))' },
        check: probeBin('use taskloop::scenarios::timers;', 'println!("{}", timers().lines[0]);', '[t=10] quick woke after 10'),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-async', 'rust-async-deep', 'rust-closures'],
      file: 'src/main.rs',
      prompt: 'The program in which one task starts two others and waits for them runs. Arrange the functions below in the order in which each one is entered for the first time. (An async function is entered when its future is first polled, not when it is called.)',
      answerKey: {
        steps: [
          { file: 'src/main.rs', name: 'main' },
          { file: 'src/scenarios.rs', name: 'tree' },
          { file: 'src/exec.rs', name: 'spawn' },
          { file: 'src/exec.rs', name: 'run' },
          { file: 'src/exec.rs', name: 'poll' },
          { file: 'src/scenarios.rs', name: 'parent' },
          { file: 'src/scenarios.rs', name: 'child' },
          { file: 'src/join.rs', name: 'complete' },
        ],
      },
      hints: ['Calling `parent(...)` only builds a future. Which function polls it?'],
      difficulty: 4,
      verify: {
        trace: {
          args: ['tree'],
          probes: [
            probe('src/main.rs', nth(MAIN, 'fn main() -> ExitCode {'), 'main'),
            probe('src/scenarios.rs', nth(SCEN, 'pub fn tree() -> Outcome {'), 'tree'),
            probe('src/exec.rs', nth(EXEC, '    pub fn spawn<T: Send'), 'spawn'),
            probe('src/exec.rs', nth(EXEC, '    pub fn run(&mut self) -> Report {'), 'run'),
            probe('src/exec.rs', nth(EXEC, '    fn poll(&self, task: Arc<Task>) {'), 'poll'),
            probe('src/scenarios.rs', nth(SCEN, 'async fn parent('), 'parent'),
            probe('src/scenarios.rs', nth(SCEN, 'async fn child('), 'child'),
            probe('src/join.rs', nth(JOIN, '    pub(crate) fn complete('), 'complete'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['rust-async-deep', 'rust-drop-raii', 'rust-box-rc'],
      file: 'src/join.rs',
      prompt: 'A task is spawned and its `JoinHandle` is dropped at once, without being awaited. What happens to the task when the executor runs?',
      choices: [
        'It is cancelled at its next await point, because nothing is left to receive its result.',
        'It never runs, because only awaited tasks are polled.',
        'It runs to the end like any other task; its result is stored in the slot and dropped with it.',
        '`run` panics because a task finished without a receiver.',
      ],
      answerKey: { correct: 2 },
      hints: ['Who polls a task: the code that holds its handle, or the executor?'],
      difficulty: 3,
      verify: {
        checks: [spawner('', 'drop(sp.spawn(async {\n    println!("ran");\n    5\n}));\nlet report = ex.run();\nprintln!("{} {}", report.finished, report.stalled);', 'ran\n1 0', { allowWarnings: true })],
      },
    },
    {
      key: 'q5',
      type: 'multi_select',
      concepts: ['rust-send-sync', 'rust-async', 'rust-async-deep'],
      file: 'src/exec.rs',
      prompt: '`Spawner::spawn` needs a future that is `Send + \'static`. Which of these can be passed to it? Select all that apply.',
      choices: [
        'An `async move` block that holds an `Arc<Mutex<Vec<u32>>>`, awaits `clock.sleep(1)`, then pushes to the vector.',
        'An `async move` block that creates an `Rc`, uses it inside an inner block that ends before the block awaits `clock.sleep(1)`.',
        'An `async move` block that creates an `Rc`, awaits `clock.sleep(1)`, then uses the `Rc`.',
        'An `async move` block that locks a `Mutex`, keeps the `MutexGuard` while it awaits `clock.sleep(1)`, then drops it.',
        'An `async` block (without `move`) that prints a local variable of the caller.',
      ],
      answerKey: { correct: [0, 1] },
      hints: ['A future is `Send` only if everything it keeps across an `.await` is `Send`.', '`\'static` forbids borrowing a local of the caller.'],
      difficulty: 5,
      verify: {
        checks: [
          spawner('use std::sync::{Arc, Mutex};', 'let shared = Arc::new(Mutex::new(vec![1u32]));\nlet inner = Arc::clone(&shared);\ndrop(sp.spawn(async move {\n    clock.sleep(1).await;\n    inner.lock().unwrap().push(2);\n}));\nex.run();\nprintln!("{:?}", shared.lock().unwrap());', '[1, 2]'),
          spawner('use std::rc::Rc;', 'drop(sp.spawn(async move {\n    {\n        let r = Rc::new(1);\n        println!("{r}");\n    }\n    clock.sleep(1).await;\n}));\nex.run();', '1'),
          spawner('use std::rc::Rc;', 'drop(sp.spawn(async move {\n    let r = Rc::new(1);\n    clock.sleep(1).await;\n    println!("{r}");\n}));\nex.run();', undefined, { error: { contains: 'future cannot be sent between threads safely' } }),
          spawner('use std::sync::{Arc, Mutex};', 'let m = Arc::new(Mutex::new(0));\ndrop(sp.spawn(async move {\n    let guard = m.lock().unwrap();\n    clock.sleep(1).await;\n    drop(guard);\n}));\nex.run();', undefined, { error: { contains: 'future cannot be sent between threads safely' } }),
          spawner('', 'let n = 5;\ndrop(sp.spawn(async {\n    println!("{n}");\n}));\nex.run();', undefined, { error: { code: 'E0373' } }),
        ],
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['rust-async', 'rust-async-deep', 'rust-send-sync', 'rust-drop-raii'],
      file: 'src/lib.rs',
      task: 'codebase-summary',
      prompt: 'Summarise this crate for a new maintainer: how a task is polled and how it is woken again, how virtual time moves, how a result or a message gets from one task to another, and which two rules of the README the current code breaks.',
      rubric: [
        { id: 'poll', point: 'Says a task holds its boxed future in a Mutex<Option<..>>; run pops the front of the ready queue and polls it; a pending future is put back in its slot, a finished one is counted; the Wake impl pushes the task back onto the ready queue (a task woken twice is queued and polled twice; only a finished task leaves its slot empty).', weight: 2 },
        { id: 'time', point: 'Says that when the ready queue is empty the executor asks the clock to advance: it pops the next timer, moves virtual time to its deadline (never backwards) and wakes that task; Sleep registers one timer with its waker on the first poll; the run ends when nothing is ready and no timer is waiting, and unfinished tasks are reported as stalled.', weight: 2 },
        { id: 'messages', point: 'Says a JoinHandle is a future over a shared slot in which the task stores its result and wakes the waiter, and that dropping it detaches the task; a channel keeps a queue, a stored waker and a sender count, and recv returns None when the queue is empty and the senders are gone.', weight: 1 },
        { id: 'timers', point: 'Says the timer heap orders its entries the wrong way round: Ord for Timer compares (deadline, seq) ascending, but BinaryHeap pops the greatest, so the latest deadline fires first and all the sleeping tasks wake at the largest deadline, which breaks the rule that timers fire in deadline order.', weight: 3 },
        { id: 'wakeup', point: 'Says Sender::send wakes the receiver only when the queue was not empty before the push, so a receiver waiting on an empty queue is not woken by the first value and sees it only when a later send or the drop of the sender wakes it, which breaks the rule that a value is received at the time it is sent.', weight: 3 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          poll: `src/exec.rs: Task/Wake ${wakeA}-${wakeB}, run ${runA}-${runB}, poll ${pollA}-${pollB} (slot.take, Pending puts the future back)`,
          time: `src/time.rs: advance ${advA}-${advB} (pop, now = max, wake); src/exec.rs run ${runA}-${runB} (advance when the queue is empty, stalled = spawned - finished)`,
          messages: 'src/join.rs JoinHandle/Completer/Slot; src/chan.rs State (queue, waker, senders) and Recv::poll',
          timers: `src/time.rs:${cmp} inside cmp ${cmpA}-${cmpB}; the recorded timers run reports slow, middle, quick, all at t=30`,
          wakeup: `src/chan.rs:${wake} inside send ${sendA}-${sendB}; the recorded channel run prints got 1 at t=20 after sent 1 at t=10 (Recv::poll ${recvA}-${recvB} stores the waker)`,
        },
      },
    },
  ],
};
