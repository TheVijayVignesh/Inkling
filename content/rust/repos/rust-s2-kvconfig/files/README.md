# kvconfig

Parses a configuration file of `key = value` lines grouped in `[sections]`, then prints it back in a tidy form or looks one value up.

```
cargo run -- sample.conf
cargo run -- --get server.port sample.conf
cargo test
```

The format:

* `[name]` starts a section. Keys before the first header belong to the section `global`.
* `key = value`: whitespace around both parts is ignored; the value is everything after the first `=` and may be empty.
* A line whose first non-blank character is `#` is a comment. A hash with a space on each side (` # `) ends the value of a line.
* A key may appear once per section. The same key in two different sections is fine.
* A broken line stops the parse with an error that names the line (counting from 1).

Without a FILE argument the program reads standard input.
