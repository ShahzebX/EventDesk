export const PASSWORD_RULES = [
  {
    id: 'minLength',
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    id: 'upper',
    label: 'One uppercase letter (A–Z)',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: 'lower',
    label: 'One lowercase letter (a–z)',
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: 'number',
    label: 'One number (0–9)',
    test: (value) => /[0-9]/.test(value),
  },
  {
    id: 'special',
    label: 'One special character (!@#$...)',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
]

export function evaluatePassword(value = '') {
  const rules = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    met: rule.test(value),
  }))

  return {
    rules,
    isValid: rules.every((rule) => rule.met),
  }
}

export function isValidEmail(value = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}
