import React, { useEffect, useState } from 'react';
import { Truck, ArrowRight, MapPin, Users, Clock } from 'lucide-react';
import BookingModal from './BookingModal';
import PendingAppointmentsNotification from './PendingAppointmentsNotification';
import { useAuth } from '../context/AuthContext';
import '../styles/Hero.css';

const Hero = () => {
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';
  const { user, isManager } = useAuth();
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [holidays, setHolidays] = useState([]);
  const [holidayForm, setHolidayForm] = useState({ name: '', date: '', description: '' });
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [editHolidayForm, setEditHolidayForm] = useState({ name: '', date: '', description: '' });
  const [holidayError, setHolidayError] = useState('');
  const [holidaySuccess, setHolidaySuccess] = useState('');

  const toLocalIsoDate = (year, month, day) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const formatHolidayDate = (isoDate) => {
    if (!isoDate || typeof isoDate !== 'string') {
      return isoDate;
    }

    const [yearStr, monthStr, dayStr] = isoDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);

    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return isoDate;
    }

    const localDate = new Date(year, month - 1, day);
    return localDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const loadHolidays = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/holidays/upcoming`);
      if (!response.ok) {
        return;
      }

      const data = await response.json();
      setHolidays(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading holidays:', error);
    }
  };

  useEffect(() => {
    loadHolidays();
  }, []);

  const handleHolidayInputChange = (event) => {
    const { name, value } = event.target;
    setHolidayForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddHoliday = async (event) => {
    event.preventDefault();
    setHolidayError('');
    setHolidaySuccess('');

    try {
      const response = await fetch(`${API_BASE_URL}/holidays`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        },
        body: JSON.stringify(holidayForm)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to add holiday');
      }

      setHolidaySuccess('Holiday added successfully.');
      setHolidayForm({ name: '', date: '', description: '' });
      await loadHolidays();
    } catch (error) {
      setHolidayError(error.message);
    }
  };

  const startEditHoliday = (holiday) => {
    setHolidayError('');
    setHolidaySuccess('');
    setEditingHoliday(holiday);
    setEditHolidayForm({
      name: holiday.name || '',
      date: holiday.date || '',
      description: holiday.description || ''
    });
  };

  const cancelEditHoliday = () => {
    setEditingHoliday(null);
    setEditHolidayForm({ name: '', date: '', description: '' });
  };

  const handleEditHolidayInputChange = (event) => {
    const { name, value } = event.target;
    setEditHolidayForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdateHoliday = async (event) => {
    event.preventDefault();

    if (!editingHoliday) {
      return;
    }

    setHolidayError('');
    setHolidaySuccess('');

    try {
      const params = new URLSearchParams({
        originalDate: editingHoliday.date,
        originalName: editingHoliday.name
      });

      const response = await fetch(`${API_BASE_URL}/holidays?${params.toString()}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        },
        body: JSON.stringify(editHolidayForm)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to update holiday');
      }

      setHolidaySuccess('Holiday updated successfully. Email sent to customers automatically.');
      cancelEditHoliday();
      await loadHolidays();
    } catch (error) {
      setHolidayError(error.message);
    }
  };

  const handleDeleteHoliday = async (holiday) => {
    setHolidayError('');
    setHolidaySuccess('');

    const confirmed = window.confirm(`Delete holiday "${holiday.name}" on ${holiday.date}?`);
    if (!confirmed) {
      return;
    }

    try {
      const params = new URLSearchParams({ date: holiday.date, name: holiday.name });
      const response = await fetch(`${API_BASE_URL}/holidays?${params.toString()}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': user?.role || 'UNKNOWN'
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to delete holiday');
      }

      setHolidaySuccess('Holiday deleted successfully. Email sent to customers automatically.');
      if (editingHoliday && editingHoliday.name === holiday.name && editingHoliday.date === holiday.date) {
        cancelEditHoliday();
      }
      await loadHolidays();
    } catch (error) {
      setHolidayError(error.message);
    }
  };

  const holidayDateSet = new Set((holidays || []).map((holiday) => holiday.date));
  const defaultHolidayNames = new Set([
    "New Year's Day",
    'Independence Day',
    'Sinhala & Tamil New Year Eve',
    'Sinhala & Tamil New Year',
    'Labour Day',
    'Christmas Day'
  ]);

  const isEditableHoliday = (holiday) => !defaultHolidayNames.has(holiday?.name || '');

  const calendarBaseDate = new Date();
  const calendarYear = calendarBaseDate.getFullYear();
  const calendarMonth = calendarBaseDate.getMonth();
  const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();

  const miniCalendarCells = Array.from({ length: startWeekday + daysInMonth }, (_, index) => {
    if (index < startWeekday) {
      return null;
    }
    const day = index - startWeekday + 1;
    const isoDate = toLocalIsoDate(calendarYear, calendarMonth, day);
    return {
      day,
      isoDate,
      isHoliday: holidayDateSet.has(isoDate)
    };
  });

  return (
    <section className="hero">
      <div className="hero-container">
        <PendingAppointmentsNotification />
        
        {/* Left Column */}
        <div className="hero-left">
          {/* Badge */}
          <div className="badge">
            <Truck size={16} className="badge-icon" />
            <span>Premium Auto Care Services</span>
          </div>

          {/* Headline */}
          <h1 className="headline">Premium Auto Care & Digital Service Tracking</h1>

          {/* Subtext */}
          <p className="subtext">
            Experience transparency with real-time job tracking, digital records, and expert collision repairs. Our certified mechanics deliver excellence in every service, backed by over 15 years of industry expertise.
          </p>

          {/* Action Buttons */}
          <div className="action-buttons">
            <button 
              className="btn btn-primary"
              onClick={() => setIsBookingOpen(true)}
            >
              Book an Appointment
              <ArrowRight size={18} className="btn-icon" />
            </button>
            <button className="btn btn-secondary">Learn More</button>
          </div>

          {/* Stats Row */}
          <div className="stats-row">
            <div className="stat-item">
              <span className="stat-number">500+</span>
              <span className="stat-label">Happy Customers</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <span className="stat-number">15+</span>
              <span className="stat-label">Years Experience</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <span className="stat-number">24/7</span>
              <span className="stat-label">Support</span>
            </div>
          </div>

          {holidays.length > 0 && (
            <div className="holiday-calendar-card">
              <h3>Holiday Calendar</h3>
              <p>Appointments are limited or closed on these dates. Upcoming holiday emails are sent automatically to all customers.</p>

              <div className="mini-calendar" aria-label="Small holiday calendar">
                <div className="mini-calendar-header">
                  {calendarBaseDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </div>
                <div className="mini-calendar-weekdays">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>
                <div className="mini-calendar-grid">
                  {miniCalendarCells.map((cell, index) => {
                    if (!cell) {
                      return <span key={`empty-${index}`} className="mini-calendar-empty" />;
                    }

                    return (
                      <span
                        key={cell.isoDate}
                        className={`mini-calendar-day ${cell.isHoliday ? 'holiday-day' : ''}`}
                        title={cell.isHoliday ? 'Holiday' : ''}
                      >
                        {cell.day}
                      </span>
                    );
                  })}
                </div>
              </div>

              {isManager() && (
                <form className="holiday-form" onSubmit={handleAddHoliday}>
                  <input
                    type="text"
                    name="name"
                    value={holidayForm.name}
                    onChange={handleHolidayInputChange}
                    placeholder="Holiday name"
                    required
                  />
                  <input
                    type="date"
                    name="date"
                    value={holidayForm.date}
                    onChange={handleHolidayInputChange}
                    required
                  />
                  <textarea
                    name="description"
                    value={holidayForm.description}
                    onChange={handleHolidayInputChange}
                    placeholder="Holiday description"
                    rows="2"
                    required
                  />
                  <button type="submit" className="btn btn-primary holiday-add-btn">Add Holiday</button>
                  {holidayError && <p className="holiday-form-message holiday-form-error">{holidayError}</p>}
                  {holidaySuccess && <p className="holiday-form-message holiday-form-success">{holidaySuccess}</p>}
                </form>
              )}

              {isManager() && editingHoliday && (
                <form className="holiday-form holiday-edit-form" onSubmit={handleUpdateHoliday}>
                  <input
                    type="text"
                    name="name"
                    value={editHolidayForm.name}
                    onChange={handleEditHolidayInputChange}
                    placeholder="Holiday name"
                    required
                  />
                  <input
                    type="date"
                    name="date"
                    value={editHolidayForm.date}
                    onChange={handleEditHolidayInputChange}
                    required
                  />
                  <textarea
                    name="description"
                    value={editHolidayForm.description}
                    onChange={handleEditHolidayInputChange}
                    placeholder="Holiday description"
                    rows="2"
                    required
                  />
                  <div className="holiday-edit-actions">
                    <button type="submit" className="btn btn-primary holiday-add-btn">Update Holiday</button>
                    <button type="button" className="btn btn-secondary" onClick={cancelEditHoliday}>Cancel</button>
                  </div>
                </form>
              )}

              <div className="holiday-list">
                {holidays.slice(0, 5).map((holiday) => (
                  <div key={`${holiday.name}-${holiday.date}`} className="holiday-item">
                    <div>
                      <strong>{holiday.name}</strong>
                      <span>{formatHolidayDate(holiday.date)}</span>
                    </div>
                    <p>{holiday.description}</p>
                    {isManager() && isEditableHoliday(holiday) && (
                      <div className="holiday-item-actions">
                        <button type="button" className="btn btn-edit" onClick={() => startEditHoliday(holiday)}>Edit</button>
                        <button type="button" className="btn btn-cancel" onClick={() => handleDeleteHoliday(holiday)}>Delete</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column */}
        <div className="hero-right">
          <div className="blue-container">
            {/* Car Icon - Center Visual */}
            <div className="car-icon-container">
              <svg
                className="car-icon"
                viewBox="0 0 200 140"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Car body */}
                <path
                  d="M 40 80 L 50 50 L 150 50 L 160 80 L 160 110 Q 160 120 150 120 L 50 120 Q 40 120 40 110 Z"
                  fill="#ffffff"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                {/* Windows */}
                <rect x="60" y="60" width="35" height="25" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1" />
                <rect x="105" y="60" width="35" height="25" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1" />
                {/* Wheels */}
                <circle cx="70" cy="120" r="12" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
                <circle cx="130" cy="120" r="12" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
                {/* Headlights */}
                <circle cx="42" cy="85" r="4" fill="#fbbf24" />
                <circle cx="48" cy="85" r="4" fill="#fbbf24" />
              </svg>
            </div>

            {/* Top Right Card */}
            <div className="hero-card hero-card-top-right">
              <div className="card-icon">
                <MapPin size={20} />
              </div>
              <div className="card-content">
                <p className="card-text">Real-time Tracking: Monitor your vehicle status anytime</p>
              </div>
            </div>

            {/* Bottom Left Card */}
            <div className="hero-card hero-card-bottom-left">
              <div className="card-icon">
                <Users size={20} />
              </div>
              <div className="card-content">
                <p className="card-text">Expert Mechanics: Certified professionals with years of experience</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <BookingModal 
        isOpen={isBookingOpen} 
        onClose={() => setIsBookingOpen(false)} 
      />
    </section>
  );
};

export default Hero;
