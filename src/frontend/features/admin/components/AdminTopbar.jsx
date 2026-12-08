
import { useAuth } from '../../auth/useAuth.js'
import { env } from '../../../config/env.js'

export function AdminTopbar({ onMenuClick }) {
  const auth = useAuth()

  const adminName =
    auth.user?.fullName ||
    auth.user?.name ||
    'Administrator'

  const profileImageUrl = auth.user?.profileImage
    ? `${env.apiBaseUrl.replace(/\/api\/?$/, '')}${auth.user.profileImage}`
    : null

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        <button
          className="admin-menu-button"
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          ☰
        </button>

        <div>
          <p>Admin Panel</p>
          <h2>Overview</h2>
        </div>
      </div>

      <div className="admin-topbar-right">
        <button
          className="admin-icon-button"
          type="button"
          aria-label="Notifications"
        >
          ♧
        </button>

        {/* ADMIN PROFILE */}
        <div className="admin-profile">
          <div className="admin-avatar">
            {profileImageUrl ? (
              <img
                src={profileImageUrl}
                alt="Admin profile"
              />
            ) : (
              adminName.charAt(0).toUpperCase()
            )}
          </div>

          <div className="admin-profile-details">
            <strong>{adminName}</strong>
            <span>Admin</span>
          </div>
        </div>
      </div>
    </header>
  )
}
