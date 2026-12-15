// Inkling's own driver, not upstream code. A spelling helper ranks suggestions with Jaro and Jaro-Winkler similarity.
// For each pair it prints the matches and transpositions worked out by hand from the textbook definition, the
// similarity they give, and what the library returns. `extern crate` keeps it working in the crate's 2015 edition.
extern crate strsim;

use strsim::{jaro, jaro_winkler};

// (a, b, matches, transpositions, Jaro by hand, Jaro-Winkler by hand), each worked out from the definition:
// m matching characters within the search window, t = half the matched characters that are out of order.
const PAIRS: [(&str, &str, u32, u32, f64, f64); 4] = [
    ("martha", "marhta", 6, 1, 0.9444, 0.9611),
    ("dixon", "dicksonx", 4, 0, 0.7667, 0.8133),
    ("listen", "silent", 6, 2, 0.8889, 0.8889),
    ("a jke", "jane a k", 4, 2, 0.6000, 0.6000),
];

fn main() {
    println!("{:<18} {:>3} {:>3} {:>12} {:>9} {:>14} {:>9}", "pair", "m", "t", "jaro (hand)", "library", "winkler (hand)", "library");
    for (a, b, m, t, jaro_hand, jw_hand) in PAIRS.iter() {
        let pair = format!("{:?}/{:?}", a, b);
        println!(
            "{:<18} {:>3} {:>3} {:>12.4} {:>9.4} {:>14.4} {:>9.4}",
            pair,
            m,
            t,
            jaro_hand,
            jaro(a, b),
            jw_hand,
            jaro_winkler(a, b)
        );
    }
}
