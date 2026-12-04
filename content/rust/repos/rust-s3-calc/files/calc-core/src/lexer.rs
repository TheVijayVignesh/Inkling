//! Turns source text into tokens, remembering where each one started.

use crate::error::LexError;

#[derive(Debug, Clone, PartialEq)]
pub enum TokenKind {
    Num(i64),
    Plus,
    Minus,
    Star,
    Slash,
    Caret,
    LParen,
    RParen,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Token {
    pub kind: TokenKind,
    /// Byte offset of the token's first character.
    pub pos: usize,
}

pub fn tokenize(src: &str) -> Result<Vec<Token>, LexError> {
    let mut tokens = Vec::new();
    let mut chars = src.char_indices().peekable();
    while let Some(&(pos, ch)) = chars.peek() {
        let kind = match ch {
            c if c.is_whitespace() => {
                chars.next();
                continue;
            }
            '0'..='9' => {
                let mut value: i64 = 0;
                while let Some(digit) = chars.peek().and_then(|&(_, c)| c.to_digit(10)) {
                    value = value
                        .checked_mul(10)
                        .and_then(|v| v.checked_add(i64::from(digit)))
                        .ok_or(LexError::NumberTooLarge { pos })?;
                    chars.next();
                }
                tokens.push(Token { kind: TokenKind::Num(value), pos });
                continue;
            }
            '+' => TokenKind::Plus,
            '-' => TokenKind::Minus,
            '*' => TokenKind::Star,
            '/' => TokenKind::Slash,
            '^' => TokenKind::Caret,
            '(' => TokenKind::LParen,
            ')' => TokenKind::RParen,
            _ => return Err(LexError::UnexpectedChar { ch, pos }),
        };
        chars.next();
        tokens.push(Token { kind, pos });
    }
    Ok(tokens)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn numbers_operators_and_positions() {
        let tokens = tokenize("12 +(3)").unwrap();
        let shape: Vec<_> = tokens.iter().map(|t| (t.kind.clone(), t.pos)).collect();
        assert_eq!(
            shape,
            vec![(TokenKind::Num(12), 0), (TokenKind::Plus, 3), (TokenKind::LParen, 4), (TokenKind::Num(3), 5), (TokenKind::RParen, 6)]
        );
    }

    #[test]
    fn rejects_other_characters_and_huge_numbers() {
        assert_eq!(tokenize("1 $ 2"), Err(LexError::UnexpectedChar { ch: '$', pos: 2 }));
        assert_eq!(tokenize("99999999999999999999"), Err(LexError::NumberTooLarge { pos: 0 }));
    }
}
