//! The expression tree, and how a tree is written back as text.

use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BinOp {
    Add,
    Sub,
    Mul,
    Div,
    Pow,
}

/// Binds tighter than `*` and looser than `^`.
pub const NEG_PRECEDENCE: u8 = 3;
const ATOM_PRECEDENCE: u8 = 9;

impl BinOp {
    pub fn precedence(self) -> u8 {
        match self {
            BinOp::Add | BinOp::Sub => 1,
            BinOp::Mul | BinOp::Div => 2,
            BinOp::Pow => 4,
        }
    }

    pub fn right_assoc(self) -> bool {
        self == BinOp::Pow
    }

    fn symbol(self) -> char {
        match self {
            BinOp::Add => '+',
            BinOp::Sub => '-',
            BinOp::Mul => '*',
            BinOp::Div => '/',
            BinOp::Pow => '^',
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum Expr {
    Num(i64),
    Neg(Box<Expr>),
    Bin(Box<Expr>, BinOp, Box<Expr>),
}

impl Expr {
    fn precedence(&self) -> u8 {
        match self {
            Expr::Num(_) => ATOM_PRECEDENCE,
            Expr::Neg(_) => NEG_PRECEDENCE,
            Expr::Bin(_, op, _) => op.precedence(),
        }
    }
}

/// Does `child`, an operand of `parent`, need parentheses to keep the tree's meaning when written as text?
fn needs_parens(parent: BinOp, child: &Expr, is_right: bool) -> bool {
    let (p, c) = (parent.precedence(), child.precedence());
    c < p || (c == p && !is_right)
}

fn write_operand(f: &mut fmt::Formatter<'_>, parent: BinOp, child: &Expr, is_right: bool) -> fmt::Result {
    if needs_parens(parent, child, is_right) {
        write!(f, "({child})")
    } else {
        write!(f, "{child}")
    }
}

impl fmt::Display for Expr {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Expr::Num(n) => write!(f, "{n}"),
            Expr::Neg(inner) if inner.precedence() < NEG_PRECEDENCE => write!(f, "-({inner})"),
            Expr::Neg(inner) => write!(f, "-{inner}"),
            Expr::Bin(left, op, right) => {
                write_operand(f, *op, left, false)?;
                write!(f, " {} ", op.symbol())?;
                write_operand(f, *op, right, true)
            }
        }
    }
}
