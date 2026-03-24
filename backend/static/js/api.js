const API_BASE_URL = 'http://localhost:8000/api';

class ApiClient {
    constructor() {
        this.token = localStorage.getItem('eventora_token');
        this.user = JSON.parse(localStorage.getItem('eventora_user'));
    }

    setAuth(token, user) {
        this.token = token;
        this.user = user;
        localStorage.setItem('eventora_token', token);
        localStorage.setItem('eventora_user', JSON.stringify(user));
    }

    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('eventora_token');
        localStorage.removeItem('eventora_user');
        window.location.href = 'index.html';
    }

    getAuthHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };
        if (this.token) {
            headers['Authorization'] = `Token ${this.token}`;
        }
        return headers;
    }

    async request(endpoint, method = 'GET', data = null) {
        const options = {
            method,
            headers: this.getAuthHeaders()
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
            if (response.status === 401) {
                // Unauthorized, clear and redirect
                this.logout();
                return null;
            }

            const responseData = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw { status: response.status, data: responseData };
            }
            return responseData;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Auth methods
    async login(username, password, role) {
        return this.request('/users/auth/login/', 'POST', { username, password, role });
    }

    async register(data) {
        return this.request('/users/auth/register/', 'POST', data);
    }

    // Events methods
    async getEvents() {
        return this.request('/events/events/');
    }

    async createEvent(data) {
        return this.request('/events/events/', 'POST', data);
    }

    async updateEvent(id, data) {
        return this.request(`/events/events/${id}/`, 'PUT', data);
    }

    async deleteEvent(id) {
        return this.request(`/events/events/${id}/`, 'DELETE');
    }

    async approveEvent(id) {
        return this.request(`/events/events/${id}/approve/`, 'POST');
    }

    async rejectEvent(id) {
        return this.request(`/events/events/${id}/reject/`, 'POST');
    }

    async getEventRegistrations(id) {
        return this.request(`/events/events/${id}/registered_students/`);
    }

    async markEventAttendance(eventId, studentId, isPresent) {
        return this.request(`/events/events/${eventId}/mark_attendance/`, 'POST', { student_id: studentId, is_present: isPresent });
    }

    async getAttendance() {
        return this.request('/events/attendance/');
    }

    // Venues
    async getVenues() {
        return this.request('/events/venues/');
    }

    async createVenue(data) {
        return this.request('/events/venues/', 'POST', data);
    }

    // Resource Bookings
    async getResourceBookings() {
        return this.request('/events/resource-bookings/');
    }

    async createResourceBooking(data) {
        return this.request('/events/resource-bookings/', 'POST', data);
    }

    async updateResourceBooking(id, data) {
        return this.request(`/events/resource-bookings/${id}/`, 'PUT', data);
    }

    async deleteResourceBooking(id) {
        return this.request(`/events/resource-bookings/${id}/`, 'DELETE');
    }

    async getHistory() {
        return this.request('/events/registrations/');
    }

    async registerForEvent(eventId) {
        return this.request('/events/registrations/', 'POST', { event: eventId });
    }
}

const api = new ApiClient();
