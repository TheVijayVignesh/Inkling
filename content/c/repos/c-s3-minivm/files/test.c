#include <assert.h>
#include <stdio.h>

#include "asm.h"
#include "vm.h"

static VmStatus run_text(const char *src, Vm *vm) {
    AsmError err = {0, NULL};
    vm_init(vm);
    assert(assemble(src, vm, &err) == 0);
    return vm_run(vm, 200);
}

static void test_arithmetic(void) {
    Vm vm;
    assert(run_text("push 6\npush 7\nmul\nhalt\n", &vm) == VM_HALTED);
    assert(vm.sp == 1 && vm.stack[0] == 42);
}

static void test_swap_and_sub(void) {
    Vm vm;
    assert(run_text("push 10\npush 4\nswap\nsub\nhalt\n", &vm) == VM_HALTED);
    assert(vm.stack[0] == -6);
}

static void test_underflow(void) {
    Vm vm;
    assert(run_text("push 1\nadd\nhalt\n", &vm) == VM_STACK_UNDERFLOW);
}

static void test_overflow(void) {
    Vm vm;
    assert(run_text("again: push 1\njmp again\n", &vm) == VM_STACK_OVERFLOW);
    assert(vm.sp == STACK_MAX);
}

static void test_loop_counts_down(void) {
    Vm vm;
    assert(run_text("push 3\nloop: dup\njz out\npush 1\nsub\njmp loop\nout: halt\n", &vm) == VM_HALTED);
    assert(vm.sp == 1 && vm.stack[0] == 0);
}

static void test_assembler_errors(void) {
    Vm vm;
    AsmError err = {0, NULL};
    vm_init(&vm);
    assert(assemble("push 1\nfly\n", &vm, &err) == -1 && err.line == 2);
    assert(assemble("jmp\n", &vm, &err) == -1 && err.line == 1);
}

int main(void) {
    test_arithmetic();
    puts("ok arithmetic");
    test_swap_and_sub();
    puts("ok swap_and_sub");
    test_underflow();
    puts("ok underflow");
    test_overflow();
    puts("ok overflow");
    test_loop_counts_down();
    puts("ok loop_counts_down");
    test_assembler_errors();
    puts("ok assembler_errors");
    return 0;
}
