// Inkling's own driver, not upstream code. A job scheduler reads timeouts typed by its users with `parse_duration`
// and prints what it understood. User input must never crash the scheduler: a value that is too large should come
// back as an error. The last two inputs are the largest possible number of seconds plus exactly one more second,
// written in nanoseconds.
use humantime::{format_duration, parse_duration};

fn main() {
    let inputs = [
        "1h 30m".to_string(),
        "2s 500ms".to_string(),
        "1s 999999999ns 1ns".to_string(),
        "500000000ns 500000000ns".to_string(),
        format!("{}s 999999999ns 1ns", u64::MAX),
        format!("{}s 1000000000ns", u64::MAX),
    ];
    for input in inputs.iter() {
        match parse_duration(input) {
            Ok(d) => println!("{:<44} ok    {:?} = {}", input, d, format_duration(d)),
            Err(e) => println!("{:<44} error {}", input, e),
        }
    }
    println!("all inputs handled");
}
