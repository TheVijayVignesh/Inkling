#include "vm.h"

void vm_init(Vm *vm) {
    vm->len = 0;
    vm->sp = 0;
    vm->pc = 0;
    vm->steps = 0;
}

VmStatus vm_push(Vm *vm, int value) {
    if (vm->sp >= STACK_MAX) {
        return VM_STACK_OVERFLOW;
    }
    vm->stack[vm->sp++] = value;
    return VM_OK;
}

VmStatus vm_pop(Vm *vm, int *out) {
    if (vm->sp == 0) {
        return VM_STACK_UNDERFLOW;
    }
    *out = vm->stack[--vm->sp];
    return VM_OK;
}

VmStatus vm_run(Vm *vm, unsigned long max_steps) {
    while (vm->steps < max_steps) {
        if (vm->pc >= vm->len) {
            return VM_BAD_JUMP;
        }
        int op = vm->code[vm->pc++];
        if (op < 0 || op >= OP_COUNT) {
            return VM_BAD_OPCODE;
        }
        VmStatus st = OP_TABLE[op](vm);
        vm->steps++;
        if (st != VM_OK) {
            return st;
        }
    }
    return VM_STEP_LIMIT;
}

const char *vm_status_name(VmStatus s) {
    static const char *const names[] = {"ok", "halted", "stack overflow", "stack underflow", "bad opcode", "bad jump", "step limit"};
    return names[s];
}
