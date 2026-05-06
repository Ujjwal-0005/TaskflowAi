import { useState, useRef, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import api from '@/services/api'
import toast from 'react-hot-toast'
import { Mail, User, Lock, Eye, EyeOff, Camera, Save, X } from 'lucide-react'

export default function Profile() {
    const { user, updateUser } = useAuthStore()
    const [isEditing, isSetEditing] = useState(false)
    const [showPasswordForm, setShowPasswordForm] = useState(false)
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const fileInputRef = useRef(null)

    // Edit profile form
    const [formData, setFormData] = useState({
        name: user?.name || '',
        theme: user?.theme || 'dark',
        timezone: user?.timezone || 'UTC',
    })

    // Password form
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    })

    // Update form data when user changes
    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || '',
                theme: user.theme || 'dark',
                timezone: user.timezone || 'UTC',
            })
        }
    }, [user])

    // Handle profile form changes
    const handleFormChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    // Handle password form changes
    const handlePasswordChange = (e) => {
        const { name, value } = e.target
        setPasswordForm(prev => ({ ...prev, [name]: value }))
    }

    // Handle profile photo upload
    const handlePhotoUpload = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return

        // Validate file type
        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file')
            return
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image must be less than 5MB')
            return
        }

        setLoading(true)
        try {
            // Create an image element to compress
            const img = new Image()
            const reader = new FileReader()

            reader.onloadend = async () => {
                img.src = reader.result
                img.onload = async () => {
                    // Compress image using canvas
                    const canvas = document.createElement('canvas')
                    let width = img.width
                    let height = img.height

                    // Limit dimensions to 500x500 max
                    const maxDim = 500
                    if (width > height) {
                        if (width > maxDim) {
                            height *= maxDim / width
                            width = maxDim
                        }
                    } else {
                        if (height > maxDim) {
                            width *= maxDim / height
                            height = maxDim
                        }
                    }

                    canvas.width = width
                    canvas.height = height

                    const ctx = canvas.getContext('2d')
                    ctx.drawImage(img, 0, 0, width, height)

                    // Convert to base64 with compression
                    const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8)

                    // Send to API
                    const { data } = await api.patch('/users/me', { avatar: compressedBase64 })
                    updateUser({ avatar: data.data.user.avatar })
                    toast.success('Profile photo updated successfully')
                }
            }

            reader.readAsDataURL(file)
        } catch (error) {
            console.error('Upload error:', error)
            toast.error(error.response?.data?.message || 'Failed to update photo')
        } finally {
            setLoading(false)
            // Reset file input
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    // Submit profile update
    const handleSubmitProfile = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const { data } = await api.patch('/users/me', formData)
            updateUser(data.data.user)
            isSetEditing(false)
            toast.success('Profile updated successfully')
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update profile')
        } finally {
            setLoading(false)
        }
    }

    // Submit password change
    const handleSubmitPassword = async (e) => {
        e.preventDefault()

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            toast.error('Passwords do not match')
            return
        }

        if (passwordForm.newPassword.length < 8) {
            toast.error('Password must be at least 8 characters')
            return
        }

        setLoading(true)
        try {
            await api.post('/auth/change-password', {
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
            })
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
            setShowPasswordForm(false)
            toast.success('Password changed successfully')
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to change password')
        } finally {
            setLoading(false)
        }
    }

    if (!user) {
        return <div className="p-6 text-center">Loading...</div>
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">
                        Profile Settings
                    </h1>
                    <p className="text-slate-400 mt-2">Manage your account and preferences</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Profile Card */}
                    <div className="lg:col-span-1">
                        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 sticky top-8">
                            {/* Profile Photo */}
                            <div className="mb-6">
                                <div className="relative w-48 h-48 mx-auto">
                                    <div className="w-full h-full rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500 to-cyan-500 p-1 group">
                                        <div className="w-full h-full bg-slate-800 rounded-2xl flex items-center justify-center overflow-hidden">
                                            {user.avatar ? (
                                                <img
                                                    src={user.avatar}
                                                    alt={user.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <User className="w-24 h-24 text-slate-600" />
                                            )}
                                        </div>
                                    </div>

                                    {/* Upload button */}
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={loading}
                                        className="absolute bottom-0 right-0 bg-gradient-to-r from-blue-500 to-cyan-500 p-3 rounded-full shadow-lg hover:shadow-xl hover:scale-110 transition-all duration-300 disabled:opacity-50"
                                        title="Change profile photo"
                                    >
                                        <Camera className="w-5 h-5 text-white" />
                                    </button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handlePhotoUpload}
                                        className="hidden"
                                        disabled={loading}
                                    />
                                </div>
                            </div>

                            {/* User Info */}
                            <div className="text-center mb-8 border-t border-slate-700/50 pt-6">
                                <h2 className="text-2xl font-bold text-white mb-2">{user.name}</h2>
                                <p className="text-slate-400 text-sm mb-4">{user.email}</p>

                                {/* Stats */}
                                <div className="grid grid-cols-3 gap-4 my-6">
                                    <div className="bg-slate-700/30 rounded-lg p-3">
                                        <div className="text-2xl font-bold text-blue-400">{user.stats?.tasksCompleted || 0}</div>
                                        <div className="text-xs text-slate-400">Tasks Done</div>
                                    </div>
                                    <div className="bg-slate-700/30 rounded-lg p-3">
                                        <div className="text-2xl font-bold text-cyan-400">{user.stats?.streakDays || 0}</div>
                                        <div className="text-xs text-slate-400">Day Streak</div>
                                    </div>
                                    <div className="bg-slate-700/30 rounded-lg p-3">
                                        <div className="text-2xl font-bold text-purple-400">{Math.round(user.stats?.totalFocusTime / 60 || 0)}</div>
                                        <div className="text-xs text-slate-400">Hours</div>
                                    </div>
                                </div>

                                <div className="space-y-2 text-sm">
                                    <p className="text-slate-400">
                                        <span className="text-slate-500">Joined:</span> {new Date(user.createdAt).toLocaleDateString()}
                                    </p>
                                    <p className="text-slate-400">
                                        <span className="text-slate-500">Last active:</span> {new Date(user.lastActiveAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            {/* Role Badge */}
                            <div className="bg-slate-700/30 rounded-lg p-3 text-center">
                                <span className="inline-block bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-4 py-1 rounded-full text-sm font-semibold capitalize">
                                    {user.role}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Forms */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Edit Profile Form */}
                        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8">
                            <div className="flex justify-between items-center mb-6 pb-6 border-b border-slate-700/50">
                                <h3 className="text-xl font-bold text-white">Personal Information</h3>
                                {!isEditing && (
                                    <button
                                        onClick={() => {
                                            isSetEditing(true)
                                            setFormData({
                                                name: user.name,
                                                theme: user.theme,
                                                timezone: user.timezone,
                                            })
                                        }}
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-300 flex items-center gap-2"
                                    >
                                        <User className="w-4 h-4" />
                                        Edit Profile
                                    </button>
                                )}
                            </div>

                            {isEditing ? (
                                <form onSubmit={handleSubmitProfile} className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">Name</label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleFormChange}
                                            className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                            placeholder="Your name"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-300 mb-2">Theme</label>
                                            <select
                                                name="theme"
                                                value={formData.theme}
                                                onChange={handleFormChange}
                                                className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                            >
                                                <option value="light">Light</option>
                                                <option value="dark">Dark</option>
                                                <option value="system">System</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-slate-300 mb-2">Timezone</label>
                                            <select
                                                name="timezone"
                                                value={formData.timezone}
                                                onChange={handleFormChange}
                                                className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                            >
                                                <option value="UTC">UTC</option>
                                                <option value="EST">EST</option>
                                                <option value="CST">CST</option>
                                                <option value="MST">MST</option>
                                                <option value="PST">PST</option>
                                                <option value="IST">IST</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="flex gap-4 pt-4">
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
                                        >
                                            <Save className="w-4 h-4" />
                                            Save Changes
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => isSetEditing(false)}
                                            className="flex-1 bg-slate-700/50 hover:bg-slate-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
                                        >
                                            <X className="w-4 h-4" />
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg">
                                        <div>
                                            <p className="text-sm text-slate-400">Name</p>
                                            <p className="text-white font-semibold">{user.name}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg">
                                        <div>
                                            <p className="text-sm text-slate-400">Email</p>
                                            <p className="text-white font-semibold flex items-center gap-2">
                                                <Mail className="w-4 h-4" />
                                                {user.email}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg">
                                        <div>
                                            <p className="text-sm text-slate-400">Theme</p>
                                            <p className="text-white font-semibold capitalize">{user.theme}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg">
                                        <div>
                                            <p className="text-sm text-slate-400">Timezone</p>
                                            <p className="text-white font-semibold">{user.timezone}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Password Reset Form */}
                        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8">
                            <div className="flex justify-between items-center mb-6 pb-6 border-b border-slate-700/50">
                                <h3 className="text-xl font-bold text-white">Security</h3>
                                {!showPasswordForm && (
                                    <button
                                        onClick={() => setShowPasswordForm(true)}
                                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-300 flex items-center gap-2"
                                    >
                                        <Lock className="w-4 h-4" />
                                        Change Password
                                    </button>
                                )}
                            </div>

                            {showPasswordForm ? (
                                <form onSubmit={handleSubmitPassword} className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">
                                            Current Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                name="currentPassword"
                                                value={passwordForm.currentPassword}
                                                onChange={handlePasswordChange}
                                                className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all pr-10"
                                                placeholder="Enter current password"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                                            >
                                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">
                                            New Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showNewPassword ? 'text' : 'password'}
                                                name="newPassword"
                                                value={passwordForm.newPassword}
                                                onChange={handlePasswordChange}
                                                className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all pr-10"
                                                placeholder="Enter new password (min 8 characters)"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowNewPassword(!showNewPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                                            >
                                                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-300 mb-2">
                                            Confirm New Password
                                        </label>
                                        <input
                                            type={showNewPassword ? 'text' : 'password'}
                                            name="confirmPassword"
                                            value={passwordForm.confirmPassword}
                                            onChange={handlePasswordChange}
                                            className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                                            placeholder="Confirm new password"
                                            required
                                        />
                                    </div>

                                    <div className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-4">
                                        <p className="text-sm text-blue-200">
                                            Password must be at least 8 characters long and different from your current password.
                                        </p>
                                    </div>

                                    <div className="flex gap-4 pt-4">
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="flex-1 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
                                        >
                                            <Lock className="w-4 h-4" />
                                            Change Password
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowPasswordForm(false)
                                                setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
                                            }}
                                            className="flex-1 bg-slate-700/50 hover:bg-slate-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
                                        >
                                            <X className="w-4 h-4" />
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="space-y-4">
                                    <div className="p-4 bg-slate-700/30 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <Lock className="w-5 h-5 text-green-400" />
                                            <div>
                                                <p className="text-sm text-slate-400">Password Status</p>
                                                <p className="text-white font-semibold">Protected</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-slate-700/30 rounded-lg p-4">
                                        <p className="text-sm text-slate-400">
                                            Your password was last changed on {new Date(user.updatedAt).toLocaleDateString()}.
                                            For security, change your password regularly.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Account Info */}
                        <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8">
                            <h3 className="text-xl font-bold text-white mb-6 pb-6 border-b border-slate-700/50">
                                Account Information
                            </h3>
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-slate-700/30 rounded-lg">
                                        <p className="text-sm text-slate-400">Account Status</p>
                                        <p className="text-white font-semibold">
                                            {user.isVerified ? '✓ Verified' : '○ Pending'}
                                        </p>
                                    </div>
                                    <div className="p-4 bg-slate-700/30 rounded-lg">
                                        <p className="text-sm text-slate-400">Onboarded</p>
                                        <p className="text-white font-semibold">
                                            {user.isOnboarded ? '✓ Yes' : '○ No'}
                                        </p>
                                    </div>
                                </div>
                                <div className="p-4 bg-slate-700/30 rounded-lg">
                                    <p className="text-sm text-slate-400">Member Since</p>
                                    <p className="text-white font-semibold">
                                        {new Date(user.createdAt).toLocaleDateString('en-US', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                        })}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
