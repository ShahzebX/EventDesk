export function Card({ interactive = false, className = '', children, ...rest }) {
  return (
    <div
      className={`ed-card ${interactive ? 'ed-card--interactive' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className = '', children }) {
  return <div className={`ed-card__header ${className}`.trim()}>{children}</div>
}

export function CardBody({ className = '', children }) {
  return <div className={`ed-card__body ${className}`.trim()}>{children}</div>
}

export function CardFooter({ className = '', children }) {
  return <div className={`ed-card__footer ${className}`.trim()}>{children}</div>
}
