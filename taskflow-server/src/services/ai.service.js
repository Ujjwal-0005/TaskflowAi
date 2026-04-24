import { getModel, getChatModel } from '../config/gemini.js'
import Task from '../models/Task.model.js'
import { ApiError } from '../utils/apiError.js'
import { cacheAside } from './cache.service.js'

// ─── UTILITY: safe JSON parse from Gemini response ───────────────────────────
function parseJSON(text) {
  // Gemini sometimes wraps output in ```json ... ``` fences — strip them
  const clean = text.replace(/```(?:json)?|```/g, '').trim()
  try { return JSON.parse(clean) }
  catch { throw new ApiError(502, 'AI returned malformed JSON — try again') }
}

// ─── FALLBACK: Mock data when API key is invalid ────────────────────────────
function generateMockBreakdown(goal) {
  return {
    tasks: [
      {
        title: `Research: ${goal}`,
        description: `Gather information and resources related to "${goal}". Look for best practices, tools, and existing solutions.`,
        priority: 'high',
        estimatedMinutes: 120,
        order: 1,
        tags: ['research', 'planning'],
        suggestedDueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: `Plan: ${goal}`,
        description: `Create a detailed action plan based on your research. Define milestones and key deliverables.`,
        priority: 'high',
        estimatedMinutes: 90,
        order: 2,
        tags: ['planning'],
        suggestedDueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: `Execute: ${goal}`,
        description: `Implement your plan. Break down this phase into smaller sub-tasks as you go.`,
        priority: 'medium',
        estimatedMinutes: 240,
        order: 3,
        tags: ['execution'],
        suggestedDueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        title: `Review & Iterate`,
        description: `Review progress, gather feedback, and make improvements.`,
        priority: 'medium',
        estimatedMinutes: 60,
        order: 4,
        tags: ['review'],
        suggestedDueDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
    summary: `Breaking down "${goal}" into a structured approach with research, planning, execution, and review phases.`,
    totalEstimatedHours: 8.5,
  }
}

// ─── UTILITY: Handle Gemini API errors ───────────────────────────────────────
function handleGeminiError(error) {
  console.error('[Gemini API Error]', error.message || error)

  // If 404, API key is likely invalid - use fallback
  if (error.message?.includes('404') || error.message?.includes('not found')) {
    console.warn('⚠️  Gemini API key invalid or unauthorized — using fallback mode')
    return 'FALLBACK'
  }

  // Check for API key issues
  if (error.message?.includes('API key') || error.message?.includes('401')) {
    throw new ApiError(503, 'AI service authentication failed — please check your GEMINI_API_KEY in .env')
  }

  // Check for model availability
  if (error.message?.includes('not supported')) {
    throw new ApiError(503, 'AI model not supported for streaming')
  }

  // Generic error
  throw new ApiError(503, 'AI service error — please try again')
}

// ─── 1. GOAL → TASK BREAKDOWN ────────────────────────────────────────────────
export async function breakdownGoal({ goal, deadline, context }) {
  const prompt = `
You are a senior productivity expert. Break this goal into actionable tasks.

Goal: "${goal}"
Deadline: ${deadline || 'not specified'}
Context: ${context || 'none'}

Return ONLY valid JSON (no markdown) matching this exact schema:
{
  "tasks": [
    {
      "title": "string (max 100 chars)",
      "description": "string (1-2 sentences)",
      "priority": "low|medium|high|urgent",
      "estimatedMinutes": number,
      "order": number,
      "tags": ["string"],
      "suggestedDueDate": "ISO8601 or null"
    }
  ],
  "summary": "string — why this breakdown makes sense",
  "totalEstimatedHours": number
}

Rules:
- 3 to 10 tasks maximum
- Order tasks by logical sequence (dependencies first)
- Be specific — avoid vague tasks like "do research"
- suggestedDueDate must be between today and the deadline
`

  try {
    const result = await getModel().generateContent(prompt)
    return parseJSON(result.response.text())
  } catch (error) {
    const fallbackMode = handleGeminiError(error)
    if (fallbackMode === 'FALLBACK') {
      return generateMockBreakdown(goal)
    }
    throw error
  }
}

// ─── FALLBACK: Mock schedule data ────────────────────────────────────────────
function generateMockSchedule(tasks) {
  if (!tasks || tasks.length === 0) {
    return { schedule: [], message: 'No pending tasks to schedule' }
  }

  const today = new Date()
  const schedule = []
  let timeSlot = 9 // Start at 9 AM

  tasks.slice(0, 5).forEach((task, index) => {
    const taskDuration = Math.min(task.estimatedMinutes || 60, 120) // Cap at 2 hours
    const hours = Math.ceil(taskDuration / 60)

    schedule.push({
      taskId: task._id?.toString(),
      taskTitle: task.title,
      suggestedDate: new Date(today.getTime() + index * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      suggestedTime: `${String(Math.min(timeSlot, 17)).padStart(2, '0')}:00`,
      durationMinutes: taskDuration,
      reasoning: `${task.priority || 'medium'} priority task - scheduled for optimal focus time`,
    })

    timeSlot += hours + 1 // Add buffer
    if (timeSlot > 17) timeSlot = 9 // Reset to morning next day
  })

  return {
    schedule,
    insights: [
      'Focus on high-priority tasks during peak hours',
      'Take short breaks between tasks for better productivity',
      'Review your progress at the end of each day',
    ],
  }
}

// ─── 2. SMART SCHEDULING ────────────────────────────────────────────────────
export async function scheduleTasksSmart(userId, preferences) {
  const pending = await Task.find({
    user: userId,
    status: { $in: ['todo', 'in-progress'] },
    isArchived: false,
  }).select('title priority estimatedMinutes dueDate tags').lean()

  if (!pending.length) return { schedule: [], message: 'No pending tasks to schedule' }

  const prompt = `
You are a time-management AI. Create an optimal daily schedule.

Pending tasks (JSON):
${JSON.stringify(pending, null, 2)}

User preferences:
- Work hours: ${preferences.workStart || '09:00'} to ${preferences.workEnd || '18:00'}
- Peak focus time: ${preferences.peakHours || 'morning'}
- Today's date: ${new Date().toISOString().split('T')[0]}

Return ONLY valid JSON:
{
  "schedule": [
    {
      "taskId": "string",
      "taskTitle": "string",
      "suggestedDate": "YYYY-MM-DD",
      "suggestedTime": "HH:MM",
      "durationMinutes": number,
      "reasoning": "string"
    }
  ],
  "insights": ["string"]
}

Rules:
- Schedule urgent tasks first
- Batch similar tasks (same tags) together
- Leave 20% buffer between tasks
- Don't schedule past the task's dueDate
`

  try {
    const result = await getModel().generateContent(prompt)
    return parseJSON(result.response.text())
  } catch (error) {
    const fallbackMode = handleGeminiError(error)
    if (fallbackMode === 'FALLBACK') {
      return generateMockSchedule(pending)
    }
    throw error
  }
}

// ─── 3. CHAT ASSISTANT (streaming) ───────────────────────────────────────────
// Returns the raw streamResult so the controller can pipe SSE to the client
// In fallback mode, returns a mock stream generator
export async function chatStream(userId, messages) {
  // Fetch user's task context to ground the AI
  const recentTasks = await Task.find({ user: userId, isArchived: false })
    .select('title status priority dueDate')
    .sort({ updatedAt: -1 })
    .limit(10)
    .lean()

  const systemPrompt = `
You are TaskFlow AI — a smart productivity assistant embedded in a task management app.
You have access to the user's current tasks (below). Be concise, helpful, and proactive.
Always suggest concrete next actions. Use markdown for formatting when helpful.

Current tasks context:
${JSON.stringify(recentTasks, null, 2)}

Today: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
`

  try {
    const model = getChatModel()
    const chat = model.startChat({
      history: [
        { role: 'user', parts: [{ text: systemPrompt }] },
        { role: 'model', parts: [{ text: 'Understood. I\'m ready to help you stay productive!' }] },
        // Inject prior conversation turns
        ...messages.slice(0, -1).map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }],
        })),
      ],
    })

    const lastMessage = messages.at(-1).content
    const streamResult = await chat.sendMessageStream(lastMessage)

    // Wrap the real stream to catch errors
    return {
      [Symbol.asyncIterator]: async function* () {
        try {
          for await (const chunk of streamResult) {
            yield { text: () => chunk.text() }
          }
        } catch (streamError) {
          const fallbackMode = handleGeminiError(streamError)
          if (fallbackMode === 'FALLBACK') {
            // Yield mock response chunks
            const mockResponse = `I appreciate your message! Based on your current tasks, I'd recommend focusing on your highest-priority items first. Keep up the great work! 

**Tips for better productivity:**
- Break down large tasks into smaller, manageable steps
- Set realistic deadlines
- Take regular breaks
- Review your progress daily

Feel free to ask me for help with task planning or scheduling!`

            for (let i = 0; i < mockResponse.length; i += 10) {
              yield { text: () => mockResponse.slice(i, i + 10) }
            }
          } else {
            throw streamError
          }
        }
      }
    }
  } catch (error) {
    const fallbackMode = handleGeminiError(error)
    if (fallbackMode === 'FALLBACK') {
      // Return a mock streaming response if initialization fails
      const mockResponse = `I appreciate your message! Based on your current tasks, I'd recommend focusing on your highest-priority items first. Keep up the great work! 

**Tips for better productivity:**
- Break down large tasks into smaller, manageable steps
- Set realistic deadlines
- Take regular breaks
- Review your progress daily

Feel free to ask me for help with task planning or scheduling!`

      // Create a generator that yields the response in chunks
      return {
        async *[Symbol.asyncIterator]() {
          for (let i = 0; i < mockResponse.length; i += 10) {
            yield { text: () => mockResponse.slice(i, i + 10) }
          }
        },
      }
    }
    throw error
  }
}

// ─── 4. PRODUCTIVITY INSIGHTS ────────────────────────────────────────────────
export async function generateInsights(userId) {
  return cacheAside(`ai:insights:${userId}`, async () => {
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const [completed, overdue, byPriority] = await Promise.all([
      Task.find({ user: userId, status: 'done', completedAt: { $gte: oneWeekAgo } })
        .select('title completedAt estimatedMinutes actualMinutes tags').lean(),
      Task.find({ user: userId, status: { $ne: 'done' }, dueDate: { $lt: new Date() }, isArchived: false })
        .select('title dueDate priority').lean(),
      Task.aggregate([
        { $match: { user: userId, isArchived: false } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
    ])

    const prompt = `
Analyze this user's productivity data and generate actionable insights.

Completed this week (${completed.length} tasks):
${JSON.stringify(completed.slice(0, 15), null, 2)}

Overdue tasks (${overdue.length}):
${JSON.stringify(overdue.slice(0, 10), null, 2)}

Tasks by priority: ${JSON.stringify(byPriority)}

Return ONLY valid JSON:
{
  "score": number (0-100, productivity score),
  "trend": "improving|stable|declining",
  "insights": [
    { "type": "strength|warning|suggestion", "title": "string", "detail": "string" }
  ],
  "focusAreas": ["string"],
  "nextWeekPlan": "string (2-3 sentence recommendation)"
}

Be honest and specific. Score 0-100 based on completion rate, overdue ratio, and consistency.
`

    const result = await getModel().generateContent(prompt)
    return parseJSON(result.response.text())
  }, 60 * 60)  // cache 1 hour — expensive aggregate + AI call
}

// ─── 5. DAILY / WEEKLY PLAN ───────────────────────────────────────────────────
export async function generatePlan(userId, type = 'day') {
  const now = new Date()
  const limit = type === 'day'
    ? new Date(now.setHours(23, 59, 59))
    : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const tasks = await Task.find({
    user: userId,
    isArchived: false,
    status: { $in: ['todo', 'in-progress'] },
    $or: [{ dueDate: { $lte: limit } }, { dueDate: null }],
  }).select('title priority estimatedMinutes dueDate tags category').lean()

  const prompt = `
Create a focused ${type === 'day' ? 'daily' : 'weekly'} work plan.

Available tasks:
${JSON.stringify(tasks, null, 2)}

Date: ${new Date().toISOString().split('T')[0]}

Return ONLY valid JSON:
{
  "plan": [
    {
      "timeBlock": "string (e.g. '09:00-10:30')",
      "taskTitle": "string",
      "taskId":    "string",
      "focus":     "string (what to accomplish in this block)"
    }
  ],
  "dailyTheme":  "string (the main objective for today)",
  "motivationalNote": "string (brief, genuine encouragement)"
}
`

  const result = await getModel().generateContent(prompt)
  return parseJSON(result.response.text())
}