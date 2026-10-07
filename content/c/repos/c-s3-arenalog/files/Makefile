CC = cc
CFLAGS = -std=c17 -Wall -Wextra -Wpedantic -Wshadow -g
LIB_OBJS = mem.o log.o report.o

arenalog: main.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

arenatest: test.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

main.o test.o log.o report.o: mem.h
main.o test.o log.o: log.h
main.o test.o report.o: report.h

.PHONY: test debug failtest clean

test: arenatest
	./arenatest

# Build modes: the defines are set for the targets named here, and objects are rebuilt from scratch.
debug: CFLAGS += -DLOG_LEVEL=0
debug: clean arenalog

# report_open makes its third allocation (the rows) fail here; in the program, main.c allocates first, so it needs 4.
failtest: CFLAGS += -DALLOC_FAIL_AT=3
failtest: clean arenatest
	./arenatest

clean:
	rm -f arenalog arenatest *.o
