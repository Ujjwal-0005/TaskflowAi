import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['task_due', 'task_complete', 'ai_insight', 'system'], required: true },
  title: { type: String, required: true },
  body: { type: String },
  isRead: { type: Boolean, default: false, index: true },
  link: { type: String },         // deep link into the app
  meta: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true })

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 })

export default mongoose.model('Notification', notificationSchema)

