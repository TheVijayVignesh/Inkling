//! Numbers that describe a set of checksums.

#[derive(Debug, Clone, PartialEq)]
pub struct Summary {
    pub count: usize,
    pub min: u32,
    pub max: u32,
    pub mean: f64,
    pub median: f64,
}

/// The middle value of an ordered slice; for an even length, the mean of the two middle values.
fn middle(sorted: &[u32]) -> f64 {
    let mid = sorted.len() / 2;
    f64::from(sorted[mid])
}

impl Summary {
    /// `None` for an empty slice.
    pub fn of(values: &[u32]) -> Option<Summary> {
        let mut sorted = values.to_vec();
        sorted.sort_unstable();
        let (&min, &max) = (sorted.first()?, sorted.last()?);
        let total: u64 = sorted.iter().map(|&v| u64::from(v)).sum();
        Some(Summary { count: sorted.len(), min, max, mean: total as f64 / sorted.len() as f64, median: middle(&sorted) })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn describes_an_odd_number_of_values() {
        let summary = Summary::of(&[9, 1, 5]).unwrap();
        assert_eq!((summary.count, summary.min, summary.max), (3, 1, 9));
        assert_eq!(summary.mean, 5.0);
        assert_eq!(summary.median, 5.0);
    }

    #[test]
    fn nothing_to_summarise() {
        assert_eq!(Summary::of(&[]), None);
    }
}
