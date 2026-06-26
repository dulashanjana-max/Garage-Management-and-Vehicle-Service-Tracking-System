import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/ServiceDashboard.css';

const LABOR_RATE_PER_HOUR = 10;

const ServiceDashboard = () => {
  const { isManager, isMechanic, user } = useAuth();
  const API_BASE_URL = 'http://localhost:8080/api';

  const [jobCards, setJobCards] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]); // Inventory parts
  const [selectedParts, setSelectedParts] = useState([]); // Parts selected for current job
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newVehicleId, setNewVehicleId] = useState('');
  const [vehicleSearchInput, setVehicleSearchInput] = useState('');
  const [filteredVehicles, setFilteredVehicles] = useState([]);
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false);
  const [newTasks, setNewTasks] = useState('');
  const [newTechnicianId, setNewTechnicianId] = useState('');
  const [newPriority, setNewPriority] = useState('MEDIUM');
  const [newStartDate, setNewStartDate] = useState('');
  const [newTotalHours, setNewTotalHours] = useState('');
  const [newEstimateCost, setNewEstimateCost] = useState('');
  const [partQuantities, setPartQuantities] = useState({}); // { itemId: quantity }
  const [newCustomerNotes, setNewCustomerNotes] = useState('');
  const [editingNotes, setEditingNotes] = useState({});
  const [showArchived, setShowArchived] = useState(false);
  const [newTaskInputs, setNewTaskInputs] = useState({}); // For adding new tasks per card
  const [editingTasks, setEditingTasks] = useState({}); // For editing existing tasks
  const [cardPhotos, setCardPhotos] = useState({}); // For storing photos per job card
  const [taskPhotoUpload, setTaskPhotoUpload] = useState({}); // Track which task is uploading photos {cardId-taskId: true}
  const [partPhotos, setPartPhotos] = useState({}); // Store removed and new part photos {cardId-taskId-type: [photoData Array]}
  const [removePartDialog, setRemovePartDialog] = useState({ show: false, cardId: null, taskId: null }); // Custom dialog for part removal confirmation
  const [partUploadDialog, setPartUploadDialog] = useState({ show: false, cardId: null, taskId: null });
  const [editingCard, setEditingCard] = useState(null); // Holds the card being edited
  const [statusNoteDraft, setStatusNoteDraft] = useState({}); // { cardId: draftText }
  const [pendingBookingsCount, setPendingBookingsCount] = useState(0);
  const [dismissedNotification, setDismissedNotification] = useState(false);

  // Fetch job cards and vehicles on component mount or when user changes
  useEffect(() => {
    fetchVehicles();
    fetchJobCards();
    fetchTechnicians();
    fetchInventoryItems();
    if (isManager()) {
      fetchPendingBookings();
    }
  }, [user]);

  // Listen for new bookings created and refresh pending count for managers
  useEffect(() => {
    const handleBookingCreated = () => {
      console.log('📅 New booking detected, refreshing pending appointments count...');
      if (isManager()) {
        fetchPendingBookings();
      }
    };
    
    window.addEventListener('bookingCreated', handleBookingCreated);
    return () => window.removeEventListener('bookingCreated', handleBookingCreated);
  }, [isManager]);

  useEffect(() => {
    const parsedHours = Number.parseFloat(newTotalHours);
    const laborHours = Number.isFinite(parsedHours) && parsedHours > 0 ? parsedHours : 0;
    const laborCost = laborHours * LABOR_RATE_PER_HOUR;

    const partsCost = selectedParts.reduce((sum, part) => {
      const inventoryPart = inventoryItems.find((item) => item.itemId === part.itemId);
      const parsedUnitPrice = Number.parseFloat(inventoryPart?.unitPrice);
      const unitPrice = Number.isFinite(parsedUnitPrice) && parsedUnitPrice > 0 ? parsedUnitPrice : 0;
      const quantity = Number(partQuantities[part.itemId]) || 1;
      return sum + unitPrice * quantity;
    }, 0);

    const totalEstimatedCost = laborCost + partsCost;
    setNewEstimateCost(totalEstimatedCost > 0 ? totalEstimatedCost.toFixed(2) : '');
  }, [newTotalHours, selectedParts, partQuantities, inventoryItems]);

  const fetchVehicles = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/vehicles`);
      if (!response.ok) {
        throw new Error('Failed to fetch vehicles');
      }
      const data = await response.json();
      setVehicles(data);
    } catch (err) {
      console.error('Error fetching vehicles:', err);
    }
  };

  const fetchInventoryItems = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory`, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        }
      });
      if (!response.ok) {
        console.error('Inventory fetch failed with status:', response.status);
        setInventoryItems([]);
        return;
      }
      const data = await response.json();
      console.log('📦 Fetched inventory items:', data);
      
      // Show items with quantity > 0 and not archived
      const activeItems = (Array.isArray(data) ? data : []).filter(item => {
        const isArchived = item.status && item.status.toLowerCase() === 'archived';
        const hasStock = item.quantity > 0;
        return !isArchived && hasStock;
      });
      
      console.log('✅ Filtered active items:', activeItems);
      setInventoryItems(activeItems);
    } catch (err) {
      console.error('❌ Error fetching inventory:', err);
      setInventoryItems([]);
    }
  };

  const fetchTechnicians = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/technicians`);
      if (!response.ok) {
        throw new Error('Failed to fetch technicians');
      }
      const data = await response.json();
      setTechnicians(data);
    } catch (err) {
      console.error('Error fetching technicians:', err);
      // Non-critical error - technician is optional
    }
  };

  const fetchPendingBookings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings?status=PENDING`, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        }
      });
      if (response.ok) {
        const data = await response.json();
        const pendingCount = Array.isArray(data) ? data.length : 0;
        console.log(`📅 Pending appointments: ${pendingCount}`);
        setPendingBookingsCount(pendingCount);
      }
    } catch (err) {
      console.error('Error fetching pending bookings:', err);
    }
  };

  const fetchJobCards = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/service-jobs`, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        }
      });
      if (!response.ok) {
        throw new Error('Failed to fetch job cards');
      }
      let data = await response.json();
      
      // Filter jobs based on user role
      if (user?.role === 'CUSTOMER') {
        // Customers see only jobs for their vehicles
        data = data.filter(job => {
          const vehicle = vehicles.find(v => v.vehicleId === job.vehicleId);
          return vehicle && vehicle.customerId === user.customerId;
        });
      }
      // Managers and other staff can see all jobs returned by backend.
      // Mechanics are already filtered server-side to assigned jobs only.

      const displayValue = (value, fallback = 'N/A') => {
        if (value === null || value === undefined) {
          return fallback;
        }
        const normalized = String(value).trim();
        if (!normalized || normalized.toLowerCase() === 'null' || normalized.toLowerCase() === 'undefined') {
          return fallback;
        }
        return normalized;
      };
      
      // Transform backend data to frontend format
      const transformedData = data.map(job => {
        // Get vehicle details
        const vehicle = vehicles.find(v => v.vehicleId === job.vehicleId);
        
        // Transform tasks from backend format
        const transformedTasks = (job.tasks || []).map(task => ({
          id: task.taskId,
          taskId: task.taskId,
          description: task.taskDescription,
          completed: task.isCompleted
        }));
        
        // Extract customer information from the customer relationship
        const customerName = displayValue(job.customer?.user?.fullName);
        const customerEmail = displayValue(job.customer?.user?.email);
        const customerPhone = displayValue(job.customer?.phone);
        
        return {
          id: job.jobId,
          vehicleId: job.vehicleId,
          vehicleRegistration: vehicle?.vehicleRegistration || 'N/A',
          vehicleMake: vehicle?.make || '',
          vehicleModel: vehicle?.model || '',
          customerName: customerName,
          customerEmail: customerEmail,
          customerPhone: customerPhone,
          status: mapJobStatus(job.status),
          tasks: transformedTasks,
          notes: job.customerNotes || '',
          archived: job.isArchived || false,
          createdAt: typeof job.createdAt === 'string' ? new Date(job.createdAt) : job.createdAt,
          jobId: job.jobId,
          technicianId: job.technicianId,
          priority: job.priority,
          jobCode: job.jobCode,
          replacedParts: job.replacedParts || '',
          totalHoursSpent: job.totalHoursSpent ?? null,
          statusUpdateNote: job.statusUpdateNote || '',
          statusUpdateTime: job.statusUpdateTime ? new Date(job.statusUpdateTime) : null
        };
      });
      
      setJobCards(transformedData);
      setError(null);
    } catch (err) {
      console.error('Error fetching job cards:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };;

  const mapJobStatus = (status) => {
    const statusMap = {
      'OPEN': 'Open',
      'IN_PROGRESS': 'In-Progress',
      'ON_HOLD': 'On Hold',
      'COMPLETED': 'Completed',
      'CANCELLED': 'Cancelled'
    };
    return statusMap[status] || status;
  };

  const formatDate = (date) => {
    try {
      if (!date) return 'N/A';
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      return dateObj.toLocaleDateString();
    } catch (err) {
      console.error('Error formatting date:', err);
      return 'Invalid date';
    }
  };

  const mapFrontendStatusToBackend = (status) => {
    const statusMap = {
      'Open': 'OPEN',
      'In-Progress': 'IN_PROGRESS',
      'On Hold': 'ON_HOLD',
      'Completed': 'COMPLETED',
      'Cancelled': 'CANCELLED'
    };
    return statusMap[status] || status;
  };

  const getTechnicianNameAndInitials = (technicianId) => {
    const technician = technicians.find(
      (t) => t.technicianId === technicianId || t.id === technicianId
    );

    const name =
      technician?.fullName ||
      technician?.user?.fullName ||
      technician?.name ||
      'Unassigned';

    const initials = name
      .split(' ')
      .filter(Boolean)
      .map((word) => word[0]?.toUpperCase() || '')
      .join('')
      .slice(0, 2);

    return { name, initials: initials || 'NA' };
  };

  // Vehicle search function
  const handleVehicleSearch = (e) => {
    const searchValue = e.target.value.toUpperCase();
    setVehicleSearchInput(e.target.value);
    setShowVehicleDropdown(true);

    if (searchValue.trim() === '') {
      setFilteredVehicles([]);
    } else {
      const filtered = vehicles.filter(vehicle =>
        vehicle.vehicleRegistration.toUpperCase().includes(searchValue) ||
        `${vehicle.make} ${vehicle.model}`.toUpperCase().includes(searchValue)
      );
      setFilteredVehicles(filtered);
    }
  };

  const handleSelectVehicle = (vehicle) => {
    setNewVehicleId(vehicle.vehicleId);
    setVehicleSearchInput(`${vehicle.vehicleRegistration} - ${vehicle.make} ${vehicle.model} (${vehicle.year})`);
    setShowVehicleDropdown(false);
    setFilteredVehicles([]);
  };

  const handleClearVehicle = () => {
    setNewVehicleId('');
    setVehicleSearchInput('');
    setFilteredVehicles([]);
  };

  const handlePartSelectionChange = (item, isChecked) => {
    if (isChecked) {
      // Add to selected parts and set initial quantity
      setSelectedParts(prev => [...prev, item]);
      setPartQuantities(prev => ({ ...prev, [item.itemId]: 1 }));
    } else {
      // Remove from selected parts and clear quantity
      setSelectedParts(prev => prev.filter(p => p.itemId !== item.itemId));
      setPartQuantities(prev => {
        const newQuantities = { ...prev };
        delete newQuantities[item.itemId];
        return newQuantities;
      });
    }
  };

  const handlePartQuantityChange = (itemId, quantity, maxQuantity) => {
    const numQuantity = Number(quantity);
    if (numQuantity > 0 && numQuantity <= maxQuantity) {
      setPartQuantities(prev => ({ ...prev, [itemId]: numQuantity }));
    }
  };

  const resetFormState = () => {
    setNewVehicleId('');
    setVehicleSearchInput('');
    setFilteredVehicles([]);
    setShowVehicleDropdown(false);
    setNewPriority('MEDIUM');
    setNewStartDate('');
    setNewTotalHours('');
    setNewEstimateCost('');
    setPartQuantities({});
    setNewCustomerNotes('');
    setSelectedParts([]); // Reset selected parts
  };

  const handleCreateJobCard = async () => {
    // Validate vehicle ID
    if (!newVehicleId || newVehicleId === '' || newVehicleId === null) {
      alert('Please select a Vehicle');
      return;
    }

    const vehicleIdNum = typeof newVehicleId === 'string' ? parseInt(newVehicleId) : newVehicleId;
    
    if (isNaN(vehicleIdNum)) {
      alert('Invalid Vehicle selection');
      return;
    }

    // Validate tasks
    const tasks = newTasks
      .split('\n')
      .filter(task => task.trim())
      .map((task, index) => ({
        taskDescription: task.trim(),
        taskOrder: index + 1,
        isCompleted: false
      }));

    if (tasks.length === 0) {
      alert('Please add at least one task');
      return;
    }

    try {
      // Parse technician ID - can be empty (unassigned) or must be a valid selection
      let technicianIdNum = null;
      if (newTechnicianId && newTechnicianId.trim()) {
        const parsed = parseInt(newTechnicianId);
        if (!isNaN(parsed) && parsed > 0) {
          technicianIdNum = parsed;
        }
      }

      const jobData = {
        vehicleId: vehicleIdNum,
        status: 'OPEN',
        priority: newPriority,
        jobCode: `JOB-${Date.now()}`,
        startDate: newStartDate || null,
        totalHoursSpent: newTotalHours ? parseFloat(newTotalHours) : 0,
        totalCost: newEstimateCost ? parseFloat(newEstimateCost) : 0,
        replacedParts: selectedParts.map(p => `${p.name} (Qty: ${partQuantities[p.itemId] || 1})`).join(', ').trim(),
        customerNotes: newCustomerNotes.trim()
      };

      // Only include technicianId if it's a valid positive number
      if (technicianIdNum !== null && technicianIdNum > 0) {
        jobData.technicianId = technicianIdNum;
      }

      console.log('Sending jobData:', JSON.stringify(jobData, null, 2));

      const response = await fetch(`${API_BASE_URL}/service-jobs`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        },
        body: JSON.stringify(jobData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData.message || errorData.error || 'Unknown error';
        console.error('Backend error response:', errorData);
        throw new Error(`Failed to create job card: ${errorMessage}`);
      }

      const createdJob = await response.json();

      // Add tasks to the created job
      for (const task of tasks) {
        await fetch(`${API_BASE_URL}/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...task,
            jobId: createdJob.jobId
          })
        });
      }

      resetFormState();
      setShowCreateForm(false);
      fetchJobCards();
      alert('Job card created successfully!');
    } catch (err) {
      console.error('Error details:', err);
      alert('Error creating job card: ' + err.message);
    }
  };

  // Update task completion status
  const handleTaskToggle = async (cardId, taskId) => {
    try {
      const card = jobCards.find(c => c.id === cardId);
      const task = card?.tasks.find(t => t.id === taskId);

      // If marking task as complete, ask about removing the part
      if (task && !task.completed) {
        // Show custom dialog instead of window.confirm
        setRemovePartDialog({ show: true, cardId, taskId });
        return; // Dialog will handle the rest
      }

      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Failed to toggle task');
      }

      fetchJobCards();
    } catch (err) {
      alert('Error updating task: ' + err.message);
    }
  };

  // Handle confirmation of part removal
  const handleConfirmRemovePart = (removePart) => {
    const { cardId, taskId } = removePartDialog;
    setRemovePartDialog({ show: false, cardId: null, taskId: null });

    if (removePart) {
      setPartUploadDialog({ show: true, cardId, taskId });
    } else {
      // Just complete the task without photo upload
      handleTaskCompleteWithoutPhotos(taskId);
    }
  };

  const clearTaskPartPhotos = (cardId, taskId) => {
    const removedPhotoKey = `${cardId}-${taskId}-removedPart`;
    const newPhotoKey = `${cardId}-${taskId}-newPart`;

    setPartPhotos(prev => {
      const updatedPhotos = { ...prev };
      delete updatedPhotos[removedPhotoKey];
      delete updatedPhotos[newPhotoKey];
      return updatedPhotos;
    });
  };

  const closePartUploadDialog = (clearPhotos = false) => {
    if (clearPhotos && partUploadDialog.cardId && partUploadDialog.taskId) {
      clearTaskPartPhotos(partUploadDialog.cardId, partUploadDialog.taskId);
    }

    setPartUploadDialog({ show: false, cardId: null, taskId: null });
  };

  // Complete task without photos
  const handleTaskCompleteWithoutPhotos = async (taskId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Failed to toggle task');
      }

      fetchJobCards();
    } catch (err) {
      alert('Error updating task: ' + err.message);
    }
  };

  // Delete uploaded photo
  const handleDeletePhoto = (cardId, taskId, photoType, photoIndex) => {
    const photoKey = `${cardId}-${taskId}-${photoType}`;
    setPartPhotos(prev => {
      const currentPhotos = prev[photoKey] || [];
      const updatedPhotos = currentPhotos.filter((_, idx) => idx !== photoIndex);

      if (updatedPhotos.length === 0) {
        const nextPhotos = { ...prev };
        delete nextPhotos[photoKey];
        return nextPhotos;
      }

      return {
        ...prev,
        [photoKey]: updatedPhotos
      };
    });
  };

  // Handle part photo upload (removed or new)
  const handlePartPhotoUpload = async (e, cardId, taskId, photoType) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const photoKey = `${cardId}-${taskId}-${photoType}`;
    const existingPhotos = partPhotos[photoKey] || [];
    const newPhotos = [...existingPhotos];

    // Process each selected file
    let processedCount = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      
      reader.onloadend = () => {
        try {
          const photoBase64 = reader.result;
          newPhotos.push(photoBase64);
          processedCount++;

          // Update state after all files are processed
          if (processedCount === files.length) {
            setPartPhotos(prev => ({
              ...prev,
              [photoKey]: newPhotos
            }));
            alert(`${photoType === 'removedPart' ? 'Removed part' : 'New part'} photos (${files.length}) uploaded!`);
          }
        } catch (err) {
          alert('Error uploading photo: ' + err.message);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Complete task after photos are uploaded
  const handleCompleteTaskWithPhotos = async (cardId, taskId) => {
    try {
      const card = jobCards.find(c => c.id === cardId);
      const task = card?.tasks.find(t => t.id === taskId);
      
      if (!task) return;

      // Extract the part name and remove it from replacedParts
      const partName = task.description;
      const currentParts = card.replacedParts || '';
      const updatedParts = currentParts
        .split(',')
        .map(part => part.trim())
        .filter(part => part !== '' && part.toLowerCase() !== partName.toLowerCase())
        .join(', ');

      // Update the job card with the removed part
      const updateResponse = await fetch(`${API_BASE_URL}/service-jobs/${cardId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          replacedParts: updatedParts
        })
      });

      if (!updateResponse.ok) {
        throw new Error('Failed to update parts');
      }

      // Toggle the task completion
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Failed to complete task');
      }

      // Clear the photo upload section
      const taskKey = `${cardId}-${taskId}`;
      setTaskPhotoUpload(prev => ({
        ...prev,
        [taskKey]: false
      }));

      clearTaskPartPhotos(cardId, taskId);
      setPartUploadDialog({ show: false, cardId: null, taskId: null });

      fetchJobCards();
      alert('Task completed and part removed successfully!');
    } catch (err) {
      alert('Error completing task: ' + err.message);
    }
  };

  // Update job status based on task completion
  const updateJobStatus = (tasks) => {
    // This is now handled by the backend
    return null;
  };

  // Update notes
  const handleNotesChange = async (cardId, newNotes) => {
    try {
      const response = await fetch(`${API_BASE_URL}/service-jobs/${cardId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerNotes: newNotes
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update notes');
      }

      fetchJobCards();
    } catch (err) {
      alert('Error updating notes: ' + err.message);
    }
  };

  const handleStatusNoteUpdate = async (cardId, note) => {
    try {
      const response = await fetch(`${API_BASE_URL}/service-jobs/${cardId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        },
        body: JSON.stringify({ statusUpdateNote: note })
      });
      if (!response.ok) throw new Error('Failed to save status update');
      fetchJobCards();
    } catch (err) {
      alert('Error saving status update: ' + err.message);
    }
  };

  // Handle photo upload for job card
  const handleCardPhotoUpload = async (e, cardId, photoType) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const photoBase64 = reader.result;
        
        // Update the card photos state for UI preview
        setCardPhotos({
          ...cardPhotos,
          [`${cardId}-${photoType}`]: photoBase64
        });

        // Update the backend
        const updateData = {};
        if (photoType === 'replacePartPhoto') {
          updateData.replacePartPhotoUrl = photoBase64;
        } else if (photoType === 'sparePartsPhoto') {
          updateData.removableSparePartsPhotoUrl = photoBase64;
        }

        const response = await fetch(`${API_BASE_URL}/service-jobs/${cardId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updateData)
        });

        if (!response.ok) {
          throw new Error('Failed to upload photo');
        }

        fetchJobCards();
        alert('Photo uploaded successfully!');
      } catch (err) {
        alert('Error uploading photo: ' + err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  // Soft delete (archive)
  const handleArchiveCard = async (cardId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/service-jobs/${cardId}/archive`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to archive job card');
      }

      fetchJobCards();
    } catch (err) {
      alert('Error archiving job card: ' + err.message);
    }
  };

  // Update job status (and potentially other fields)
  const handleUpdateCard = (card) => {
    setEditingCard({ ...card }); // Set the card to be edited
  };

  const handleSaveUpdate = async () => {
    if (!editingCard) return;

    try {
      const { jobId, technicianId, priority, status, totalHoursSpent } = editingCard;
      
      const updateData = {
        technicianId: (technicianId && technicianId !== '') ? parseInt(technicianId, 10) : null,
        priority: priority,
        status: mapFrontendStatusToBackend(status),
        totalHoursSpent: (totalHoursSpent !== undefined && totalHoursSpent !== '' && totalHoursSpent !== null)
          ? parseFloat(totalHoursSpent)
          : null
      };

      const response = await fetch(`${API_BASE_URL}/service-jobs/${jobId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        },
        body: JSON.stringify(updateData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({})); // Catch if response is not JSON
        const errorMessage = errorData.message || `HTTP error! status: ${response.status}`;
        console.error('Backend error response:', errorData);
        throw new Error(`Failed to update job card: ${errorMessage}`);
      }

      setEditingCard(null); // Close the form
      fetchJobCards(); // Refresh the job cards
      alert('Job card updated successfully!');
    } catch (err) {
      alert('Error updating job card: ' + err.message);
    }
  };

  // Restore archived card
  const handleRestoreCard = async (cardId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/service-jobs/${cardId}/restore`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to restore job card');
      }

      fetchJobCards();
    } catch (err) {
      alert('Error restoring job card: ' + err.message);
    }
  };

  // Delete job card (only managers)
  const handleDeleteCard = async (cardId) => {
    if (window.confirm('Are you sure you want to permanently delete this job card? This action cannot be undone.')) {
      try {
        const response = await fetch(`${API_BASE_URL}/service-jobs/${cardId}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
          throw new Error('Failed to delete job card');
        }

        fetchJobCards();
      } catch (err) {
        alert('Error deleting job card: ' + err.message);
      }
    }
  };

  // Add new task to job card
  const handleAddTask = async (cardId) => {
    const taskDescription = newTaskInputs[cardId]?.trim();
    if (!taskDescription) {
      alert('Please enter a task description');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: cardId,
          taskDescription: taskDescription,
          taskOrder: 999,
          isCompleted: false
        })
      });

      if (!response.ok) {
        throw new Error('Failed to add task');
      }

      setNewTaskInputs({ ...newTaskInputs, [cardId]: '' });
      fetchJobCards();
    } catch (err) {
      alert('Error adding task: ' + err.message);
    }
  };

  // Start editing a task
  const handleEditTask = (cardId, taskId, currentDescription) => {
    setEditingTasks({ ...editingTasks, [`${cardId}-${taskId}`]: currentDescription });
  };

  // Save edited task
  const handleSaveTask = async (cardId, taskId) => {
    const newDescription = editingTasks[`${cardId}-${taskId}`]?.trim();
    if (!newDescription) {
      alert('Task description cannot be empty');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskDescription: newDescription
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update task');
      }

      const editKey = `${cardId}-${taskId}`;
      const newEditingTasks = { ...editingTasks };
      delete newEditingTasks[editKey];
      setEditingTasks(newEditingTasks);
      fetchJobCards();
    } catch (err) {
      alert('Error updating task: ' + err.message);
    }
  };

  // Cancel editing task
  const handleCancelEditTask = (cardId, taskId) => {
    const editKey = `${cardId}-${taskId}`;
    const newEditingTasks = { ...editingTasks };
    delete newEditingTasks[editKey];
    setEditingTasks(newEditingTasks);
  };

  // Calculate task completion percentage
  const calculateTaskProgress = (tasks) => {
    if (!tasks || tasks.length === 0) {
      return { completed: 0, total: 0, percentage: 0 };
    }
    const completed = tasks.filter(task => task.completed).length;
    const percentage = Math.round((completed / tasks.length) * 100);
    return { completed, total: tasks.length, percentage };
  };

  // Categorize tasks by status
  const categorizeTasksByStatus = (tasks) => {
    if (!tasks || tasks.length === 0) {
      return { completed: [], inProgress: [], notStarted: [] };
    }
    const completed = tasks.filter(task => task.completed);
    const notStarted = tasks.filter(task => !task.completed);
    return {
      completed,
      inProgress: [],
      notStarted
    };
  };

  // Filter out archived cards
  const activeCards = jobCards.filter(card => !card.archived);
  const archivedCount = jobCards.filter(card => card.archived).length;
  const activePartUploadCard = partUploadDialog.show
    ? jobCards.find(card => card.id === partUploadDialog.cardId)
    : null;
  const activePartUploadTask = activePartUploadCard?.tasks.find(task => task.id === partUploadDialog.taskId);

  // Get status badge color based on task completion percentage
  const getStatusColor = (status, tasks) => {
    const progress = calculateTaskProgress(tasks);
    
    // 0% - Not Yet Started (gray)
    if (progress.percentage === 0 && progress.total > 0) {
      return '#6b7280';
    }
    // 1-99% - In Progress (orange)
    if (progress.percentage > 0 && progress.percentage < 100) {
      return '#f59e0b';
    }
    // 100% - Completed (green)
    if (progress.percentage === 100 && progress.total > 0) {
      return '#10b981';
    }
    return '#6b7280';
  };

  // Get display status based on task completion percentage
  const getDisplayStatus = (status, tasks) => {
    const progress = calculateTaskProgress(tasks);
    
    // No tasks or no progress - Not Yet Started
    if (progress.percentage === 0 && progress.total > 0) {
      return 'Not Yet Started';
    }
    // Some progress - In Progress
    if (progress.percentage > 0 && progress.percentage < 100) {
      return 'In Progress';
    }
    // All completed - Completed
    if (progress.percentage === 100 && progress.total > 0) {
      return 'Completed';
    }
    return status;
  };

  return (
    <>
      {editingCard && (
        <div className="service-create-form-container">
          <div className="service-create-form-backdrop" onClick={() => setEditingCard(null)} />
          <div className="service-create-form" role="dialog" aria-modal="true">
            <h2>Edit Job Card ({editingCard.jobCode})</h2>
            <div className="form-group">
              <label htmlFor="edit-technician">Technician</label>
              <select
                id="edit-technician"
                value={editingCard.technicianId || ''}
                onChange={(e) => setEditingCard({ ...editingCard, technicianId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {technicians.map(tech => (
                  <option key={tech.technicianId} value={tech.technicianId}>
                    {tech.fullName || `Technician ${tech.technicianId}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="edit-priority">Priority</label>
              <select
                id="edit-priority"
                value={editingCard.priority || 'MEDIUM'}
                onChange={(e) => setEditingCard({ ...editingCard, priority: e.target.value })}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="edit-status">Status</label>
              <select
                id="edit-status"
                value={editingCard.status || 'On Hold'}
                onChange={(e) => setEditingCard({ ...editingCard, status: e.target.value })}
              >
                <option value="On Hold">On Hold</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="edit-hours-spent">Hours Spent</label>
              <input
                id="edit-hours-spent"
                type="number"
                min="0"
                step="0.5"
                placeholder="e.g. 2.5"
                value={editingCard.totalHoursSpent ?? ''}
                onChange={(e) => setEditingCard({ ...editingCard, totalHoursSpent: e.target.value })}
              />
            </div>
            <div className="form-actions">
              <button type="button" className="btn-cancel" onClick={() => setEditingCard(null)}>Cancel</button>
              <button type="button" className="btn-save" onClick={handleSaveUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      <div className="service-dashboard">
        {loading && <div className="loading">Loading job cards...</div>}
        {error && <div className="error">Error: {error}</div>}
      
      <div className="dashboard-header">
        <div className="header-content">
          <h1>Service Dashboard</h1>
          <p className="garage-name">Theekshana Motors</p>
        </div>
        <div className="header-stats">
          <div className="stat-card">
            <span className="stat-label">Active Jobs</span>
            <span className="stat-value">{activeCards.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Archived</span>
            <span className="stat-value">{archivedCount}</span>
          </div>
        </div>
      </div>

      {isManager() && pendingBookingsCount > 0 && !dismissedNotification && (
        <div className="notification-banner notification-pending" style={{
          backgroundColor: '#fef3c7',
          borderLeft: '4px solid #f59e0b',
          padding: '16px 20px',
          marginBottom: '20px',
          borderRadius: '8px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: '16px', fontWeight: '600', color: '#92400e', marginRight: '8px' }}>
              📅 New Appointments
            </span>
            <span style={{ fontSize: '16px', color: '#b45309' }}>
              {pendingBookingsCount} pending {pendingBookingsCount === 1 ? 'appointment' : 'appointments'} waiting for confirmation
            </span>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <a href="/bookings" style={{
              backgroundColor: '#f59e0b',
              color: '#ffffff',
              padding: '8px 16px',
              borderRadius: '6px',
              textDecoration: 'none',
              fontWeight: '600',
              cursor: 'pointer',
              border: 'none',
              transition: 'background-color 0.2s'
            }}>
              View Appointments
            </a>
            <button 
              onClick={() => setDismissedNotification(true)}
              style={{
                background: 'transparent',
                border: 'none',
                fontSize: '20px',
                cursor: 'pointer',
                color: '#b45309'
              }}
              title="Dismiss notification"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="action-bar">
        {(isManager() || isMechanic()) && (
          <button
            className="btn-create-job"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            + Create New Job Card
          </button>
        )}
        {archivedCount > 0 && (
          <button
            className={`btn-toggle-archived ${showArchived ? 'active' : ''}`}
            onClick={() => setShowArchived(!showArchived)}
          >
            {showArchived ? '✓' : ''} Show Archived ({archivedCount})
          </button>
        )}
      </div>

      {user?.role === 'CUSTOMER' && (
        <div className="info-message">
          📋 Showing service jobs for your vehicles only. To request a service, please contact our team.
        </div>
      )}

      {showCreateForm && (
        <div className="service-create-form-container">
          <div
            className="service-create-form-backdrop"
            onClick={() => {
              setShowCreateForm(false);
              resetFormState();
            }}
          />
          <div
            className="service-create-form"
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-create-job-title"
          >
            <h2 id="service-create-job-title">Create New Job Card</h2>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="vehicleSearch">Vehicle *</label>
                <div className="vehicle-search-container">
                  <input
                    id="vehicleSearch"
                    type="text"
                    value={vehicleSearchInput}
                    onChange={handleVehicleSearch}
                    onFocus={() => setShowVehicleDropdown(true)}
                    placeholder="Search vehicle by registration or model..."
                    autoComplete="off"
                  />
                  {vehicleSearchInput && (
                    <button
                      type="button"
                      className="clear-btn"
                      onClick={handleClearVehicle}
                      title="Clear selection"
                    >
                      ✕
                    </button>
                  )}
                  {showVehicleDropdown && (
                    <div className="vehicle-dropdown">
                      {filteredVehicles.length > 0 ? (
                        filteredVehicles.map(vehicle => (
                          <div
                            key={vehicle.vehicleId}
                            className="vehicle-option"
                            onClick={() => handleSelectVehicle(vehicle)}
                          >
                            <div className="vehicle-reg">{vehicle.vehicleRegistration}</div>
                            <div className="vehicle-details">{vehicle.make} {vehicle.model} ({vehicle.year})</div>
                          </div>
                        ))
                      ) : vehicleSearchInput ? (
                        <div className="no-results">No vehicles found</div>
                      ) : (
                        <div className="no-results">Start typing to search vehicles...</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="technicianId">Technician (Optional)</label>
                <select
                  id="technicianId"
                  value={newTechnicianId}
                  onChange={(e) => setNewTechnicianId(e.target.value)}
                >
                  <option value="">-- Select technician (or leave unassigned) --</option>
                  {technicians.map(tech => (
                    <option key={tech.technicianId} value={tech.technicianId}>
                      {tech.fullName
                        ? `${tech.fullName}${tech.specialization ? ` - ${tech.specialization}` : ''}`
                        : tech.specialization
                          ? `${tech.specialization} - ID: ${tech.technicianId}`
                          : `Technician ${tech.technicianId}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="priority">Priority</label>
                <select
                  id="priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="startDate">Start Date</label>
                <input
                  id="startDate"
                  type="datetime-local"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="totalHours">Total Hours Spent</label>
                <input
                  id="totalHours"
                  type="number"
                  step="0.5"
                  placeholder="e.g., 2.5"
                  value={newTotalHours}
                  onChange={(e) => setNewTotalHours(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="estimateCost">Estimate Cost ($)</label>
                <input
                  id="estimateCost"
                  type="number"
                  step="0.01"
                  placeholder="Auto-calculated"
                  value={newEstimateCost}
                  readOnly
                />
                <small>Auto = (${LABOR_RATE_PER_HOUR}/hour x hours) + selected parts cost</small>
              </div>
            </div>

            <div className="form-group full-width">
              <label>Replaced Parts (Select from Inventory)</label>
              <div className="parts-selector">
                <div className="parts-available">
                  <h4>Available Parts</h4>
                  {inventoryItems.length > 0 ? (
                    inventoryItems.map(item => (
                      <div key={item.itemId} className="part-item">
                        <input
                          type="checkbox"
                          id={`part-${item.itemId}`}
                          checked={selectedParts.some(p => p.itemId === item.itemId)}
                          onChange={(e) => handlePartSelectionChange(item, e.target.checked)}
                        />
                        <label htmlFor={`part-${item.itemId}`}>
                          {item.name} (SKU: {item.sku}) - Stock: {item.quantity}
                        </label>
                        {selectedParts.some(p => p.itemId === item.itemId) && (
                          <input
                            type="number"
                            className="part-quantity-input"
                            value={partQuantities[item.itemId] || 1}
                            onChange={(e) => handlePartQuantityChange(item.itemId, e.target.value, item.quantity)}
                            min="1"
                            max={item.quantity}
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <p>No inventory items available.</p>
                  )}
                </div>
                <div className="parts-selected">
                  <h4>Selected Parts</h4>
                  {selectedParts.length > 0 ? (
                    <ul>
                      {selectedParts.map(part => (
                        <li key={part.itemId}>
                          {part.name} - Qty: {partQuantities[part.itemId] || 1}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No parts selected.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="tasks">Tasks (one per line)</label>
              <textarea
                id="tasks"
                placeholder="Enter tasks, one per line:&#10;Oil Change&#10;Filter Replacement&#10;Brake Inspection"
                value={newTasks}
                onChange={(e) => setNewTasks(e.target.value)}
                rows="4"
              />
            </div>

            <div className="form-group">
              <label htmlFor="customerNotes">Customer Notes</label>
              <textarea
                id="customerNotes"
                placeholder="Any special notes for the customer..."
                value={newCustomerNotes}
                onChange={(e) => setNewCustomerNotes(e.target.value)}
                rows="3"
              />
            </div>

            <div className="form-actions">
              <button className="btn-submit" onClick={handleCreateJobCard}>
                Create Job Card
              </button>
              <button
                className="btn-cancel"
                onClick={() => {
                  setShowCreateForm(false);
                  resetFormState();
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="job-cards-grid">
        {activeCards.length === 0 && !showArchived ? (
          <div className="no-jobs">
            <p>No active job cards. Create one to get started!</p>
          </div>
        ) : showArchived && jobCards.filter(card => card.archived).length > 0 ? (
          <>
            {/* Active Cards Section */}
            {activeCards.length > 0 && (
              <>
                <div className="section-title">Active Jobs</div>
                {activeCards.map(card => (
                  <div key={card.id} className="job-card">
                    <div className="card-header">
                  <div className="card-title-section">
                        <div>
                          <h3 className="vehicle-id">{card.vehicleRegistration}</h3>
                          <p className="vehicle-details">{card.vehicleMake} {card.vehicleModel}</p>
                        </div>
                        {(() => {
                          const tech = getTechnicianNameAndInitials(card.technicianId);
                          return (
                            <div className="technician-info">
                              <span className="technician-avatar">{tech.initials}</span>
                              <span className="technician-name">{tech.name}</span>
                            </div>
                          );
                        })()}
                        <span
                          className="status-badge"
                          style={{ backgroundColor: getStatusColor(card.status, card.tasks) }}
                        >
                          {getDisplayStatus(card.status, card.tasks)}
                        </span>
                        <span className="task-progress">
                          {calculateTaskProgress(card.tasks).completed}/{calculateTaskProgress(card.tasks).total} tasks
                        </span>
                      </div>
                      {(isManager() || isMechanic()) && (
                        <div className="card-action-buttons">
                          <button
                            className="btn-update"
                            onClick={() => handleUpdateCard(card)}
                            title="Update job card status"
                          >
                            <span className="btn-icon" aria-hidden="true">🔄</span>
                            Update
                          </button>
                          <button
                            className="btn-archive"
                            onClick={() => handleArchiveCard(card.id)}
                            title="Archive this job card"
                          >
                            Archive
                          </button>
                          {isManager() && (
                            <button
                              className="btn-delete"
                              onClick={() => handleDeleteCard(card.id)}
                              title="Delete this job card permanently"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="tasks-section">
                      <div className="tasks-header">
                        <h4>Tasks</h4>
                        <span className="tasks-percentage">
                          {calculateTaskProgress(card.tasks).percentage}% Complete
                        </span>
                      </div>
                      <div className="progress-bar-container">
                        <div 
                          className="progress-bar-fill" 
                          style={{ 
                            width: `${calculateTaskProgress(card.tasks).percentage}%`,
                            backgroundColor: calculateTaskProgress(card.tasks).percentage === 100 ? '#10b981' : '#f59e0b'
                          }}
                        />
                      </div>
                      <div className="tasks-scroll-container">
                        <ul className="tasks-list">
                          {card.tasks.map(task => {
                          const isEditing = editingTasks[`${card.id}-${task.id}`] !== undefined;
                          const showPhotoUpload = taskPhotoUpload[`${card.id}-${task.id}`];
                          return (
                            <React.Fragment key={task.id}>
                              <li className="task-item">
                              <input
                                type="checkbox"
                                checked={task.completed}
                                onChange={() => handleTaskToggle(card.id, task.id)}
                                disabled={!isManager() && !isMechanic()}
                                className="task-checkbox"
                              />
                              {isEditing ? (
                                <div className="task-edit-container">
                                  <input
                                    type="text"
                                    value={editingTasks[`${card.id}-${task.id}`]}
                                    onChange={(e) =>
                                      setEditingTasks({
                                        ...editingTasks,
                                        [`${card.id}-${task.id}`]: e.target.value
                                      })
                                    }
                                    className="task-edit-input"
                                    autoFocus
                                  />
                                  <button
                                    className="btn-task-save"
                                    onClick={() => handleSaveTask(card.id, task.id)}
                                    title="Save task"
                                  >
                                    Save
                                  </button>
                                  <button
                                    className="btn-task-cancel"
                                    onClick={() =>
                                      handleCancelEditTask(card.id, task.id)
                                    }
                                    title="Cancel editing"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="task-view-container">
                                  <span
                                    className={`task-description ${
                                      task.completed ? 'completed' : ''
                                    }`}
                                  >
                                    {task.description}
                                  </span>
                                  {(isManager() || isMechanic()) && (
                                    <button
                                      className="btn-task-edit"
                                      onClick={() =>
                                        handleEditTask(
                                          card.id,
                                          task.id,
                                          task.description
                                        )
                                      }
                                      title="Edit task"
                                    >
                                      Edit
                                    </button>
                                  )}
                                </div>
                              )}
                            </li>
                            {showPhotoUpload && (
                              <li className="task-photo-item">
                                <div className="task-photo-upload-section">
                                  <div className="photo-upload-title">📸 Upload Part Photos</div>
                                  <div className="task-parts-photos">
                                    <div className="task-photo-group">
                                      <label htmlFor={`removedPart-${card.id}-${task.id}`}>
                                        🔴 Removed Part Photo
                                      </label>
                                      <input
                                        id={`removedPart-${card.id}-${task.id}`}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={(e) => handlePartPhotoUpload(e, card.id, task.id, 'removedPart')}
                                        className="photo-input"
                                      />
                                      {partPhotos[`${card.id}-${task.id}-removedPart`] && partPhotos[`${card.id}-${task.id}-removedPart`].length > 0 && (
                                        <div className="task-photo-gallery">
                                          {partPhotos[`${card.id}-${task.id}-removedPart`].map((photo, idx) => (
                                            <div key={idx} className="task-photo-preview">
                                              <img src={photo} alt={`Removed Part ${idx + 1}`} />
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                    <div className="task-photo-group">
                                      <label htmlFor={`newPart-${card.id}-${task.id}`}>
                                        🟢 New Part Photo
                                      </label>
                                      <input
                                        id={`newPart-${card.id}-${task.id}`}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={(e) => handlePartPhotoUpload(e, card.id, task.id, 'newPart')}
                                        className="photo-input"
                                      />
                                      {partPhotos[`${card.id}-${task.id}-newPart`] && partPhotos[`${card.id}-${task.id}-newPart`].length > 0 && (
                                        <div className="task-photo-gallery">
                                          {partPhotos[`${card.id}-${task.id}-newPart`].map((photo, idx) => (
                                            <div key={idx} className="task-photo-preview">
                                              <img src={photo} alt={`New Part ${idx + 1}`} />
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="task-photo-actions">
                                    <button
                                      className="btn-confirm-photos"
                                      onClick={() => handleCompleteTaskWithPhotos(card.id, task.id)}
                                    >
                                      ✓ Complete Task & Remove Part
                                    </button>
                                    <button
                                      className="btn-cancel-photos"
                                      onClick={() => {
                                        setTaskPhotoUpload({
                                          ...taskPhotoUpload,
                                          [`${card.id}-${task.id}`]: false
                                        });
                                      }}
                                    >
                                      ✕ Cancel
                                    </button>
                                  </div>
                                </div>
                              </li>
                            )}
                            </React.Fragment>
                          );
                        })}
                        </ul>
                      </div>
                      {(isManager() || isMechanic()) && (
                        <div className="add-task-container">
                          <input
                            type="text"
                            placeholder="Add a new task..."
                            value={newTaskInputs[card.id] || ''}
                            onChange={(e) =>
                              setNewTaskInputs({
                                ...newTaskInputs,
                                [card.id]: e.target.value
                              })
                            }
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                handleAddTask(card.id);
                              }
                            }}
                            className="task-input"
                          />
                          <button
                            className="btn-add-task"
                            onClick={() => handleAddTask(card.id)}
                            title="Add task"
                          >
                            + Add
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="notes-section">
                      <label htmlFor={`notes-${card.id}`}>Technician Notes</label>
                      <textarea
                        id={`notes-${card.id}`}
                        className="notes-input"
                        placeholder="Add notes about this job..."
                        value={card.notes}
                        onChange={(e) =>
                          handleNotesChange(card.id, e.target.value)
                        }
                        readOnly={!isManager && !isMechanic}
                      />
                    </div>

                    <div className="status-update-note-section">
                      <div className="status-note-header">
                        <span className="status-note-icon">📋</span>
                        <label className="status-note-label">End-of-Day Vehicle Status</label>
                        {card.statusUpdateTime && (
                          <span className="status-note-timestamp">Last updated: {formatDate(card.statusUpdateTime)}</span>
                        )}
                      </div>
                      <textarea
                        className="status-note-input"
                        placeholder="Describe the current vehicle situation, work done today, and what's next..."
                        value={statusNoteDraft[card.id] !== undefined ? statusNoteDraft[card.id] : card.statusUpdateNote}
                        onChange={(e) => setStatusNoteDraft({ ...statusNoteDraft, [card.id]: e.target.value })}
                      />
                      <button
                        className="btn-save-status-note"
                        onClick={() => {
                          const note = statusNoteDraft[card.id] !== undefined ? statusNoteDraft[card.id] : card.statusUpdateNote;
                          handleStatusNoteUpdate(card.id, note);
                          setStatusNoteDraft(prev => { const n = { ...prev }; delete n[card.id]; return n; });
                        }}
                      >
                        💾 Save Status Update
                      </button>
                    </div>

                    <div className="photos-section">
                      <h4>📸 Service Photos</h4>
                      {(isManager() || isMechanic()) && (
                        <p className="photo-section-hint">Upload photos of replaced parts for documentation</p>
                      )}
                      <div className="photos-grid">
                        <div className="photo-upload-group">
                          <label htmlFor={`replacePartPhoto-${card.id}`}>
                            🔧 Replaced Part Photo
                          </label>
                          <input
                            id={`replacePartPhoto-${card.id}`}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleCardPhotoUpload(e, card.id, 'replacePartPhoto')}
                            disabled={!isManager && !isMechanic}
                            className="photo-input"
                          />
                          {card.replacePartPhotoUrl && (
                            <div className="photo-preview-container">
                              <img src={card.replacePartPhotoUrl} alt="Replaced Part" className="photo-preview" />
                              <span className="photo-badge">Uploaded</span>
                            </div>
                          )}
                          {!card.replacePartPhotoUrl && (
                            <div className="photo-placeholder">
                              <p>No photo yet</p>
                            </div>
                          )}
                        </div>
                        <div className="photo-upload-group">
                          <label htmlFor={`sparePartsPhoto-${card.id}`}>
                            📦 Spare Parts Photo
                          </label>
                          <input
                            id={`sparePartsPhoto-${card.id}`}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleCardPhotoUpload(e, card.id, 'sparePartsPhoto')}
                            disabled={!isManager && !isMechanic}
                            className="photo-input"
                          />
                          {card.removableSparePartsPhotoUrl && (
                            <div className="photo-preview-container">
                              <img src={card.removableSparePartsPhotoUrl} alt="Spare Parts" className="photo-preview" />
                              <span className="photo-badge">Uploaded</span>
                            </div>
                          )}
                          {!card.removableSparePartsPhotoUrl && (
                            <div className="photo-placeholder">
                              <p>No photo yet</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="card-footer">
                      <span className="created-date">
                        Created: {formatDate(card.createdAt)}
                      </span>
                      {(card.totalHoursSpent != null && card.totalHoursSpent > 0) && (
                        <span className="hours-spent-badge">
                          ⏱ {card.totalHoursSpent} hrs spent
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </>
            )}

            {/* Archived Cards Section */}
            <div className="section-title archived-section-title">Archived Jobs</div>
            {jobCards.filter(card => card.archived).map(card => (
              <div key={card.id} className="job-card archived-card">
                <div className="card-header">
                  <div className="card-title-section">
                    <div>
                      <h3 className="vehicle-id">{card.vehicleRegistration}</h3>
                      <p className="vehicle-details">{card.vehicleMake} {card.vehicleModel}</p>
                      <div className="customer-info">
                        <p className="customer-name">{card.customerName}</p>
                        <div className="customer-contact">
                          📞 {card.customerPhone}
                        </div>
                        <div className="customer-contact">
                          ✉️ {card.customerEmail}
                        </div>
                      </div>
                    </div>
                    <span className="status-badge archived-badge">
                      Archived
                    </span>
                    <span className="task-progress">
                      {calculateTaskProgress(card.tasks).completed}/{calculateTaskProgress(card.tasks).total} tasks
                    </span>
                  </div>
                  <div className="card-action-buttons">
                    {(isManager() || isMechanic()) && (
                      <button
                        className="btn-restore"
                        onClick={() => handleRestoreCard(card.id)}
                        title="Restore this job card"
                      >
                        Restore
                      </button>
                    )}
                    {isManager() && (
                      <button
                        className="btn-delete"
                        onClick={() => handleDeleteCard(card.id)}
                        title="Delete this job card permanently"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                <div className="tasks-section">
                  <div className="tasks-header">
                    <h4>Tasks</h4>
                    <span className="tasks-percentage">
                      {calculateTaskProgress(card.tasks).percentage}% Complete
                    </span>
                  </div>
                  <div className="progress-bar-container">
                    <div 
                      className="progress-bar-fill" 
                      style={{ 
                        width: `${calculateTaskProgress(card.tasks).percentage}%`,
                        backgroundColor: calculateTaskProgress(card.tasks).percentage === 100 ? '#10b981' : '#95a5a6'
                      }}
                    />
                  </div>
                  <ul className="tasks-list">
                    {card.tasks.map(task => (
                      <li key={task.id} className="task-item">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          disabled
                          className="task-checkbox"
                        />
                        <span
                          className={`task-description ${
                            task.completed ? 'completed' : ''
                          }`}
                        >
                          {task.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="notes-section">
                  <label>Technician Notes</label>
                  <div className="notes-display">{card.notes || '(No notes)'}</div>
                </div>

                {card.statusUpdateNote && (
                  <div className="status-update-note-section readonly">
                    <div className="status-note-header">
                      <span className="status-note-icon">📋</span>
                      <label className="status-note-label">End-of-Day Vehicle Status</label>
                      {card.statusUpdateTime && (
                        <span className="status-note-timestamp">Last updated: {formatDate(card.statusUpdateTime)}</span>
                      )}
                    </div>
                    <div className="status-note-display">{card.statusUpdateNote}</div>
                  </div>
                )}

                <div className="card-footer">
                  <span className="created-date">
                    Created: {formatDate(card.createdAt)}
                  </span>
                  {(card.totalHoursSpent != null && card.totalHoursSpent > 0) && (
                    <span className="hours-spent-badge">
                      ⏱ {card.totalHoursSpent} hrs spent
                    </span>
                  )}
                </div>
              </div>
            ))}
          </>
        ) : (
          activeCards.map(card => (
            <div key={card.id} className="job-card">
              <div className="card-header">
                <div className="card-title-section">
                  <div>
                    <h3 className="vehicle-id">{card.vehicleRegistration}</h3>
                    <p className="vehicle-details">{card.vehicleMake} {card.vehicleModel}</p>
                    {(() => {
                      const tech = getTechnicianNameAndInitials(card.technicianId);
                      return (
                        <div className="technician-info">
                          <span className="technician-avatar">{tech.initials}</span>
                          <span className="technician-name">{tech.name}</span>
                        </div>
                      );
                    })()}
                    <div className="customer-info">
                      <p className="customer-name">{card.customerName}</p>
                      <div className="customer-contact">
                        📞 {card.customerPhone}
                      </div>
                      <div className="customer-contact">
                        ✉️ {card.customerEmail}
                      </div>
                    </div>
                  </div>
                  <span
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(card.status, card.tasks) }}
                  >
                    {getDisplayStatus(card.status, card.tasks)}
                  </span>
                  <span className="task-progress">
                    {calculateTaskProgress(card.tasks).completed}/{calculateTaskProgress(card.tasks).total} tasks
                  </span>
                </div>
                {(isManager() || isMechanic()) && (
                  <div className="card-action-buttons">
                    <button
                      className="btn-update"
                      onClick={() => handleUpdateCard(card)}
                      title="Update job card status"
                    >
                      <span className="btn-icon" aria-hidden="true">🔄</span>
                      Update
                    </button>
                    <button
                      className="btn-archive"
                      onClick={() => handleArchiveCard(card.id)}
                      title="Archive this job card"
                    >
                      Archive
                    </button>
                    {isManager() && (
                      <button
                        className="btn-delete"
                        onClick={() => handleDeleteCard(card.id)}
                        title="Delete this job card permanently"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="tasks-section">
                <div className="tasks-header">
                  <h4>Tasks</h4>
                  <span className="tasks-percentage">
                    {calculateTaskProgress(card.tasks).percentage}% Complete
                  </span>
                </div>
                <div className="progress-bar-container">
                  <div 
                    className="progress-bar-fill" 
                    style={{ 
                      width: `${calculateTaskProgress(card.tasks).percentage}%`,
                      backgroundColor: calculateTaskProgress(card.tasks).percentage === 100 ? '#10b981' : '#f59e0b'
                    }}
                  />
                </div>
                {card.tasks.length === 0 ? (
                  <div className="no-tasks-message">
                    <p>No tasks assigned yet</p>
                  </div>
                ) : (
                  <ul className="tasks-list">
                    {card.tasks.map(task => {
                    const isEditing = editingTasks[`${card.id}-${task.id}`] !== undefined;
                    const showPhotoUpload = taskPhotoUpload[`${card.id}-${task.id}`];
                    return (
                      <React.Fragment key={task.id}>
                        <li className="task-item">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => handleTaskToggle(card.id, task.id)}
                            disabled={!isManager() && !isMechanic()}
                            className="task-checkbox"
                          />
                          {isEditing ? (
                            <div className="task-edit-container">
                              <input
                                type="text"
                                value={editingTasks[`${card.id}-${task.id}`]}
                                onChange={(e) =>
                                  setEditingTasks({
                                    ...editingTasks,
                                    [`${card.id}-${task.id}`]: e.target.value
                                  })
                                }
                                className="task-edit-input"
                                autoFocus
                              />
                              <button
                                className="btn-task-save"
                                onClick={() => handleSaveTask(card.id, task.id)}
                                title="Save task"
                              >
                                Save
                              </button>
                              <button
                                className="btn-task-cancel"
                                onClick={() =>
                                  handleCancelEditTask(card.id, task.id)
                                }
                                title="Cancel editing"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="task-view-container">
                              <span
                                className={`task-description ${
                                  task.completed ? 'completed' : ''
                                }`}
                              >
                                {task.description}
                              </span>
                              {(isManager() || isMechanic()) && (
                                <button
                                  className="btn-task-edit"
                                  onClick={() =>
                                    handleEditTask(
                                      card.id,
                                      task.id,
                                      task.description
                                    )
                                  }
                                  title="Edit task"
                                >
                                  Edit
                                </button>
                              )}
                            </div>
                          )}
                        </li>
                        {showPhotoUpload && (
                          <li className="task-photo-item">
                            <div className="task-photo-upload-section">
                              <div className="photo-upload-title">📸 Upload Part Photos</div>
                              <div className="task-parts-photos">
                                <div className="task-photo-group">
                                  <label htmlFor={`removedPart-${card.id}-${task.id}`}>
                                    🔴 Removed Part Photo
                                  </label>
                                  <input
                                    id={`removedPart-${card.id}-${task.id}`}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) => handlePartPhotoUpload(e, card.id, task.id, 'removedPart')}
                                    className="photo-input"
                                  />
                                  {partPhotos[`${card.id}-${task.id}-removedPart`] && partPhotos[`${card.id}-${task.id}-removedPart`].length > 0 && (
                                    <div className="task-photo-gallery">
                                      {partPhotos[`${card.id}-${task.id}-removedPart`].map((photo, idx) => (
                                        <div key={idx} className="task-photo-preview">
                                          <img src={photo} alt={`Removed Part ${idx + 1}`} />
                                          <button
                                            className="btn-delete-photo"
                                            onClick={() => handleDeletePhoto(card.id, task.id, 'removedPart', idx)}
                                            title="Delete this photo"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="task-photo-group">
                                  <label htmlFor={`newPart-${card.id}-${task.id}`}>
                                    🟢 New Part Photo
                                  </label>
                                  <input
                                    id={`newPart-${card.id}-${task.id}`}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={(e) => handlePartPhotoUpload(e, card.id, task.id, 'newPart')}
                                    className="photo-input"
                                  />
                                  {partPhotos[`${card.id}-${task.id}-newPart`] && partPhotos[`${card.id}-${task.id}-newPart`].length > 0 && (
                                    <div className="task-photo-gallery">
                                      {partPhotos[`${card.id}-${task.id}-newPart`].map((photo, idx) => (
                                        <div key={idx} className="task-photo-preview">
                                          <img src={photo} alt={`New Part ${idx + 1}`} />
                                          <button
                                            className="btn-delete-photo"
                                            onClick={() => handleDeletePhoto(card.id, task.id, 'newPart', idx)}
                                            title="Delete this photo"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="task-photo-actions">
                                <button
                                  className="btn-confirm-photos"
                                  onClick={() => handleCompleteTaskWithPhotos(card.id, task.id)}
                                >
                                  ✓ Complete Task & Remove Part
                                </button>
                                <button
                                  className="btn-cancel-photos"
                                  onClick={() => {
                                    setTaskPhotoUpload({
                                      ...taskPhotoUpload,
                                      [`${card.id}-${task.id}`]: false
                                    });
                                  }}
                                >
                                  ✕ Cancel
                                </button>
                              </div>
                            </div>
                          </li>
                        )}
                      </React.Fragment>
                    );
                  })}
                  </ul>
                )}
                {(isManager() || isMechanic()) && (
                  <div className="add-task-container">
                    <input
                      type="text"
                      placeholder="Add a new task..."
                      value={newTaskInputs[card.id] || ''}
                      onChange={(e) =>
                        setNewTaskInputs({
                          ...newTaskInputs,
                          [card.id]: e.target.value
                        })
                      }
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddTask(card.id);
                        }
                      }}
                      className="task-input"
                    />
                    <button
                      className="btn-add-task"
                      onClick={() => handleAddTask(card.id)}
                      title="Add task"
                    >
                      + Add
                    </button>
                  </div>
                )}
              </div>

              <div className="notes-section">
                <label htmlFor={`notes-${card.id}`}>Technician Notes</label>
                <textarea
                  id={`notes-${card.id}`}
                  className="notes-input"
                  placeholder="Add notes about this job..."
                  value={card.notes}
                  onChange={(e) =>
                    handleNotesChange(card.id, e.target.value)
                  }
                  readOnly={!isManager() && !isMechanic()}
                />
              </div>

              {(isManager() || isMechanic()) ? (
                <div className="status-update-note-section">
                  <div className="status-note-header">
                    <span className="status-note-icon">📋</span>
                    <label className="status-note-label">End-of-Day Vehicle Status</label>
                    {card.statusUpdateTime && (
                      <span className="status-note-timestamp">Last updated: {formatDate(card.statusUpdateTime)}</span>
                    )}
                  </div>
                  <textarea
                    className="status-note-input"
                    placeholder="Describe the current vehicle situation, work done today, and what's next..."
                    value={statusNoteDraft[card.id] !== undefined ? statusNoteDraft[card.id] : card.statusUpdateNote}
                    onChange={(e) => setStatusNoteDraft({ ...statusNoteDraft, [card.id]: e.target.value })}
                  />
                  <button
                    className="btn-save-status-note"
                    onClick={() => {
                      const note = statusNoteDraft[card.id] !== undefined ? statusNoteDraft[card.id] : card.statusUpdateNote;
                      handleStatusNoteUpdate(card.id, note);
                      setStatusNoteDraft(prev => { const n = { ...prev }; delete n[card.id]; return n; });
                    }}
                  >
                    💾 Save Status Update
                  </button>
                </div>
              ) : (
                card.statusUpdateNote ? (
                  <div className="status-update-note-section readonly">
                    <div className="status-note-header">
                      <span className="status-note-icon">📋</span>
                      <label className="status-note-label">End-of-Day Vehicle Status</label>
                      {card.statusUpdateTime && (
                        <span className="status-note-timestamp">Last updated: {formatDate(card.statusUpdateTime)}</span>
                      )}
                    </div>
                    <div className="status-note-display">{card.statusUpdateNote}</div>
                  </div>
                ) : null
              )}

              <div className="card-footer">
                <span className="created-date">
                  Created: {formatDate(card.createdAt)}
                </span>
                {(card.totalHoursSpent != null && card.totalHoursSpent > 0) && (
                  <span className="hours-spent-badge">
                    ⏱ {card.totalHoursSpent} hrs spent
                  </span>
                )}
              </div>
            </div>
          )))}
      </div>

      {/* Custom Dialog for Part Removal Confirmation */}
      {removePartDialog.show && (
        <div className="dialog-overlay">
          <div className="dialog-content">
            <div className="dialog-header">
              <h3 className="dialog-title">Remove Part After Task Completion?</h3>
            </div>
            <div className="dialog-body">
              <p>Do you want to remove this part after marking the task as complete?</p>
              <p className="dialog-info">If yes, you'll be able to upload photos of the removed part and the new replacement part.</p>
            </div>
            <div className="dialog-footer">
              <button
                className="dialog-btn-yes"
                onClick={() => handleConfirmRemovePart(true)}
              >
                Yes, Remove Part
              </button>
              <button
                className="dialog-btn-no"
                onClick={() => handleConfirmRemovePart(false)}
              >
                No, Don't Remove
              </button>
            </div>
          </div>
        </div>
      )}
      {partUploadDialog.show && activePartUploadCard && activePartUploadTask && (
        <div className="dialog-overlay">
          <div className="dialog-content part-upload-dialog">
            <div className="dialog-header">
              <h3 className="dialog-title">Upload Part Photos</h3>
            </div>
            <div className="dialog-body">
              <div className="part-upload-summary">
                <p>
                  Complete task for <strong>{activePartUploadCard.vehicleRegistration}</strong>
                </p>
                <p>
                  Task: <strong>{activePartUploadTask.description}</strong>
                </p>
              </div>
              <div className="task-photo-upload-section task-photo-upload-section-modal">
                <div className="photo-upload-title">Upload removed and replacement part photos</div>
                <div className="task-parts-photos">
                  <div className="task-photo-group">
                    <label htmlFor={`modal-removedPart-${activePartUploadCard.id}-${activePartUploadTask.id}`}>
                      Removed Part Photo
                    </label>
                    <input
                      id={`modal-removedPart-${activePartUploadCard.id}-${activePartUploadTask.id}`}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePartPhotoUpload(e, activePartUploadCard.id, activePartUploadTask.id, 'removedPart')}
                      className="photo-input"
                    />
                    {partPhotos[`${activePartUploadCard.id}-${activePartUploadTask.id}-removedPart`] && partPhotos[`${activePartUploadCard.id}-${activePartUploadTask.id}-removedPart`].length > 0 && (
                      <div className="task-photo-gallery">
                        {partPhotos[`${activePartUploadCard.id}-${activePartUploadTask.id}-removedPart`].map((photo, idx) => (
                          <div key={idx} className="task-photo-preview">
                            <img src={photo} alt={`Removed Part ${idx + 1}`} />
                            <button
                              className="btn-delete-photo"
                              onClick={() => handleDeletePhoto(activePartUploadCard.id, activePartUploadTask.id, 'removedPart', idx)}
                              title="Delete this photo"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="task-photo-group">
                    <label htmlFor={`modal-newPart-${activePartUploadCard.id}-${activePartUploadTask.id}`}>
                      New Part Photo
                    </label>
                    <input
                      id={`modal-newPart-${activePartUploadCard.id}-${activePartUploadTask.id}`}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handlePartPhotoUpload(e, activePartUploadCard.id, activePartUploadTask.id, 'newPart')}
                      className="photo-input"
                    />
                    {partPhotos[`${activePartUploadCard.id}-${activePartUploadTask.id}-newPart`] && partPhotos[`${activePartUploadCard.id}-${activePartUploadTask.id}-newPart`].length > 0 && (
                      <div className="task-photo-gallery">
                        {partPhotos[`${activePartUploadCard.id}-${activePartUploadTask.id}-newPart`].map((photo, idx) => (
                          <div key={idx} className="task-photo-preview">
                            <img src={photo} alt={`New Part ${idx + 1}`} />
                            <button
                              className="btn-delete-photo"
                              onClick={() => handleDeletePhoto(activePartUploadCard.id, activePartUploadTask.id, 'newPart', idx)}
                              title="Delete this photo"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="dialog-footer part-upload-dialog-footer">
              <button
                className="dialog-btn-no"
                onClick={() => closePartUploadDialog(true)}
              >
                Cancel
              </button>
              <button
                className="dialog-btn-yes"
                onClick={() => handleCompleteTaskWithPhotos(activePartUploadCard.id, activePartUploadTask.id)}
              >
                Complete Task & Remove Part
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
};

export default ServiceDashboard;
