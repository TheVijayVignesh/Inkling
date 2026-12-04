# calc

A small calculator for integer arithmetic, split into a library and a command-line front end.

* `calc-core`: `tokenize` turns text into tokens, `Parser` builds an `Expr` tree by precedence climbing, `eval` computes it with
  checked 64-bit arithmetic, and `Display` writes a tree back as text with the fewest parentheses that keep its meaning.
* `calc-cli`: reads one expression per line from a file (or standard input), prints the result and, with `--show`, the expression as the
  parser understood it (`1 + 2 * 3 = 7`). Errors go to standard error with a caret under the position.

```
cargo run -- --show sample.txt     # or: cargo run -- --show < sample.txt
cargo test
```

Rules: `+ - * / ^` and parentheses. `*` and `/` bind tighter than `+` and `-`; `^` binds tighter still and is right associative,
so `2 ^ 3 ^ 2` is `2 ^ (3 ^ 2)` = 512. A minus in front of a value negates it and binds looser than `^`, so `-2 ^ 2` is -4.
Division truncates toward zero. Overflow, division by zero and a negative exponent are errors, never wrong numbers.
