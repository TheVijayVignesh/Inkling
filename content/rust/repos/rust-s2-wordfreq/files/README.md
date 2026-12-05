# wordfreq

Reads text on standard input and prints the most frequent words, one per line, with their counts.

```
cargo run -- --top 5 --min 2 < sample.txt
cargo test
```

* `--top N` shows at most N rows (default 10).
* `--min N` hides words that occur fewer than N times (default 0: show everything).

Words are the pieces of the text between whitespace, with punctuation trimmed from both ends and capital letters folded
to lower case. Rows are ordered by count, highest first; words with the same count are ordered alphabetically.
