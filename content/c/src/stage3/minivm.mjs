import { readFileSync } from 'node:fs';
import { drv, probe } from '../stagelib.mjs';

const AV = ['"asm.h"', '"vm.h"'];
const TESTS = { entries: ['test.c', 'vm.c', 'ops.c', 'asm.c'] };
const asmC = readFileSync(new URL('../../repos/c-s3-minivm/files/asm.c', import.meta.url), 'utf8');
const FIXED_LINE = '        addr += 1 + (size_t)op_has_operand(op);';
const FIXED_ASM = asmC.replace('        addr++;', FIXED_LINE);
const COUNTDOWN = '  Vm vm;\n  AsmError e = {0, NULL};\n  vm_init(&vm);\n  assemble("push 3\\nloop: dup\\nprint\\npush 1\\nsub\\ndup\\njz done\\njmp loop\\ndone: halt\\n", &vm, &e);\n  printf("%s\\n", vm_status_name(vm_run(&vm, 100)));';
const prep = (src) => `  Vm vm;\n  AsmError e = {0, NULL};\n  vm_init(&vm);\n  assemble("${src}", &vm, &e);\n`;
const tests = [
  [prep('jmp end\\nend: halt\\n') + '  printf("%s\\n", vm.code[1] == 2 ? "pass" : "fail");', 'fail', 'pass'],
  [prep('halt\\n') + '  printf("%s\\n", vm.len == 1 ? "pass" : "fail");', 'pass', 'pass'],
  [prep('push 1\\n') + '  printf("%s\\n", vm.len == 2 ? "pass" : "fail");', 'pass', 'pass'],
  [prep('top: halt\\n') + '  printf("%s\\n", vm.code[0] == OP_HALT ? "pass" : "fail");', 'pass', 'pass'],
];

export default {
  id: 'c-s3-minivm',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.c', 'vm.c', 'ops.c', 'asm.c'], std: 'c17' },
  briefing: {
    about:
      'A tiny stack machine with an assembler. Programs are arrays of `int` cells: an opcode, then one operand cell for `push`, `jmp` and `jz`. `asm.c` turns text with labels into cells in two passes; `vm.c` runs them by looking each opcode up in a table of function pointers defined in `ops.c`. `main.c` assembles and runs four small programs and reports how each one ended.',
    files: [
      { path: 'vm.h', role: 'The opcodes, the status codes, the Vm struct and the declarations shared by the other files.' },
      { path: 'vm.c', role: 'Stack push and pop, the run loop and the status names.' },
      { path: 'ops.c', role: 'One handler per opcode, the dispatch table, and the name and operand-count tables.' },
      { path: 'asm.h', role: 'The assembler interface and its source format.' },
      { path: 'asm.c', role: 'Two passes over the text: label addresses first, then the cells.' },
      { path: 'main.c', role: 'Four sample programs and a loop that assembles, runs and reports each.' },
      { path: 'test.c', role: 'Unit tests with their own main.' },
      { path: 'Makefile', role: 'Builds the demo and the test program; every object depends on vm.h.' },
    ],
    lessons: ['c-function-pointers', 'c-enums-unions', 'c-parsing', 'c-integers', 'c-errors', 'c-tools'],
    lookFor: [
      'Follow one opcode from the cell in `vm.code` to the handler that runs it, and note what the run loop checks before it indexes the table.',
      'In `asm.c`, write down what the two calls to `scan` each do, and what the variable that counts addresses measures.',
      'Check each handler that reads an operand: which cell does it read, and where does the program counter stand afterwards?',
      'Compare the sizes used for the stack (`size_t`) with the comparisons that guard it.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['c-function-pointers', 'c-functions', 'c-headers-tu'],
      file: 'main.c',
      prompt:
        'Consider only the first sample program. List the functions defined in `ops.c` that run for it, once each, in the order each first starts. Assembling counts as well as running.',
      answerKey: {
        steps: [
          { file: 'ops.c', name: 'op_name' },
          { file: 'ops.c', name: 'op_has_operand' },
          { file: 'ops.c', name: 'op_push' },
          { file: 'ops.c', name: 'fetch' },
          { file: 'ops.c', name: 'op_add' },
          { file: 'ops.c', name: 'binary' },
          { file: 'ops.c', name: 'wrap_add' },
          { file: 'ops.c', name: 'op_mul' },
          { file: 'ops.c', name: 'wrap_mul' },
          { file: 'ops.c', name: 'op_print' },
          { file: 'ops.c', name: 'op_halt' },
        ],
      },
      hints: ['Some handlers are only called through a function pointer: find who passes them.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            { file: 'main.c', from: 'sizeof PROGRAMS / sizeof PROGRAMS[0]', to: '1' },
            probe('ops.c', 'static VmStatus fetch(Vm *vm, int *operand) {', 'fetch'),
            probe('ops.c', 'static int wrap_add(int a, int b) {', 'wrap_add'),
            probe('ops.c', 'static int wrap_mul(int a, int b) {', 'wrap_mul'),
            probe('ops.c', 'static VmStatus binary(Vm *vm, int (*fn)(int, int)) {', 'binary'),
            probe('ops.c', 'static VmStatus op_halt(Vm *vm) {', 'op_halt'),
            probe('ops.c', 'static VmStatus op_push(Vm *vm) {', 'op_push'),
            probe('ops.c', 'static VmStatus op_add(Vm *vm) {', 'op_add'),
            probe('ops.c', 'static VmStatus op_mul(Vm *vm) {', 'op_mul'),
            probe('ops.c', 'static VmStatus op_print(Vm *vm) {', 'op_print'),
            probe('ops.c', 'const char *op_name(int op) {', 'op_name'),
            probe('ops.c', 'int op_has_operand(int op) {', 'op_has_operand'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['c-integers', 'c-parsing', 'c-memory-model'],
      file: 'main.c',
      prompt:
        'The countdown program (the second one) should print 3, 2 and 1 and halt, but it prints only 3 and ends with `stack underflow`. Click the line in the assembler that is responsible.',
      answerKey: { file: 'asm.c', range: [107, 107] },
      hints: ['Work out the code cell a label such as `loop` should name, and the one the assembler recorded.'],
      difficulty: 3,
      verify: {
        fix: { file: 'asm.c', line: 107, text: FIXED_LINE },
        check: drv(AV, COUNTDOWN, '3\n2\n1\nhalted'),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['c-tools', 'c-parsing'],
      file: 'test.c',
      prompt: 'With the current `asm.c`, `test_overflow` still passes, although its program has a jump. Build `test.c` and run it, then decide why.',
      choices: [
        'Its only label sits on the first instruction, so the address is 0 whether or not operand cells are counted.',
        'Stack overflow is detected before the jump is taken, so the jump target is never used.',
        'The test ignores the status that the run returns.',
        'The jump instruction has no operand in that program.',
      ],
      answerKey: { correct: 0 },
      hints: ['Look at where the label stands in the test program, not at what the program does later.'],
      difficulty: 4,
      verify: {
        checks: [{ ...TESTS, output: 'ok arithmetic\nok swap_and_sub\nok underflow\nok overflow', trap: 'unreachable' }],
        reasoning: 'test.c:36-39: "again: push 1\\njmp again" has the label at address 0; the buggy count (one per instruction) and the correct count both give 0 before the first instruction. The failing test is test_loop_counts_down, whose label follows a push (operand cell). The status is asserted (== VM_STACK_OVERFLOW) and jmp has an operand, so options 3 and 4 are false.',
      },
    },
    {
      key: 'q4',
      type: 'short_answer',
      concepts: ['c-enums-unions', 'c-function-pointers', 'c-errors'],
      file: 'vm.c',
      prompt: 'A program holds the single cell 11 and nothing else. What status name does the run loop return for it?',
      answerKey: { accept: ['bad opcode'], match: 'text' },
      hints: ['Count the opcodes in the enum: what value does OP_COUNT have?'],
      difficulty: 2,
      verify: { checks: [drv(['"vm.h"'], '  Vm vm;\n  vm_init(&vm);\n  vm.code[0] = 11;\n  vm.len = 1;\n  printf("%s\\n", vm_status_name(vm_run(&vm, 10)));', 'bad opcode')] },
    },
    {
      key: 'q5',
      type: 'mcq',
      concepts: ['c-parsing', 'c-tools'],
      file: 'test.c',
      prompt: 'You want a new test that fails before the assembler bug is fixed and passes after, without failing for any other reason. Which one do you add?',
      choices: [
        'Assemble `jmp end` and then `end: halt`, and check that the operand of the jump is 2.',
        'Assemble `halt` alone and check that the program has one cell.',
        'Assemble `push 1` and check that the program has two cells.',
        'Assemble `top: halt` and check that the first cell is the halt opcode.',
      ],
      answerKey: { correct: 0 },
      hints: ['A good regression test needs a label that comes after an instruction with an operand.'],
      difficulty: 4,
      verify: {
        checks: tests.flatMap(([body, before, after]) => [drv(AV, body, before), drv(AV, body, after, { files: { 'asm.c': FIXED_ASM } })]),
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['c-parsing', 'c-function-pointers', 'c-integers'],
      file: 'asm.c',
      task: 'data-flow',
      prompt:
        'Follow the countdown program from the call to `assemble` until the run stops: how the text becomes cells, how labels get their addresses, how the run loop reaches a handler and how a jump finds its target, and why the run ends in an underflow.',
      graderContext: [
        { file: 'asm.c', name: 'assemble' },
        { file: 'asm.c', name: 'scan' },
        { file: 'vm.c', name: 'vm_run' },
        { file: 'ops.c', name: 'op_jmp' },
        { file: 'ops.c', name: 'jump_to' },
      ],
      rubric: [
        { id: 'passes', point: 'Explains assemble runs scan twice: the first pass only records label names with an address, the second pass emits opcode and operand cells, resolving jump operands from the labels.', weight: 2 },
        { id: 'layout', point: 'Explains an instruction takes one cell, plus an operand cell for push, jmp and jz, so addresses are cell indexes, not instruction numbers.', weight: 2 },
        { id: 'bug', point: 'Explains the address counter grows by one for every instruction in the label pass, so after `push 3` the label `loop` is recorded as 1 while the next instruction really starts at cell 2.', weight: 3 },
        { id: 'dispatch', point: 'Explains vm_run fetches a cell, checks it is within 0 to OP_COUNT, calls the handler found in OP_TABLE, and handlers such as jmp read their operand and set the program counter through jump_to (which checks it is inside the program).', weight: 2 },
        { id: 'underflow', point: 'Explains `jmp loop` lands on cell 1, which holds the operand 3, and executes it as an opcode (sub), which pops from a stack that does not have two values, giving stack underflow.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          passes: 'asm.c:47-120 (scan with emit_code 0 then 1), asm.c:112-120',
          layout: 'asm.c:94-105, vm.h:7-9 comment, ops.c:124-134',
          bug: 'asm.c:107 (addr++), label recorded at asm.c:76-84',
          dispatch: 'vm.c:26-41, ops.c:82-103',
          underflow: 'main.c output "stack underflow after 9 steps"; vm.h:19 OP_SUB = 3',
        },
      },
    },
  ],
};
