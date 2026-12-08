
import { useNavigate, NavLink } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import { AdminProfileImageEditor } from './AdminProfileImageEditor.jsx'

const workspaceNavigation = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
  { label: 'Website Management', path: '/admin/website-management', icon: 'website', end: true },
  { label: 'Categories', path: '/admin/website-management/categories', icon: 'categories' },
  { label: 'Orders', path: '/admin/orders', icon: 'orders' },
  { label: 'Messages', path: '/admin/messages', icon: 'messages' },
  { label: 'Announcements', path: '/admin/announcements', icon: 'announcements' },
  { label: 'Customer Support', path: '/admin/chat', icon: 'support' },
  { label: 'Payouts', path: '/admin/payouts', icon: 'payouts' },
  { label: 'Products', path: '/admin/products', icon: 'products' },
  { label: 'Account Security', path: '/admin/account-security', icon: 'security' },
  { label: 'Maintenance', path: '/admin/maintenance', icon: 'maintenance' },
]

const insightsNavigation = [
  { label: 'Visitor Analytics', path: '/admin/visitor-analytics', icon: 'analytics' },
]

const iconPaths = {
  dashboard: [
    'M3 3h7v7H3z',
    'M14 3h7v7h-7z',
    'M14 14h7v7h-7z',
    'M3 14h7v7H3z',
  ],
  website: [
    'M3 5h18v14H3z',
    'M3 9h18',
    'M8 5v14',
  ],
  categories: [
    'M4 7l4-4 4 4-4 4z',
    'M14 4h6v6h-6z',
    'M4 15h8v6H4z',
    'M17 15l4 6h-8z',
  ],
  orders: [
    'M5 3h14v18H5z',
    'M8 7h8',
    'M8 11h8',
    'M8 15h5',
  ],
  messages: [
    'M4 4h16v13H8l-4 4z',
    'M8 9h8',
    'M8 13h5',
  ],
  announcements: [
    'M3 11v2h4l11 5V6L7 11z',
    'M7 13l2 7h4l-3-6',
    'M21 9v6',
  ],
  support: [
    'M3 12a9 9 0 0118 0',
    'M3 12v5h4v-5z',
    'M17 12v5h4v-5z',
    'M17 20h-6',
  ],
  payouts: [
    'M3 5h18v14H3z',
    'M3 9h18',
    'M7 15h4',
  ],
  products: [
    'M12 3l9 5-9 5-9-5z',
    'M3 8v9l9 5 9-5V8',
    'M12 13v9',
    'M7.5 5.5l9 5',
  ],
  security: [
    'M12 3l8 3v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z',
    'M9 12l2 2 4-4',
  ],
  maintenance: [
    'M14 6l4-4 4 4-4 4',
    'M18 6l-8 8',
    'M8 14l-5 5v2h5l5-5',
  ],
  analytics: [
    'M3 20V14',
    'M8 20V9',
    'M13 20V12',
    'M18 20V5',
    'M3 10l5-5 5 3 7-6',
  ],
  logout: [
    'M10 17l5-5-5-5',
    'M15 12H3',
    'M12 3h7a2 2 0 012 2v14a2 2 0 01-2 2h-7',
  ],
}

function AdminIcon({ name, size = 19 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]?.map((path, index) => (
        <path key={index} d={path} />
      ))}
    </svg>
  )
}

function NavigationItem({ item, onNavigate }) {
  return (
    <NavLink
      to={item.path}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `admin-nav-link ${isActive ? 'active' : ''}`
      }
    >
      <span className="admin-nav-icon">
        <AdminIcon name={item.icon} />
      </span>

      <span className="admin-nav-text">
        {item.label}
      </span>

      {item.label === 'Dashboard' && (
        <span className="admin-nav-arrow">›</span>
      )}
    </NavLink>
  )
}

export function AdminSidebar({ isOpen, onNavigate }) {
  const navigate = useNavigate()
  const { logout, user } = useAuth()

  const adminName =
    user?.fullName ||
    user?.name ||
    'Administrator'

  async function handleLogout() {
    await logout()
    onNavigate?.()
    navigate('/login')
  }

  return (
    <aside
      className={
        isOpen
          ? 'admin-sidebar open'
          : 'admin-sidebar'
      }
    >
      {/* BRAND */}
      <div className="admin-brand">
        <div className="admin-brand-mark">M</div>

        <div className="admin-brand-copy">
          <strong>Marketplace</strong>

          <span className="admin-brand-meta">
            <i />
            Admin workspace
          </span>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="admin-navigation">
        <p className="admin-nav-label">
          Workspace
        </p>

        {workspaceNavigation.map((item) => (
          <NavigationItem
            key={item.path}
            item={item}
            onNavigate={onNavigate}
          />
        ))}

        <p className="admin-nav-label admin-insights-label">
          Insights
        </p>

        {insightsNavigation.map((item) => (
          <NavigationItem
            key={item.path}
            item={item}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      {/* FIXED BOTTOM */}
      <div className="admin-sidebar-bottom">
        <button
          type="button"
          className="admin-nav-link admin-logout-button"
          onClick={handleLogout}
        >
          <span className="admin-nav-icon">
            <AdminIcon name="logout" />
          </span>

          <span className="admin-nav-text">
            Log out
          </span>
        </button>

        {/* ADMIN PROFILE */}
        <div className="admin-sidebar-user">
          <AdminProfileImageEditor
            className="admin-profile-avatar"
            title="Change profile picture"
          />

          <div className="admin-user-details">
            <strong>{adminName}</strong>
            <span>Administrator</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
