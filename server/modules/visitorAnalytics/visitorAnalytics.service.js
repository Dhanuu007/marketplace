
import { getDatabase } from '../../db/mongo.js'

const DAILY_COLLECTION = 'visitor_analytics_daily'
const EVENTS_COLLECTION = 'visitor_analytics_events'

const ONLINE_WINDOW_MS = 90 * 1000
const TIME_ZONE = 'Asia/Kolkata'

let indexesPromise = null

// =========================================================
// DATE HELPERS
// =========================================================

function getDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function getDayBounds(dateKey = getDateKey()) {
  const [year, month, day] = dateKey.split('-').map(Number)

  // Midnight in India (UTC +05:30)
  const start = new Date(
    Date.UTC(year, month - 1, day) - (5.5 * 60 * 60 * 1000),
  )

  const end = new Date(
    start.getTime() + 24 * 60 * 60 * 1000,
  )

  return { start, end }
}

function sanitizeText(value, maxLength = 200) {
  if (typeof value !== 'string') return ''

  return value.trim().slice(0, maxLength)
}

function getValidVisitorId(value) {
  if (
    typeof value !== 'string' ||
    !/^[a-zA-Z0-9_-]{16,100}$/.test(value)
  ) {
    return null
  }

  return value
}

// =========================================================
// DATABASE INDEXES
// =========================================================

async function ensureIndexes() {
  if (!indexesPromise) {
    indexesPromise = (async () => {
      const database = getDatabase()

      await Promise.all([
        database.collection(DAILY_COLLECTION).createIndex(
          { visitorId: 1, dateKey: 1 },
          { unique: true },
        ),

        database.collection(DAILY_COLLECTION).createIndex(
          { dateKey: 1, lastSeenAt: -1 },
        ),

        database.collection(EVENTS_COLLECTION).createIndex(
          { type: 1, createdAt: -1 },
        ),

        database.collection(EVENTS_COLLECTION).createIndex(
          { dateKey: 1, type: 1 },
        ),

        database.collection(EVENTS_COLLECTION).createIndex(
          { path: 1, type: 1 },
        ),
      ])
    })().catch((error) => {
      indexesPromise = null
      throw error
    })
  }

  return indexesPromise
}

// =========================================================
// RECORD PAGE VIEW
// =========================================================

export async function trackPageView({
  visitorId,
  path,
}) {
  const validVisitorId = getValidVisitorId(visitorId)

  if (!validVisitorId) {
    return {
      tracked: false,
      reason: 'INVALID_VISITOR_ID',
    }
  }

  const safePath = sanitizeText(path, 300)

  if (!safePath.startsWith('/') || safePath.startsWith('//')) {
    return {
      tracked: false,
      reason: 'INVALID_PAGE_PATH',
    }
  }

  await ensureIndexes()

  const database = getDatabase()
  const now = new Date()
  const dateKey = getDateKey(now)

  await database.collection(DAILY_COLLECTION).updateOne(
    {
      visitorId: validVisitorId,
      dateKey,
    },
    {
      $setOnInsert: {
        visitorId: validVisitorId,
        dateKey,
        firstSeenAt: now,
      },
      $set: {
        lastSeenAt: now,
      },
      $inc: {
        pageViews: 1,
      },
    },
    { upsert: true },
  )

  await database.collection(EVENTS_COLLECTION).insertOne({
    type: 'PAGE_VIEW',
    visitorId: validVisitorId,
    dateKey,
    path: safePath,
    createdAt: now,
  })

  return { tracked: true }
}

// =========================================================
// RECORD LINK / BUTTON CLICK
// =========================================================

export async function trackLinkClick({
  visitorId,
  path,
  elementId,
  label,
}) {
  const validVisitorId = getValidVisitorId(visitorId)

  if (!validVisitorId) {
    return {
      tracked: false,
      reason: 'INVALID_VISITOR_ID',
    }
  }

  const safePath = sanitizeText(path, 300)

  if (!safePath.startsWith('/') || safePath.startsWith('//')) {
    return {
      tracked: false,
      reason: 'INVALID_PAGE_PATH',
    }
  }

  await ensureIndexes()

  const database = getDatabase()
  const now = new Date()
  const dateKey = getDateKey(now)

  await database.collection(DAILY_COLLECTION).updateOne(
    {
      visitorId: validVisitorId,
      dateKey,
    },
    {
      $setOnInsert: {
        visitorId: validVisitorId,
        dateKey,
        firstSeenAt: now,
      },
      $set: {
        lastSeenAt: now,
      },
      $inc: {
        linkClicks: 1,
      },
    },
    { upsert: true },
  )

  await database.collection(EVENTS_COLLECTION).insertOne({
    type: 'LINK_CLICK',
    visitorId: validVisitorId,
    dateKey,
    path: safePath,
    elementId: sanitizeText(elementId, 100),
    label: sanitizeText(label, 100),
    createdAt: now,
  })

  return { tracked: true }
}


// =========================================================
// RECORD VISITOR HEARTBEAT
// =========================================================

export async function trackHeartbeat({ visitorId }) {
  const validVisitorId = getValidVisitorId(visitorId)

  if (!validVisitorId) {
    return {
      tracked: false,
      reason: 'INVALID_VISITOR_ID',
    }
  }

  await ensureIndexes()

  const database = getDatabase()
  const now = new Date()
  const dateKey = getDateKey(now)

  const result = await database.collection(DAILY_COLLECTION).updateOne(
    {
      visitorId: validVisitorId,
      dateKey,
    },
    {
      $set: {
        lastSeenAt: now,
      },
    },
  )

  return {
    tracked: result.matchedCount > 0,
  }
}


// =========================================================
// GET ADMIN VISITOR ANALYTICS
// =========================================================

export async function getVisitorAnalytics() {
  await ensureIndexes()

  const database = getDatabase()

  const dailyCollection =
    database.collection(DAILY_COLLECTION)

  const eventsCollection =
    database.collection(EVENTS_COLLECTION)

  const now = new Date()
  const todayKey = getDateKey(now)
  const { start, end } = getDayBounds(todayKey)

  const onlineThreshold = new Date(
    now.getTime() - ONLINE_WINDOW_MS,
  )

  const [
    todayVisitors,
    todayPageViews,
    todayLinkClicks,
    currentlyOnline,
    hourlyResults,
    topPages,
    recentVisits,
  ] = await Promise.all([
    // UNIQUE VISITORS TODAY
    dailyCollection.countDocuments({
      dateKey: todayKey,
    }),

    // PAGE VIEWS TODAY
    eventsCollection.countDocuments({
      type: 'PAGE_VIEW',
      createdAt: { $gte: start, $lt: end },
    }),

    // LINK CLICKS TODAY
    eventsCollection.countDocuments({
      type: 'LINK_CLICK',
      createdAt: { $gte: start, $lt: end },
    }),

    // CURRENTLY ONLINE
    dailyCollection.countDocuments({
      dateKey: todayKey,
      lastSeenAt: { $gte: onlineThreshold },
    }),

    // UNIQUE VISITORS PER HOUR
    eventsCollection.aggregate([
      {
        $match: {
          type: 'PAGE_VIEW',
          createdAt: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: {
            hour: {
              $hour: {
                date: '$createdAt',
                timezone: TIME_ZONE,
              },
            },
            visitorId: '$visitorId',
          },
        },
      },
      {
        $group: {
          _id: '$_id.hour',
          visitors: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]).toArray(),

    // MOST VISITED PAGES
    eventsCollection.aggregate([
      {
        $match: {
          type: 'PAGE_VIEW',
          createdAt: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: '$path',
          views: { $sum: 1 },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 10 },
    ]).toArray(),

    // RECENT VISITS
    eventsCollection.find({
      type: 'PAGE_VIEW',
      createdAt: { $gte: start, $lt: end },
    })
      .sort({ createdAt: -1 })
      .limit(15)
      .project({
        visitorId: 0,
      })
      .toArray(),
  ])

  const hourlyMap = new Map(
    hourlyResults.map((item) => [
      item._id,
      item.visitors,
    ]),
  )

  const hourlyActivity = Array.from(
    { length: 24 },
    (_, hour) => ({
      hour,
      label: `${String(hour).padStart(2, '0')}:00`,
      visitors: hourlyMap.get(hour) ?? 0,
    }),
  )

  return {
    date: todayKey,
    timezone: TIME_ZONE,
    summary: {
      todayVisitors,
      todayPageViews,
      todayLinkClicks,
      currentlyOnline,
    },
    hourlyActivity,
    topPages: topPages.map((item) => ({
      path: item._id,
      views: item.views,
    })),
    recentVisits: recentVisits.map((item) => ({
      path: item.path,
      createdAt: item.createdAt,
    })),
  }
}
