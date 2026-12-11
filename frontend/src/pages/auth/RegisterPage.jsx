import { useId, useState } from 'react'
import { Check, Circle, Eye, EyeOff, UserPlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  CardBody,
  Input,
  useToast,
} from '../../components/ui/index.js'
import { useAuth } from '../../context/authContext.js'
import { evaluatePassword, isValidEmail } from '../../lib/validation.js'

const ROLE_OPTIONS = [
  {
    value: 'ATTENDEE',
    title: 'Attendee',
    description: 'Browse events, book tickets, and review experiences.',
  },
  {
    value: 'ORGANIZER',
    title: 'Organizer',
    description: 'Create and manage events, capacity, and attendee replies.',
  },
]

export function RegisterPage() {
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const passwordId = useId()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('ATTENDEE')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const passwordCheck = evaluatePassword(password)

  const validate = () => {
    const errors = {}
    if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.'
    }
    if (!email.trim()) {
      errors.email = 'Email address is required.'
    } else if (!isValidEmail(email)) {
      errors.email = 'Enter a valid email address.'
    }
    if (!passwordCheck.isValid) {
      errors.password = 'Password must meet all requirements below.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      const createdUser = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      })
      toast.success('Account created.')
      navigate(
        createdUser.role === 'ORGANIZER' ? '/organizer/events' : '/events',
        { replace: true },
      )
    } catch (err) {
      setServerError(err.message || 'Unable to create account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="ed-auth-page">
      <div className="ed-auth-header">
        <h1>Create account</h1>
        <p className="ed-auth-header__sub">
          Join EventDesk as an attendee or event organizer.
        </p>
      </div>

      <Card>
        <CardBody>
          <form className="ed-auth-form" onSubmit={handleSubmit} noValidate>
            {serverError && (
              <Alert tone="danger" role="alert">
                {serverError}
              </Alert>
            )}

            <Input
              label="Full name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (fieldErrors.name) {
                  setFieldErrors((prev) => ({ ...prev, name: '' }))
                }
              }}
              error={fieldErrors.name}
              required
            />

            <Input
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: '' }))
                }
              }}
              error={fieldErrors.email}
              required
            />

            <div className="ed-field">
              <label className="ed-field__label" htmlFor={passwordId}>
                Password
                <span className="ed-field__req" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="ed-password-field">
                <input
                  id={passwordId}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`ed-control ${fieldErrors.password ? 'ed-control--error' : ''}`.trim()}
                  aria-invalid={fieldErrors.password ? 'true' : undefined}
                  aria-describedby={`${passwordId}-rules`}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: '' }))
                    }
                  }}
                  required
                />
                <button
                  type="button"
                  className="ed-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="ed-field__error" role="alert">
                  {fieldErrors.password}
                </span>
              )}

              <ul
                id={`${passwordId}-rules`}
                className="ed-password-rules"
                aria-label="Password requirements"
              >
                {passwordCheck.rules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`ed-password-rule ${rule.met ? 'ed-password-rule--met' : ''}`.trim()}
                  >
                    {rule.met ? (
                      <Check size={14} aria-hidden="true" />
                    ) : (
                      <Circle size={14} aria-hidden="true" />
                    )}
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <fieldset className="ed-role-fieldset">
              <legend className="ed-role-fieldset__legend">Account role</legend>
              <div className="ed-role-grid">
                {ROLE_OPTIONS.map((option) => {
                  const selected = role === option.value
                  return (
                    <label
                      key={option.value}
                      className={`ed-role-option ${selected ? 'ed-role-option--selected' : ''}`.trim()}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={selected}
                        onChange={() => setRole(option.value)}
                        className="ed-role-option__input"
                      />
                      <span className="ed-role-option__title">
                        {option.title}
                      </span>
                      <span className="ed-role-option__desc">
                        {option.description}
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <Button
              type="submit"
              fullWidth
              loading={submitting}
              leftIcon={<UserPlus size={16} aria-hidden="true" />}
            >
              Create account
            </Button>
          </form>
        </CardBody>
      </Card>

      <p className="ed-auth-footer">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </section>
  )
}
