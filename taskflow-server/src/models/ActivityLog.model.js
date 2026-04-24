// ActivityLog.model.js — audit trail for every meaningful action
const activityLogSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true },     // 'task.created', 'task.completed' etc.
    entity: { type: String },                        // 'Task', 'Goal'
    entityId: { type: mongoose.Schema.Types.ObjectId },
    meta: { type: mongoose.Schema.Types.Mixed },   // any extra context
    ip: { type: String },
}, { timestamps: true })

activityLogSchema.index({ user: 1, createdAt: -1 })