import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

// Standard model — structured JSON responses
export function getModel() {
    return genAI.getGenerativeModel({
        model: 'gemini-pro',
        generationConfig: {
            temperature: 0.4,   // low = more deterministic JSON output
            topP: 0.9,
            maxOutputTokens: 2048,
        },
    })
}

// Chat model — higher temperature for natural conversation
export function getChatModel() {
    return genAI.getGenerativeModel({
        model: 'gemini-pro',
        generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            maxOutputTokens: 1024,
        },
    })
}

export default genAI