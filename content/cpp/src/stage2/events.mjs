// cpp-s2-events: a publish/subscribe bus on std::function and lambdas.
const PRE = '#include <iostream>\n#include "event_bus.hpp"\nint main() {\n    EventBus bus;\n';
const probe = (body) => ({ entries: ['probe.cpp', 'event_bus.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n    puts("\\n@@trace ${/(\w+)\(/.exec(from)[1]}");` });
const OUT = 'greeting #1\ngreeting #2\naudit: login\ncalled 2 log 2\nafter unsubscribe log 3 count 1';

export default {
  id: 'cpp-s2-events',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.cpp', 'event_bus.cpp'], std: 'c++23' },
  run: { output: OUT },
  briefing: {
    about: 'A small publish/subscribe bus. `subscribe` stores a topic and a `std::function` handler in a vector and returns an id. `publish` calls every handler for a topic, in subscription order, and returns how many ran. `unsubscribe` removes a handler by id and `count` tallies the handlers for a topic. `main.cpp` registers three lambdas (one captures a vector by reference, one keeps its own counter, one prints), publishes, unsubscribes one and publishes again.',
    files: [
      { path: 'event_bus.hpp', role: 'The EventBus class and its Handler type.' },
      { path: 'event_bus.cpp', role: 'subscribe, unsubscribe, publish and count.' },
      { path: 'main.cpp', role: 'Registers three lambda handlers and publishes events.' },
    ],
    lessons: ['cpp-callables', 'cpp-algorithms', 'cpp-containers', 'cpp-const', 'cpp-lifetime'],
    lookFor: [
      'What each lambda in `main.cpp` captures, and by value or by reference.',
      'Where each handler object lives after `subscribe` returns.',
      'What `std::remove_if` guarantees about the vector, and which function finishes the job in the standard idiom.',
      'Why `publish` can be a const member function while it calls handlers.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['cpp-callables', 'cpp-algorithms'],
      file: 'main.cpp',
      prompt: 'What exact text does the last line of the output show?',
      answerKey: { accept: ['after unsubscribe log 3 count 1'], match: 'exact' },
      hints: ['The third publish to greet happens after the counting handler was unsubscribed. Which handlers still run?'],
      difficulty: 2,
      verify: { checks: [{ output: OUT }] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['cpp-callables', 'cpp-const'],
      file: 'event_bus.cpp',
      prompt: 'The counting handler is a `mutable` lambda, yet it is called through a `const Entry&`, and its counter reads 1 on the first publish and 2 on the second. Why?',
      choices: [
        'The std::function owns a copy of the lambda, including its counter; calling the std::function (a const member) runs that stored object, so its state persists between publishes.',
        'Every publish makes a fresh copy of the lambda, so the counter would restart at 1; the output shows it does not.',
        'The const on Entry is ignored for lambdas, because lambdas are never const.',
        'The counter is captured by reference to a local variable of the subscribe function.',
      ],
      answerKey: { correct: 0 },
      hints: ['Where is the lambda object stored after subscribe returns?'],
      difficulty: 3,
      verify: { checks: [{ output: OUT }], reasoning: 'event_bus.cpp:8 moves the Handler into the vector; main.cpp captures n by value with init-capture (n = 0), so n is a member of the stored closure. std::function::operator() is const and invokes the stored target, which is not const ([func.wrap.func.inv]). The output "greeting #1" then "#2" shows state persisting.' },
    },
    {
      key: 'q3',
      type: 'click_line',
      concepts: ['cpp-algorithms', 'cpp-containers'],
      file: 'event_bus.hpp',
      prompt: 'The audit logger is the last handler that was registered. After it is unsubscribed, it still receives events. Click the line that ends the removal without finishing it.',
      answerKey: { file: 'event_bus.cpp', range: [13, 15] },
      hints: ['`remove_if` reorders the elements; it does not change how many the vector holds.'],
      difficulty: 4,
      verify: {
        fix: { file: 'event_bus.cpp', line: 15, text: '    const bool found = last != entries_.end();\n    entries_.erase(last, entries_.end());\n    return found;' },
        check: { ...probe('    int hits = 0;\n    const auto id = bus.subscribe("t", [&hits](const std::string&) { ++hits; });\n    bus.unsubscribe(id);\n    bus.publish("t", "x");\n    std::cout << hits << "\\n";'), output: '0' },
      },
    },
    {
      key: 'q4',
      type: 'ordered_trace',
      concepts: ['cpp-callables', 'cpp-containers'],
      file: 'event_bus.hpp',
      prompt: 'List the functions that start, in the order each first starts: the entry point and the EventBus functions that register a handler, deliver an event, remove a handler and tally the handlers for a topic.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'event_bus.cpp', name: 'subscribe' }, { file: 'event_bus.cpp', name: 'publish' }, { file: 'event_bus.cpp', name: 'unsubscribe' }, { file: 'event_bus.cpp', name: 'count' }] },
      hints: [],
      difficulty: 2,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            tp('main.cpp', 'int main() {'),
            { file: 'event_bus.cpp', from: '#include <algorithm>', to: '#include <algorithm>\n#include <cstdio>' },
            tp('event_bus.cpp', 'EventBus::Id EventBus::subscribe(const std::string& topic, Handler handler) {'),
            tp('event_bus.cpp', 'bool EventBus::unsubscribe(Id id) {'),
            tp('event_bus.cpp', 'int EventBus::publish(const std::string& topic, const std::string& payload) const {'),
            tp('event_bus.cpp', 'std::size_t EventBus::count(const std::string& topic) const {'),
          ],
        },
      },
    },
    {
      key: 'q5',
      type: 'mcq',
      concepts: ['cpp-containers', 'cpp-lifetime', 'cpp-callables'],
      file: 'event_bus.cpp',
      prompt: 'A handler calls `bus.subscribe(...)` on the same bus while `publish` is looping over the entries. What is the problem?',
      choices: [
        'The new entry may make the vector reallocate, which invalidates the references and iterators the loop is using; continuing the loop is undefined behaviour.',
        'The program deadlocks, because publish already holds the bus.',
        'The new handler is called immediately by the running loop, then once more by the next publish.',
        'It does not compile, because publish is a const member function.',
      ],
      answerKey: { correct: 0 },
      hints: ['What does `push_back` do to a vector that is at capacity?'],
      difficulty: 5,
      verify: { reasoning: 'event_bus.cpp:8 push_back on entries_ while the range-for in publish (lines 21-26) holds begin/end iterators and a reference `entry`. [vector.modifiers]: if the new size exceeds capacity, all iterators and references are invalidated. publish is const, but the handler calls subscribe on a non-const bus that main owns, so it compiles. Undefined behaviour is not run.' },
    },
  ],
};
