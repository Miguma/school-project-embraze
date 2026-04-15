import { XMarkIcon, UserIcon, EnvelopeIcon, PhoneIcon, MapPinIcon, ExclamationCircleIcon, LockClosedIcon } from '@heroicons/react/24/outline'
import { LogOut, Check, X } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { ref as dbRef, update } from 'firebase/database'
import { database, auth } from './firebase'
import { useUser } from './UserContext'
import { useToast } from './ToastContext'

function ProfilePanel({ isOpen, onClose, onLogout }) {
  const { user, updateUser, getInitials } = useUser()
  const { addToast } = useToast()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone)
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '')
  const fileInputRef = useRef(null)
  
  // Update local state when user prop changes
  useEffect(() => {
    setName(user.name)
    setPhone(user.phone)
    setAvatarUrl(user.avatarUrl || '')
  }, [user.name, user.phone, user.avatarUrl])
  
  // Handle photo upload
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    if (!validTypes.includes(file.type)) {
      addToast('Image: JPEG, PNG, GIF, or WebP only', 'error')
      return
    }

    // Validate file size (max 2MB)
    const maxSize = 2 * 1024 * 1024 // 2MB in bytes
    if (file.size > maxSize) {
      addToast('Image: max 2MB', 'error')
      return
    }

    // Convert to base64
    const reader = new FileReader()
    reader.onloadend = () => {
      setAvatarUrl(reader.result)
      addToast('Photo uploaded. Click Save', 'success')
    }
    reader.onerror = () => {
      addToast('Photo upload failed', 'error')
    }
    reader.readAsDataURL(file)
  }
  
  // Simulate last name change date (7 days ago for testing)
  const lastNameChange = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const canChangeName = Date.now() - lastNameChange.getTime() >= 7 * 24 * 60 * 60 * 1000
  const daysUntilChange = canChangeName ? 0 : Math.ceil((7 * 24 * 60 * 60 * 1000 - (Date.now() - lastNameChange.getTime())) / (24 * 60 * 60 * 1000))

  const handleClose = () => {
    // Reset local state to saved values on cancel
    setName(user.name)
    setPhone(user.phone)
    setAvatarUrl(user.avatarUrl || '')
    onClose()
  }

  const handleSave = () => {
    const userId = auth.currentUser?.uid
    if (!userId) return

    // Check if any changes were made
    const hasChanges = 
      name !== user.name || 
      phone !== user.phone || 
      avatarUrl !== (user.avatarUrl || '')

    if (!hasChanges) {
      addToast('No changes to save', 'info')
      return
    }

    // Update user context
    updateUser({ name, phone, avatarUrl })
    
    // Update Firebase
    const userRef = dbRef(database, `users/${userId}`)
    update(userRef, {
      name,
      phone,
      avatarUrl,
      lastUpdated: Date.now()
    })
      .then(() => {
        addToast('Profile updated', 'success')
        onClose() // Close the panel after successful save
      })
      .catch((error) => {
        console.error('Error updating profile:', error)
        addToast('Profile update failed', 'error')
      })
  }

  const handleLogout = () => {
    setShowLogoutConfirm(false)
    onClose()
    if (onLogout) onLogout()
  }

  return (
    <>
      {/* Backdrop — mobile only */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-[999] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={handleClose}
      />

      {/* Panel */}
      <div 
        className={`hidden sm:block fixed left-[68px] top-0 h-screen w-80 bg-gradient-to-b from-white to-gray-50 shadow-2xl z-[999] transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0">
            <h2 className="text-base font-semibold text-gray-900">Profile</h2>
            <button onClick={handleClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            
            {/* Profile Avatar */}
            <div className="flex flex-col items-center mb-4">
              <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                {avatarUrl ? (
                  <img 
                    src={avatarUrl} 
                    alt={name}
                    className="w-16 h-16 rounded-full shadow-lg bg-gray-100"
                  />
                ) : user.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full shadow-lg object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                    {getInitials(name)}
                  </div>
                )}
                {/* Hover overlay */}
                <div className="absolute inset-0 w-16 h-16 rounded-full bg-black/40 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                  </svg>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {avatarUrl ? 'Custom Photo' : user.photoURL ? 'Photo from Google Account' : 'Profile Avatar'}
              </p>
              <p className="text-xs text-gray-400 mt-1">Tap photo to change</p>
            </div>

            {/* Divider */}
            <div className="w-full h-px bg-gray-200 mb-4" />

            {/* Edit Form */}
            <div className="flex-1 space-y-3">
              {/* Name Field */}
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  
                  disabled={!canChangeName}
                  className={`w-full px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    canChangeName 
                      ? 'border-gray-200 focus:border-blue-500 focus:outline-none text-gray-800' 
                      : 'border-gray-200 bg-gray-100 text-gray-500 cursor-not-allowed'
                  }`}
                />
                {!canChangeName ? (
                  <p className="text-[11px] text-orange-500 mt-1">
                    You can change your name in {daysUntilChange} day{daysUntilChange !== 1 ? 's' : ''}
                  </p>
                ) : (
                  <p className="text-[11px] text-gray-400 mt-1">
                    Name can be changed once every 7 days
                  </p>
                )}
              </div>

              {/* Email Field (Read-only) */}
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Email</label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-100 text-gray-500 text-sm font-medium cursor-not-allowed"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Email is linked to your account
                </p>
              </div>

              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  
                  placeholder="+63 912 345 6789"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-blue-500 focus:outline-none text-gray-800 text-sm font-medium"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Philippine format: +63 XXX XXX XXXX
                </p>
              </div>

              {/* Location Field (Read-only) */}
              <div>
                <label className="text-xs text-gray-500 mb-1.5 block">Current Location</label>
                <input
                  type="text"
                  value={user.location}
                  disabled
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-100 text-gray-500 text-sm font-medium cursor-not-allowed"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Auto-updated via real-time tracking
                </p>
              </div>
            </div>

            {/* Save Button */}
            <button 
              onClick={handleSave}
              className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium transition-colors shadow-md mt-4 text-sm flex items-center justify-center gap-2"
            >
              Save Changes
            </button>

            {/* Logout Button */}
            <div className="relative mt-4">
              <button
                onClick={() => setShowLogoutConfirm(!showLogoutConfirm)}
                className="w-full py-2 bg-transparent hover:bg-red-50 text-red-600 rounded-full font-medium transition-all border border-red-300 hover:border-red-600 text-sm flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>

                {/* Logout Confirmation Drop-up Menu */}
                {showLogoutConfirm && (
                  <>
                    {/* Backdrop */}
                    <div 
                      className="fixed inset-0 z-[1000]" 
                      onClick={() => setShowLogoutConfirm(false)}
                    />
                    
                    {/* Menu */}
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-2xl shadow-2xl border border-gray-200 py-2 z-[1001]">
                      <div className="px-3 py-2 border-b border-gray-200">
                        <p className="text-xs font-semibold text-gray-700">Confirm Logout</p>
                      </div>
                      <div className="px-3 py-3">
                        <p className="text-xs text-gray-600 mb-3">
                          Are you sure you want to logout?
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowLogoutConfirm(false)}
                            className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-full font-medium text-sm transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleLogout}
                            className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-full font-medium text-sm transition-colors"
                          >
                            Logout
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div 
        className={`sm:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-[999] transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ maxHeight: '85vh', minHeight: '75vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-base font-semibold text-gray-900">Profile</h2>
          <button onClick={handleClose} className="p-1 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0">
          {/* Profile Avatar */}
          <div className="flex flex-col items-center mb-4">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              {avatarUrl ? (
                <img 
                  src={avatarUrl} 
                  alt={name}
                  className="w-20 h-20 rounded-full shadow-lg bg-gray-100"
                />
              ) : user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full shadow-lg object-cover"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                  {getInitials(name)}
                </div>
              )}
              {/* Hover overlay */}
              <div className="absolute inset-0 w-20 h-20 rounded-full bg-black/40 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                </svg>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {avatarUrl ? 'Custom Photo' : user.photoURL ? 'Photo from Google Account' : 'Profile Avatar'}
            </p>
            <p className="text-xs text-gray-400 mt-1">Tap photo to change</p>
          </div>

          {/* Divider */}
          <div className="w-full h-px bg-gray-200 mb-4" />

          {/* Edit Form */}
          <div className="space-y-3">
            {/* Name Field */}
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canChangeName}
                className={`w-full px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  canChangeName 
                    ? 'border-gray-200 focus:border-blue-500 focus:outline-none text-gray-800' 
                    : 'border-gray-200 bg-gray-100 text-gray-500 cursor-not-allowed'
                }`}
              />
              {!canChangeName ? (
                <p className="text-[11px] text-orange-500 mt-1">
                  You can change your name in {daysUntilChange} day{daysUntilChange !== 1 ? 's' : ''}
                </p>
              ) : (
                <p className="text-[11px] text-gray-400 mt-1">
                  Name can be changed once every 7 days
                </p>
              )}
            </div>

            {/* Email Field (Read-only) */}
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Email</label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-100 text-gray-500 text-sm font-medium cursor-not-allowed"
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Email is linked to your account
              </p>
            </div>

            {/* Phone Field */}
            {/* Phone Field */}
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                
                placeholder="+63 912 345 6789"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-blue-500 focus:outline-none text-gray-800 text-sm font-medium"
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Philippine format: +63 XXX XXX XXXX
              </p>
            </div>

            {/* Location Field (Read-only) */}
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Current Location</label>
              <input
                type="text"
                value={user.location}
                disabled
                className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-100 text-gray-500 text-sm font-medium cursor-not-allowed"
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Auto-updated via real-time tracking
              </p>
            </div>
          </div>

          {/* Save Button */}
          <button 
            onClick={handleSave}
            className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full font-medium transition-colors shadow-md mt-4 text-sm flex items-center justify-center gap-2"
          >
            Save Changes
          </button>

          {/* Logout Button */}
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="w-full py-2 bg-transparent hover:bg-red-50 text-red-600 rounded-full font-medium transition-all border border-red-300 hover:border-red-600 mt-4 mb-4 text-sm flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {/* Logout Confirmation Modal */}
        {showLogoutConfirm && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-4 rounded-t-3xl">
            <div className="bg-white rounded-2xl p-5 w-full max-w-sm">
              <h3 className="text-base font-semibold text-gray-800 mb-2">Confirm Logout</h3>
              <p className="text-sm text-gray-600 mb-4">Are you sure you want to logout?</p>
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-full font-medium transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-full font-medium transition-colors text-sm"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default ProfilePanel



