/// Counts events in three buckets.
pub struct Tally {
    counts: [u32; 3],
}

impl Tally {
    pub fn new() -> Self {
        Tally { counts: [0; 3] }
    }

    pub fn add(&mut self, bucket: usize) {
        self.counts[bucket] += 1;
    }

    pub fn total(&self) -> u32 {
        self.counts[..2].iter().sum()
    }
}
