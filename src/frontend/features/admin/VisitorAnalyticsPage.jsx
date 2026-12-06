
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { AdminLayout } from './components/AdminLayout.jsx'
import { useAuth } from '../auth/useAuth.js'
import { apiRequest } from '../../../services/apiClient.js'

import './VisitorAnalyticsPage.css'

const REFRESH_INTERVAL = 30 * 1000

function formatNumber(value) {
  return new Intl.NumberFormat('en-IN').format(value || 0)
}

function formatTime(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function VisitorAnalyticsPage() {
  const navigate = useNavigate()
  const { token } = useAuth()

  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(async (isRefresh = false) => {
    if (!token) return

    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    try {
      setError('')

      const data = await apiRequest('/admin/visitor-analytics', {
        token,
      })

      setAnalytics(data?.analytics ?? null)
    } catch (requestError) {
      setError(
        requestError?.message ||
          'Unable to load visitor analytics.',
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [token])

  useEffect(() => {
  let isActive = true

  async function fetchAnalytics(isRefresh = false) {
    if (!token) return

    if (isRefresh) {
      setRefreshing(true)
    }

    try {
      const data = await apiRequest('/admin/visitor-analytics', {
        token,
      })

      if (isActive) {
        setAnalytics(data?.analytics ?? null)
        setError('')
      }
    } catch (requestError) {
      if (isActive) {
        setError(
          requestError?.message ||
            'Unable to load visitor analytics.',
        )
      }
    } finally {
      if (isActive) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }

  fetchAnalytics()

  const interval = setInterval(() => {
    fetchAnalytics(true)
  }, REFRESH_INTERVAL)

  return () => {
    isActive = false
    clearInterval(interval)
  }
}, [token])

  const summary = analytics?.summary ?? {}
  const hourlyActivity = analytics?.hourlyActivity ?? []
  const topPages = analytics?.topPages ?? []
  const recentVisits = analytics?.recentVisits ?? []

  const maximumVisitors = Math.max(
    1,
    ...hourlyActivity.map((item) => item.visitors || 0),
  )

  return (
    <AdminLayout>
      <div className="visitor-analytics-page">

        <section className="visitor-analytics-header">
          <div>
            <span className="visitor-analytics-eyebrow">
              MARKETPLACE INSIGHTS
            </span>

            <h1>Visitor Analytics</h1>

            <p>
              Monitor website traffic, visitor activity and
              marketplace engagement.
            </p>
          </div>

          <div className="visitor-analytics-header-actions">
            <span className="visitor-last-updated">
              Auto-refreshes every 30 seconds
            </span>

            <button
              type="button"
              className="visitor-refresh-button"
              onClick={() => loadAnalytics(true)}
              disabled={loading || refreshing}
            >
              <span className={refreshing ? 'visitor-refresh-icon spinning' : 'visitor-refresh-icon'}>
                ↻
              </span>
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </section>

        {error && (
          <div className="visitor-analytics-error" role="alert">
            {error}
            <button
              type="button"
              onClick={() => loadAnalytics()}
            >
              Try again
            </button>
          </div>
        )}

        <section className="visitor-kpi-grid">

          <article className="visitor-kpi-card">
            <div className="visitor-kpi-top">
              <span>Today's Visitors</span>
              <span className="visitor-kpi-icon">◉</span>
            </div>
            <strong>
              {loading ? '—' : formatNumber(summary.todayVisitors)}
            </strong>
            <small>Unique visitors today</small>
          </article>

          <article className="visitor-kpi-card">
            <div className="visitor-kpi-top">
              <span>Page Views</span>
              <span className="visitor-kpi-icon">▤</span>
            </div>
            <strong>
              {loading ? '—' : formatNumber(summary.todayPageViews)}
            </strong>
            <small>Total pages viewed today</small>
          </article>

          <article className="visitor-kpi-card">
            <div className="visitor-kpi-top">
              <span>Link Clicks</span>
              <span className="visitor-kpi-icon">↗</span>
            </div>
            <strong>
              {loading ? '—' : formatNumber(summary.todayLinkClicks)}
            </strong>
            <small>Tracked link clicks today</small>
          </article>

          <article className="visitor-kpi-card visitor-online-card">
            <div className="visitor-kpi-top">
              <span>Currently Online</span>
              <span className="visitor-online-dot" />
            </div>
            <strong>
              {loading ? '—' : formatNumber(summary.currentlyOnline)}
            </strong>
            <small>Active visitors in the last 90 seconds</small>
          </article>

        </section>

        <section className="visitor-analytics-panel">
          <div className="visitor-panel-heading">
            <div>
              <span>TRAFFIC OVERVIEW</span>
              <h2>Hourly Visitor Activity</h2>
              <p>Visitor activity across the last 24 hours</p>
            </div>
          </div>

          {hourlyActivity.length > 0 ? (
            <div className="visitor-chart">
              <div className="visitor-chart-bars">
                {hourlyActivity.map((item, index) => {
                  const height = Math.max(
                    item.visitors > 0 ? 5 : 0,
                    (item.visitors / maximumVisitors) * 100,
                  )

                  return (
                    <div className="visitor-chart-column" key={`${item.hour}-${index}`}>
                      <div className="visitor-chart-bar-area">
                        <span className="visitor-chart-value">
                          {item.visitors || 0}
                        </span>
                        <div
                          className="visitor-chart-bar"
                          style={{ height: `${height}%` }}
                          title={`${item.label}: ${item.visitors} visitors`}
                        />
                      </div>
                      <span className="visitor-chart-label">
                        {item.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="visitor-empty-state">
              {loading ? 'Loading visitor activity...' : 'No visitor activity available yet.'}
            </div>
          )}
        </section>

        <section className="visitor-analytics-bottom-grid">

          <div className="visitor-analytics-panel">
            <div className="visitor-panel-heading">
              <div>
                <span>POPULAR CONTENT</span>
                <h2>Top Pages</h2>
                <p>Most viewed marketplace pages today</p>
              </div>
            </div>

            {topPages.length > 0 ? (
              <div className="visitor-table-wrapper">
                <table className="visitor-analytics-table">
                  <thead>
                    <tr>
                      <th>Page</th>
                      <th>Views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topPages.map((page, index) => (
                      <tr key={`${page.path}-${index}`}>
                        <td>
                          <span className="visitor-page-path">
                            {page.path}
                          </span>
                        </td>
                        <td>
                          <strong>{formatNumber(page.views)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="visitor-empty-state">
                {loading ? 'Loading pages...' : 'No page views recorded yet.'}
              </div>
            )}
          </div>

          <div className="visitor-analytics-panel">
            <div className="visitor-panel-heading">
              <div>
                <span>LIVE ACTIVITY</span>
                <h2>Recent Visits</h2>
                <p>Latest recorded visitor activity</p>
              </div>
            </div>

            {recentVisits.length > 0 ? (
              <div className="visitor-recent-list">
                {recentVisits.map((visit, index) => (
                  <div
                    className="visitor-recent-item"
                    key={`${visit.path}-${visit.createdAt}-${index}`}
                  >
                    <span className="visitor-recent-indicator" />

                    <div className="visitor-recent-details">
                      <strong>{visit.path}</strong>
                      <span>{formatDate(visit.createdAt)}</span>
                    </div>

                    <span className="visitor-recent-time">
                      {formatTime(visit.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="visitor-empty-state">
                {loading ? 'Loading recent visits...' : 'No recent visits available.'}
              </div>
            )}
          </div>

        </section>

        <div className="visitor-analytics-footer">
          <span>Marketplace Visitor Analytics</span>
          <button
            type="button"
            onClick={() => navigate('/admin/dashboard')}
          >
            Back to Dashboard →
          </button>
        </div>

      </div>
    </AdminLayout>
  )
}
