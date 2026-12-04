# inventory

Reads stock records from a CSV file and prints a report: the items grouped by category, a subtotal per category, the total
value of the stock, the items running low and the single most valuable item.

```
cargo run -- stock.csv
cargo run -- stock.csv --sort qty --low 10
cargo test
```

* The file has a header line, then one item per line: `sku,name,category,qty,price_cents`. Prices are whole cents.
* `--sort name` (the default) orders items alphabetically, ignoring capital letters; `--sort qty` puts the largest stock first;
  `--sort value` puts the most valuable stock first. Items that compare equal keep their order from the file.
* `--low N` lists the items with fewer than N units (default 5).
* The value of an item is its quantity times its unit price. Stock values can be many millions of cents, so they never wrap or
  panic: they are 64-bit numbers.
