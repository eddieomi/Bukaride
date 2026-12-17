/**
 * Bukaride Frontend API Client (Replaces localStorage demo DB)
 * Connects GitHub Pages frontend to the live Node.js/Express backend on Render.
 */

const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:4000/api'
    : 'https://bukaride-api.onrender.com/api';

const SOCKET_URL = API_BASE_URL.replace('/api', '');

/**
 * Core HTTP helper that automatically sends HTTP-Only session cookies & Bearer token
 * and handles JSON parsing, 401 session expiration, and API error responses.
 */
async function apiRequest(endpoint, options = {}) {
    const isFormData = options.body instanceof FormData;
    const token = sessionStorage.getItem('bukaride_token');

    const config = {
        ...options,
        credentials: 'include',
        headers: {
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...(options.headers || {})
        }
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const data = await response.json().catch(() => ({}));

        if (response.status === 401 && !endpoint.startsWith('/auth/')) {
            sessionStorage.removeItem('bukaride_user');
            sessionStorage.removeItem('bukaride_token');
            if (window.App) {
                window.App.currentUser = null;
                window.App.navigate('login');
            }
            throw new Error('Session expired. Please sign in again.');
        }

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
    // 1. AUTHENTICATION & SESSION MANAGEMENT (EMAIL, GOOGLE, FACEBOOK, WHATSAPP)
    // ========================================================================

    async getAuthProviders() {
        return apiRequest('/auth/providers', { method: 'GET' }).catch(() => ({
            googleClientId: '',
            facebookAppId: '',
            whatsappEnabled: false
        }));
    },

    async loginWithGoogle(credential, extra = {}) {
        const data = await apiRequest('/auth/google', {
            method: 'POST',
            body: JSON.stringify({ credential, ...extra })
        });
        if (data.token) sessionStorage.setItem('bukaride_token', data.token);
        if (data.user) sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
        return data;
    },

    async loginWithFacebook(accessToken, extra = {}) {
        const data = await apiRequest('/auth/facebook', {
            method: 'POST',
            body: JSON.stringify({ accessToken, ...extra })
        });
        if (data.token) sessionStorage.setItem('bukaride_token', data.token);
        if (data.user) sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
        return data;
    },

    async sendWhatsAppOtp(phone) {
        return apiRequest('/auth/whatsapp/send-otp', {
            method: 'POST',
            body: JSON.stringify({ phone })
        });
    },

    async verifyWhatsAppOtp(phone, code, extra = {}) {
        const data = await apiRequest('/auth/whatsapp/verify-otp', {
            method: 'POST',
            body: JSON.stringify({ phone, code, ...extra })
        });
        if (data.token) sessionStorage.setItem('bukaride_token', data.token);
        if (data.user) sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
        return data;
    },

    async register(userData) {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
        if (data.token) {
            sessionStorage.setItem('bukaride_token', data.token);
        }
        if (data.user) {
            sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
        }
        return data;
    },

    async login(email, password) {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        if (data.token) {
            sessionStorage.setItem('bukaride_token', data.token);
        }
        if (data.user) {
            sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
        }
        return data;
    },

    async logout() {
        sessionStorage.removeItem('bukaride_user');
        sessionStorage.removeItem('bukaride_token');
        return apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    },

    async refreshProfile() {
        try {
            const data = await apiRequest('/auth/me', { method: 'GET' });
            if (data.user) {
                sessionStorage.setItem('bukaride_user', JSON.stringify(data.user));
                return data.user;
            }
        } catch {
            sessionStorage.removeItem('bukaride_user');
            sessionStorage.removeItem('bukaride_token');
        }
        return null;
    },

    getCurrentUser() {
        try {
            const raw = sessionStorage.getItem('bukaride_user');
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    init() {
        return this.getCurrentUser();
    },

    getSession() {
        return this.getCurrentUser();
    },

    // ========================================================================
    // 2. SUBSCRIPTION PAYMENTS & PROOF UPLOADS
    // ========================================================================

    async createSubscriptionPayment(paymentData) {
        return apiRequest('/payments/subscription', {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
    },

    async uploadPaymentProof(paymentId, file) {
        const formData = new FormData();
        formData.append('receipt', file);

        return apiRequest(`/payments/${encodeURIComponent(paymentId)}/proof`, {
            method: 'POST',
            body: formData
        });
    },

    async uploadDriverDocuments(profilePhotoFile, licenseDocFile) {
        const formData = new FormData();
        if (profilePhotoFile) formData.append('profilePhoto', profilePhotoFile);
        if (licenseDocFile) formData.append('licenseDoc', licenseDocFile);

        return apiRequest('/drivers/documents', {
            method: 'POST',
            body: formData
        });
    },

    // ========================================================================
    // 3. RIDE LIFECYCLE, ONLINE STATUS & LIVE TWO-WAY GPS LOCATION
    // ========================================================================

    async getOnlineDrivers() {
        const data = await apiRequest('/drivers/online', { method: 'GET' });
        return data.drivers || [];
    },

    async setDriverOnline(isOnline, coords = {}) {
        return apiRequest('/drivers/online', {
            method: 'PATCH',
            body: JSON.stringify({ isOnline, ...coords })
        });
    },

    async updateDriverLocation(lat, lng) {
        return apiRequest('/drivers/location', {
            method: 'PATCH',
            body: JSON.stringify({ lat, lng })
        });
    },

    async updatePassengerLocation(rideId, lat, lng) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/passenger-location`, {
            method: 'PATCH',
            body: JSON.stringify({ lat, lng })
        });
    },

    async createRideRequest(rideData) {
        return apiRequest('/rides/request', {
            method: 'POST',
            body: JSON.stringify(rideData)
        });
    },

    async getPendingRideRequests() {
        const data = await apiRequest('/rides/pending', { method: 'GET' });
        return data.requests || [];
    },

    async getMyRides() {
        const data = await apiRequest('/rides/my-rides', { method: 'GET' });
        return data.rides || [];
    },

    async offerRideFare(rideId, fareAmount) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/offer-fare`, {
            method: 'PATCH',
            body: JSON.stringify({ fareAmount })
        });
    },

    async acceptRideFare(rideId) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/accept-fare`, {
            method: 'PATCH'
        });
    },

    async declineRideFare(rideId) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/decline-fare`, {
            method: 'PATCH'
        });
    },

    async acceptRide(rideId) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/accept`, {
            method: 'PATCH'
        });
    },

    async updateRideStatus(rideId, status) {
        return apiRequest(`/rides/${encodeURIComponent(rideId)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
    },

    // ========================================================================
    // 4. ADMIN DASHBOARD, PAYMENT REVIEWS & MEMBER REMOVAL
    // ========================================================================

    async getAdminDashboard() {
        return apiRequest('/admin/dashboard', { method: 'GET' });
    },

    async getPaymentProof(paymentId) {
        return apiRequest(`/admin/payments/${encodeURIComponent(paymentId)}/proof`, { method: 'GET' });
    },

    async getDriverDocuments(userId) {
        return apiRequest(`/admin/drivers/${encodeURIComponent(userId)}/documents`, { method: 'GET' });
    },

    async reviewPayment(paymentId, decision, rejectionReason = '') {
        return apiRequest(`/admin/payments/${encodeURIComponent(paymentId)}/review`, {
            method: 'PATCH',
            body: JSON.stringify({ decision, rejectionReason })
        });
    },

    async deleteUser(userId) {
        return apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
            method: 'DELETE'
        });
    },

    // ========================================================================
    // 5. SAFETY & SOS INCIDENT REPORTING
    // ========================================================================

    async reportIncident(rideId, severity, description) {
        return apiRequest('/safety/incidents', {
            method: 'POST',
            body: JSON.stringify({ rideId, severity, description })
        });
    },

    // ========================================================================
    // 6. REAL-TIME WEBSOCKETS (LIVE RIDE & SOS UPDATES)
    // ========================================================================

    connectLiveUpdates(handlers = {}) {
        if (typeof io === 'undefined') {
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

window.BukarideDB = BukarideDB;
window.DB = BukarideDB;
