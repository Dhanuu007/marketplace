
import { useRef, useState } from 'react'
import { useAuth } from '../../auth/useAuth.js'
import { env } from '../../../config/env.js'

export function AdminProfileImageEditor({
  className = '',
  title = 'Change profile picture',
}) {
  const { user, updateAdminProfileImage } = useAuth()

  const fileInputRef = useRef(null)

  const [isOpen, setIsOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [uploading, setUploading] = useState(false)

  const adminName =
    user?.fullName || user?.name || 'Administrator'

  const currentImage = user?.profileImage
    ? `${env.apiBaseUrl.replace(/\/api\/?$/, '')}${user.profileImage}`
    : null

  function openModal() {
    setIsOpen(true)
  }

  function closeModal() {
    if (uploading) return

    if (preview) {
      URL.revokeObjectURL(preview)
    }

    setPreview(null)
    setSelectedFile(null)
    setIsOpen(false)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0]

    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (!allowedTypes.includes(file.type)) {
      alert('Only JPG, PNG, and WebP images are allowed.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be 5 MB or smaller.')
      event.target.value = ''
      return
    }

    if (preview) {
      URL.revokeObjectURL(preview)
    }

    const imageUrl = URL.createObjectURL(file)

    setSelectedFile(file)
    setPreview(imageUrl)
  }

  async function handleSave() {
    if (!selectedFile) return

    try {
      setUploading(true)

      await updateAdminProfileImage(selectedFile)

      if (preview) {
        URL.revokeObjectURL(preview)
      }

      setPreview(null)
      setSelectedFile(null)
      setIsOpen(false)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      alert('Profile picture updated successfully.')
    } catch (error) {
      alert(
        error.message || 'Failed to update profile picture.'
      )
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      {/* PROFILE AVATAR */}
      <button
        type="button"
        className={className}
        title={title}
        onClick={openModal}
      >
        {currentImage ? (
          <img
            src={currentImage}
            alt="Admin profile"
          />
        ) : (
          <span>
            {adminName.charAt(0).toUpperCase()}
          </span>
        )}
      </button>

      {/* CENTERED PROFILE MODAL */}
      {isOpen && (
        <div
          className="admin-profile-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal()
            }
          }}
        >
          <div
            className="admin-profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-modal-title"
          >
            <button
              type="button"
              className="admin-profile-modal-close"
              onClick={closeModal}
              disabled={uploading}
              aria-label="Close"
            >
              ×
            </button>

            {/* MODAL HEADING */}
            <div className="admin-profile-modal-heading">
              <span>ACCOUNT SETTINGS</span>

              <h2 id="profile-modal-title">
                Update profile picture
              </h2>

              <p>
                Choose a clear photo for your admin profile.
              </p>
            </div>

            {/* IMAGE PREVIEW */}
            <div className="admin-profile-preview">
              {preview || currentImage ? (
                <img
                  src={preview || currentImage}
                  alt="Profile preview"
                />
              ) : (
                <span>
                  {adminName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <strong className="admin-profile-preview-name">
              {adminName}
            </strong>

            <span className="admin-profile-preview-role">
              Administrator
            </span>

            {/* FILE INPUT */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleFileChange}
            />

            <button
              type="button"
              className="admin-profile-choose-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              Choose New Photo
            </button>

            <p className="admin-profile-file-hint">
              JPG, PNG or WebP · Maximum 5 MB
            </p>

            {/* ACTION BUTTONS */}
            <div className="admin-profile-modal-actions">
              <button
                type="button"
                className="admin-profile-cancel-button"
                onClick={closeModal}
                disabled={uploading}
              >
                Cancel
              </button>

              <button
                type="button"
                className="admin-profile-save-button"
                onClick={handleSave}
                disabled={!selectedFile || uploading}
              >
                {uploading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
