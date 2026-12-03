/** Pure form validation for sign up and login (no network). */

export interface SignUpFields {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const PASSWORD_RULES = 'At least 8 characters, with at least one letter and one number.';

export function validateEmail(email: string): string | null {
  const v = email.trim();
  if (!v) return 'Email is required.';
  if (v.length > 254 || !EMAIL_RE.test(v)) return 'Enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 72) return 'Password must be at most 72 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Password needs at least one letter and one number.';
  return null;
}

export function validateFullName(name: string): string | null {
  const v = name.trim();
  if (!v) return 'Full name is required.';
  if (v.length < 2) return 'Enter your full name.';
  if (v.length > 80) return 'Name is too long.';
  return null;
}

export function validateSignUp(f: SignUpFields): FieldErrors<keyof SignUpFields> {
  const errors: FieldErrors<keyof SignUpFields> = {};
  const name = validateFullName(f.fullName);
  const email = validateEmail(f.email);
  const pw = validatePassword(f.password);
  if (name) errors.fullName = name;
  if (email) errors.email = email;
  if (pw) errors.password = pw;
  if (!f.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (!pw && f.password !== f.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

/** Login only asks for e-mail and password (never the full name). */
export function validateLogin(f: { email: string; password: string }): FieldErrors<'email' | 'password'> {
  const errors: FieldErrors<'email' | 'password'> = {};
  const email = validateEmail(f.email);
  if (email) errors.email = email;
  if (!f.password) errors.password = 'Password is required.';
  return errors;
}
