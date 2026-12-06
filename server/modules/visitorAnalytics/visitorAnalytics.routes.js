
import { Router } from 'express'

import {
  recordPageView,
  recordLinkClick,
  recordHeartbeat,
  readVisitorAnalytics,
} from './visitorAnalytics.controller.js'

import {
  requireAuth,
  requireRole,
} from '../../middleware/auth.js'

const router = Router()

// =========================================================
// PUBLIC VISITOR TRACKING
// =========================================================

// Record page views
router.post(
  '/visitor-analytics/page-view',
  recordPageView,
)

router.post('/visitor-analytics/heartbeat', recordHeartbeat)

// Record link clicks
router.post(
  '/visitor-analytics/link-click',
  recordLinkClick,
)

// =========================================================
// ADMIN-ONLY VISITOR ANALYTICS
// =========================================================

router.get(
  '/admin/visitor-analytics',
  requireAuth,
  requireRole('ADMIN'),
  readVisitorAnalytics,
)

export default router
