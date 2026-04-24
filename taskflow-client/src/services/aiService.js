import api from './api.js'   // Axios instance with JWT interceptor

export const aiService = {
    // Goal breakdown — returns structured task list
    breakdown: (goal, deadline, context) =>
        api.post('/ai/breakdown', { goal, deadline, context }),

    // Smart schedule
    schedule: (preferences = {}) =>
        api.post('/ai/schedule', preferences),

    // Insights
    insights: () =>
        api.get('/ai/insights'),

    // Plan
    plan: (type = 'day') =>
        api.post('/ai/plan', { type }),

    /**
     * Streaming chat — uses fetch with SSE.
     * Calls onChunk(text) for each token, onDone() when finished.
     * Returns a cleanup function to abort the stream.
     */
    chatStream(messages, onChunk, onDone, onError) {
        const token = localStorage.getItem('accessToken')
        const ctrl = new AbortController()

        fetch('/api/ai/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ messages }),
            signal: ctrl.signal,
        })
            .then(async (res) => {
                if (!res.ok) {
                    const errorData = await res.json()
                    throw new Error(errorData.message || `HTTP ${res.status}`)
                }
                const reader = res.body.getReader()
                const decoder = new TextDecoder()

                while (true) {
                    const { done, value } = await reader.read()
                    if (done) break

                    const lines = decoder.decode(value).split('\n')
                    for (const line of lines) {
                        if (!line.startsWith('data: ')) continue
                        const payload = line.slice(6)
                        if (payload === '[DONE]') { onDone(); return }
                        try {
                            const { text, error } = JSON.parse(payload)
                            if (error) onError(error)
                            else if (text) onChunk(text)
                        } catch { }
                    }
                }
            })
            .catch((err) => { if (err.name !== 'AbortError') onError(err.message) })

        return () => ctrl.abort()   // call this to cancel mid-stream
    }
}
