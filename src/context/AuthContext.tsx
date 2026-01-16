import React, { createContext, useState, useContext, useEffect } from 'react';
import { User, UserRole, AuthContextType } from '../types';
import toast from 'react-hot-toast';
import * as api from '../api/api';
import { connectSocket, disconnectSocket, getSocket } from '../lib/socket';

// Create Auth Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Local storage keys
const USER_STORAGE_KEY = 'business_nexus_user';
const TOKEN_KEY = 'business_nexus_token';

// Auth Provider Component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for stored token on initial load
  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        try {
          const me = await api.users.me()
          setUser(me)
          // Connect socket if available
          try { connectSocket(me.id) } catch (e) {}
        } catch (err) {
          localStorage.removeItem(TOKEN_KEY)
        }
      }
      setIsLoading(false)
    }
    init()
  }, []);

  const login = async (email: string, password: string, role: UserRole): Promise<void> => {
    setIsLoading(true)
    try {
      const res: any = await api.auth.login(email, password, role)
      localStorage.setItem(TOKEN_KEY, res.token)
      setUser(res.user)
      toast.success('Successfully logged in!')
      try { connectSocket(res.user.id) } catch (e) {}
    } catch (err: any) {
      const msg = (err && err.message) || ''
      if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('networkerror') || msg.toLowerCase().includes('ecoff')) {
        toast.error('Cannot reach backend. Make sure the server at http://localhost:4000 is running')
        throw new Error('Cannot reach backend')
      }
      toast.error(err.message || 'Login failed')
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (name: string, email: string, password: string, role: UserRole): Promise<void> => {
    setIsLoading(true)
    try {
      const res: any = await api.auth.register(name, email, password, role)
      localStorage.setItem(TOKEN_KEY, res.token)
      setUser(res.user)
      toast.success('Account created successfully!')
      try { connectSocket(res.user.id) } catch (e) {}
    } catch (err: any) {
      toast.error(err.message || 'Registration failed')
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const forgotPassword = async (email: string): Promise<void> => {
    try {
      const res: any = await api.auth.forgot(email)
      // For testing, show the token in a toast (would be emailed in real app)
      toast.success('Reset token generated (check response)')
      // Optionally copy token to clipboard or log - we'll log to console for developer convenience
      console.info('Password reset token (test):', res.token)
    } catch (err: any) {
      toast.error(err.message || 'Failed to request reset')
      throw err
    }
  }

  const resetPassword = async (token: string, newPassword: string): Promise<void> => {
    try {
      await api.auth.reset(token, newPassword)
      toast.success('Password reset successfully')
    } catch (err: any) {
      toast.error(err.message || 'Failed to reset password')
      throw err
    }
  }

  const changePassword = async (userId: string, currentPassword: string, newPassword: string): Promise<void> => {
    try {
      await api.users.changePassword(userId, currentPassword, newPassword)
      toast.success('Password updated successfully')
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password')
      throw err
    }
  }

  const logout = (): void => {
    setUser(null)
    localStorage.removeItem(TOKEN_KEY)
    disconnectSocket()
    toast.success('Logged out successfully')
  }

  // Update user profile
  const updateProfile = async (userId: string, updates: Partial<User>): Promise<void> => {
    try {
      const updated = await api.users.update(userId, updates)
      if (user?.id === userId) setUser(updated)
      toast.success('Profile updated successfully')
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile')
      throw err
    }
  }

  const uploadAvatar = async (userId: string, file: File): Promise<void> => {
    try {
      const updated = await api.users.uploadAvatar(userId, file)
      if (user?.id === userId) setUser(updated)
      toast.success('Profile photo updated')
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload avatar')
      throw err
    }
  }

  const value = {
    user,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    updateProfile,
    uploadAvatar,
    changePassword,
    isAuthenticated: !!user,
    isLoading
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook for using auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};