// Test fixture for content/tools/build-stages-py.test.ts (Stage 2/3 source shape for a py repo). Not content; never published.
const PROBE = (body) => `from tally import Tally\nt = Tally()\n${body}`;
const probe = (body, output) => ({ files: { 'main.py': PROBE(body) }, output });

export default {
  id: 'py-s2-tally',
  stage: 2,
  sizeTier: 'small',
  run: { entry: 'main.py' },
  briefing: {
    about: 'Counts events in three buckets. `main.py` adds a few events and prints the total and the largest bucket; `tally.py` holds the Tally class.',
    files: [
      { path: 'main.py', role: 'Adds sample events and prints the results.' },
      { path: 'tally.py', role: 'The Tally class: add, total and largest.' },
    ],
    lessons: ['py-fx-values'],
    lookFor: ['Which buckets each summary method reads.', 'What happens to a bucket number outside 0 to 2.'],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['py-fx-values'],
      file: 'main.py',
      prompt: 'Events counted in the last bucket never show up in the printed sum. Click the line that causes it.',
      answerKey: { file: 'tally.py', range: [15, 15] },
      hints: [],
      difficulty: 2,
      verify: {
        fix: { file: 'tally.py', line: 15, text: '        return sum(self.counts)' },
        check: probe('t.add(2)\nprint(t.total())\n', '1'),
      },
    },
    {
      key: 'q2',
      type: 'ordered_trace',
      concepts: ['py-fx-values'],
      file: 'main.py',
      prompt: 'List the functions that run, in the order they start, from the moment the program starts until the sum is reported.',
      answerKey: { steps: [{ file: 'main.py', name: 'main' }, { file: 'tally.py', name: '__init__' }, { file: 'tally.py', name: 'add' }, { file: 'tally.py', name: 'total' }] },
      hints: [],
      difficulty: 2,
      verify: {
        trace: {
          probes: [
            { file: 'main.py', from: 'def main():\n', to: 'def main():\n    print("@@trace main")\n' },
            { file: 'tally.py', from: '    def __init__(self):\n', to: '    def __init__(self):\n        print("@@trace __init__")\n' },
            { file: 'tally.py', from: '    def add(self, bucket):\n', to: '    def add(self, bucket):\n        print("@@trace add")\n' },
            { file: 'tally.py', from: '    def total(self):\n', to: '    def total(self):\n        print("@@trace total")\n' },
          ],
        },
      },
    },
  ],
};
