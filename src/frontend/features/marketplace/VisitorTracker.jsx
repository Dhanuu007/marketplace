
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { apiRequest } from '../../../services/apiClient.js'

const VISITOR_STORAGE_KEY = 'marketplace_visitor_id'
const HEARTBEAT_INTERVAL = 30 * 1000

function createVisitorId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }

  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16)
    globalThis.crypto.getRandomValues(bytes)

    return Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

function getVisitorId() {
  try {
    let visitorId = localStorage.getItem(VISITOR_STORAGE_KEY)

    if (!visitorId) {
      visitorId = createVisitorId()
      localStorage.setItem(VISITOR_STORAGE_KEY, visitorId)
    }

    return visitorId
  } catch {
    return null
  }
}

export function VisitorTracker() {
  const location = useLocation()

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) {
      return
    }

    const visitorId = getVisitorId()

    if (!visitorId) return

    let cancelled = false

    async function trackPage() {
      try {
        await apiRequest('/visitor-analytics/page-view', {
          method: 'POST',
          body: {
            visitorId,
            path: location.pathname,
          },
        })
      } catch (error) {
        if (!cancelled) {
          console.error('Visitor tracking failed:', error.message)
        }
      }
    }

    async function sendHeartbeat() {
      try {
        await apiRequest('/visitor-analytics/heartbeat', {
          method: 'POST',
          body: { visitorId },
        })
      } catch (error) {
        if (!cancelled) {
          console.error('Visitor heartbeat failed:', error.message)
        }
      }
    }

    async function trackLinkClick(element) {
      const elementId =
        element.dataset.trackId ||
        element.id ||
        element.tagName.toLowerCase()

      const label =
        element.dataset.trackLabel ||
        element.getAttribute('aria-label') ||
        element.innerText?.trim().slice(0, 100) ||
        element.getAttribute('href') ||
        elementId

      try {
        await apiRequest('/visitor-analytics/link-click', {
          method: 'POST',
          body: {
            visitorId,
            path: location.pathname,
            elementId,
            label,
          },
        })
      } catch (error) {
        if (!cancelled) {
          console.error('Link click tracking failed:', error.message)
        }
      }
    }

    function handleDocumentClick(event) {
      const target = event.target

      if (!(target instanceof Element)) return

      const trackedElement = target.closest('[data-track-click]')

      if (!trackedElement) return

      trackLinkClick(trackedElement)
    }

    trackPage()

    document.addEventListener('click', handleDocumentClick)

    const heartbeatInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat()
      }
    }, HEARTBEAT_INTERVAL)

    return () => {
      cancelled = true

      document.removeEventListener('click', handleDocumentClick)
      clearInterval(heartbeatInterval)
    }
  }, [location.pathname])

  return null
}
