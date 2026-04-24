import axios from 'axios'

const api = axios.create({
    baseURL: '/api'
})

// Flag to prevent infinite refresh loops
let isRefreshing = false
let refreshSubscribers = []

// Subscribe to refresh completion
const subscribeTokenRefresh = (cb) => {
    refreshSubscribers.push(cb)
}

// Notify all pending requests of refresh completion
const onRefreshed = (token) => {
    refreshSubscribers.forEach(cb => cb(token))
    refreshSubscribers = []
}

// Attach token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// Handle token expiration with automatic refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config

        // If 401 and not already retried, try to refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
            if (isRefreshing) {
                // Token is being refreshed — queue this request
                return new Promise(resolve => {
                    subscribeTokenRefresh((newToken) => {
                        originalRequest.headers.Authorization = `Bearer ${newToken}`
                        resolve(api(originalRequest))
                    })
                })
            }

            originalRequest._retry = true
            isRefreshing = true

            try {
                // Call refresh endpoint — it uses cookies, so no token needed
                const { data } = await axios.post('/api/auth/refresh', {}, {
                    baseURL: '',  // use full URL
                    withCredentials: true,  // include cookies
                })

                const newToken = data.data.accessToken
                localStorage.setItem('accessToken', newToken)
                api.defaults.headers.common.Authorization = `Bearer ${newToken}`

                // Retry original request with new token
                originalRequest.headers.Authorization = `Bearer ${newToken}`
                isRefreshing = false
                onRefreshed(newToken)

                return api(originalRequest)
            } catch (refreshError) {
                // Refresh failed — user needs to log in again
                isRefreshing = false
                localStorage.removeItem('accessToken')
                window.location.href = '/login'
                return Promise.reject(refreshError)
            }
        }

        return Promise.reject(error)
    }
)

export default api
