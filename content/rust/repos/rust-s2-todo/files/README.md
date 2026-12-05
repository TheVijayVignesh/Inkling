# todo

A task list kept in `todo.txt`, one item per line as `id|open|text` or `id|done|text`.

```
cargo run -- list              # open items
cargo run -- list --all        # open and done items
cargo run -- add Buy oat milk  # a new open item; the words are joined with single spaces
cargo run -- done 3            # mark item 3 done
cargo run -- rm 3              # delete item 3
cargo test
```

Every item has an id that never changes and is never reused while the item exists: a new item gets an id one higher than the
highest id in the list. Commands that change the list save it back to `todo.txt`; a missing file is an empty list.
