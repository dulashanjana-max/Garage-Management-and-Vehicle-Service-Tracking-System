import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, X } from 'lucide-react';
import '../styles/PendingAppointmentsNotification.css';

const PendingAppointmentsNotification = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';
  
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'MANAGER') {
      setLoading(false);
      return;
    }

    fetchPendingAppointments();
  }, [user]);

  const fetchPendingAppointments = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/bookings`, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch bookings');
      }

      const bookings = await response.json();
      const pendingBookings = bookings.filter(booking => booking.status === 'PENDING');
      setPendingCount(pendingBookings.length);
      setIsVisible(pendingBookings.length > 0);
    } catch (error) {
      console.error('Error fetching pending appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewAppointments = () => {
    navigate('/bookings');
  };

  const handleClose = () => {
    setIsVisible(false);
  };

  // Only show for managers with pending appointments
  if (!user || user.role !== 'MANAGER' || !isVisible || pendingCount === 0) {
    return null;
  }

  return (
    <div className="pending-appointments-notification">
      <div className="notification-content">
        <div className="notification-icon">
          <AlertCircle size={24} />
        </div>
        <div className="notification-text">
          <h3>New Appointments</h3>
          <p>{pendingCount} pending {pendingCount === 1 ? 'appointment' : 'appointments'} waiting for confirmation</p>
        </div>
        <button 
          className="notification-button"
          onClick={handleViewAppointments}
        >
          View Appointments
        </button>
        <button 
          className="notification-close"
          onClick={handleClose}
          aria-label="Close notification"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};

export default PendingAppointmentsNotification;
