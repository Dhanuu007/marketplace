
import {
  trackPageView,
  trackLinkClick,
  trackHeartbeat,
  getVisitorAnalytics,
} from './visitorAnalytics.service.js'

// =========================================================
// TRACK PAGE VIEW
// =========================================================

export async function recordPageView(request, response, next) {
  try {
    const result = await trackPageView({
      visitorId: request.body?.visitorId,
      path: request.body?.path,
    })

    if (!result.tracked) {
      return response.status(400).json({
        status: 'error',
        message: 'Invalid visitor tracking data.',
      })
    }

    return response.status(202).json({
      status: 'success',
      message: 'Page view recorded.',
    })
  } catch (error) {
    next(error)
  }
}

// =========================================================
// TRACK LINK CLICK
// =========================================================

export async function recordLinkClick(request, response, next) {
  try {
    const result = await trackLinkClick({
      visitorId: request.body?.visitorId,
      path: request.body?.path,
      elementId: request.body?.elementId,
      label: request.body?.label,
    })

    if (!result.tracked) {
      return response.status(400).json({
        status: 'error',
        message: 'Invalid visitor click data.',
      })
    }

    return response.status(202).json({
      status: 'success',
      message: 'Link click recorded.',
    })
  } catch (error) {
    next(error)
  }
}

export async function recordHeartbeat(request, response, next) {
  try {
    const result = await trackHeartbeat({
      visitorId: request.body?.visitorId,
    })

    return response.status(202).json({
      status: 'success',
      tracked: result.tracked,
    })
  } catch (error) {
    next(error)
  }
}
// =========================================================
// ADMIN ANALYTICS
// =========================================================

export async function readVisitorAnalytics(request, response, next) {
  try {
    const analytics = await getVisitorAnalytics()

    return response.json({
      status: 'success',
      analytics,
    })
  } catch (error) {
    next(error)
  }
}
