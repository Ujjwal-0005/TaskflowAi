import mongoose from 'mongoose'

const subtaskSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date },
}, { _id: true })

const taskSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', required: true, index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },

    status: {
        type: String,
        enum: ['todo', 'in-progress', 'review', 'done'],
        default: 'todo', index: true,
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium', index: true,
    },

    dueDate: { type: Date, index: true },
    completedAt: { type: Date },
    estimatedMinutes: { type: Number, min: 0 },
    actualMinutes: { type: Number, min: 0 },

    tags: [{ type: String, trim: true, lowercase: true }],
    category: { type: String, trim: true, default: 'general' },

    subtasks: [subtaskSchema],

    // Kanban board position
    order: { type: Number, default: 0 },

    // Recurring task config
    recurrence: {
        enabled: { type: Boolean, default: false },
        frequency: { type: String, enum: ['daily', 'weekly', 'monthly'] },
        interval: { type: Number, default: 1 },     // every N days/weeks/months
        endDate: { type: Date },
        parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    },

    // AI-generated metadata
    ai: {
        generatedFrom: { type: String },             // the goal prompt that spawned this
        suggestedPriority: { type: String },
        estimatedComplexity: { type: Number, min: 1, max: 5 },
        insights: [{ type: String }],
    },

    isArchived: { type: Boolean, default: false, index: true },
}, { timestamps: true })

// Compound index — most common query: user's tasks sorted by due date
taskSchema.index({ user: 1, status: 1, dueDate: 1 })
taskSchema.index({ user: 1, isArchived: 1, createdAt: -1 })
taskSchema.index({ user: 1, tags: 1 })

// Virtual: completion percentage of subtasks
taskSchema.virtual('subtaskProgress').get(function () {
    if (!this.subtasks.length) return 0
    const done = this.subtasks.filter(s => s.isCompleted).length
    return Math.round((done / this.subtasks.length) * 100)
})

export default mongoose.model('Task', taskSchema)