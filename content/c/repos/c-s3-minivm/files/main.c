#include <stdio.h>

#include "asm.h"
#include "vm.h"

static const char *PROGRAMS[] = {
    "push 2\npush 3\nadd\npush 4\nmul\nprint\nhalt\n",
    "push 3\nloop: dup\nprint\npush 1\nsub\ndup\njz done\njmp loop\ndone: halt\n",
    "push 1\nagain: push 1\njmp again\n",
    "push 1\nfrobnicate\n",
};

int main(void) {
    for (size_t i = 0; i < sizeof PROGRAMS / sizeof PROGRAMS[0]; i++) {
        Vm vm;
        AsmError err = {0, NULL};
        vm_init(&vm);
        printf("program %zu:\n", i);
        if (assemble(PROGRAMS[i], &vm, &err) != 0) {
            printf("  line %d: %s\n", err.line, err.message);
            continue;
        }
        VmStatus st = vm_run(&vm, 100);
        printf("  %s after %lu steps, %zu on the stack\n", vm_status_name(st), vm.steps, vm.sp);
    }
    return 0;
}
