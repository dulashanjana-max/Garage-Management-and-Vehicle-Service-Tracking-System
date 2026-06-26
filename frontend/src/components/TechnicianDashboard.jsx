import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/TechnicianDashboard.css';

const TechnicianDashboard = () => {
  const { user } = useAuth();
  const API_BASE_URL = 'http://localhost:8080/api';

  const [todaysAppointments, setTodaysAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTodaysAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Get all jobs assigned to this technician
      const response = await fetch(`${API_BASE_URL}/service-jobs`, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'MECHANIC',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch appointments');
      }

      const allJobs = await response.json();
      
      // Filter for today's jobs
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todaysJobs = allJobs.filter(job => {
        if (!job.startDate) return false;
        
        const jobDate = new Date(job.startDate);
        jobDate.setHours(0, 0, 0, 0);
        
        return jobDate.getTime() === today.getTime();
      });

      setTodaysAppointments(todaysJobs);
    } catch (err) {
      console.error('Error fetching appointments:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, API_BASE_URL]);

  // Fetch technician's appointments for today
  useEffect(() => {
    fetchTodaysAppointments();
  }, [fetchTodaysAppointments]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'OPEN':
        return '#ff6b6b';
      case 'IN_PROGRESS':
        return '#ffd93d';
      case 'COMPLETED':
        return '#6bcf7f';
      case 'ON_HOLD':
        return '#a29bfe';
      default:
        return '#gray';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'HIGH':
        return '🔴';
      case 'MEDIUM':
        return '🟡';
      case 'LOW':
        return '🟢';
      default:
        return '⚪';
    }
  };

  const formatTime = (dateTime) => {
    if (!dateTime) return 'N/A';
    const date = new Date(dateTime);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="technician-dashboard">
      <div className="tech-header">
        <h1>👨‍🔧 My Today's Assignments</h1>
        <p className="tech-welcome">Welcome, {user?.fullName || 'Technician'}</p>
      </div>

      {loading && <div className="tech-loading">Loading your appointments...</div>}
      {error && <div className="tech-error">Error: {error}</div>}

      {!loading && !error && (
        <>
          <div className="tech-summary">
            <div className="summary-card">
              <span className="summary-label">Total Today</span>
              <span className="summary-value">{todaysAppointments.length}</span>
            </div>
            <div className="summary-card">
              <span className="summary-label">Active</span>
              <span className="summary-value">
                {todaysAppointments.filter(j => j.status === 'IN_PROGRESS').length}
              </span>
            </div>
            <div className="summary-card">
              <span className="summary-label">Pending</span>
              <span className="summary-value">
                {todaysAppointments.filter(j => j.status === 'OPEN').length}
              </span>
            </div>
            <div className="summary-card">
              <span className="summary-label">Completed</span>
              <span className="summary-value">
                {todaysAppointments.filter(j => j.status === 'COMPLETED').length}
              </span>
            </div>
          </div>

          {todaysAppointments.length === 0 ? (
            <div className="tech-no-appointments">
              <p>✓ No appointments assigned for today</p>
              <p className="sub-text">You have a free day! Enjoy your break.</p>
            </div>
          ) : (
            <div className="tech-appointments-list">
              {todaysAppointments.map((job) => (
                <div 
                  key={job.jobId} 
                  className="tech-appointment-card"
                  style={{ borderLeftColor: getStatusColor(job.status) }}
                >
                  <div className="appointment-header">
                    <div className="appointment-title">
                      <h3>{job.jobCode}</h3>
                      <span className="priority-badge">
                        {getPriorityIcon(job.priority)} {job.priority}
                      </span>
                    </div>
                    <div className="status-badge" style={{ backgroundColor: getStatusColor(job.status) }}>
                      {job.status}
                    </div>
                  </div>

                  <div className="appointment-details">
                    <div className="detail-group">
                      <label>Time Assigned:</label>
                      <span>{formatTime(job.startDate)}</span>
                    </div>
                    <div className="detail-group">
                      <label>Vehicle ID:</label>
                      <span>{job.vehicleId}</span>
                    </div>
                    <div className="detail-group">
                      <label>Estimated Completion:</label>
                      <span>{job.estimatedCompletion ? new Date(job.estimatedCompletion).toLocaleDateString() : 'TBD'}</span>
                    </div>
                  </div>

                  <div className="appointment-description">
                    <label>Task Description:</label>
                    <p>{job.description || 'No description provided'}</p>
                  </div>

                  <div className="appointment-actions">
                    <button className="btn-view-details">View Full Details</button>
                    <button className="btn-start-work">Start Work</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TechnicianDashboard;
