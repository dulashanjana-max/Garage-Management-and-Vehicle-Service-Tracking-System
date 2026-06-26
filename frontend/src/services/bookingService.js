/**
 * Booking Service
 * Handles all API calls related to appointment bookings
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const getApiErrorMessage = async (response, fallback) => {
  try {
    const errorData = await response.json();
    return errorData?.error || errorData?.message || fallback;
  } catch {
    return fallback;
  }
};

const normalizeNetworkError = (error, fallback) => {
  if (error?.name === 'TypeError' && /fetch/i.test(error?.message || '')) {
    return new Error('Unable to reach the backend server. Please verify the backend is running on http://localhost:8080 and CORS is configured.');
  }

  return error instanceof Error ? error : new Error(fallback);
};

export const bookingService = {
  /**
   * Create a new appointment booking
   * @param {Object} bookingData - The booking information
   * @returns {Promise<Object>} Created booking details
   */
  createBooking: async (bookingData) => {
    try {
      const authUser = JSON.parse(localStorage.getItem('authUser') || 'null');
      const response = await fetch(`${API_BASE_URL}/bookings/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': authUser?.role || 'UNKNOWN',
          'X-User-Id': authUser?.userId ? String(authUser.userId) : '0'
        },
        body: JSON.stringify(bookingData),
      });

      if (!response.ok) {
        const errorMessage = await getApiErrorMessage(response, `Failed to create booking (${response.status})`);
        throw new Error(errorMessage);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating booking:', error);
      throw normalizeNetworkError(error, 'Failed to create booking');
    }
  },

  /**
   * Get available time slots for a given date
   * @param {string} date - Date in YYYY-MM-DD format
   * @returns {Promise<Array>} Array of available time slots
   */
  getAvailableSlots: async (date) => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/available-slots?date=${date}`);

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, `Failed to fetch slots (${response.status})`));
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching available slots:', error);
      throw normalizeNetworkError(error, 'Failed to fetch available slots');
    }
  },

  getFullyBookedDates: async (startDate, endDate) => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/full-dates?startDate=${startDate}&endDate=${endDate}`);

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, `Failed to fetch full dates (${response.status})`));
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching full dates:', error);
      throw normalizeNetworkError(error, 'Failed to fetch fully booked dates');
    }
  },

  /**
   * Get all bookings for a customer
   * @param {string} customerId - Customer ID
   * @returns {Promise<Array>} Array of customer bookings
   */
  getCustomerBookings: async (customerId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/customer/${customerId}`);

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, `Failed to fetch bookings (${response.status})`));
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching customer bookings:', error);
      throw normalizeNetworkError(error, 'Failed to fetch customer bookings');
    }
  },

  /**
   * Cancel a booking
   * @param {string} bookingId - Booking ID to cancel
   * @returns {Promise<Object>} Cancellation response
   */
  cancelBooking: async (bookingId, reason = null) => {
    try {
      const requestBody = reason ? { reason } : {};
      const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: Object.keys(requestBody).length > 0 ? JSON.stringify(requestBody) : undefined,
      });

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, `Cancellation failed (${response.status})`));
      }

      return await response.json();
    } catch (error) {
      console.error('Error cancelling booking:', error);
      throw normalizeNetworkError(error, 'Failed to cancel booking');
    }
  },

  /**
   * Update a booking
   * @param {string} bookingId - Booking ID to update
   * @param {Object} updateData - Updated booking data
   * @returns {Promise<Object>} Updated booking details
   */
  updateBooking: async (bookingId, updateData) => {
    try {
      const authUser = JSON.parse(localStorage.getItem('authUser') || 'null');
      const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': authUser?.role || 'UNKNOWN',
          'X-User-Id': authUser?.userId ? String(authUser.userId) : '0'
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, `Update failed (${response.status})`));
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating booking:', error);
      throw normalizeNetworkError(error, 'Failed to update booking');
    }
  },

  /**
   * Get booking details
   * @param {string} bookingId - Booking ID
   * @returns {Promise<Object>} Booking details
   */
  getBooking: async (bookingId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`);

      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, `Failed to fetch booking (${response.status})`));
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching booking:', error);
      throw normalizeNetworkError(error, 'Failed to fetch booking details');
    }
  },
};

export default bookingService;
