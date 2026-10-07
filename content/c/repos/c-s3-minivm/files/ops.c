#include <stdio.h>

#include "vm.h"

/* Reads the operand cell that follows the opcode just fetched. */
static VmStatus fetch(Vm *vm, int *operand) {
    if (vm->pc >= vm->len) {
        return VM_BAD_JUMP;
    }
    *operand = vm->code[vm->pc++];
    return VM_OK;
}

/* Arithmetic wraps around instead of overflowing a signed int. */
static int wrap_add(int a, int b) {
    return (int)((unsigned)a + (unsigned)b);
}

static int wrap_sub(int a, int b) {
    return (int)((unsigned)a - (unsigned)b);
}

static int wrap_mul(int a, int b) {
    return (int)((unsigned)a * (unsigned)b);
}

static VmStatus binary(Vm *vm, int (*fn)(int, int)) {
    int a = 0;
    int b = 0;
    VmStatus st = vm_pop(vm, &b);
    if (st == VM_OK) {
        st = vm_pop(vm, &a);
    }
    return st == VM_OK ? vm_push(vm, fn(a, b)) : st;
}

static VmStatus op_halt(Vm *vm) {
    (void)vm;
    return VM_HALTED;
}

static VmStatus op_push(Vm *vm) {
    int n = 0;
    VmStatus st = fetch(vm, &n);
    return st == VM_OK ? vm_push(vm, n) : st;
}

static VmStatus op_add(Vm *vm) {
    return binary(vm, wrap_add);
}

static VmStatus op_sub(Vm *vm) {
    return binary(vm, wrap_sub);
}

static VmStatus op_mul(Vm *vm) {
    return binary(vm, wrap_mul);
}

static VmStatus op_dup(Vm *vm) {
    if (vm->sp == 0) {
        return VM_STACK_UNDERFLOW;
    }
    return vm_push(vm, vm->stack[vm->sp - 1]);
}

static VmStatus op_drop(Vm *vm) {
    int ignored = 0;
    return vm_pop(vm, &ignored);
}

static VmStatus op_swap(Vm *vm) {
    if (vm->sp < 2) {
        return VM_STACK_UNDERFLOW;
    }
    int top = vm->stack[vm->sp - 1];
    vm->stack[vm->sp - 1] = vm->stack[vm->sp - 2];
    vm->stack[vm->sp - 2] = top;
    return VM_OK;
}

static VmStatus jump_to(Vm *vm, int target) {
    if (target < 0 || (size_t)target >= vm->len) {
        return VM_BAD_JUMP;
    }
    vm->pc = (size_t)target;
    return VM_OK;
}

static VmStatus op_jmp(Vm *vm) {
    int target = 0;
    VmStatus st = fetch(vm, &target);
    return st == VM_OK ? jump_to(vm, target) : st;
}

static VmStatus op_jz(Vm *vm) {
    int target = 0;
    int cond = 0;
    VmStatus st = fetch(vm, &target);
    if (st == VM_OK) {
        st = vm_pop(vm, &cond);
    }
    if (st != VM_OK) {
        return st;
    }
    return cond == 0 ? jump_to(vm, target) : VM_OK;
}

static VmStatus op_print(Vm *vm) {
    int v = 0;
    VmStatus st = vm_pop(vm, &v);
    if (st == VM_OK) {
        printf("%d\n", v);
    }
    return st;
}

const OpFn OP_TABLE[OP_COUNT] = {
    [OP_HALT] = op_halt, [OP_PUSH] = op_push, [OP_ADD] = op_add,   [OP_SUB] = op_sub,
    [OP_MUL] = op_mul,   [OP_DUP] = op_dup,   [OP_DROP] = op_drop, [OP_SWAP] = op_swap,
    [OP_JMP] = op_jmp,   [OP_JZ] = op_jz,     [OP_PRINT] = op_print,
};

static const struct {
    const char *name;
    int operand;
} INFO[OP_COUNT] = {
    [OP_HALT] = {"halt", 0}, [OP_PUSH] = {"push", 1}, [OP_ADD] = {"add", 0},   [OP_SUB] = {"sub", 0},
    [OP_MUL] = {"mul", 0},   [OP_DUP] = {"dup", 0},   [OP_DROP] = {"drop", 0}, [OP_SWAP] = {"swap", 0},
    [OP_JMP] = {"jmp", 1},   [OP_JZ] = {"jz", 1},     [OP_PRINT] = {"print", 0},
};

const char *op_name(int op) {
    return op >= 0 && op < OP_COUNT ? INFO[op].name : "?";
}

int op_has_operand(int op) {
    return op >= 0 && op < OP_COUNT && INFO[op].operand;
}
