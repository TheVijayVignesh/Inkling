use lru::script::{run, ScriptError};

#[test]
fn runs_commands_and_reports_statistics() {
    let output = run("capacity 2\nput a 1\nget a\nget b\nshow\n").unwrap();
    assert_eq!(output, "put a=1\nget a -> 1\nget b -> miss\nshow [a] 1/2\nstats hits 1, misses 1, evictions 0\n");
}

#[test]
fn reports_the_evicted_entry() {
    let output = run("capacity 1\nput a 1\nput b 2\n").unwrap();
    assert!(output.contains("put b=2 (evicted a=1)"));
}

#[test]
fn rejects_bad_scripts() {
    assert_eq!(run("put a 1\n"), Err(ScriptError::NoCapacity));
    assert_eq!(run("capacity 0\n"), Err(ScriptError::NoCapacity));
    assert_eq!(run("capacity 2\nfetch a\n"), Err(ScriptError::BadLine { line: 2, text: "fetch a".into() }));
}
