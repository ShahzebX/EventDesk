import { Component } from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'
import { Alert, Button, Card, CardBody, CardHeader } from '../ui/index.js'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="ed-main">
        <Card>
          <CardHeader>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={18} aria-hidden="true" />
              <h1>Something went wrong</h1>
            </div>
          </CardHeader>
          <CardBody>
            <Alert tone="danger" role="alert">
              {this.state.message}
            </Alert>
            <div className="ed-inline-actions ed-mt-4">
              <Button
                leftIcon={<RotateCw size={15} aria-hidden="true" />}
                onClick={() => window.location.reload()}
              >
                Reload page
              </Button>
              <a
                href="/events"
                className="ed-btn ed-btn--secondary ed-btn--md"
              >
                Return to events
              </a>
            </div>
          </CardBody>
        </Card>
      </div>
    )
  }
}
