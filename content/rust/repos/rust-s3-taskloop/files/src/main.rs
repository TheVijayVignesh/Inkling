use std::process::ExitCode;

use taskloop::scenarios;

fn main() -> ExitCode {
    let name = std::env::args().nth(1).unwrap_or_default();
    let outcome = match name.as_str() {
        "timers" => scenarios::timers(),
        "channel" => scenarios::channel(),
        "tree" => scenarios::tree(),
        _ => {
            eprintln!("usage: taskloop <timers|channel|tree>");
            return ExitCode::from(2);
        }
    };
    for line in &outcome.lines {
        println!("{line}");
    }
    println!("{} finished, {} stalled", outcome.report.finished, outcome.report.stalled);
    ExitCode::SUCCESS
}
