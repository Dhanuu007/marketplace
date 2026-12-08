import { Router } from 'express'

import { env } from '../../config/env.js'

import {
  adminProfileImageUpload,
} from '../../middleware/upload.js'

import {
  requireAuth,
  requireRole,
} from '../../middleware/auth.js'

import { createHttpError } from '../../utils/httpError.js'

import { USER_ROLES } from './auth.constants.js'

import {
  hashPassword,
  verifyPassword,
} from './password.service.js'

import {
  signAuthToken,
  verifyAuthToken,
} from './token.service.js'

import {
  createUser,
  findUserByEmail,
  findUserById,
  findAdminEmail,
  updateUserPassword,
  updateUserDashboardColor,
  updateUserProfileImage,
  setUserOnline,
  setUserOffline,
} from './user.repository.js'
import {
  validateForgotPassword,
  validateLogin,
  validateRegistration,
  validateResetPassword,
} from './auth.validation.js'

import {
  createPasswordResetToken,
  deletePasswordResetToken,
  deletePasswordResetTokensForUser,
  findPasswordResetToken,
} from './passwordReset.repository.js'

import {
  sendPasswordResetEmail,
} from './mail.service.js'

import {
  getMaintenanceState,
} from '../maintenance/maintenance.repository.js'


const router = Router()


// =========================================================
// REGISTER
// =========================================================

router.post(
  '/auth/register',
  async (request, response, next) => {
    try {
      const input =
        validateRegistration(
          request.body,
        )

      /*
       * Registration is disabled while the marketplace
       * is under maintenance.
       *
       * Admin accounts are managed separately and are
       * not created through the public registration flow.
       */

      const maintenance =
        await getMaintenanceState()

      if (maintenance.enabled) {
        throw createHttpError(
          503,
          'MAINTENANCE_MODE',
          'Marketplace is currently under maintenance. Please try again later.',
        )
      }

      const existingUser =
        await findUserByEmail(
          input.email,
        )

      if (existingUser) {
        throw createHttpError(
          409,
          'EMAIL_ALREADY_REGISTERED',
          'Email is already registered',
        )
      }

      const passwordHash =
        await hashPassword(
          input.password,
        )

      const user =
        await createUser({
          email: input.email,
          name: input.name,
          passwordHash,
          role: input.role,
        })

      response
        .status(201)
        .json({
          user,
          token: signAuthToken(
            user,
          ),
        })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// LOGIN
// =========================================================

router.post(
  '/auth/login',
  async (request, response, next) => {
    try {
      const input =
        validateLogin(
          request.body,
        )

      const user =
        await findUserByEmail(
          input.email,
        )

      if (!user) {
        throw createHttpError(
          401,
          'INVALID_CREDENTIALS',
          'Email or password is incorrect',
        )
      }

      const isPasswordValid =
        await verifyPassword(
          input.password,
          user.passwordHash,
        )

        console.log('[LOGIN DEBUG]', {
  userFound: Boolean(user),
  passwordHashPresent: Boolean(user.passwordHash),
  passwordValid: isPasswordValid,
})

      if (!isPasswordValid) {
        throw createHttpError(
          401,
          'INVALID_CREDENTIALS',
          'Email or password is incorrect',
        )
      }

      /*
       * Maintenance protection.
       *
       * Admin accounts are always allowed to log in so
       * the administrator can regain access and disable
       * maintenance mode if necessary.
       *
       * Buyer and Creator accounts cannot establish a
       * new session while maintenance is active.
       */

      const maintenance =
        await getMaintenanceState()

      if (
        maintenance.enabled &&
        user.role !== USER_ROLES.ADMIN
      ) {
        throw createHttpError(
          503,
          'MAINTENANCE_MODE',
          'Marketplace is currently under maintenance. Please try again later.',
        )
      }

      /*
       * Suspended accounts are allowed to establish a
       * restricted frontend session.
       *
       * They are NOT marked online here.
       *
       * All protected marketplace APIs remain blocked
       * by requireAuth in server/middleware/auth.js.
       */

      delete user.passwordHash

      const token =
        signAuthToken(
          user,
        )

      if (user.suspended) {
        response.json({
          user,
          token,
        })

        return
      }


      /*
       * Active users are marked online after login.
       */

      const onlineUser =
        await setUserOnline(
          user.id,
        )

      response.json({
        user: onlineUser,
        token,
      })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// SUSPENSION STATUS
// =========================================================
//
// This endpoint is intentionally NOT protected by
// requireAuth.
//
// Suspended users cannot pass requireAuth because the
// authentication middleware correctly blocks suspended
// accounts from protected marketplace functionality.
//
// This endpoint only verifies the JWT and returns the
// minimum account information required to render the
// restricted dashboard experience.
//

router.get(
  '/auth/suspension-status',
  async (request, response, next) => {
    try {
      const authorization =
        request.get('authorization') ?? ''

      const [scheme, token] =
        authorization.split(' ')

      if (
        scheme?.toLowerCase() !== 'bearer' ||
        !token
      ) {
        throw createHttpError(
          401,
          'AUTH_REQUIRED',
          'Bearer token is required',
        )
      }

      const payload =
        verifyAuthToken(
          token,
        )

      const user =
        await findUserById(
          payload.sub,
        )

      if (!user) {
        throw createHttpError(
          401,
          'USER_NOT_FOUND',
          'Authenticated user no longer exists',
        )
      }

      response.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          suspended: user.suspended,
          suspensionReason:
            user.suspensionReason,
          suspendedAt:
            user.suspendedAt,
        },
      })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// FORGOT PASSWORD
// =========================================================

router.post(
  '/auth/forgot-password',
  async (request, response, next) => {
    try {
      const input =
        validateForgotPassword(
          request.body,
        )

      const user =
        await findUserByEmail(
          input.email,
        )

      /*
       * Always return the same response,
       * whether the account exists or not.
       *
       * This prevents email enumeration.
       */

      if (!user) {
        response.json({
          message:
            'If an account exists for this email, a password reset link has been sent.',
        })

        return
      }


      /*
       * Remove any previous reset tokens
       * for this account.
       */

      await deletePasswordResetTokensForUser(
        user.id,
      )


      /*
       * Reset links are valid for 30 minutes.
       */

      const expiresAt =
        new Date(
          Date.now() +
            30 * 60 * 1000,
        )


      const resetToken =
        await createPasswordResetToken({
          userId: user.id,
          expiresAt,
        })


      const resetUrl =
        `${env.clientOrigin}/reset-password?token=${encodeURIComponent(
          resetToken,
        )}`


      await sendPasswordResetEmail({
        to: user.email,
        resetUrl,
      })


      response.json({
        message:
          'If an account exists for this email, a password reset link has been sent.',
      })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// RESET PASSWORD
// =========================================================

router.post(
  '/auth/reset-password',
  async (request, response, next) => {
    try {
      const input =
        validateResetPassword(
          request.body,
        )

      const resetRecord =
        await findPasswordResetToken(
          input.token,
        )

      if (!resetRecord) {
        throw createHttpError(
          400,
          'INVALID_OR_EXPIRED_RESET_TOKEN',
          'This password reset link is invalid or has expired.',
        )
      }


      const passwordHash =
        await hashPassword(
          input.password,
        )


      const updatedUser =
        await updateUserPassword(
          resetRecord.userId,
          passwordHash,
        )


      if (!updatedUser) {
        throw createHttpError(
          400,
          'RESET_ACCOUNT_NOT_FOUND',
          'The account associated with this password reset link could not be found.',
        )
      }


      /*
       * Make the reset link single-use.
       */

      await deletePasswordResetToken(
        input.token,
      )


      response.json({
        message:
          'Password has been reset successfully.',
      })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// LOGOUT
// =========================================================

router.post(
  '/auth/logout',
  requireAuth,
  async (request, response, next) => {
    try {
      // Mark user offline when they explicitly log out
      await setUserOffline(
        request.user.id,
      )

      response.json({
        status: 'ok',
      })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// CURRENT USER
// =========================================================

router.get(
  '/auth/me',
  requireAuth,
  (request, response) => {
    response.json({
      user: request.user,
    })
  },
)

// =========================================================
// ADMIN CONTACT
// =========================================================
//
// This endpoint intentionally does not require authentication.
// The Admin contact email is public support information and
// is used by the MarketPalce Assistant.
//

router.get(
  '/auth/admin-contact',
  async (request, response, next) => {
    try {
      const email =
        await findAdminEmail()

      if (!email) {
        throw createHttpError(
          404,
          'ADMIN_CONTACT_NOT_FOUND',
          'MarketPalce Admin contact information is currently unavailable.',
        )
      }

      response.json({
        email,
      })
    } catch (error) {
      next(error)
    }
  },
)

// =========================================================
// DASHBOARD COLOR
// =========================================================
//
// Allows authenticated Buyers and Creators to save their
// personal dashboard accent color.
//
// Admin accounts are intentionally excluded.
//

router.put(
  '/auth/dashboard-color',
  requireAuth,
  requireRole(
    USER_ROLES.BUYER,
    USER_ROLES.CREATOR,
  ),
  async (request, response, next) => {
    try {
      const color =
        request.body?.color

      if (
        typeof color !== 'string' ||
        color.trim() === ''
      ) {
        throw createHttpError(
          400,
          'INVALID_DASHBOARD_COLOR',
          'Dashboard color is required.',
        )
      }

      const updatedUser =
        await updateUserDashboardColor(
          request.user.id,
          color.trim(),
        )

      if (!updatedUser) {
        throw createHttpError(
          404,
          'USER_NOT_FOUND',
          'User could not be found.',
        )
      }

      response.json({
        user: updatedUser,
      })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// ONLINE HEARTBEAT
// =========================================================

router.post(
  '/auth/heartbeat',
  requireAuth,
  async (request, response, next) => {
    try {
      const user =
        await setUserOnline(
          request.user.id,
        )

      response.json({
        user,
      })
    } catch (error) {
      next(error)
    }
  },
)


// =========================================================
// ADMIN CHECK
// =========================================================

router.get(
  '/auth/admin-check',
  requireAuth,
  requireRole(
    USER_ROLES.ADMIN,
  ),
  (request, response) => {
    response.json({
      status: 'ok',
      role: request.user.role,
    })
  },
)


// =========================================================
// ADMIN PROFILE IMAGE
// =========================================================

router.post(
  '/auth/profile-image',
  requireAuth,
  requireRole(USER_ROLES.ADMIN),
  adminProfileImageUpload,
  async (request, response, next) => {
    try {
      if (!request.file) {
        throw createHttpError(
          400,
          'PROFILE_IMAGE_REQUIRED',
          'Please select a profile image.',
        )
      }

      const profileImage =
        `/uploads/profile-images/${request.file.filename}`

      const updatedUser =
        await updateUserProfileImage(
          request.user.id,
          profileImage,
        )

      if (!updatedUser) {
        throw createHttpError(
          404,
          'USER_NOT_FOUND',
          'Admin account could not be found.',
        )
      }

      response.json({
        message: 'Profile picture updated successfully.',
        user: updatedUser,
      })
    } catch (error) {
      next(error)
    }
  },
)



export default router