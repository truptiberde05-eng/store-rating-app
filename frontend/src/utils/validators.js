// Same rules as the backend (backend/src/utils/validators.js).
// Frontend validation = fast feedback. Backend validation = real security.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_RE = /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/;

export const rules = {
  name: (v) => (v.trim().length < 20 || v.trim().length > 60 ? 'Name must be 20 to 60 characters' : ''),
  email: (v) => (!EMAIL_RE.test(v.trim()) ? 'Enter a valid email address' : ''),
  address: (v) => (v.length > 400 ? 'Address must be at most 400 characters' : ''),
  password: (v) =>
    !PASSWORD_RE.test(v)
      ? 'Password must be 8-16 characters with at least one uppercase letter and one special character'
      : '',
  storeName: (v) => (v.trim().length < 1 || v.trim().length > 100 ? 'Store name must be 1 to 100 characters' : ''),
};

// validate(values, { name: rules.name, email: rules.email })  ->  { name: 'msg' }
export function validate(values, fieldRules) {
  const errors = {};
  for (const field of Object.keys(fieldRules)) {
    const message = fieldRules[field](values[field] ?? '');
    if (message) errors[field] = message;
  }
  return errors;
}
