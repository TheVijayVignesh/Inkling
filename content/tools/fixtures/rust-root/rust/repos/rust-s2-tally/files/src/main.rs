use tally::Tally;

fn main() {
    let mut t = Tally::new();
    for b in [0, 1, 1, 2] {
        t.add(b);
    }
    println!("total {}", t.total());
}
