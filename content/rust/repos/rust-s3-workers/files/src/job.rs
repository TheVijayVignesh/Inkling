//! What a job is, and the work the runner puts in jobs.

/// A unit of work: a closure that runs once, on some worker thread.
pub type Job = Box<dyn FnOnce() + Send + 'static>;

/// A simple rolling checksum of the bytes of a text.
pub fn checksum(text: &str) -> u32 {
    text.bytes().fold(1u32, |acc, byte| acc.wrapping_mul(31).wrapping_add(u32::from(byte)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn checksum_depends_on_every_byte_and_their_order() {
        assert_eq!(checksum(""), 1);
        assert_eq!(checksum("a"), 31 + 97);
        assert_ne!(checksum("ab"), checksum("ba"));
    }
}
