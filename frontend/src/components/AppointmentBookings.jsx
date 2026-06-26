import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import bookingService from '../services/bookingService';
import '../styles/AppointmentBookings.css';

/**
 * Appointment Bookings Component
 * Displays bookings for customers (their own) and managers (all bookings)
 * Customers can view, create, and cancel their bookings
 * Managers can view and edit all bookings
 */
const AppointmentBookings = () => {
  const { user, isManager, isMechanic } = useAuth();
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';
  const serviceOptions = [
    'Full Service',
    'Service (Oil change only)',
    'Tune up',
    'Engine Scan',
    'Electrical Work',
    'Detailing',
    'Brake Service',
    'Battery Service'
  ];
  const statusOptions = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('date');
  const [editingBooking, setEditingBooking] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedEditTechnician, setSelectedEditTechnician] = useState(null);
  const [selectedCreateTechnician, setSelectedCreateTechnician] = useState(null);
  const [editForm, setEditForm] = useState({
    appointmentDate: '',
    appointmentTime: '',
    serviceType: '',
    status: 'PENDING',
    notes: '',
    cancellationReason: '',
    assignedTechnicianId: ''
  });
  const [createForm, setCreateForm] = useState({
    vehicleId: '',
    appointmentDate: '',
    appointmentTime: '',
    serviceType: '',
    assignedTechnicianId: '',
    notes: ''
  });
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [vehicleSuggestions, setVehicleSuggestions] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [showCancellationModal, setShowCancellationModal] = useState(false);
  const [cancellationBookingId, setCancellationBookingId] = useState(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const previousManagerBookingsRef = useRef(new Map());
  const managerNotificationKeysRef = useRef(new Set());
  const suppressManagerNotificationUntilRef = useRef(0);

  const selectedCreateVehicle = vehicles.find(
    (vehicle) => String(vehicle.vehicleId) === String(createForm.vehicleId)
  );
  const autoCustomerName = user?.fullName || user?.name || 'Unknown Customer';
  const autoContactNumber = user?.mobileNumber || user?.contactNumber || user?.phone || 'N/A';

  const normalizeString = (value) => {
    if (!value) return '';
    return value.toString().toLowerCase().replace(/[^a-z0-9]/g, '');
  };

  const getFriendlyErrorMessage = (err, fallback) => {
    if (err?.name === 'TypeError' && /fetch/i.test(err?.message || '')) {
      return 'Unable to reach the backend server. Please ensure it is running on http://localhost:8080 and CORS is enabled.';
    }

    return err?.message || fallback;
  };

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let data = [];

      if (isManager() || isMechanic()) {
        const response = await fetch(`${API_BASE_URL}/bookings`, {
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': user?.role || 'UNKNOWN',
            'X-User-Id': user?.userId ? String(user.userId) : '0'
          }
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch bookings (${response.status})`);
        }

        data = await response.json();
      } else if (user?.customerId) {
        data = await bookingService.getCustomerBookings(user.customerId);
      }

      // Ensure data is an array
      const bookingsArray = Array.isArray(data) ? data : (data[0] ? [data] : []);
      setBookings(bookingsArray);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      setError(getFriendlyErrorMessage(err, 'Failed to fetch bookings'));
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, isManager, isMechanic, user?.customerId, user?.role, user?.userId]);

  const fetchCustomerVehicles = useCallback(async () => {
    try {
      let url = `${API_BASE_URL}/vehicles`;
      
      // Use customer-specific endpoint for customers
      if (user?.role === 'CUSTOMER' && user?.customerId) {
        url = `${API_BASE_URL}/vehicles/customer/${user.customerId}`;
      }
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        console.log('🚗 Vehicles for booking:', data);
        setVehicles(Array.isArray(data) ? data : []);
      } else {
        console.error('Failed to fetch vehicles with status', response.status);
      }
    } catch (err) {
      console.error('Error fetching vehicles:', err);
      setError(getFriendlyErrorMessage(err, 'Failed to fetch vehicles'));
    }
  }, [API_BASE_URL, user?.customerId, user?.role]);

  // Fetch bookings on component mount
  useEffect(() => {
    fetchBookings();
    fetchCustomerVehicles();
    if (isManager()) {
      fetchTechnicians();
    }
  }, [user, fetchBookings, fetchCustomerVehicles, isManager]);

  useEffect(() => {
    if (!isManager()) {
      return undefined;
    }

    const intervalId = setInterval(() => {
      fetchBookings();
    }, 15000);

    return () => clearInterval(intervalId);
  }, [fetchBookings, isManager]);

  // Listen for booking creation events from BookingModal
  useEffect(() => {
    const handleBookingCreated = () => {
      console.log('📢 New booking created event received. Refreshing bookings...');
      fetchBookings();
    };

    window.addEventListener('bookingCreated', handleBookingCreated);
    return () => window.removeEventListener('bookingCreated', handleBookingCreated);
  }, [fetchBookings]);

  useEffect(() => {
    if (!isManager() || !Array.isArray(bookings) || bookings.length === 0) {
      return;
    }

    if (Date.now() < suppressManagerNotificationUntilRef.current) {
      const snapshotMap = new Map();
      bookings.forEach((booking) => {
        const bookingId = String(booking.bookingId || '');
        if (!bookingId) {
          return;
        }
        snapshotMap.set(bookingId, {
          status: booking.status || '',
          appointmentDate: booking.appointmentDate || '',
          appointmentTime: booking.appointmentTime || '',
          updatedAt: booking.updatedAt || '',
          cancelledAt: booking.cancelledAt || ''
        });
      });
      previousManagerBookingsRef.current = snapshotMap;
      return;
    }

    const previousMap = previousManagerBookingsRef.current;
    const nextMap = new Map();
    const popupMessages = [];

    bookings.forEach((booking) => {
      const bookingId = String(booking.bookingId || '');
      if (!bookingId) {
        return;
      }

      const currentSnapshot = {
        status: booking.status || '',
        appointmentDate: booking.appointmentDate || '',
        appointmentTime: booking.appointmentTime || '',
        updatedAt: booking.updatedAt || '',
        cancelledAt: booking.cancelledAt || ''
      };

      const previousSnapshot = previousMap.get(bookingId);
      nextMap.set(bookingId, currentSnapshot);

      if (!previousSnapshot) {
        return;
      }

      const customerCancelled = previousSnapshot.status !== 'CANCELLED' && currentSnapshot.status === 'CANCELLED';
      const appointmentChanged =
        previousSnapshot.appointmentDate !== currentSnapshot.appointmentDate
        || previousSnapshot.appointmentTime !== currentSnapshot.appointmentTime;

      if (!customerCancelled && !appointmentChanged) {
        return;
      }

      const actionType = customerCancelled ? 'cancelled' : 'changed';
      const notificationKey = `${bookingId}:${actionType}:${currentSnapshot.updatedAt}:${currentSnapshot.cancelledAt}:${currentSnapshot.appointmentDate}:${currentSnapshot.appointmentTime}`;

      if (managerNotificationKeysRef.current.has(notificationKey)) {
        return;
      }

      managerNotificationKeysRef.current.add(notificationKey);

      if (customerCancelled) {
        popupMessages.push(`Booking #${booking.bookingId} was cancelled by customer (${booking.customerName || 'Unknown customer'}).`);
      } else {
        popupMessages.push(`Booking #${booking.bookingId} was changed by customer (${booking.customerName || 'Unknown customer'}).`);
      }
    });

    previousManagerBookingsRef.current = nextMap;

    if (popupMessages.length > 0) {
      const popupText = popupMessages.join('\n');
      window.alert(popupText);
      setSuccessMessage(popupText);
      setTimeout(() => setSuccessMessage(''), 5000);
    }
  }, [bookings, isManager]);

  const fetchTechnicians = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/technicians/available`);
      if (!response.ok) {
        throw new Error('Failed to fetch technicians');
      }
      const data = await response.json();
      setTechnicians(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching technicians:', err);
    }
  }, [API_BASE_URL]);

  const handleCancelBooking = (bookingId) => {
    setCancellationBookingId(bookingId);
    setCancellationReason('');
    setShowCancellationModal(true);
  };

  const confirmCancellation = async () => {
    try {
      await bookingService.cancelBooking(cancellationBookingId, cancellationReason);

      setSuccessMessage('Booking cancelled successfully');
      setShowCancellationModal(false);
      setCancellationBookingId(null);
      setCancellationReason('');
      await fetchBookings();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to cancel booking'));
      setTimeout(() => setError(''), 3000);
    }
  };

  const closeCancellationModal = () => {
    setShowCancellationModal(false);
    setCancellationBookingId(null);
    setCancellationReason('');
  };

  const openCreateModal = async () => {
    if (!vehicles.length) {
      setError('You must register at least one vehicle before creating an appointment.');
      setTimeout(() => setError(''), 3000);
      return;
    }

    setCreateForm({
      vehicleId: '',
      appointmentDate: '',
      appointmentTime: '',
      serviceType: '',
      assignedTechnicianId: '',
      notes: ''
    });
    setVehicleSearch('');
    setVehicleSuggestions([]);
    setAvailableSlots([]);
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setCreateForm({
      vehicleId: '',
      appointmentDate: '',
      appointmentTime: '',
      serviceType: '',
      assignedTechnicianId: '',
      notes: ''
    });
    setVehicleSearch('');
    setVehicleSuggestions([]);
    setAvailableSlots([]);
    setSelectedCreateTechnician(null);
  };

  const handleCreateInputChange = async (event) => {
    const { name, value } = event.target;

    setCreateForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'appointmentDate' ? { appointmentTime: '' } : {})
    }));

    // Update selected technician when dropdown changes
    if (name === 'assignedTechnicianId') {
      if (value && technicians.length > 0) {
        const tech = technicians.find(t => t.technicianId === parseInt(value));
        setSelectedCreateTechnician(tech || null);
      } else {
        setSelectedCreateTechnician(null);
      }
    }

    if (name === 'appointmentDate') {
      await loadAvailableSlots(value);
    }
  };

  const handleVehicleSearchChange = (event) => {
    const value = event.target.value;
    setVehicleSearch(value);

    if (!value.trim()) {
      setVehicleSuggestions([]);
      setCreateForm((prev) => ({ ...prev, vehicleId: '' }));
      return;
    }

    const filterText = normalizeString(value);
    const matches = vehicles.filter((vehicle) => {
      return normalizeString(vehicle.vehicleRegistration).includes(filterText);
    });

    const exactMatch = matches.find((vehicle) =>
      normalizeString(vehicle.vehicleRegistration) === filterText
    );

    if (exactMatch) {
      setCreateForm((prev) => ({ ...prev, vehicleId: exactMatch.vehicleId }));
      setVehicleSearch(exactMatch.vehicleRegistration);
      setVehicleSuggestions([]);
      return;
    }

    setVehicleSuggestions(matches.slice(0, 5));

    // Unselect existing vehicle id when typing manually
    setCreateForm((prev) => ({ ...prev, vehicleId: '' }));
  };

  const selectSuggestedVehicle = (vehicle) => {
    setCreateForm((prev) => ({ ...prev, vehicleId: vehicle.vehicleId }));
    setVehicleSearch(vehicle.vehicleRegistration);
    setVehicleSuggestions([]);
  };

  const handleCreateBooking = async (event) => {
    event.preventDefault();

    if (!createForm.vehicleId || !createForm.appointmentDate || !createForm.appointmentTime || !createForm.serviceType) {
      setError('Vehicle, date, time, and service type are required');
      setTimeout(() => setError(''), 3000);
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      let selectedVehicle = vehicles.find(
        (vehicle) => String(vehicle.vehicleId) === String(createForm.vehicleId)
      );

      if (!selectedVehicle && vehicleSearch.trim()) {
        const searchKey = vehicleSearch.toLowerCase();
        selectedVehicle = vehicles.find((vehicle) => {
          const vehicleLabel = `${vehicle.vehicleRegistration} ${vehicle.make} ${vehicle.model}`.toLowerCase();
          return vehicleLabel.includes(searchKey);
        });
      }

      if (!selectedVehicle) {
        throw new Error('Selected vehicle not found. Please choose from suggested registered vehicles.');
      }

      const customerName = autoCustomerName;
      const contactWhatsapp = autoContactNumber === 'N/A' ? '' : autoContactNumber;

      const requestBody = {
        customerId: user?.customerId || null,
        vehicleId: selectedVehicle.vehicleId,
        vehicleNo: selectedVehicle.vehicleRegistration,
        vehicleMake: selectedVehicle.make,
        vehicleModel: selectedVehicle.model,
        vehicleType: selectedVehicle.vehicleType || '',
        vehicleYear: selectedVehicle.year ? String(selectedVehicle.year) : '',
        customerName,
        contactWhatsapp,
        appointmentDate: createForm.appointmentDate,
        appointmentTime: createForm.appointmentTime,
        serviceType: createForm.serviceType,
        notes: createForm.notes,
        assignedTechnicianId: createForm.assignedTechnicianId && createForm.assignedTechnicianId.toString().trim() 
          ? (isNaN(Number(createForm.assignedTechnicianId)) ? null : createForm.assignedTechnicianId)
          : null
      };

      const response = await fetch(`${API_BASE_URL}/bookings/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error('Failed to create booking');
      }

      closeCreateModal();
      
      // Create success message with technician info if assigned
      let successMsg = 'Appointment sent to manager successfully. Status: PENDING until manager assigns and confirms it.';
      if (createForm.assignedTechnicianId && technicians.length > 0) {
        const assignedTech = technicians.find(t => t.technicianId === parseInt(createForm.assignedTechnicianId));
        if (assignedTech) {
          successMsg = `✓ Appointment created • Technician: ${assignedTech.name || assignedTech.technicianId}`;
        }
      }
      
      setSuccessMessage(successMsg);
      await fetchBookings();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Failed to create booking'));
      setTimeout(() => setError(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const formatDateForInput = (dateString) => {
    if (!dateString) {
      return '';
    }

    const parsedDate = new Date(dateString);
    if (Number.isNaN(parsedDate.getTime())) {
      return '';
    }

    return parsedDate.toISOString().split('T')[0];
  };

  const loadAvailableSlots = useCallback(async (selectedDate, currentTime = '') => {
    if (!selectedDate) {
      setAvailableSlots(currentTime ? [currentTime] : []);
      return;
    }

    try {
      const slots = await bookingService.getAvailableSlots(selectedDate);
      const normalizedSlots = Array.isArray(slots) ? [...slots] : [];

      if (currentTime && !normalizedSlots.includes(currentTime)) {
        normalizedSlots.unshift(currentTime);
      }

      setAvailableSlots(normalizedSlots);
    } catch (slotError) {
      console.error('Error loading available slots:', slotError);
      setAvailableSlots(currentTime ? [currentTime] : []);
      setError(getFriendlyErrorMessage(slotError, 'Failed to load available slots'));
      setTimeout(() => setError(''), 3000);
    }
  }, []);

  const openEditModal = async (booking) => {
    const appointmentDate = formatDateForInput(booking.appointmentDate);
    const nextEditForm = {
      appointmentDate,
      appointmentTime: formatTime(booking.appointmentTime),
      serviceType: booking.serviceType || '',
      status: booking.status || 'PENDING',
      notes: booking.notes || '',
      cancellationReason: booking.cancellationReason || '',
      assignedTechnicianId: booking.assignedTechnicianId ? String(booking.assignedTechnicianId) : ''
    };

    // Find and set the selected technician if assigned
    if (booking.assignedTechnicianId && technicians.length > 0) {
      const tech = technicians.find(t => t.technicianId === booking.assignedTechnicianId);
      setSelectedEditTechnician(tech || null);
    } else {
      setSelectedEditTechnician(null);
    }

    setEditingBooking(booking);
    setEditForm(nextEditForm);
    await loadAvailableSlots(appointmentDate, nextEditForm.appointmentTime);
  };

  const closeEditModal = () => {
    setEditingBooking(null);
    setEditForm({
      appointmentDate: '',
      appointmentTime: '',
      serviceType: '',
      status: 'PENDING',
      notes: '',
      cancellationReason: '',
      assignedTechnicianId: ''
    });
    setSelectedEditTechnician(null);
    setAvailableSlots([]);
  };

  const handleEditInputChange = async (event) => {
    const { name, value } = event.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'appointmentDate' ? { appointmentTime: '' } : {})
    }));

    // Update selected technician when technician dropdown changes
    if (name === 'assignedTechnicianId') {
      if (value && technicians.length > 0) {
        const tech = technicians.find(t => t.technicianId === parseInt(value));
        setSelectedEditTechnician(tech || null);
      } else {
        setSelectedEditTechnician(null);
      }
    }

    if (name === 'appointmentDate') {
      await loadAvailableSlots(value, editingBooking ? formatTime(editingBooking.appointmentTime) : '');
    }
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();

    if (!editingBooking) {
      return;
    }

    if (!editForm.appointmentDate || !editForm.appointmentTime || !editForm.serviceType || !editForm.status) {
      setError('Date, time, service type, and status are required');
      setTimeout(() => setError(''), 3000);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      suppressManagerNotificationUntilRef.current = Date.now() + 8000;

      const technicianId = editForm.assignedTechnicianId && editForm.assignedTechnicianId.toString().trim() 
        ? (isNaN(Number(editForm.assignedTechnicianId)) ? null : editForm.assignedTechnicianId)
        : null;

      const updateResponse = await bookingService.updateBooking(editingBooking.bookingId, {
        appointmentDate: editForm.appointmentDate,
        appointmentTime: editForm.appointmentTime,
        serviceType: editForm.serviceType,
        status: editForm.status,
        notes: editForm.notes,
        cancellationReason: editForm.status === 'CANCELLED' ? editForm.cancellationReason : null,
        assignedTechnicianId: technicianId
      });

      const emailSent = Boolean(updateResponse?.emailSent);

      // Close modal immediately after successful save
      closeEditModal();
      
      // Create success message with technician info
      let updateMessage = 'Booking updated successfully';
      if (editForm.status === 'CONFIRMED') {
        updateMessage = emailSent
          ? 'Booking confirmed. Confirmation email sent automatically to customer.'
          : 'Booking confirmed. Customer email was not sent (check mail configuration).';
      }
      if (selectedEditTechnician) {
        updateMessage += ` • Assigned Technician: ${selectedEditTechnician.name || selectedEditTechnician.technicianId}`;
      } else if (technicianId) {
        updateMessage += ' • Technician assigned';
      }
      
      setSuccessMessage(updateMessage);
      await fetchBookings();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (saveError) {
      closeEditModal();
      setError(getFriendlyErrorMessage(saveError, 'Failed to update booking'));
      setTimeout(() => setError(''), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const getFilteredBookings = () => {
    let filtered = [...bookings];

    // Filter by status
    if (filterStatus !== 'ALL') {
      filtered = filtered.filter(b => b.status === filterStatus);
    }

    // Sort
    if (sortBy === 'date') {
      filtered.sort((a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate));
    } else if (sortBy === 'dateDesc') {
      filtered.sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate));
    } else if (sortBy === 'status') {
      filtered.sort((a, b) => a.status.localeCompare(b.status));
    }

    return filtered;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    // Handle HH:mm format
    try {
      const parts = timeString.split(':');
      if (parts.length >= 2) {
        const hours = parseInt(parts[0]);
        const minutes = parts[1];
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        return `${displayHours}:${minutes} ${ampm}`;
      }
    } catch (e) {
      return timeString;
    }
    return timeString;
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'PENDING':
        return 'badge-pending';
      case 'CONFIRMED':
        return 'badge-confirmed';
      case 'COMPLETED':
        return 'badge-completed';
      case 'CANCELLED':
        return 'badge-cancelled';
      case 'NO_SHOW':
        return 'badge-no-show';
      default:
        return 'badge-default';
    }
  };

  const filteredBookings = getFilteredBookings();

  return (
    <div className="appointment-bookings-container">
      
      <div className="bookings-content">
        <div className="bookings-header">
          <h1>Appointment Bookings</h1>
          <p className="subtitle">
            {isManager()
              ? 'View all appointment bookings'
              : isMechanic()
                ? 'View your assigned appointment bookings'
                : 'Manage your appointment bookings'}
          </p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="alert alert-success">
            <span>✓ {successMessage}</span>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="alert alert-error">
            <span>✗ {error}</span>
          </div>
        )}

        {/* Controls */}
        <div className="controls-section">
          <div className="filter-group">
            <label htmlFor="statusFilter">Filter by Status:</label>
            <select 
              id="statusFilter"
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="NO_SHOW">No Show</option>
            </select>
          </div>

          <div className="sort-group">
            <label htmlFor="sortBy">Sort by:</label>
            <select 
              id="sortBy"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="date">Date (Oldest First)</option>
              <option value="dateDesc">Date (Newest First)</option>
              <option value="status">Status</option>
            </select>
          </div>

          {isManager() && (
            <button 
              onClick={() => {
                setLoading(true);
                fetchBookings();
              }}
              className="refresh-button"
              title="Refresh to see latest bookings"
            >
              🔄 Refresh
            </button>
          )}

          {!isManager() && !isMechanic() && (
            <button onClick={openCreateModal} className="btn-create">
              + Create Appointment
            </button>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="loading-state">
            <p>Loading bookings...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredBookings.length === 0 && (
          <div className="empty-state">
            <p>No bookings found</p>
            <p className="empty-subtitle">
              {filterStatus !== 'ALL' 
                ? 'Try adjusting your filters' 
                : 'Create your first appointment booking in the booking modal'}
            </p>
          </div>
        )}

        {/* Bookings Grid */}
        {!loading && filteredBookings.length > 0 && (
          <div className="bookings-grid">
            {filteredBookings.map(booking => (
              <div key={booking.bookingId} className="booking-card">
                <div className="card-header">
                  <div className="booking-id">
                    <span className="label">Booking ID:</span>
                    <span className="value">#{booking.bookingId}</span>
                  </div>
                  <div className={`status-badge ${getStatusBadgeClass(booking.status)}`}>
                    {booking.status}
                  </div>
                </div>

                <div className="card-body">
                  {/* Appointment Details */}
                  <div className="section">
                    <h3>Appointment Details</h3>
                    <div className="detail-row">
                      <span className="label">📅 Date:</span>
                      <span className="value">{formatDate(booking.appointmentDate)}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">🕐 Time:</span>
                      <span className="value">{formatTime(booking.appointmentTime)}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">🔧 Service Type:</span>
                      <span className="value">{booking.serviceType}</span>
                    </div>
                  </div>

                  {/* Vehicle Details */}
                  <div className="section">
                    <h3>Vehicle Information</h3>
                    <div className="detail-row">
                      <span className="label">Plate No.:</span>
                      <span className="value">{booking.vehicleNo}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Make/Model:</span>
                      <span className="value">
                        {booking.vehicleMake} {booking.vehicleModel}
                      </span>
                    </div>
                    <div className="detail-row">
                      <span className="label">Type:</span>
                      <span className="value">{booking.vehicleType}</span>
                    </div>
                    {booking.vehicleYear && (
                      <div className="detail-row">
                        <span className="label">Year:</span>
                        <span className="value">{booking.vehicleYear}</span>
                      </div>
                    )}
                  </div>

                  {/* Customer Details */}
                  <div className="section">
                    <h3>Contact Information</h3>
                    <div className="detail-row">
                      <span className="label">Customer Name:</span>
                      <span className="value">{booking.customerName}</span>
                    </div>
                    <div className="detail-row">
                      <span className="label">WhatsApp:</span>
                      <span className="value">{booking.contactWhatsapp}</span>
                    </div>
                  </div>

                  {/* Technician Details */}
                  <div className="section">
                    <h3>Assigned Technician</h3>
                    {booking.technicianName || booking.assignedTechnicianId ? (
                      <div style={{
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #16a34a',
                        borderRadius: '6px',
                        padding: '10px',
                        marginTop: '8px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <span style={{ fontSize: '12px', color: '#666', display: 'block' }}>Assigned To</span>
                            <span style={{ fontWeight: 'bold', color: '#000', fontSize: '16px' }}>
                              {booking.technicianName || `Technician ID: ${booking.assignedTechnicianId}`}
                            </span>
                          </div>
                          <span style={{ fontSize: '24px' }}>✓</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{
                        backgroundColor: '#fef3c7',
                        border: '1px solid #f59e0b',
                        borderRadius: '6px',
                        padding: '10px',
                        marginTop: '8px'
                      }}>
                        <span style={{ color: '#92400e', fontWeight: '500' }}>⚠ Not yet assigned</span>
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  {booking.notes && (
                    <div className="section">
                      <h3>Notes</h3>
                      <p className="notes-text">{booking.notes}</p>
                    </div>
                  )}

                  {/* Timestamps */}
                  <div className="section-small">
                    <div className="detail-row">
                      <span className="label">Created:</span>
                      <span className="value small">
                        {new Date(booking.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {booking.cancelledAt && (
                      <>
                        <div className="detail-row">
                          <span className="label">Cancelled:</span>
                          <span className="value small">
                            {new Date(booking.cancelledAt).toLocaleString()}
                          </span>
                        </div>
                        {booking.cancellationReason && (
                          <div className="detail-row">
                            <span className="label">Cancellation Reason:</span>
                            <span className="value small" style={{ color: '#d97706', fontStyle: 'italic' }}>
                              {booking.cancellationReason}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Card Footer with Actions */}
                <div className="card-footer">
                  {!isManager() && !isMechanic() && booking.status === 'PENDING' && (
                    <button 
                      onClick={() => handleCancelBooking(booking.bookingId)}
                      className="btn btn-cancel"
                    >
                      Cancel Booking
                    </button>
                  )}
                  {!isManager() && !isMechanic() && booking.status !== 'PENDING' && (
                    <span className="action-disabled">No actions available</span>
                  )}
                  {isMechanic() && (
                    <span className="action-info">Assigned Technician View</span>
                  )}
                  {isManager() && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(booking)}
                        className="btn btn-edit"
                      >
                        Edit Appointment
                      </button>
                      <span className="action-info">Manager Controls</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {isManager() && editingBooking && (
          <div className="appointment-modal-overlay" onClick={closeEditModal}>
            <div className="appointment-modal" onClick={(event) => event.stopPropagation()}>
              <div className="appointment-modal-header">
                <div>
                  <h2>Edit Appointment</h2>
                  <p>Booking #{editingBooking.bookingId}</p>
                </div>
                <button type="button" className="appointment-modal-close" onClick={closeEditModal}>
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="appointment-edit-form">
                <div className="appointment-form-grid">
                  <div className="appointment-form-group">
                    <label htmlFor="appointmentDate">Appointment Date</label>
                    <input
                      id="appointmentDate"
                      name="appointmentDate"
                      type="date"
                      value={editForm.appointmentDate}
                      onChange={handleEditInputChange}
                      required
                    />
                  </div>

                  <div className="appointment-form-group">
                    <label htmlFor="appointmentTime">Appointment Time</label>
                    <select
                      id="appointmentTime"
                      name="appointmentTime"
                      value={editForm.appointmentTime}
                      onChange={handleEditInputChange}
                      required
                    >
                      <option value="">Select a time slot</option>
                      {availableSlots.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>

                  <div className="appointment-form-group">
                    <label htmlFor="serviceType">Service Type</label>
                    <select
                      id="serviceType"
                      name="serviceType"
                      value={editForm.serviceType}
                      onChange={handleEditInputChange}
                      required
                    >
                      <option value="">Select a service</option>
                      {serviceOptions.map((service) => (
                        <option key={service} value={service}>{service}</option>
                      ))}
                    </select>
                  </div>

                  <div className="appointment-form-group">
                    <label htmlFor="status">Status</label>
                    <select
                      id="status"
                      name="status"
                      value={editForm.status}
                      onChange={handleEditInputChange}
                      required
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="appointment-form-group appointment-form-group-full">
                  <label htmlFor="assignedTechnicianId">Assigned Technician (Optional)</label>
                  <select
                    id="assignedTechnicianId"
                    name="assignedTechnicianId"
                    value={editForm.assignedTechnicianId}
                    onChange={handleEditInputChange}
                  >
                    <option value="">-- No technician assigned --</option>
                    {technicians.map((technician) => (
                      <option key={technician.technicianId} value={technician.technicianId}>
                        {technician.name} (ID: {technician.technicianId})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedEditTechnician && (
                  <div className="appointment-form-group appointment-form-group-full" style={{
                    backgroundColor: '#f0fdf4',
                    border: '2px solid #16a34a',
                    borderRadius: '8px',
                    padding: '12px',
                    marginTop: '-8px'
                  }}>
                    <h4 style={{ marginTop: 0, marginBottom: '8px', color: '#15803d' }}>✓ Technician Assigned</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <span style={{ fontSize: '12px', color: '#666', display: 'block' }}>Name</span>
                        <span style={{ fontWeight: 'bold', color: '#000' }}>{selectedEditTechnician.name}</span>
                      </div>
                      <div>
                        <span style={{ fontSize: '12px', color: '#666', display: 'block' }}>ID</span>
                        <span style={{ fontWeight: 'bold', color: '#000' }}>{selectedEditTechnician.technicianId}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="appointment-form-group appointment-form-group-full">
                  <label htmlFor="notes">Notes</label>
                  <textarea
                    id="notes"
                    name="notes"
                    value={editForm.notes}
                    onChange={handleEditInputChange}
                    rows="4"
                    placeholder="Add or update appointment notes"
                  />
                </div>

                {editForm.status === 'CANCELLED' && (
                  <div className="appointment-form-group appointment-form-group-full" style={{
                    backgroundColor: '#fef2f2',
                    border: '2px solid #dc2626',
                    borderRadius: '8px',
                    padding: '12px',
                    marginTop: '8px'
                  }}>
                    <label htmlFor="cancellationReason" style={{ color: '#dc2626', fontWeight: '600' }}>
                      ⚠ Cancellation Reason (Optional)
                    </label>
                    <textarea
                      id="cancellationReason"
                      name="cancellationReason"
                      value={editForm.cancellationReason}
                      onChange={handleEditInputChange}
                      rows="3"
                      placeholder="Provide a reason for cancellation (e.g., Customer request, Technical issue, Scheduling conflict). This will be visible to the customer."
                      style={{
                        marginTop: '8px',
                        borderColor: '#fca5a5',
                        color: '#7f1d1d'
                      }}
                    />
                    <p style={{ fontSize: '12px', color: '#991b1b', marginTop: '6px', marginBottom: 0 }}>
                      ℹ The customer will receive an email with this reason.
                    </p>
                  </div>
                )}

                <div className="appointment-modal-footer">
                  <button type="button" className="btn btn-secondary-action" onClick={closeEditModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-save" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {!isManager() && !isMechanic() && showCreateModal && (
          <div className="appointment-modal-overlay" onClick={closeCreateModal}>
            <div className="appointment-modal" onClick={(event) => event.stopPropagation()}>
              <div className="appointment-modal-header">
                <div>
                  <h2>Create New Appointment</h2>
                  <p>Book a new service appointment</p>
                </div>
                <button type="button" className="appointment-modal-close" onClick={closeCreateModal}>
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateBooking} className="appointment-edit-form">
                <div className="appointment-form-grid">
                  <div className="appointment-form-group">
                  <label htmlFor="createVehicleSearch">Vehicle (Type to search) *</label>
                    <div className="appointment-vehicle-search-wrap">
                  <input
                    id="createVehicleSearch"
                    name="vehicleSearch"
                    type="text"
                    value={vehicleSearch}
                    onChange={handleVehicleSearchChange}
                    placeholder={vehicles.length ? 'Search by vehicle number' : 'No registered vehicles available'}
                    autoComplete="off"
                    required
                    disabled={vehicles.length === 0}
                    className="appointment-vehicle-search-input"
                  />
                  {vehicleSuggestions.length > 0 && (
                    <ul className="appointment-vehicle-suggestions-list">
                      {vehicleSuggestions.map((vehicle) => (
                        <li key={vehicle.vehicleId} onClick={() => selectSuggestedVehicle(vehicle)}>
                          {vehicle.vehicleRegistration}
                        </li>
                      ))}
                    </ul>
                  )}
                  </div>

                  {vehicles.length > 0 && !createForm.vehicleId && vehicleSearch.trim() !== '' && vehicleSuggestions.length === 0 && (
                    <p className="appointment-help-text">No matching vehicle found. Select a registered vehicle from the list.</p>
                  )}

                  {vehicles.length === 0 && (
                    <p className="appointment-help-text">No vehicles found. Please add a vehicle first.</p>
                  )}

                  <input type="hidden" name="vehicleId" value={createForm.vehicleId} />

                  {selectedCreateVehicle && (
                    <div className="appointment-autofill-card">
                      <h4>Auto-filled Details</h4>
                      <div className="appointment-autofill-grid">
                        <div>
                          <span className="autofill-label">Vehicle No</span>
                          <span className="autofill-value">{selectedCreateVehicle.vehicleRegistration}</span>
                        </div>
                        <div>
                          <span className="autofill-label">Make &amp; Model</span>
                          <span className="autofill-value">{selectedCreateVehicle.make} {selectedCreateVehicle.model}</span>
                        </div>
                        <div>
                          <span className="autofill-label">Year</span>
                          <span className="autofill-value">{selectedCreateVehicle.year || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="autofill-label">Customer Name</span>
                          <span className="autofill-value">{autoCustomerName}</span>
                        </div>
                        <div>
                          <span className="autofill-label">Mobile</span>
                          <span className="autofill-value">{autoContactNumber}</span>
                        </div>
                        <div>
                          <span className="autofill-label">VIN</span>
                          <span className="autofill-value">{selectedCreateVehicle.vin || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                  <div className="appointment-form-group">
                    <label htmlFor="createAppointmentDate">Appointment Date *</label>
                    <input
                      id="createAppointmentDate"
                      name="appointmentDate"
                      type="date"
                      value={createForm.appointmentDate}
                      onChange={handleCreateInputChange}
                      required
                    />
                  </div>

                  <div className="appointment-form-group">
                    <label htmlFor="createAppointmentTime">Appointment Time *</label>
                    <select
                      id="createAppointmentTime"
                      name="appointmentTime"
                      value={createForm.appointmentTime}
                      onChange={handleCreateInputChange}
                      required
                    >
                      <option value="">
                        {createForm.appointmentDate ? 'Select a time slot' : 'Select a date first'}
                      </option>
                      {availableSlots.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>

                  <div className="appointment-form-group">
                    <label htmlFor="createServiceType">Service Type *</label>
                    <select
                      id="createServiceType"
                      name="serviceType"
                      value={createForm.serviceType}
                      onChange={handleCreateInputChange}
                      required
                    >
                      <option value="">Select a service</option>
                      {serviceOptions.map((service) => (
                        <option key={service} value={service}>{service}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="appointment-form-group appointment-form-group-full">
                  <label htmlFor="createNotes">Notes (Optional)</label>
                  <textarea
                    id="createNotes"
                    name="notes"
                    value={createForm.notes}
                    onChange={handleCreateInputChange}
                    rows="4"
                    placeholder="Add any special requests or notes for your appointment"
                  />
                </div>

                <div className="appointment-modal-footer">
                  <button type="button" className="btn btn-secondary-action" onClick={closeCreateModal} disabled={isSaving}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-save" disabled={isSaving}>
                    {isSaving ? 'Creating...' : 'Create Appointment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Cancellation Reason Modal */}
        {showCancellationModal && (
          <div className="appointment-modal-overlay" onClick={closeCancellationModal}>
            <div className="appointment-modal" onClick={(event) => event.stopPropagation()}>
              <div className="appointment-modal-header">
                <div>
                  <h2>Cancel Appointment</h2>
                  <p>Please provide a reason for cancellation (optional)</p>
                </div>
                <button type="button" className="appointment-modal-close" onClick={closeCancellationModal}>
                  ✕
                </button>
              </div>

              <div className="appointment-edit-form">
                <div className="appointment-form-group appointment-form-group-full">
                  <label htmlFor="cancellationReason">Cancellation Reason</label>
                  <textarea
                    id="cancellationReason"
                    value={cancellationReason}
                    onChange={(e) => setCancellationReason(e.target.value)}
                    rows="4"
                    placeholder="Enter why you are cancelling this appointment (e.g., Vehicle repair completed, Scheduling conflict, Personal reasons, etc.)"
                  />
                  <p style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
                    Both you and the manager will be able to see this reason.
                  </p>
                </div>

                <div className="appointment-modal-footer">
                  <button type="button" className="btn btn-secondary-action" onClick={closeCancellationModal}>
                    Keep Appointment
                  </button>
                  <button type="button" className="btn btn-cancel" onClick={confirmCancellation} style={{ backgroundColor: '#dc2626' }}>
                    Confirm Cancellation
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentBookings;
