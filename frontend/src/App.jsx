import { useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { Calendar, Ticket } from 'lucide-react'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
  StatusBadge,
  ToastProvider,
  useToast,
} from './components/ui/index.js'
import { formatDateRange, formatPrice } from './lib/format.js'

function PhaseOneHarness() {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [quantity, setQuantity] = useState('2')

  return (
    <main className="ed-harness">
      <header className="ed-harness__header">
        <div>
          <h1>EventDesk</h1>
          <p className="ed-harness__sub">
            Phase 1 foundation — design tokens, API &amp; Socket.IO clients, and UI primitives.
          </p>
        </div>
        <div className="ed-harness__row">
          <Button
            variant="secondary"
            onClick={() =>
              toast.success('Foundation toast notification verified.', {
                title: 'UI ready',
              })
            }
          >
            Trigger toast
          </Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Test dialog
          </Button>
        </div>
      </header>

      <Alert tone="info" title="Phase 1 infrastructure active">
        API client (single-flight JWT refresh) and Socket.IO room helpers are ready for Phase 2 auth and routing.
      </Alert>

      <div className="ed-harness__grid">
        <Card interactive>
          <CardHeader>
            <div>
              <h3>Sample Event Card</h3>
              <p className="ed-harness__sub tabular">
                {formatDateRange(
                  '2026-12-20T18:00:00.000Z',
                  '2026-12-20T21:00:00.000Z',
                )}
              </p>
            </div>
            <StatusBadge status="PUBLISHED" />
          </CardHeader>
          <CardBody>
            <div className="ed-harness__row">
              <StatusBadge status="DRAFT" />
              <StatusBadge status="CONFIRMED" />
              <StatusBadge status="CANCELLED" />
              <StatusBadge status="COMPLETED" />
            </div>
          </CardBody>
          <CardFooter>
            <span className="tabular">{formatPrice(2500)}</span>
            <Button size="sm" leftIcon={<Ticket size={14} aria-hidden="true" />}>
              Book tickets
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <h3>Form Controls</h3>
          </CardHeader>
          <CardBody>
            <div className="ed-field">
              <Input
                label="Ticket quantity"
                type="number"
                min={1}
                max={10}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                hint="Maximum 10 tickets per booking."
              />
              <Select label="Role preview" defaultValue="ATTENDEE">
                <option value="ATTENDEE">Attendee</option>
                <option value="ORGANIZER">Organizer</option>
              </Select>
            </div>
          </CardBody>
        </Card>

        <SkeletonCard lines={2} />
      </div>

      <EmptyState
        icon={<Calendar size={20} />}
        title="Event catalog routes arrive in Phase 3"
        description="Next up in Phase 2: AuthContext, login/register screens, protected routes, and the navigation shell."
      />

      <Pagination
        page={page}
        totalPages={5}
        total={92}
        limit={20}
        onPageChange={setPage}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm sample action"
        description="Native dialog primitive handles Escape, backdrop click, and destructive action confirmation."
        confirmLabel="Proceed"
        tone="danger"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          toast.info('Dialog confirmed.')
        }}
      />
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <PhaseOneHarness />
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
