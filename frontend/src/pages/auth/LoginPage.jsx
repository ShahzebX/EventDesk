import { useId, useState } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  CardBody,
  Input,
  useToast,
} from '../../components/ui/index.js'
import { useAuth } from '../../context/authContext.js'
import { isValidEmail } from '../../lib/validation.js'

export function LoginPage() {
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const passwordId = useId()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const errors = {}
    if (!email.trim()) {
      errors.email = 'Email address is required.'
    } else if (!isValidEmail(email)) {
      errors.email = 'Enter a valid email address.'
    }
    if (!password) {
      errors.password = 'Password is required.'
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
      const loggedInUser = await login({ email: email.trim(), password })
      toast.success(`Welcome back, ${loggedInUser.name}.`)

      const from = location.state?.from
      const destination =
        from?.pathname && from.pathname !== '/login' && from.pathname !== '/register'
          ? `${from.pathname}${from.search || ''}`
          : '/events'
      navigate(destination, { replace: true })
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="ed-auth-page">
      <div className="ed-auth-header">
        <h1>Sign in</h1>
        <p className="ed-auth-header__sub">
          Access your tickets, event studio, and notifications.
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
                  autoComplete="current-password"
                  className={`ed-control ${fieldErrors.password ? 'ed-control--error' : ''}`.trim()}
                  aria-invalid={fieldErrors.password ? 'true' : undefined}
                  aria-describedby={
                    fieldErrors.password ? `${passwordId}-error` : undefined
                  }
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
                <span
                  id={`${passwordId}-error`}
                  className="ed-field__error"
                  role="alert"
                >
                  {fieldErrors.password}
                </span>
              )}
            </div>

            <Button
              type="submit"
              fullWidth
              loading={submitting}
              leftIcon={<LogIn size={16} aria-hidden="true" />}
            >
              Sign in
            </Button>
          </form>
        </CardBody>
      </Card>

      <p className="ed-auth-footer">
        Don&apos;t have an account? <Link to="/register">Create one</Link>
      </p>
    </section>
  )
}
