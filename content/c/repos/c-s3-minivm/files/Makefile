CC = cc
CFLAGS = -std=c17 -Wall -Wextra -Wpedantic -Wshadow -g
VM_OBJS = vm.o ops.o asm.o

minivm: main.o $(VM_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

vmtest: test.o $(VM_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

%.o: %.c vm.h
	$(CC) $(CFLAGS) -c $< -o $@

asm.o main.o test.o: asm.h

.PHONY: test clean

test: vmtest
	./vmtest

clean:
	rm -f minivm vmtest *.o
