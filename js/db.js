/**
 * Bukaride Frontend API Client (Replaces localStorage demo DB)
 * Connects GitHub Pages frontend to the live Node.js/Express backend on Render.
 */

// 1. UPDATE THIS URL once Render gives you your live backend web service URL
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:4000/api'
    : 'https://bukaride-api.onrender.com/api';

const SOCKET_URL = API_BASE_URL.replace('/api', '');

/**
 * Core HTTP helper that automatically sends HTTP-Only session cookies
 * and handles JSON parsing and API error responses.
 */
async function apiRequest(endpoint, options = {}) {
    const isFormData = options.body instanceof FormData;

    const config = {
        ...options,
        credentials: 'include', // CRITICAL: Sends/receives secure HTTP-only cookies across domains
        headers: {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(options.headers || {})
        }
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || `Request failed with status ${response.status}`);
        }

        return data;
    } catch (error) {
        console.error(`API Error [${endpoint}]:`, error.message);
        throw error;
    }
}

/**
 * Bukaride Database & API Service
 */
const BukarideDB = {
    // ========================================================================
    // 1. AUTHENTICATION & SESSION MANAGEMENT
    // ========================================================================

    async register(userData) {
        // userData: { fullName, email, phone, password, role, emergencyName, emergencyPhone, tosAccepted }
        return apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    async login(email, password) {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        // Store non-sensitive UI profile state for quick rendering (Auth token stays in HTTP-only cookie)
        if (data.user) {
            sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
        }
        return data;
    },

    async logout() {
        sessionStorage.removeItem('bukaride_user');
        return apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    },

    getCurrentUser() {
        try {
            const raw = sessionStorage.getItem('bukaride_user');
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    // ========================================================================
    // 2. RIDE LIFECYCLE OPERATIONS
    // ========================================================================

    async requestRide(pickupAddress, dropoffAddress, fareAmount) {
        return apiRequest('/rides/request', {
            method: 'POST',
            body: JSON.stringify({ pickupAddress, dropoffAddress, fareAmount })
        });
    },

    async acceptRide(rideId) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/accept`, {
            method: 'PATCH'
        });
    },

    async updateRideStatus(rideId, status, cancellationReason = null) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, cancellationReason })
        });
    },

    async getMyRides() {
        return apiRequest('/rides/my-rides', { method: 'GET' });
    },

    // ========================================================================
    // 3. SECURE PAYMENT PROOFS & ADMIN REVIEWS
    // ========================================================================

    async uploadPaymentProof(rideId, amount, paymentMethod, file) {
        const formData = new FormData();
        formData.append('amount', amount);
        formData.append('paymentMethod', paymentMethod);
        formData.append('receipt', file); // Must match upload.single('receipt') on server

        return apiRequest(`/payments/${encodeURIComponent(rideId)}/proof`, {
            method: 'POST',
            body: formData
        });
    },

    async reviewPayment(paymentId, decision, rejectionReason = '') {
        // decision: 'approved' | 'rejected'
        return apiRequest(`/admin/payments/${encodeURIComponent(paymentId)}/review`, {
            method: 'PATCH',
            body: JSON.stringify({ decision, rejectionReason })
        });
    },

    // ========================================================================
    // 4. SAFETY & SOS INCIDENT REPORTING
    // ========================================================================

    async reportIncident(rideId, severity, description) {
        // severity: 'low' | 'medium' | 'high' | 'sos_emergency'
        return apiRequest('/safety/incidents', {
            method: 'POST',
            body: JSON.stringify({ rideId, severity, description })
        });
    },

    // ========================================================================
    // 5. REAL-TIME WEBSOCKETS (LIVE RIDE & SOS UPDATES)
    // ========================================================================

    connectLiveUpdates(handlers = {}) {
        if (typeof io === 'undefined') {
            console.warn('Socket.io client script not loaded in HTML.');
            return null;
        }

        const user = this.getCurrentUser();
        if (!user) return null;

        const socket = io(SOCKET_URL, { withCredentials: true });

        socket.on('connect', () => {
            socket.emit('join_room', { userId: user.id, role: user.role });
        });

        if (handlers.onNewRideRequest) {
            socket.on('ride:new_request', handlers.onNewRideRequest);
        }
        if (handlers.onRideStatusUpdated) {
            socket.on('ride:status_updated', handlers.onRideStatusUpdated);
        }
        if (handlers.onSosTriggered) {
            socket.on('safety:sos_triggered', handlers.onSosTriggered);
        }

        return socket;
    }

    /**
 * Bukaride Frontend API Client (Replaces localStorage demo DB)
 * Connects GitHub Pages frontend to the live Node.js/Express backend on Render.
 */

// 1. UPDATE THIS URL once Render gives you your live backend web service URL
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:4000/api'
    : 'https://bukaride-api.onrender.com/api';

const SOCKET_URL = API_BASE_URL.replace('/api', '');

/**
 * Core HTTP helper that automatically sends HTTP-Only session cookies
 * and handles JSON parsing and API error responses.
 */
async function apiRequest(endpoint, options = {}) {
    const isFormData = options.body instanceof FormData;

    const config = {
        ...options,
        credentials: 'include', // CRITICAL: Sends/receives secure HTTP-only cookies across domains
        headers: {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(options.headers || {})
        }
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || `Request failed with status ${response.status}`);
        }

        return data;
    } catch (error) {
        console.error(`API Error [${endpoint}]:`, error.message);
        throw error;
    }
}

/**
 * Bukaride Database & API Service
 */
const BukarideDB = {
    // ========================================================================
    // 1. AUTHENTICATION & SESSION MANAGEMENT
    // ========================================================================

    async register(userData) {
        // userData: { fullName, email, phone, password, role, emergencyName, emergencyPhone, tosAccepted }
        return apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    async login(email, password) {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        // Store non-sensitive UI profile state for quick rendering (Auth token stays in HTTP-only cookie)
        if (data.user) {
            sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
        }
        return data;
    },

    async logout() {
        sessionStorage.removeItem('bukaride_user');
        return apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    },

    getCurrentUser() {
        try {
            const raw = sessionStorage.getItem('bukaride_user');
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    // ========================================================================
    // 2. RIDE LIFECYCLE OPERATIONS
    // ========================================================================

    async requestRide(pickupAddress, dropoffAddress, fareAmount) {
        return apiRequest('/rides/request', {
            method: 'POST',
            body: JSON.stringify({ pickupAddress, dropoffAddress, fareAmount })
        });
    },

    async acceptRide(rideId) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/accept`, {
            method: 'PATCH'
        });
    },

    async updateRideStatus(rideId, status, cancellationReason = null) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, cancellationReason })
        });
    },

    async getMyRides() {
        return apiRequest('/rides/my-rides', { method: 'GET' });
    },

    // ========================================================================
    // 3. SECURE PAYMENT PROOFS & ADMIN REVIEWS
    // ========================================================================

    async uploadPaymentProof(rideId, amount, paymentMethod, file) {
        const formData = new FormData();
        formData.append('amount', amount);
        formData.append('paymentMethod', paymentMethod);
        formData.append('receipt', file); // Must match upload.single('receipt') on server

        return apiRequest(`/payments/${encodeURIComponent(rideId)}/proof`, {
            method: 'POST',
            body: formData
        });
    },

    async reviewPayment(paymentId, decision, rejectionReason = '') {
        // decision: 'approved' | 'rejected'
        return apiRequest(`/admin/payments/${encodeURIComponent(paymentId)}/review`, {
            method: 'PATCH',
            body: JSON.stringify({ decision, rejectionReason })
        });
    },

    // ========================================================================
    // 4. SAFETY & SOS INCIDENT REPORTING
    // ========================================================================

    async reportIncident(rideId, severity, description) {
        // severity: 'low' | 'medium' | 'high' | 'sos_emergency'
        return apiRequest('/safety/incidents', {
            method: 'POST',
            body: JSON.stringify({ rideId, severity, description })
        });
    },

    // ========================================================================
    // 5. REAL-TIME WEBSOCKETS (LIVE RIDE & SOS UPDATES)
    // ========================================================================

    connectLiveUpdates(handlers = {}) {
        if (typeof io === 'undefined') {
            console.warn('Socket.io client script not loaded in HTML.');
            return null;
        }

        const user = this.getCurrentUser();
        if (!user) return null;

        const socket = io(SOCKET_URL, { withCredentials: true });

        socket.on('connect', () => {
            socket.emit('join_room', { userId: user.id, role: user.role });
        });

        if (handlers.onNewRideRequest) {
            socket.on('ride:new_request', handlers.onNewRideRequest);
        }
        if (handlers.onRideStatusUpdated) {
            socket.on('ride:status_updated', handlers.onRideStatusUpdated);
        }
        if (handlers.onSosTriggered) {
            socket.on('safety:sos_triggered', handlers.onSosTriggered);
        }

        return socket;
    }
};

// Compatibility layer so existing app.js and pages.js don't crash on startup
BukarideDB.init = async function() {
    // Verify active session with backend if needed, or load cached user
    return this.getCurrentUser();
};

BukarideDB.getSession = function() {
    return this.getCurrentUser();
};

// Expose globally as both DB (expected by app.js/pages.js) and BukarideDB
window.BukarideDB = BukarideDB;
window.DB = BukarideDB;
};

// Expose globally for existing scripts (app.js, pages.js)
window.BukarideDB = BukarideDB;
