//! A second use of the pool: split a text between the workers, count words in each part, merge the partial counts.

use std::collections::BTreeMap;
use std::sync::mpsc;

use crate::pool::ThreadPool;

/// How often each word occurs (lower-cased), counting the lines of `text` on `workers` threads.
pub fn count_words(text: &str, workers: usize) -> BTreeMap<String, usize> {
    let lines: Vec<String> = text.lines().map(str::to_string).collect();
    let chunk_size = lines.len().div_ceil(workers).max(1);
    let pool = ThreadPool::new(workers);
    let (sender, receiver) = mpsc::channel();
    for chunk in lines.chunks(chunk_size) {
        let chunk = chunk.to_vec();
        let sender = sender.clone();
        pool.execute(move || {
            let mut partial: BTreeMap<String, usize> = BTreeMap::new();
            for word in chunk.iter().flat_map(|line| line.split_whitespace()) {
                *partial.entry(word.to_lowercase()).or_insert(0) += 1;
            }
            sender.send(partial).expect("the merger waits for every part");
        });
    }
    drop(sender);
    drop(pool);
    let mut total = BTreeMap::new();
    for partial in receiver {
        for (word, n) in partial {
            *total.entry(word).or_insert(0) += n;
        }
    }
    total
}

/// The `n` most frequent words, ties in alphabetical order.
pub fn top(counts: &BTreeMap<String, usize>, n: usize) -> Vec<(&str, usize)> {
    let mut ranked: Vec<(&str, usize)> = counts.iter().map(|(word, &count)| (word.as_str(), count)).collect();
    ranked.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));
    ranked.truncate(n);
    ranked
}
