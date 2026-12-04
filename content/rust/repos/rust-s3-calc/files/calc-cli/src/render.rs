//! How the command line shows an error: the message, the source line and a caret under the position.

use calc_core::CalcError;

/// A line of spaces and a `^` under the character the error points at, if it points anywhere.
pub fn caret_line(src: &str, err: &CalcError) -> Option<String> {
    let column = src[..err.position()?].chars().count();
    Some(format!("{}^", " ".repeat(column)))
}

pub fn error_text(src: &str, err: &CalcError) -> String {
    let mut text = format!("error: {err}\n  {src}\n");
    if let Some(caret) = caret_line(src, err) {
        text.push_str(&format!("  {caret}\n"));
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn caret_sits_under_the_position() {
        let err = calc_core::evaluate("8 $ 2").unwrap_err();
        assert_eq!(caret_line("8 $ 2", &err), Some("  ^".to_string()));
        assert_eq!(error_text("8 $ 2", &err), "error: unexpected character '$'\n  8 $ 2\n    ^\n");
    }
}
