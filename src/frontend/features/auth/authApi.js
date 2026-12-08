import { apiRequest } from '../../../services/apiClient.js'


export function registerUser(input) {
  return apiRequest(
    '/auth/register',
    {
      method: 'POST',
      body: input,
    },
  )
}


export function loginUser(input) {
  return apiRequest(
    '/auth/login',
    {
      method: 'POST',
      body: input,
    },
  )
}


export function requestPasswordReset(input) {
  return apiRequest(
    '/auth/forgot-password',
    {
      method: 'POST',
      body: input,
    },
  )
}


export function resetPassword(input) {
  return apiRequest(
    '/auth/reset-password',
    {
      method: 'POST',
      body: input,
    },
  )
}


export function logoutUser(token) {
  return apiRequest(
    '/auth/logout',
    {
      method: 'POST',
      token,
    },
  )
}


export function getCurrentUser(token) {
  return apiRequest(
    '/auth/me',
    {
      token,
    },
  )
}


export function getSuspensionStatus(token) {
  return apiRequest(
    '/auth/suspension-status',
    {
      token,
    },
  )
}


export function sendHeartbeat(token) {
  return apiRequest(
    '/auth/heartbeat',
    {
      method: 'POST',
      token,
    },
  )
}


export function checkAdminAccess(token) {
  return apiRequest(
    '/auth/admin-check',
    {
      token,
    },
  )
}

export function updateDashboardColor(
  token,
  color,
) {
  return apiRequest(
    '/auth/dashboard-color',
    {
      method: 'PUT',
      token,
      body: {
        color,
      },
    },
  )
}


export function uploadAdminProfileImage(
  token,
  imageFile,
) {
  const formData = new FormData()

  formData.append(
    'profileImage',
    imageFile,
  )

  return apiRequest(
    '/auth/profile-image',
    {
      method: 'POST',
      token,
      body: formData,
    },
  )
}
