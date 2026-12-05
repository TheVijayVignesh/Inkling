use workers::pipeline::{count_words, top};

#[test]
fn counts_do_not_depend_on_the_number_of_workers() {
    let text = "the cat\nthe dog\nA cat\nthe end\n";
    let one = count_words(text, 1);
    for workers in 2..=5 {
        assert_eq!(count_words(text, workers), one);
    }
    assert_eq!(one["the"], 3);
    assert_eq!(one["cat"], 2);
    assert_eq!(one["a"], 1);
}

#[test]
fn top_orders_by_count_then_word() {
    let counts = count_words("b a b c a b\n", 2);
    assert_eq!(top(&counts, 2), [("b", 3), ("a", 2)]);
    assert_eq!(top(&counts, 10).len(), 3);
}

#[test]
fn an_empty_text_has_no_words() {
    assert!(count_words("", 3).is_empty());
}
