use calc_core::error::{CalcError, EvalError, LexError, ParseError};
use calc_core::{evaluate, parse};

#[test]
fn precedence_and_parentheses() {
    assert_eq!(evaluate("1 + 2 * 3"), Ok(7));
    assert_eq!(evaluate("(1 + 2) * 3"), Ok(9));
    assert_eq!(evaluate("2 * 3 ^ 2"), Ok(18));
    assert_eq!(evaluate("100 / 10 / 5"), Ok(2));
}

#[test]
fn unary_minus_binds_looser_than_power() {
    assert_eq!(evaluate("-2 ^ 2"), Ok(-4));
    assert_eq!(evaluate("3 - -2"), Ok(5));
}

#[test]
fn errors_keep_their_stage_and_position() {
    assert_eq!(evaluate("8 $ 2"), Err(CalcError::Lex(LexError::UnexpectedChar { ch: '$', pos: 2 })));
    assert_eq!(evaluate("2 * (3 + 4"), Err(CalcError::Parse(ParseError::UnclosedParen { pos: 4 })));
    assert_eq!(evaluate("2 +"), Err(CalcError::Parse(ParseError::UnexpectedEnd)));
    assert_eq!(evaluate("7 / 0"), Err(CalcError::Eval(EvalError::DivisionByZero)));
    assert_eq!(evaluate("2 ^ 63"), Err(CalcError::Eval(EvalError::Overflow)));
    assert_eq!(evaluate("2 ^ -1"), Err(CalcError::Eval(EvalError::NegativeExponent)));
}

#[test]
fn display_writes_simple_trees_back() {
    for text in ["1 + 2 * 3", "(1 + 2) * 3", "-2 ^ 2", "2 * -3"] {
        assert_eq!(parse(text).unwrap().to_string(), text);
    }
}
