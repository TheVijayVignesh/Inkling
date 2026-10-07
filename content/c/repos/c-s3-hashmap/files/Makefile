CC = cc
CFLAGS = -std=c17 -Wall -Wextra -Wpedantic -Wshadow -g

OBJS = main.o map.o util.o
TEST_OBJS = test.o map.o util.o

wordcount: $(OBJS)
	$(CC) $(CFLAGS) -o $@ $(OBJS)

maptest: $(TEST_OBJS)
	$(CC) $(CFLAGS) -o $@ $(TEST_OBJS)

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

main.o test.o: map.h
map.o: map.h util.h
util.o: util.h

.PHONY: test clean

test: maptest
	./maptest

clean:
	rm -f wordcount maptest *.o
