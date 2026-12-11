import { useId } from 'react'

function buildDescribedBy(hintId, errorId, hasHint, hasError) {
  const ids = []
  if (hasHint) ids.push(hintId)
  if (hasError) ids.push(errorId)
  return ids.length ? ids.join(' ') : undefined
}

export function Input({
  id,
  label,
  hint,
  error,
  required = false,
  className = '',
  ...rest
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  return (
    <div className={`ed-field ${className}`.trim()}>
      {label && (
        <label className="ed-field__label" htmlFor={fieldId}>
          {label}
          {required && (
            <span className="ed-field__req" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <input
        id={fieldId}
        className={`ed-control ${error ? 'ed-control--error' : ''}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={buildDescribedBy(
          hintId,
          errorId,
          Boolean(hint),
          Boolean(error),
        )}
        required={required}
        {...rest}
      />
      {hint && (
        <span id={hintId} className="ed-field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="ed-field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

export function Select({
  id,
  label,
  hint,
  error,
  required = false,
  className = '',
  children,
  ...rest
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  return (
    <div className={`ed-field ${className}`.trim()}>
      {label && (
        <label className="ed-field__label" htmlFor={fieldId}>
          {label}
          {required && (
            <span className="ed-field__req" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <select
        id={fieldId}
        className={`ed-control ${error ? 'ed-control--error' : ''}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={buildDescribedBy(
          hintId,
          errorId,
          Boolean(hint),
          Boolean(error),
        )}
        required={required}
        {...rest}
      >
        {children}
      </select>
      {hint && (
        <span id={hintId} className="ed-field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="ed-field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

export function Textarea({
  id,
  label,
  hint,
  error,
  required = false,
  className = '',
  ...rest
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  return (
    <div className={`ed-field ${className}`.trim()}>
      {label && (
        <label className="ed-field__label" htmlFor={fieldId}>
          {label}
          {required && (
            <span className="ed-field__req" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <textarea
        id={fieldId}
        className={`ed-control ed-control--textarea ${error ? 'ed-control--error' : ''}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={buildDescribedBy(
          hintId,
          errorId,
          Boolean(hint),
          Boolean(error),
        )}
        required={required}
        {...rest}
      />
      {hint && (
        <span id={hintId} className="ed-field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="ed-field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
