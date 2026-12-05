//! calc-core: integer arithmetic from text to value.
//!
//! text --[lexer::tokenize]--> tokens --[parser::Parser]--> ast::Expr --[eval::eval]--> i64

pub mod ast;
pub mod error;
pub mod eval;
pub mod lexer;
pub mod parser;

pub use ast::Expr;
pub use error::CalcError;

/// Parses one expression.
pub fn parse(src: &str) -> Result<Expr, CalcError> {
    let tokens = lexer::tokenize(src)?;
    Ok(parser::Parser::new(tokens).parse()?)
}

/// Parses and evaluates one expression.
pub fn evaluate(src: &str) -> Result<i64, CalcError> {
    Ok(eval::eval(&parse(src)?)?)
}
