//! Precedence climbing: `expr(min)` parses operators of precedence `min` or higher.

use crate::ast::{BinOp, Expr, NEG_PRECEDENCE};
use crate::error::ParseError;
use crate::lexer::{Token, TokenKind};

pub struct Parser {
    tokens: Vec<Token>,
    pos: usize,
}

fn binop(kind: &TokenKind) -> Option<BinOp> {
    Some(match kind {
        TokenKind::Plus => BinOp::Add,
        TokenKind::Minus => BinOp::Sub,
        TokenKind::Star => BinOp::Mul,
        TokenKind::Slash => BinOp::Div,
        TokenKind::Caret => BinOp::Pow,
        _ => return None,
    })
}

fn describe(kind: &TokenKind) -> String {
    match kind {
        TokenKind::Num(n) => format!("number {n}"),
        TokenKind::LParen => "'('".to_string(),
        TokenKind::RParen => "')'".to_string(),
        other => format!("operator {other:?}"),
    }
}

impl Parser {
    pub fn new(tokens: Vec<Token>) -> Self {
        Parser { tokens, pos: 0 }
    }

    /// The whole input must be one expression.
    pub fn parse(mut self) -> Result<Expr, ParseError> {
        let expr = self.expr(0)?;
        match self.tokens.get(self.pos) {
            None => Ok(expr),
            Some(token) => Err(ParseError::UnexpectedToken { found: describe(&token.kind), pos: token.pos }),
        }
    }

    fn peek_op(&self) -> Option<BinOp> {
        self.tokens.get(self.pos).and_then(|token| binop(&token.kind))
    }

    fn bump(&mut self) -> Option<Token> {
        let token = self.tokens.get(self.pos).cloned();
        self.pos += 1;
        token
    }

    fn expr(&mut self, min: u8) -> Result<Expr, ParseError> {
        let mut lhs = self.prefix()?;
        while let Some(op) = self.peek_op() {
            let prec = op.precedence();
            if prec < min {
                break;
            }
            self.bump();
            let next_min = prec + 1;
            let rhs = self.expr(next_min)?;
            lhs = Expr::Bin(Box::new(lhs), op, Box::new(rhs));
        }
        Ok(lhs)
    }

    fn prefix(&mut self) -> Result<Expr, ParseError> {
        let token = self.bump().ok_or(ParseError::UnexpectedEnd)?;
        match token.kind {
            TokenKind::Num(n) => Ok(Expr::Num(n)),
            TokenKind::Minus => Ok(Expr::Neg(Box::new(self.expr(NEG_PRECEDENCE)?))),
            TokenKind::LParen => {
                let inner = self.expr(0)?;
                match self.bump() {
                    Some(Token { kind: TokenKind::RParen, .. }) => Ok(inner),
                    _ => Err(ParseError::UnclosedParen { pos: token.pos }),
                }
            }
            other => Err(ParseError::UnexpectedToken { found: describe(&other), pos: token.pos }),
        }
    }
}
