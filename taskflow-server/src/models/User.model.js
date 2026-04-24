import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema = new mongoose.Schema({
    name: {
        type: String, required: true, trim: true, maxlength: 60
    },
    email: {
        type: String, required: true, unique: true,
        lowercase: true, trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
    },
    password: {
        type: String, required: true, minlength: 8,
        select: false,  // NEVER returned in queries unless explicitly .select('+password')
    },
    avatar: { type: String, default: '' },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
    timezone: { type: String, default: 'UTC' },
    isVerified: { type: Boolean, default: false },
    isOnboarded: { type: Boolean, default: false },
    lastActiveAt: { type: Date, default: Date.now },
    preferences: {
        weekStartsOn: { type: Number, default: 0 },   // 0=Sun, 1=Mon
        dailyDigest: { type: Boolean, default: true },
        notificationsEnabled: { type: Boolean, default: true },
    },
    stats: {
        tasksCompleted: { type: Number, default: 0 },
        streakDays: { type: Number, default: 0 },
        totalFocusTime: { type: Number, default: 0 },   // minutes
    },
}, { timestamps: true })

// Hash password before save — only when modified
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return
    this.password = await bcrypt.hash(this.password, 12)
})

// Instance method — compare plain password against hash
userSchema.methods.comparePassword = async function (plain) {
    return bcrypt.compare(plain, this.password)
}

// Strip sensitive fields from any JSON serialisation
userSchema.methods.toJSON = function () {
    const obj = this.toObject()
    delete obj.password
    return obj
}

// email index already created by `{ unique: true }` in schema definition
userSchema.index({ createdAt: -1 })

export default mongoose.model('User', userSchema)