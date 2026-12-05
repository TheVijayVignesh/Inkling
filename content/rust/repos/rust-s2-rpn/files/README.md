# rpn

A reverse Polish notation calculator. Each line of the file (or of standard input when no file is given) is one expression: numbers and operators separated by spaces,
operands first. `3 4 +` is 7 and `5 1 2 + 4 * + 3 -` is 14.

```
cargo run -- sample.rpn      # or: cargo run < sample.rpn
cargo test
```

* Numbers are 64-bit signed integers. Operators: `+ - * / % ^`.
* `/` truncates toward zero. `%` is the mathematical modulo: the result is never negative when the divisor is positive,
  so `-7 3 %` is 2.
* `^` raises to a power; the exponent must be zero or positive and fit in 32 bits, otherwise it is an error.
* Any result that does not fit in 64 bits is an error, never a wrapped number.
* After the last token exactly one value must be left on the stack. Fewer or more is an error.
* Blank lines and lines starting with `#` are skipped.

Results go to standard output as `expression = value`. Errors go to standard error as `line N: message`; the exit code is 1
if any line failed.
