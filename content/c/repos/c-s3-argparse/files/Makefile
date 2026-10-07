CC = cc
CFLAGS = -std=c17 -Wall -Wextra -Wpedantic -Wshadow -g
LIB_OBJS = args.o usage.o

tool: main.o config.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

argtest: test.o config.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

%.o: %.c args.h
	$(CC) $(CFLAGS) -c $< -o $@

main.o test.o config.o: config.h

.PHONY: test clean
test: argtest
	./argtest

clean:
	rm -f tool argtest *.o
