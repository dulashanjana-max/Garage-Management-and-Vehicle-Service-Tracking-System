import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import bookingService from '../services/bookingService';
import '../styles/BookingModal.css';

const TOTAL_BOOKINGS_PER_SLOT = 3;

/**
 * Multi-step Booking Modal Component
 * Step 1: Vehicle & Contact Details
 * Step 2: Choose Date & Time
 * Step 3: Service Selection & Confirmation
 */
const BookingModal = ({ isOpen, onClose, onBookingCreated }) => {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [formData, setFormData] = useState({
    // Step 1
    vehicleNo: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleType: '',
    vehicleYear: '',
    contactWhatsapp: '',
    yourName: '',
    
    // Step 2
    selectedDate: '',
    selectedTime: '',
    
    // Step 3
    serviceType: '',
    notes: ''
  });
  const [vehicles, setVehicles] = useState([]);
  const [vehicleSuggestions, setVehicleSuggestions] = useState([]);
  const [vehicleSearch, setVehicleSearch] = useState('');

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availableSlots, setAvailableSlots] = useState([]);
  const [fullyBookedDates, setFullyBookedDates] = useState([]);
  const [holidayDates, setHolidayDates] = useState([]);

  const services = [
    'Full Service',
    'Service (Oil change only)',
    'Tune up',
    'Engine Scan',
    'Electrical Work',
    'Detailing',
    'Brake Service',
    'Battery Service'
  ];

  const API_BASE_URL = 'http://localhost:8080/api';

  const timeSlots = [
    '09:00 AM', '09:30 AM', '10:00 AM',
    '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '12:30 PM', '01:00 PM',
    '01:30 PM', '02:00 PM', '02:30 PM',
    '03:00 PM', '03:30 PM', '04:00 PM',
    '04:30 PM', '05:00 PM', '05:30 PM',
    '06:00 PM'
  ];

  const vehicleMakes = ['Toyota', 'Honda', 'BMW', 'Mercedes', 'Audi', 'Nissan', 'Mazda', 'Hyundai', 'Kia', 'Ford'];
  
  const vehicleModels = {
    Toyota: ['Corolla', 'Camry', 'RAV4', 'Highlander', 'Prius', 'Yaris', 'Vios'],
    Honda: ['Civic', 'Accord', 'CR-V', 'Pilot', 'Jazz', 'City', 'Odyssey'],
    BMW: ['3 Series', '5 Series', '7 Series', 'X3', 'X5', 'X7', 'Z4'],
    Mercedes: ['C-Class', 'E-Class', 'S-Class', 'GLE', 'GLC', 'A-Class', 'CLA'],
    Audi: ['A3', 'A4', 'A6', 'Q3', 'Q5', 'Q7', 'A8'],
    Nissan: ['Altima', 'Maxima', 'Sentra', 'Qashqai', 'X-Trail', 'Navara', 'Micra'],
    Mazda: ['Mazda3', 'Mazda6', 'CX-5', 'CX-9', 'MX-5', 'CX-30', 'Mazda2'],
    Hyundai: ['Elantra', 'Sonata', 'Santa Fe', 'Tucson', 'Venue', 'Kona', 'i20'],
    Kia: ['Cerato', 'Optima', 'Sorento', 'Sportage', 'Picanto', 'Forte', 'Seltos'],
    Ford: ['Focus', 'Fusion', 'Mustang', 'Escape', 'Explorer', 'Ranger', 'F-150']
  };
  
  const vehicleTypes = ['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Wagon', 'Van', 'Truck'];

  const normalizeString = (value) => {
    if (!value) return '';
    return value.toString().toLowerCase().replace(/[^a-z0-9]/g, '');
  };

  const inferVehicleType = (vehicle) => {
    if (vehicle?.vehicleType) {
      return vehicle.vehicleType;
    }

    const modelText = normalizeString(vehicle?.model || '');
    if (modelText.includes('rav4') || modelText.includes('crv') || modelText.includes('xtrail') || modelText.includes('sportage') || modelText.includes('tucson') || modelText.includes('suv')) {
      return 'SUV';
    }
    if (modelText.includes('ranger') || modelText.includes('navara') || modelText.includes('f150') || modelText.includes('truck')) {
      return 'Truck';
    }
    if (modelText.includes('van')) {
      return 'Van';
    }

    return 'Sedan';
  };

  const getAutoContactNumber = () => user?.mobileNumber || user?.contactNumber || user?.phone || '';
  const getAutoCustomerName = () => user?.fullName || user?.name || '';

  const applyVehicleAutofill = (vehicle) => {
    setFormData((prev) => ({
      ...prev,
      vehicleNo: vehicle.vehicleRegistration || prev.vehicleNo,
      vehicleMake: vehicle.make || prev.vehicleMake,
      vehicleModel: vehicle.model || prev.vehicleModel,
      vehicleType: inferVehicleType(vehicle) || prev.vehicleType,
      vehicleYear: vehicle.year ? String(vehicle.year) : (vehicle.vehicleYear ? String(vehicle.vehicleYear) : prev.vehicleYear),
      contactWhatsapp: getAutoContactNumber() || prev.contactWhatsapp,
      yourName: getAutoCustomerName() || prev.yourName
    }));
  };

  const getAvailableMakes = () => {
    const customerMakes = vehicles
      .map((v) => v.make)
      .filter(Boolean);
    return Array.from(new Set([...vehicleMakes, ...customerMakes]));
  };

  const fetchVehicles = async () => {
    try {
      let url = `${API_BASE_URL}/vehicles`;
      
      // Use customer-specific endpoint for customers
      if (user?.role === 'CUSTOMER' && user?.customerId) {
        url = `${API_BASE_URL}/vehicles/customer/${user.customerId}`;
      }
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        console.log('🚗 Vehicles loaded:', data);
        setVehicles(Array.isArray(data) ? data : []);
      } else {
        console.error('Failed to fetch vehicles', response.status);
      }
    } catch (err) {
      console.error('Error fetching vehicles', err);
    }
  };

  React.useEffect(() => {
    fetchVehicles();
  }, [user?.customerId]);

  React.useEffect(() => {
    if (isOpen) {
      setCurrentMonth(new Date());
      // Auto-populate manager's name and contact when modal opens
      setFormData(prev => ({
        ...prev,
        yourName: user?.fullName || user?.firstName || user?.name || '',
        contactWhatsapp: user?.mobileNumber || user?.contactNumber || user?.phone || prev.contactWhatsapp
      }));
    }
  }, [isOpen, user]);

  const toDisplayDate = (date) => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  };

  const toApiDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const loadMonthAvailability = async (monthDate) => {
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);

    try {
      const [fullDates, holidayResponse] = await Promise.all([
        bookingService.getFullyBookedDates(toApiDate(startDate), toApiDate(endDate)),
        fetch(`${API_BASE_URL}/holidays/dates?year=${monthDate.getFullYear()}`)
      ]);

      const holidayData = holidayResponse.ok ? await holidayResponse.json() : { dates: [] };
      setFullyBookedDates(Array.isArray(fullDates) ? fullDates : []);
      setHolidayDates(Array.isArray(holidayData.dates) ? holidayData.dates : []);
    } catch (error) {
      console.error('Error loading month availability:', error);
      setFullyBookedDates([]);
      setHolidayDates([]);
    }
  };

  const loadAvailableSlots = async (date) => {
    try {
      const slots = await bookingService.getAvailableSlots(toApiDate(date));
      setAvailableSlots(Array.isArray(slots) ? slots : []);
    } catch (error) {
      console.error('Error loading slots:', error);
      setAvailableSlots([]);
    }
  };

  React.useEffect(() => {
    if (!isOpen) {
      return;
    }

    loadMonthAvailability(currentMonth);
  }, [currentMonth, isOpen]);

  React.useEffect(() => {
    if (!formData.selectedDate) {
      setAvailableSlots([]);
      return;
    }

    const selectedDate = new Date(formData.selectedDate);
    if (Number.isNaN(selectedDate.getTime())) {
      setAvailableSlots([]);
      return;
    }

    loadAvailableSlots(selectedDate);
  }, [formData.selectedDate]);

  const handleVehicleSearchChange = (value) => {
    setVehicleSearch(value);

    setFormData((prev) => ({
      ...prev,
      vehicleNo: value
    }));

    if (!value.trim()) {
      setVehicleSuggestions([]);
      return;
    }

    const searchKey = normalizeString(value);
    const matches = vehicles.filter((vehicle) => {
      const normalizedRego = normalizeString(vehicle.vehicleRegistration);
      return normalizedRego.includes(searchKey);
    });

    // If an exact registration match exists, auto-select it.
    const exactMatch = matches.find((vehicle) =>
      normalizeString(vehicle.vehicleRegistration) === searchKey
    );

    if (exactMatch) {
      setVehicleSearch(exactMatch.vehicleRegistration);
      setVehicleSuggestions([]);
      applyVehicleAutofill(exactMatch);
      return;
    }

    if (!matches.length) {
      setVehicleSuggestions([]);
      return;
    }

    setVehicleSuggestions(matches.slice(0, 5));
  };

  const selectSuggestedVehicle = (vehicle) => {
    setVehicleSearch(vehicle.vehicleRegistration);
    setVehicleSuggestions([]);
    applyVehicleAutofill(vehicle);
  };

  const getMatchedRegisteredVehicle = (vehicleNoValue) => {
    const normalized = normalizeString(vehicleNoValue);
    if (!normalized) {
      return null;
    }

    return vehicles.find((vehicle) => normalizeString(vehicle.vehicleRegistration) === normalized) || null;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === 'vehicleNo') {
      handleVehicleSearchChange(value);
    }
  };

  const handleDateClick = (day) => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const isoDate = toApiDate(date);

    if (holidayDates.includes(isoDate) || fullyBookedDates.includes(isoDate)) {
      setErrorMessage('This day is fully booked or unavailable. Please select another date.');
      return;
    }

    const formattedDate = toDisplayDate(date);
    setFormData(prev => ({
      ...prev,
      selectedDate: formattedDate,
      selectedTime: ''
    }));
  };

  const handleTimeClick = (time) => {
    if (!availableSlots.includes(time)) {
      setErrorMessage(`This time slot is full. Maximum ${TOTAL_BOOKINGS_PER_SLOT} bookings are allowed.`);
      return;
    }

    setFormData(prev => ({
      ...prev,
      selectedTime: time
    }));
  };

  const handleServiceClick = (service) => {
    setFormData(prev => ({
      ...prev,
      serviceType: service
    }));
  };

  const handleBookNow = async (service) => {
    // Select service and submit immediately
    const updatedFormData = { ...formData, serviceType: service };
    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      if (vehicles.length === 0) {
        throw new Error('You must register a vehicle before booking an appointment.');
      }

      const selectedVehicle = getMatchedRegisteredVehicle(updatedFormData.vehicleNo);
      if (!selectedVehicle) {
        throw new Error('Please select a registered vehicle from your vehicle list.');
      }

      if (!updatedFormData.vehicleNo || !updatedFormData.vehicleMake || !updatedFormData.vehicleModel ||
          !updatedFormData.yourName || !updatedFormData.contactWhatsapp ||
          !updatedFormData.selectedDate || !updatedFormData.selectedTime) {
        throw new Error('All fields are required. Please review all steps.');
      }
      const bookingData = {
        customerId: user?.customerId ?? null,
        vehicleId: selectedVehicle.vehicleId,
        vehicleNo: selectedVehicle.vehicleRegistration,
        vehicleMake: selectedVehicle.make,
        vehicleModel: selectedVehicle.model,
        vehicleType: selectedVehicle.vehicleType || inferVehicleType(selectedVehicle),
        vehicleYear: selectedVehicle.year ? String(selectedVehicle.year) : '',
        contactWhatsapp: updatedFormData.contactWhatsapp,
        customerName: updatedFormData.yourName,
        appointmentDate: updatedFormData.selectedDate,
        appointmentTime: updatedFormData.selectedTime,
        serviceType: service,
        notes: updatedFormData.notes,
      };
      console.log('Submitting booking data:', bookingData);
      const response = await bookingService.createBooking(bookingData);
      console.log('Booking created:', response);
      const message = response?.bookingId 
        ? `✓ Booking request sent! Booking ID: ${response.bookingId}. The manager will assign a technician and confirm it.`
        : `✓ Booking request sent! The manager will assign a technician and confirm it.`;
      setSuccessMessage(message);
      
      // Dispatch a global event to notify other components (like AppointmentBookings) of new booking
      window.dispatchEvent(new CustomEvent('bookingCreated', { 
        detail: { bookingId: response?.bookingId, timestamp: Date.now() } 
      }));
      
      setTimeout(() => {
        setFormData({ vehicleNo: '', vehicleMake: '', vehicleModel: '', vehicleType: '', vehicleYear: '', contactWhatsapp: '', yourName: '', selectedDate: '', selectedTime: '', serviceType: '', notes: '' });
        setCurrentStep(1);
        // Call callback to refresh bookings in parent component
        if (onBookingCreated) {
          onBookingCreated();
        }
        onClose();
      }, 2000);
    } catch (error) {
      setErrorMessage(`✗ Booking failed: ${error.message}`);
      console.error('Booking error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDaysInMonth = () => {
    return new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = () => {
    return new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const handleNext = () => {
    setErrorMessage('');

    if (vehicles.length === 0) {
      setErrorMessage('You must register a vehicle before booking an appointment.');
      return;
    }
    
    // Validate current step before moving to next
    if (currentStep === 1) {
      const selectedVehicle = getMatchedRegisteredVehicle(formData.vehicleNo);
      if (!selectedVehicle) {
        setErrorMessage('Please select a registered vehicle from your vehicle list.');
        return;
      }

      if (!formData.vehicleNo || !formData.vehicleMake || !formData.vehicleModel || 
          !formData.vehicleType || !formData.contactWhatsapp || !formData.yourName) {
        setErrorMessage('Please fill in all Step 1 fields');
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.selectedDate || !formData.selectedTime) {
        setErrorMessage('Please select both date and time');
        return;
      }
    }
    
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (vehicles.length === 0) {
        throw new Error('You must register a vehicle before booking an appointment.');
      }

      const selectedVehicle = getMatchedRegisteredVehicle(formData.vehicleNo);
      if (!selectedVehicle) {
        throw new Error('Please select a registered vehicle from your vehicle list.');
      }

      // Validate Step 3 - service type
      if (!formData.serviceType) {
        throw new Error('Please select a service type');
      }

      // Final validation before submitting
      if (!formData.vehicleNo || !formData.vehicleMake || !formData.vehicleModel || !formData.yourName || 
          !formData.contactWhatsapp || !formData.selectedDate || 
          !formData.selectedTime || !formData.serviceType) {
        throw new Error('All fields are required. Please review all steps.');
      }

      // Prepare booking data
      const bookingData = {
        customerId: user?.customerId ?? null,
        vehicleId: selectedVehicle.vehicleId,
        vehicleNo: selectedVehicle.vehicleRegistration,
        vehicleMake: selectedVehicle.make,
        vehicleModel: selectedVehicle.model,
        vehicleType: selectedVehicle.vehicleType || inferVehicleType(selectedVehicle),
        vehicleYear: selectedVehicle.year ? String(selectedVehicle.year) : '',
        contactWhatsapp: formData.contactWhatsapp,
        customerName: formData.yourName,
        appointmentDate: formData.selectedDate,
        appointmentTime: formData.selectedTime,
        serviceType: formData.serviceType,
        notes: formData.notes,
      };

      console.log('Submitting booking data:', bookingData);
      const response = await bookingService.createBooking(bookingData);
      console.log('Booking created:', response);
      
      // Dispatch a global event to notify other components (like AppointmentBookings) of new booking
      window.dispatchEvent(new CustomEvent('bookingCreated', { 
        detail: { bookingId: response?.bookingId, timestamp: Date.now() } 
      }));
      
      // Show success message
      setSuccessMessage(`✓ Booking request sent! Booking ID: ${response.bookingId || 'pending'}. The manager will assign a technician and confirm it.`);
      
      // Reset form after 2 seconds and close
      setTimeout(() => {
        setFormData({
          vehicleNo: '',
          vehicleMake: '',
          vehicleModel: '',
          vehicleType: '',
          vehicleYear: '',
          contactWhatsapp: '',
          yourName: '',
          selectedDate: '',
          selectedTime: '',
          serviceType: '',
          notes: ''
        });
        setCurrentStep(1);
        // Call callback to refresh bookings in parent component
        if (onBookingCreated) {
          onBookingCreated();
        }
        onClose();
      }, 2000);
    } catch (error) {
      setErrorMessage(`✗ Booking failed: ${error.message}`);
      console.error('Booking error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="booking-modal-overlay" onClick={onClose}>
      <div className="booking-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="booking-header">
          <h2>Book an Appointment</h2>
          <button className="booking-close" onClick={onClose}>✕</button>
        </div>

        {/* Progress Indicator */}
        <div className="booking-progress">
          <div className={`progress-step ${currentStep >= 1 ? 'active' : ''}`}>
            <span>1</span> Vehicle Details
          </div>
          <div className={`progress-step ${currentStep >= 2 ? 'active' : ''}`}>
            <span>2</span> Date & Time
          </div>
          <div className={`progress-step ${currentStep >= 3 ? 'active' : ''}`}>
            <span>3</span> Service
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Error Message */}
          {errorMessage && (
            <div className="booking-message error-message">
              {errorMessage}
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div className="booking-message success-message">
              {successMessage}
            </div>
          )}
          {/* Step 1: Vehicle & Contact Details */}
          {currentStep === 1 && (
            <div className="booking-step">
              <h3>Step 1: Vehicle & Contact Details</h3>
              
              <div className="booking-section">
                <h4>Vehicle Information</h4>

                {vehicles.length === 0 && (
                  <div className="booking-message error-message" style={{ marginBottom: '12px' }}>
                    No registered vehicles found. Please register a vehicle first, then create a booking.
                  </div>
                )}
                
                <div className="booking-form-row">
                  <div className="booking-form-group" style={{ position: 'relative' }}>
                    <label>VEHICLE NO *</label>
                    <input
                      type="text"
                      name="vehicleNo"
                      value={vehicleSearch || formData.vehicleNo}
                      onChange={(e) => handleVehicleSearchChange(e.target.value)}
                      placeholder="e.g., ABC-1234"
                      autoComplete="off"
                      required
                    />
                    {vehicleSuggestions.length > 0 && (
                      <ul className="vehicle-suggestions-list">
                        {vehicleSuggestions.map((vehicle) => (
                          <li key={vehicle.vehicleId} onClick={() => selectSuggestedVehicle(vehicle)}>
                            {vehicle.vehicleRegistration}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="booking-form-group">
                    <label>MAKE *</label>
                    <select
                      name="vehicleMake"
                      value={formData.vehicleMake}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">Select Make</option>
                      {getAvailableMakes().map(make => (
                        <option key={make} value={make}>{make}</option>
                      ))}
                      {formData.vehicleMake && !getAvailableMakes().includes(formData.vehicleMake) && (
                        <option value={formData.vehicleMake}>{formData.vehicleMake}</option>
                      )}
                    </select>
                  </div>
                </div>

                <div className="booking-form-row">
                  <div className="booking-form-group">
                    <label>MODEL *</label>
                    <select
                      name="vehicleModel"
                      value={formData.vehicleModel}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">Select Model</option>
                      {formData.vehicleMake && vehicleModels[formData.vehicleMake] && 
                        vehicleModels[formData.vehicleMake].map(model => (
                          <option key={model} value={model}>{model}</option>
                        ))
                      }
                      {formData.vehicleModel && !((formData.vehicleMake && vehicleModels[formData.vehicleMake] || []).includes(formData.vehicleModel)) && (
                        <option value={formData.vehicleModel}>{formData.vehicleModel}</option>
                      )}
                    </select>
                  </div>
                  <div className="booking-form-group">
                    <label>TYPE *</label>
                    <select
                      name="vehicleType"
                      value={formData.vehicleType}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">Select Type</option>
                      {vehicleTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="booking-form-group">
                  <label>VEHICLE YEAR</label>
                  <input
                    type="text"
                    name="vehicleYear"
                    value={formData.vehicleYear}
                    onChange={handleInputChange}
                    placeholder="e.g., 2023"
                  />
                </div>
              </div>

              <div className="booking-section">
                <h4>Contact Information</h4>
                
                <div className="booking-form-row">
                  <div className="booking-form-group">
                    <label>CONTACT NUMBER (WHATSAPP) *</label>
                    <input
                      type="tel"
                      name="contactWhatsapp"
                      value={formData.contactWhatsapp}
                      onChange={handleInputChange}
                      placeholder="Enter your phone number"
                      required
                    />
                  </div>
                  <div className="booking-form-group">
                    <label>YOUR NAME *</label>
                    <input
                      type="text"
                      name="yourName"
                      value={formData.yourName}
                      onChange={handleInputChange}
                      placeholder="Enter your full name"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Choose Date & Time */}
          {currentStep === 2 && (
            <div className="booking-step">
              <h3>Step 2: Choose Date & Time</h3>
              
              <div className="booking-date-time">
                <div className="booking-calendar">
                  <div className="calendar-header">
                    <button type="button" onClick={previousMonth}>← Previous</button>
                    <h4>{currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h4>
                    <button type="button" onClick={nextMonth}>Next →</button>
                  </div>

                  <div className="calendar-weekdays">
                    {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(day => (
                      <div key={day} className="weekday">{day}</div>
                    ))}
                  </div>

                  <div className="calendar-days">
                    {Array.from({ length: getFirstDayOfMonth() }).map((_, i) => (
                      <div key={`empty-${i}`} className="empty-day"></div>
                    ))}
                    {Array.from({ length: getDaysInMonth() }).map((_, i) => {
                      const day = i + 1;

                      // Ensure selected class is applied only when exactly the same date is selected,
                      // not just a substring match from the year/month text.
                      const selectedDateObj = formData.selectedDate ? new Date(formData.selectedDate) : null;
                      const isSelected = selectedDateObj
                        ? selectedDateObj.getDate() === day &&
                          selectedDateObj.getMonth() === currentMonth.getMonth() &&
                          selectedDateObj.getFullYear() === currentMonth.getFullYear()
                        : false;

                      const isoDate = toApiDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
                      const isUnavailableDate = fullyBookedDates.includes(isoDate) || holidayDates.includes(isoDate);
                      
                      // Check if date is in the past
                      const dateToCheck = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const isPastDate = dateToCheck < today;

                      return (
                        <button
                          key={day}
                          type="button"
                          className={`calendar-day ${isSelected ? 'selected' : ''} ${isUnavailableDate ? 'full-day' : ''} ${isPastDate ? 'past-date' : ''}`}
                          onClick={() => handleDateClick(day)}
                          disabled={isUnavailableDate || isPastDate}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="booking-time-slots">
                  <h4>Select Time</h4>
                  <div className="time-slot-info">
                    Date: {formData.selectedDate || 'Thursday, March 26, 2026'}
                    {formData.selectedDate && <span> | Max {TOTAL_BOOKINGS_PER_SLOT} bookings per slot</span>}
                  </div>
                  <div className="time-slots">
                    {timeSlots.map(time => (
                      <button
                        key={time}
                        type="button"
                        className={`time-slot ${formData.selectedTime === time ? 'selected' : ''} ${formData.selectedDate && !availableSlots.includes(time) ? 'full' : ''}`}
                        onClick={() => handleTimeClick(time)}
                        disabled={Boolean(formData.selectedDate) && !availableSlots.includes(time)}
                      >
                        {time} {formData.selectedDate && !availableSlots.includes(time) ? '(Full)' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Service Selection */}
          {currentStep === 3 && (
            <div className="booking-step">
              <h3>Step 3: Select Service</h3>
              
              <div className="booking-section">
                <h4>Service Categories</h4>
                <div className="service-tabs">
                  {['All Services', 'Service Section', 'Electrical/ Tune up Section', 'Running Repair Section'].map((tab, i) => (
                    <button key={i} type="button" className={`service-tab ${i === 0 ? 'active' : ''}`}>
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="booking-section">
                <h4>Available Services</h4>
                <div className="services-list">
                  {services.map((service, i) => (
                    <div
                      key={i}
                      className={`service-option ${formData.serviceType === service ? 'selected' : ''}`}
                    >
                      <span>{service}</span>
                      <button
                        type="button"
                        className="book-now-btn"
                        onClick={() => handleBookNow(service)}
                        disabled={isSubmitting}
                      >
                        {isSubmitting && formData.serviceType === service ? 'Booking...' : 'Book Now'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="booking-section">
                <h4>Additional Notes</h4>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Any special requests or notes about your vehicle?"
                  rows="4"
                />
              </div>

              <div className="booking-summary">
                <h4>Booking Summary</h4>
                <div className="summary-item">
                  <span>Vehicle:</span>
                  <span>{formData.vehicleNo} ({formData.vehicleMake} {formData.vehicleModel})</span>
                </div>
                <div className="summary-item">
                  <span>Date & Time:</span>
                  <span>{formData.selectedDate} {formData.selectedTime}</span>
                </div>
                <div className="summary-item">
                  <span>Service:</span>
                  <span>{formData.serviceType || 'Not selected'}</span>
                </div>
                <div className="summary-item">
                  <span>Customer:</span>
                  <span>{formData.yourName}</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="booking-actions">
            <button
              type="button"
              className="booking-btn cancel-btn"
              onClick={() => currentStep > 1 ? handlePrevious() : onClose()}
            >
              {currentStep > 1 ? '← Previous' : 'Cancel'}
            </button>
            
            {currentStep < 3 ? (
              <button
                type="button"
                className="booking-btn next-btn"
                onClick={handleNext}
                disabled={isSubmitting}
              >
                Next →
              </button>
            ) : (
              <button
                type="submit"
                className="booking-btn confirm-btn"
                disabled={isSubmitting || !formData.serviceType}
                title={!formData.serviceType ? 'Click Book Now on a service above' : ''}
              >
                {isSubmitting ? 'Processing...' : formData.serviceType ? `Confirm: ${formData.serviceType}` : 'Select a Service Above'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingModal;
