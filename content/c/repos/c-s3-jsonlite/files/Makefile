CC = cc
CFLAGS = -std=c17 -Wall -Wextra -Wpedantic -Wshadow -g

LIB_OBJS = cursor.o parse.o value.o dump.o

jsondemo: main.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

jsontest: test.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

cursor.o parse.o: cursor.h
parse.o value.o dump.o: internal.h
internal.h: json.h

.PHONY: test clean

test: jsontest
	./jsontest

clean:
	rm -f jsondemo jsontest *.o
