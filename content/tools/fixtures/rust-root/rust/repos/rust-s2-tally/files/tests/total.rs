use tally::Tally;

#[test]
fn counts_first_bucket() {
    let mut t = Tally::new();
    t.add(0);
    assert_eq!(t.total(), 1);
}
