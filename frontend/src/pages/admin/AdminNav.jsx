import { ClipboardList, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'

function getTabClass({ isActive }) {
  return `ed-admin-tab ${isActive ? 'ed-admin-tab--active' : ''}`.trim()
}

export function AdminNav() {
  return (
    <nav className="ed-admin-tabs" aria-label="Admin sections">
      <NavLink to="/admin/users" className={getTabClass}>
        <Users size={15} aria-hidden="true" />
        <span>Users</span>
      </NavLink>
      <NavLink to="/admin/audit-logs" className={getTabClass}>
        <ClipboardList size={15} aria-hidden="true" />
        <span>Audit Logs</span>
      </NavLink>
    </nav>
  )
}
