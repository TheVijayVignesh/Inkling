const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const COUNTRIES = ['Brazil', 'Kenya', 'Norway', 'Portugal'];

export const hasErrors = (errors) => Object.keys(errors).length > 0;

/** Rules for step one. Returns { field: message } for each field that needs fixing. */
export function validateAccount({ email = '', password = '' }) {
  const errors = {};
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  } else if (!errors.email && password.toLowerCase().includes(email.split('@')[0].toLowerCase())) {
    errors.password = 'The password must not contain the first part of your email.';
  }
  return errors;
}

/** An optional referral code: six letters or digits. */
const REFERRAL = /^[A-Z0-9]{6}$/;

/** Rules for step two. */
export function validateProfile({ displayName = '', country = '', terms = '', referral = '' }) {
  const errors = {};
  const name = displayName.trim();
  if (name.length < 2 || name.length > 30) errors.displayName = 'Use 2 to 30 characters.';
  if (!COUNTRIES.includes(country)) errors.country = 'Choose a country.';
  if (referral.trim() !== '' && !REFERRAL.test(referral.trim().toUpperCase())) errors.referral = 'A referral code has 6 letters or digits.';
  if (terms !== 'on') errors.terms = 'Accept the terms to continue.';
  return errors;
}
