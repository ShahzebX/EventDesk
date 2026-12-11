import { useId, useState } from 'react'
import { Check, Circle, Eye, EyeOff, KeyRound, Save } from 'lucide-react'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  StatusBadge,
  useToast,
} from '../../components/ui/index.js'
import { useAuth } from '../../context/authContext.js'
import { api } from '../../lib/api.js'
import { formatDateTime } from '../../lib/format.js'
import { evaluatePassword, isValidEmail } from '../../lib/validation.js'

function ProfileDetailsForm({ user, onUpdated }) {
  const toast = useToast()
  const [name, setName] = useState(user.name || '')
  const [email, setEmail] = useState(user.email || '')
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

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
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    if (!validate()) return

    const patch = {}
    if (name.trim() !== user.name) patch.name = name.trim()
    if (email.trim().toLowerCase() !== user.email.toLowerCase()) {
      patch.email = email.trim()
    }

    if (Object.keys(patch).length === 0) {
      toast.info('No profile changes to save.')
      return
    }

    setSaving(true)
    try {
      await api.patch('/api/users/me', patch)
      await onUpdated()
      toast.success('Profile updated.')
    } catch (err) {
      setServerError(err.message || 'Unable to update profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <h2>Account details</h2>
        <StatusBadge status={user.role} />
      </CardHeader>

      <CardBody>
        <div className="ed-profile-summary">
          <span>
            Member since{' '}
            <strong className="tabular">
              {formatDateTime(user.createdAt)}
            </strong>
          </span>
        </div>

        <form className="ed-form-stack" onSubmit={handleSubmit} noValidate>
          {serverError && (
            <Alert tone="danger" role="alert">
              {serverError}
            </Alert>
          )}

          <Input
            label="Full name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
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
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: '' }))
              }
            }}
            error={fieldErrors.email}
            required
          />

          <div>
            <Button
              type="submit"
              loading={saving}
              leftIcon={<Save size={16} aria-hidden="true" />}
            >
              Save profile
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  )
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const toast = useToast()
  const newPasswordId = useId()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [pwErrors, setPwErrors] = useState({})
  const [pwServerError, setPwServerError] = useState('')
  const [savingPw, setSavingPw] = useState(false)

  const passwordCheck = evaluatePassword(newPassword)

  const validatePassword = () => {
    const errors = {}
    if (!currentPassword) {
      errors.currentPassword = 'Current password is required.'
    }
    if (!passwordCheck.isValid) {
      errors.newPassword = 'New password must meet all requirements below.'
    }
    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }
    setPwErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPwServerError('')
    if (!validatePassword()) return

    setSavingPw(true)
    try {
      await api.patch('/api/users/me/password', {
        currentPassword,
        newPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPwErrors({})
      toast.success('Password updated.')
    } catch (err) {
      setPwServerError(err.message || 'Unable to change password.')
    } finally {
      setSavingPw(false)
    }
  }

  if (!user) return null

  return (
    <section className="ed-profile-page">
      <div className="ed-page-header">
        <div>
          <h1>Profile &amp; Security</h1>
          <p className="ed-page-header__desc">
            Manage your account information and update your password.
          </p>
        </div>
      </div>

      <div className="ed-profile-grid">
        <ProfileDetailsForm
          key={`${user.id}-${user.updatedAt || ''}`}
          user={user}
          onUpdated={refreshUser}
        />

        <Card>
          <CardHeader>
            <h2>Change password</h2>
          </CardHeader>

          <CardBody>
            <form
              className="ed-form-stack"
              onSubmit={handlePasswordSubmit}
              noValidate
            >
              {pwServerError && (
                <Alert tone="danger" role="alert">
                  {pwServerError}
                </Alert>
              )}

              <Input
                label="Current password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value)
                  if (pwErrors.currentPassword) {
                    setPwErrors((prev) => ({ ...prev, currentPassword: '' }))
                  }
                }}
                error={pwErrors.currentPassword}
                required
              />

              <div className="ed-field">
                <label className="ed-field__label" htmlFor={newPasswordId}>
                  New password
                  <span className="ed-field__req" aria-hidden="true">
                    *
                  </span>
                </label>
                <div className="ed-password-field">
                  <input
                    id={newPasswordId}
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={`ed-control ${pwErrors.newPassword ? 'ed-control--error' : ''}`.trim()}
                    aria-invalid={pwErrors.newPassword ? 'true' : undefined}
                    aria-describedby={`${newPasswordId}-rules`}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value)
                      if (pwErrors.newPassword) {
                        setPwErrors((prev) => ({ ...prev, newPassword: '' }))
                      }
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="ed-password-toggle"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    {showNewPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {pwErrors.newPassword && (
                  <span className="ed-field__error" role="alert">
                    {pwErrors.newPassword}
                  </span>
                )}

                <ul
                  id={`${newPasswordId}-rules`}
                  className="ed-password-rules"
                  aria-label="New password requirements"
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

              <Input
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (pwErrors.confirmPassword) {
                    setPwErrors((prev) => ({ ...prev, confirmPassword: '' }))
                  }
                }}
                error={pwErrors.confirmPassword}
                required
              />

              <div>
                <Button
                  type="submit"
                  variant="secondary"
                  loading={savingPw}
                  leftIcon={<KeyRound size={16} aria-hidden="true" />}
                >
                  Update password
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </section>
  )
}
