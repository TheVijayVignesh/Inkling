//! rpn: a reverse Polish notation calculator on 64-bit integers.
//!
//! usage: rpn [FILE]   (one expression per line; reads standard input when FILE is missing)

use std::env;
use std::fmt;
use std::fs;
use std::io::{self, Read};
use std::process::ExitCode;

#[derive(Debug, Clone, Copy, PartialEq)]
enum Op {
    Add,
    Sub,
    Mul,
    Div,
    Rem,
    Pow,
}

impl fmt::Display for Op {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let symbol = match self {
            Op::Add => '+',
            Op::Sub => '-',
            Op::Mul => '*',
            Op::Div => '/',
            Op::Rem => '%',
            Op::Pow => '^',
        };
        write!(f, "{symbol}")
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum Token {
    Num(i64),
    Op(Op),
}

#[derive(Debug, PartialEq)]
enum EvalError {
    UnknownToken(String),
    StackUnderflow(Op),
    DivideByZero,
    Overflow,
    BadExponent,
    Leftover(usize),
    Empty,
}

impl fmt::Display for EvalError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            EvalError::UnknownToken(token) => write!(f, "unknown token '{token}'"),
            EvalError::StackUnderflow(op) => write!(f, "'{op}' needs two values on the stack"),
            EvalError::DivideByZero => write!(f, "division by zero"),
            EvalError::Overflow => write!(f, "arithmetic overflow"),
            EvalError::BadExponent => write!(f, "exponent out of range"),
            EvalError::Leftover(count) => write!(f, "{count} values left on the stack, expected 1"),
            EvalError::Empty => write!(f, "empty expression"),
        }
    }
}

fn parse_token(word: &str) -> Result<Token, EvalError> {
    let op = match word {
        "+" => Op::Add,
        "-" => Op::Sub,
        "*" => Op::Mul,
        "/" => Op::Div,
        "%" => Op::Rem,
        "^" => Op::Pow,
        _ => return word.parse().map(Token::Num).map_err(|_| EvalError::UnknownToken(word.to_string())),
    };
    Ok(Token::Op(op))
}

fn tokenize(line: &str) -> Result<Vec<Token>, EvalError> {
    line.split_whitespace().map(parse_token).collect()
}

/// One operator applied to its two operands, `a` pushed first and `b` last. Results that do not fit in an i64 are errors.
fn apply(op: Op, a: i64, b: i64) -> Result<i64, EvalError> {
    let result = match op {
        Op::Add => a.checked_add(b),
        Op::Sub => a.checked_sub(b),
        Op::Mul => a.checked_mul(b),
        Op::Div if b == 0 => return Err(EvalError::DivideByZero),
        Op::Div => a.checked_div(b),
        Op::Rem if b == 0 => return Err(EvalError::DivideByZero),
        Op::Rem => a.checked_rem(b),
        Op::Pow => {
            if b > i64::from(u32::MAX) {
                return Err(EvalError::BadExponent);
            }
            a.checked_pow(b as u32)
        }
    };
    result.ok_or(EvalError::Overflow)
}

fn eval(tokens: &[Token]) -> Result<i64, EvalError> {
    let mut stack: Vec<i64> = Vec::new();
    for token in tokens {
        match *token {
            Token::Num(n) => stack.push(n),
            Token::Op(op) => {
                let (Some(b), Some(a)) = (stack.pop(), stack.pop()) else {
                    return Err(EvalError::StackUnderflow(op));
                };
                stack.push(apply(op, a, b)?);
            }
        }
    }
    if stack.len() > 2 {
        return Err(EvalError::Leftover(stack.len()));
    }
    stack.pop().ok_or(EvalError::Empty)
}

fn read_input() -> io::Result<String> {
    match env::args().nth(1) {
        Some(path) => fs::read_to_string(path),
        None => {
            let mut input = String::new();
            io::stdin().read_to_string(&mut input)?;
            Ok(input)
        }
    }
}

fn main() -> ExitCode {
    let input = match read_input() {
        Ok(input) => input,
        Err(err) => {
            eprintln!("rpn: cannot read input: {err}");
            return ExitCode::FAILURE;
        }
    };
    let mut failures = 0;
    for (index, line) in input.lines().enumerate() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        match tokenize(line).and_then(|tokens| eval(&tokens)) {
            Ok(value) => println!("{line} = {value}"),
            Err(err) => {
                failures += 1;
                eprintln!("line {}: {err}", index + 1);
            }
        }
    }
    if failures > 0 { ExitCode::FAILURE } else { ExitCode::SUCCESS }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn calc(line: &str) -> Result<i64, EvalError> {
        eval(&tokenize(line)?)
    }

    #[test]
    fn tokenizes_numbers_and_operators() {
        assert_eq!(tokenize("3 -4 +").unwrap(), vec![Token::Num(3), Token::Num(-4), Token::Op(Op::Add)]);
        assert_eq!(tokenize("2 x"), Err(EvalError::UnknownToken("x".into())));
    }

    #[test]
    fn evaluates_with_the_stack() {
        assert_eq!(calc("3 4 +"), Ok(7));
        assert_eq!(calc("5 1 2 + 4 * + 3 -"), Ok(14));
        assert_eq!(calc("10 4 /"), Ok(2));
    }

    #[test]
    fn reports_stack_and_arithmetic_errors() {
        assert_eq!(calc("+"), Err(EvalError::StackUnderflow(Op::Add)));
        assert_eq!(calc("1 0 /"), Err(EvalError::DivideByZero));
        assert_eq!(calc("9223372036854775807 1 +"), Err(EvalError::Overflow));
        assert_eq!(calc(""), Err(EvalError::Empty));
    }
}
