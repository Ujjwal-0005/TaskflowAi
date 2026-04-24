import { asyncHandler } from '../middleware/asyncHandler.js'
import { ApiResponse } from '../utils/apiResponse.js'
import * as aiService from '../services/ai.service.js'

export const breakdown = asyncHandler(async (req, res) => {
    const result = await aiService.breakdownGoal(req.body)
    res.json(new ApiResponse(200, result))
})

export const schedule = asyncHandler(async (req, res) => {
    const result = await aiService.scheduleTasksSmart(req.user._id, req.body)
    res.json(new ApiResponse(200, result))
})

export const insights = asyncHandler(async (req, res) => {
    const result = await aiService.generateInsights(req.user._id)
    res.json(new ApiResponse(200, result))
})

export const plan = asyncHandler(async (req, res) => {
    const result = await aiService.generatePlan(req.user._id, req.body.type)
    res.json(new ApiResponse(200, result))
})

// SSE streaming — chat is the only endpoint that streams
export const chat = asyncHandler(async (req, res) => {
    const { messages } = req.body

    if (!Array.isArray(messages) || !messages.length) {
        return res.status(400).json({ message: 'messages array required' })
    }

    // Set SSE headers before any data flows
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()

    try {
        const streamResult = await aiService.chatStream(req.user._id, messages)

        // Handle both real Gemini streams and mock streams
        const iterator = streamResult.stream || streamResult

        // Pipe each chunk as an SSE event
        for await (const chunk of iterator) {
            const text = typeof chunk.text === 'function' ? chunk.text() : chunk.text
            if (text) res.write(`data: ${JSON.stringify({ text })}\n\n`)
        }

        // Signal completion to the client
        res.write('data: [DONE]\n\n')
        res.end()
    } catch (err) {
        console.error('[Chat Stream Error]', err.message)
        res.write(`data: ${JSON.stringify({ error: 'Failed to generate response' })}\n\n`)
        res.end()
    }
})