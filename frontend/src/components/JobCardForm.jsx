import React, { useState, useEffect } from 'react';
import '../styles/JobCard.css';

const JobCardForm = ({ technicians, vehicles, customers, onSuccess }) => {
  const [formData, setFormData] = useState({
    vehicleId: '',
    customerId: '',
    technicianId: '',
    issueDescription: '',
    priority: 'MEDIUM'
  });

  const [parts, setParts] = useState([]);
  const [newPart, setNewPart] = useState({
    partName: '',
    specification: '',
    quantity: 1
  });

  const [loading, setLoading] = useState(false);
  const [showPartsInput, setShowPartsInput] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedTechnician, setSelectedTechnician] = useState(null);

  useEffect(() => {
    // Fetch vehicle data to get customer
    if (formData.vehicleId && vehicles) {
      const vehicle = vehicles.find(v => v.vehicleId === parseInt(formData.vehicleId));
      if (vehicle) {
        setSelectedVehicle(vehicle);
      }
    }
  }, [formData.vehicleId, vehicles]);

  useEffect(() => {
    // Fetch technician data
    if (formData.technicianId && technicians) {
      const technician = technicians.find(t => t.technicianId === parseInt(formData.technicianId));
      if (technician) {
        setSelectedTechnician(technician);
      }
    }
  }, [formData.technicianId, technicians]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddPart = (e) => {
    e.preventDefault();
    
    if (!newPart.partName.trim()) {
      alert('Please enter a part name');
      return;
    }

    if (newPart.quantity <= 0) {
      alert('Quantity must be greater than 0');
      return;
    }

    setParts(prev => [...prev, {
      ...newPart,
      id: Date.now()
    }]);

    setNewPart({
      partName: '',
      specification: '',
      quantity: 1
    });
  };

  const handleRemovePart = (id) => {
    setParts(prev => prev.filter(p => p.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.vehicleId || !formData.technicianId || !formData.issueDescription.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    if (parts.length === 0) {
      alert('Please add at least one part');
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create job card
      const jobCardResponse = await fetch('http://localhost:8080/api/job-cards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': localStorage.getItem('userRole') || 'TECHNICIAN'
        },
        body: JSON.stringify(formData)
      });

      if (!jobCardResponse.ok) throw new Error('Failed to create job card');
      const jobCard = await jobCardResponse.json();

      // Step 2: Add parts and wait for auto-matching
      const partPromises = parts.map(part =>
        fetch(`http://localhost:8080/api/job-cards/${jobCard.jobCardId}/parts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': localStorage.getItem('userRole') || 'TECHNICIAN'
          },
          body: JSON.stringify({
            partName: part.partName,
            specification: part.specification,
            quantity: part.quantity
          })
        })
      );

      const partResponses = await Promise.all(partPromises);
      
      for (const response of partResponses) {
        if (!response.ok) throw new Error('Failed to add part');
      }

      console.log('Job card created successfully with parts');
      if (onSuccess) onSuccess(jobCard);

      // Create success message with technician info
      const technicianName = selectedTechnician?.user?.username || 'Assigned Technician';
      const technicianSpecialization = selectedTechnician?.specialization || '';
      const successMessage = `✓ Job Card Created Successfully!\n\nJob Card Code: ${jobCard.jobCardCode}\nAssigned Technician: ${technicianName}${technicianSpecialization ? ` (${technicianSpecialization})` : ''}\n\nParts are being matched with inventory.`;

      // Reset form
      setFormData({
        vehicleId: '',
        customerId: '',
        technicianId: '',
        issueDescription: '',
        priority: 'MEDIUM'
      });
      setParts([]);
      setShowPartsInput(false);
      setSelectedTechnician(null);

      alert(successMessage);
    } catch (error) {
      console.error('Error creating job card:', error);
      alert('Error creating job card: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="job-card-form-container">
      <h2>Create Collision Repair Job Card</h2>

      <form onSubmit={handleSubmit} className="job-card-form">
        {/* Job Card Info Section */}
        <div className="form-section">
          <h3>Job Card Information</h3>

          <div className="form-group">
            <label>Vehicle *</label>
            <select
              name="vehicleId"
              value={formData.vehicleId}
              onChange={handleFormChange}
              required
              className="form-control"
            >
              <option value="">Select a vehicle</option>
              {vehicles && vehicles.map(v => (
                <option key={v.vehicleId} value={v.vehicleId}>
                  {v.make} {v.model} ({v.registrationNumber})
                </option>
              ))}
            </select>
          </div>

          {selectedVehicle && (
            <div className="vehicle-info">
              <p><strong>Owner:</strong> {selectedVehicle.ownerName}</p>
              <p><strong>Year:</strong> {selectedVehicle.year}</p>
            </div>
          )}

          <div className="form-group">
            <label>Technician *</label>
            <select
              name="technicianId"
              value={formData.technicianId}
              onChange={handleFormChange}
              required
              className="form-control"
            >
              <option value="">Select a technician</option>
              {technicians && technicians.map(t => (
                <option key={t.technicianId} value={t.technicianId}>
                  {t.user?.username} ({t.specialization})
                </option>
              ))}
            </select>
          </div>

          {selectedTechnician && (
            <div className="technician-info" style={{
              backgroundColor: '#f0f9ff',
              border: '2px solid #3b82f6',
              borderRadius: '8px',
              padding: '12px',
              marginTop: '10px'
            }}>
              <h4 style={{ marginTop: 0, marginBottom: '8px', color: '#1e40af' }}>✓ Technician Assigned</h4>
              <p style={{ marginBottom: '4px' }}><strong>Name:</strong> {selectedTechnician.user?.username}</p>
              <p style={{ marginBottom: '4px' }}><strong>Specialization:</strong> {selectedTechnician.specialization}</p>
              <p style={{ marginBottom: '4px' }}><strong>ID:</strong> {selectedTechnician.technicianId}</p>
              {selectedTechnician.user?.email && (
                <p style={{ marginBottom: 0 }}><strong>Email:</strong> {selectedTechnician.user.email}</p>
              )}
            </div>
          )}

          <div className="form-group">
            <label>Issue Description *</label>
            <textarea
              name="issueDescription"
              value={formData.issueDescription}
              onChange={handleFormChange}
              placeholder="Describe the collision damage and repair needed"
              required
              rows={4}
              className="form-control"
            />
          </div>

          <div className="form-group">
            <label>Priority</label>
            <select
              name="priority"
              value={formData.priority}
              onChange={handleFormChange}
              className="form-control"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
        </div>

        {/* Parts Section */}
        <div className="form-section">
          <h3>Parts Required</h3>
          
          {!showPartsInput && (
            <button
              type="button"
              onClick={() => setShowPartsInput(true)}
              className="btn btn-add-parts"
            >
              + Add Parts
            </button>
          )}

          {showPartsInput && (
            <div className="add-parts-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Part Name *</label>
                  <input
                    type="text"
                    value={newPart.partName}
                    onChange={(e) => setNewPart(prev => ({ ...prev, partName: e.target.value }))}
                    placeholder="e.g., Left Side Panel, Front Bumper"
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label>Specification</label>
                  <input
                    type="text"
                    value={newPart.specification}
                    onChange={(e) => setNewPart(prev => ({ ...prev, specification: e.target.value }))}
                    placeholder="e.g., Color, Size, OEM/Aftermarket"
                    className="form-control"
                  />
                </div>

                <div className="form-group" style={{ maxWidth: '120px' }}>
                  <label>Qty *</label>
                  <input
                    type="number"
                    value={newPart.quantity}
                    onChange={(e) => setNewPart(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                    min="1"
                    className="form-control"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddPart}
                className="btn btn-primary"
              >
                Add Part
              </button>
            </div>
          )}

          {/* Parts List */}
          {parts.length > 0 && (
            <div className="parts-list">
              <h4>Added Parts ({parts.length})</h4>
              <table className="parts-table">
                <thead>
                  <tr>
                    <th>Part Name</th>
                    <th>Specification</th>
                    <th>Quantity</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {parts.map(part => (
                    <tr key={part.id}>
                      <td>{part.partName}</td>
                      <td>{part.specification || '-'}</td>
                      <td>{part.quantity}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleRemovePart(part.id)}
                          className="btn btn-sm btn-danger"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button
            type="submit"
            disabled={loading || parts.length === 0}
            className="btn btn-primary btn-lg"
          >
            {loading ? 'Creating Job Card...' : 'Create Job Card'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default JobCardForm;
