//! Evaluates a tree with checked 64-bit arithmetic.

use crate::ast::{BinOp, Expr};
use crate::error::EvalError;

pub fn eval(expr: &Expr) -> Result<i64, EvalError> {
    match expr {
        Expr::Num(n) => Ok(*n),
        Expr::Neg(inner) => eval(inner)?.checked_neg().ok_or(EvalError::Overflow),
        Expr::Bin(left, op, right) => {
            let (a, b) = (eval(left)?, eval(right)?);
            let result = match op {
                BinOp::Add => a.checked_add(b),
                BinOp::Sub => a.checked_sub(b),
                BinOp::Mul => a.checked_mul(b),
                BinOp::Div if b == 0 => return Err(EvalError::DivisionByZero),
                BinOp::Div => a.checked_div(b),
                BinOp::Pow => {
                    let exp = u32::try_from(b).map_err(|_| EvalError::NegativeExponent)?;
                    a.checked_pow(exp)
                }
            };
            result.ok_or(EvalError::Overflow)
        }
    }
}
