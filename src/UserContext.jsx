import { createContext, useContext, useState } from 'react'

const UserContext = createContext()

export function UserProvider({ children }) {
  const [user, setUser] = useState({
    name: '',
    email: '',
    phone: '',
    location: 'Cebu, Philippines',
    photoURL: null,
    avatarUrl: ''
  })

  const updateUser = (updates) => {
    console.log('🔄 UserContext updateUser called with:', updates)
    setUser(prev => {
      const newUser = { ...prev, ...updates }
      console.log('✅ UserContext updated from:', prev, 'to:', newUser)
      return newUser
    })
  }

  const getInitials = (fullName) => {
    const names = fullName.trim().split(' ')
    if (names.length === 1) return names[0].charAt(0).toUpperCase()
    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
  }

  const formatName = (name) => {
    if (!name) return ''
    return name
      .trim()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ')
  }

  return (
    <UserContext.Provider value={{ user, updateUser, getInitials, formatName }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
