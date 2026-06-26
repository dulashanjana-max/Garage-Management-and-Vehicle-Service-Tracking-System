import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';
import '../styles/CollisionRepairsAndDetailing.css';

const MIN_DAMAGE_PHOTO_WIDTH = 1024;
const MIN_DAMAGE_PHOTO_HEIGHT = 768;
const LABOR_RATE_PER_HOUR = 10;

const CollisionRepairsAndDetailing = () => {
  const { user, isManager } = useAuth();
  const API_BASE_URL = 'http://localhost:8080/api';

  // Form states
  const [description, setDescription] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [vehicleSearchInput, setVehicleSearchInput] = useState('');
  const [filteredVehicles, setFilteredVehicles] = useState([]);
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [jobStatus, setJobStatus] = useState('OPEN');
  const [priority, setPriority] = useState('MEDIUM');
  const [technicianId, setTechnicianId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [totalHours, setTotalHours] = useState('');
  const [estimateCost, setEstimateCost] = useState('');
  const [replacedParts, setReplacedParts] = useState('');
  const [tasks, setTasks] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');

  const [inventoryItems, setInventoryItems] = useState([]);
  const [partsCatalog, setPartsCatalog] = useState([]);
  const [selectedPartId, setSelectedPartId] = useState('');
  const [selectedPartQty, setSelectedPartQty] = useState('');
  const [selectedParts, setSelectedParts] = useState([]);
  const [partSearchInput, setPartSearchInput] = useState('');
  const [filteredParts, setFilteredParts] = useState([]);
  const [showPartDropdown, setShowPartDropdown] = useState(false);
  const [selectedPartSuggestion, setSelectedPartSuggestion] = useState(null);
  
  // Damage Assessment states
  const [assessmentNotes, setAssessmentNotes] = useState('');
  const [assessorName, setAssessorName] = useState('');
  const [jobDamageSeverities, setJobDamageSeverities] = useState({});
  const [jobChecklists, setJobChecklists] = useState({});
  const [newChecklistItems, setNewChecklistItems] = useState({});
  
  // Photo states (per-job)
  const [photos, setPhotos] = useState({});
  
  // Status Update states
  const [jobStatusUpdates, setJobStatusUpdates] = useState({});
  const [jobStatusUpdateLists, setJobStatusUpdateLists] = useState({});
  const [editingChecklistItem, setEditingChecklistItem] = useState({ jobId: null, itemId: null, text: '' });
  
  // UI states
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [jobs, setJobs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  
  // Edit modal states
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [editFormData, setEditFormData] = useState({
    customerNotes: '',
    status: 'OPEN',
    priority: 'MEDIUM',
    technicianId: '',
    startDate: '',
    totalHours: '',
    estimateCost: '',
    replacedParts: '',
    tasks: ''
  });
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Fetch initial data
  useEffect(() => {
    fetchVehicles();
    fetchCustomers();
    fetchTechnicians();
    fetchJobs();
    fetchInventoryItems();
    fetchPartsCatalog();
  }, [user]);

  useEffect(() => {
    const parsedHours = Number.parseFloat(totalHours);
    const laborHours = Number.isFinite(parsedHours) && parsedHours > 0 ? parsedHours : 0;
    const laborCost = laborHours * LABOR_RATE_PER_HOUR;

    const partsCost = selectedParts.reduce((sum, part) => {
      if (!part.itemId) {
        return sum;
      }

      const inventoryPart = inventoryItems.find((item) => item.itemId === part.itemId);
      const parsedUnitPrice = Number.parseFloat(inventoryPart?.unitPrice);
      const unitPrice = Number.isFinite(parsedUnitPrice) && parsedUnitPrice > 0 ? parsedUnitPrice : 0;
      const quantity = Number(part.quantity) || 0;
      return sum + unitPrice * quantity;
    }, 0);

    const totalEstimatedCost = laborCost + partsCost;
    setEstimateCost(totalEstimatedCost > 0 ? totalEstimatedCost.toFixed(2) : '');
  }, [totalHours, selectedParts, inventoryItems]);

  const toApiDateTime = (dateValue) => {
    if (!dateValue) {
      return null;
    }

    return `${dateValue}T00:00:00`;
  };

  const toDateInputValue = (dateValue) => {
    if (!dateValue) {
      return '';
    }

    return String(dateValue).slice(0, 10);
  };

  const readErrorMessage = async (response, fallbackMessage) => {
    try {
      const data = await response.json();
      return data?.message || data?.error || fallbackMessage;
    } catch (error) {
      return fallbackMessage;
    }
  };

  const getImageResolution = (file) => new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: image.width, height: image.height });
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to read image resolution'));
    };

    image.src = objectUrl;
  });

  const parsePersistedPhotos = (photoValue) => {
    if (!photoValue || typeof photoValue !== 'string') {
      return [];
    }

    try {
      const parsedValue = JSON.parse(photoValue);
      if (!Array.isArray(parsedValue)) {
        return [];
      }

      return parsedValue.filter(photo => photo && typeof photo.url === 'string').map(photo => ({
        id: photo.id || `${Date.now()}-${Math.random()}`,
        url: photo.url,
        uploadedAt: photo.uploadedAt || '',
        fileName: photo.fileName || ''
      }));
    } catch (error) {
      return [];
    }
  };

  const buildPhotosStateFromJobs = (jobList) => {
    return jobList.reduce((accumulator, job) => {
      const persistedPhotos = parsePersistedPhotos(job.replacePartPhotoUrl);
      if (persistedPhotos.length > 0) {
        accumulator[job.jobId] = persistedPhotos;
      }
      return accumulator;
    }, {});
  };

  const persistJobPhotos = async (jobId, nextPhotos) => {
    const response = await fetch(`${API_BASE_URL}/service-jobs/${jobId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Role': user?.role || 'UNKNOWN'
      },
      body: JSON.stringify({
        replacePartPhotoUrl: JSON.stringify(nextPhotos)
      })
    });

    if (!response.ok) {
      throw new Error(await readErrorMessage(response, 'Failed to save photos'));
    }

    return response.json();
  };

  const fetchVehicles = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/vehicles`);
      if (response.ok) {
        const data = await response.json();
        setVehicles(data);
      }
    } catch (err) {
      console.error('Error fetching vehicles:', err);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/customers`);
      if (response.ok) {
        const data = await response.json();
        setCustomers(data);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
    }
  };

  const fetchTechnicians = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/technicians`);
      if (response.ok) {
        const data = await response.json();
        setTechnicians(data);
      }
    } catch (err) {
      console.error('Error fetching technicians:', err);
    }
  };

  const fetchJobs = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/service-jobs?type=collision`);
      if (response.ok) {
        const data = await response.json();
        setJobs(data);
        setPhotos(buildPhotosStateFromJobs(data));
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
    }
  };

  const fetchInventoryItems = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory`, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setInventoryItems(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching inventory items:', err);
      setInventoryItems([]);
    }
  };

  const fetchPartsCatalog = async (query = '') => {
    try {
      const queryParam = query.trim() ? `?query=${encodeURIComponent(query.trim())}` : '';
      const response = await fetch(`${API_BASE_URL}/inventory/parts-catalog${queryParam}`, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPartsCatalog(Array.isArray(data) ? data : []);
        return Array.isArray(data) ? data : [];
      }
    } catch (err) {
      console.error('Error fetching parts catalog:', err);
    }

    setPartsCatalog([]);
    return [];
  };

  const handleVehicleSearch = (e) => {
    const inputValue = e.target.value;
    const searchValue = inputValue.toUpperCase();

    setVehicleSearchInput(inputValue);
    setShowVehicleDropdown(true);
    setVehicleId('');

    if (searchValue.trim() === '') {
      setFilteredVehicles([]);
      return;
    }

    const matchingVehicles = vehicles.filter(vehicle =>
      vehicle.vehicleRegistration?.toUpperCase().includes(searchValue) ||
      `${vehicle.make || ''} ${vehicle.model || ''}`.toUpperCase().includes(searchValue)
    );

    setFilteredVehicles(matchingVehicles);
  };

  const handleSelectVehicle = (vehicle) => {
    setVehicleId(String(vehicle.vehicleId));
    setVehicleSearchInput(`${vehicle.vehicleRegistration} - ${vehicle.make} ${vehicle.model} (${vehicle.year})`);
    setCustomerId(vehicle.customerId ? String(vehicle.customerId) : '');
    setFilteredVehicles([]);
    setShowVehicleDropdown(false);
  };

  const handleClearVehicle = () => {
    setVehicleId('');
    setVehicleSearchInput('');
    setCustomerId('');
    setFilteredVehicles([]);
    setShowVehicleDropdown(false);
  };

  const normalizePartText = (value) => (value || '').toString().trim().toLowerCase();
  const tokenizePartSearch = (value) => normalizePartText(value).split(/\s+/).filter(Boolean);

  const matchesPartSearchTokens = (suggestion, tokens) => {
    if (tokens.length === 0) {
      return true;
    }

    const searchableFields = [
      normalizePartText(suggestion.name),
      normalizePartText(suggestion.sku),
      normalizePartText(suggestion.category)
    ];

    return tokens.every((token) => searchableFields.some((field) => field.includes(token)));
  };

  const matchesAnyPartSearchToken = (suggestion, tokens) => {
    if (tokens.length === 0) {
      return true;
    }

    const searchableFields = [
      normalizePartText(suggestion.name),
      normalizePartText(suggestion.sku),
      normalizePartText(suggestion.category)
    ];

    return tokens.some((token) => searchableFields.some((field) => field.includes(token)));
  };

  const getSuggestionMatchScore = (suggestion, normalizedSearch) => {
    const name = normalizePartText(suggestion.name);
    const sku = normalizePartText(suggestion.sku);
    const category = normalizePartText(suggestion.category);

    if (!normalizedSearch) {
      return 0;
    }

    if (name === normalizedSearch || sku === normalizedSearch) {
      return 0;
    }

    if (name.includes(normalizedSearch) || sku.includes(normalizedSearch)) {
      return 1;
    }

    if (category.includes(normalizedSearch)) {
      return 2;
    }

    return 3;
  };

  const formatPartDisplayLabel = (part) => {
    if (!part) {
      return '';
    }

    return part.sku ? `${part.name} (${part.sku})` : part.name;
  };

  const getSelectedQuantityForPart = (itemId) => {
    if (!itemId) {
      return 0;
    }

    return selectedParts.reduce((sum, item) => sum + (item.itemId === itemId ? item.quantity : 0), 0);
  };

  const getRemainingStock = (item) => {
    if (!item) return 0;
    return Math.max(0, (item.quantity || 0) - getSelectedQuantityForPart(item.itemId));
  };

  const buildPartSuggestions = (searchValue, catalogSource = partsCatalog) => {
    const normalizedSearch = normalizePartText(searchValue);
    const searchTokens = tokenizePartSearch(searchValue);
    const suggestionMap = new Map();

    catalogSource.forEach((catalogPart) => {
      const matchingInventoryItem = inventoryItems.find((item) => normalizePartText(item.name) === normalizePartText(catalogPart.name));
      const inventoryItemId = matchingInventoryItem?.itemId || null;
      const availableStock = matchingInventoryItem ? getRemainingStock(matchingInventoryItem) : 0;
      const catalogSuggestion = {
        suggestionKey: `catalog-${catalogPart.id}`,
        name: catalogPart.name,
        category: catalogPart.category,
        sku: matchingInventoryItem?.sku || null,
        itemId: inventoryItemId,
        availableStock,
        isAvailable: availableStock > 0,
        source: matchingInventoryItem ? 'inventory' : 'catalog'
      };

      suggestionMap.set(normalizePartText(catalogPart.name), catalogSuggestion);
    });

    inventoryItems.forEach((item) => {
      const key = normalizePartText(item.name);
      const availableStock = getRemainingStock(item);
      suggestionMap.set(key, {
        suggestionKey: `inventory-${item.itemId}`,
        name: item.name,
        category: item.category || 'Inventory',
        sku: item.sku || null,
        itemId: item.itemId,
        availableStock,
        isAvailable: availableStock > 0,
        source: 'inventory'
      });
    });

    const suggestions = Array.from(suggestionMap.values());
    let filteredSuggestions = suggestions;
    if (normalizedSearch) {
      const strictMatches = suggestions.filter((suggestion) => matchesPartSearchTokens(suggestion, searchTokens));
      filteredSuggestions = strictMatches.length > 0
        ? strictMatches
        : suggestions.filter((suggestion) => matchesAnyPartSearchToken(suggestion, searchTokens));
    }

    return filteredSuggestions.sort((left, right) => {
      if (left.isAvailable !== right.isAvailable) {
        return left.isAvailable ? -1 : 1;
      }

      const scoreDiff = getSuggestionMatchScore(left, normalizedSearch) - getSuggestionMatchScore(right, normalizedSearch);
      if (scoreDiff !== 0) {
        return scoreDiff;
      }

      return left.name.localeCompare(right.name);
    });
  };

  const handlePartSearchChange = async (event) => {
    const value = event.target.value;
    setPartSearchInput(value);
    setShowPartDropdown(true);
    setSelectedPartSuggestion(null);

    if (!value.trim()) {
      setSelectedPartId('');
      const catalogItems = await fetchPartsCatalog('');
      setFilteredParts(buildPartSuggestions('', catalogItems));
      return;
    }

    const catalogItems = await fetchPartsCatalog(value);
    const matches = buildPartSuggestions(value, catalogItems);
    setFilteredParts(matches);

    const normalizedInput = normalizePartText(value);
    const exactMatch = matches.find((item) => {
      return normalizePartText(item.name) === normalizedInput || normalizePartText(item.sku) === normalizedInput;
    });

    if (exactMatch) {
      setSelectedPartId(exactMatch.itemId ? String(exactMatch.itemId) : '');
      setSelectedPartSuggestion(exactMatch);
    } else {
      setSelectedPartId('');
    }
  };

  const handleSelectPart = (item) => {
    setSelectedPartId(item.itemId ? String(item.itemId) : '');
    setSelectedPartSuggestion(item);
    setPartSearchInput(formatPartDisplayLabel(item));
    setFilteredParts([]);
    setShowPartDropdown(false);
  };

  const handleClearPartSelection = () => {
    setSelectedPartId('');
    setSelectedPartQty('');
    setPartSearchInput('');
    setSelectedPartSuggestion(null);
    setFilteredParts(buildPartSuggestions('', partsCatalog));
    setShowPartDropdown(false);
  };

  const handleAddSelectedPart = () => {
    if (!selectedPartQty) {
      setErrorMessage('Please select a part and quantity to add');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const part = selectedPartSuggestion || buildPartSuggestions(partSearchInput).find((item) => {
      const normalizedInput = normalizePartText(partSearchInput);
      return normalizePartText(item.name) === normalizedInput || normalizePartText(item.sku) === normalizedInput;
    });

    if (!part) {
      setErrorMessage('Select a suggested vehicle part from the list.');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const quantity = parseInt(selectedPartQty, 10);
    if (isNaN(quantity) || quantity <= 0) {
      setErrorMessage('Please enter a valid quantity');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const remainingStock = part.itemId ? part.availableStock : 0;

    setSelectedParts(prev => {
      const existing = prev.find(item => {
        if (part.itemId) {
          return item.itemId === part.itemId;
        }

        return normalizePartText(item.name) === normalizePartText(part.name);
      });

      if (existing) {
        return prev.map(item =>
          item.localKey === existing.localKey ? { ...item, quantity: item.quantity + quantity } : item
        );
      }

      return [
        ...prev,
        {
          localKey: part.itemId ? `inventory-${part.itemId}` : `catalog-${normalizePartText(part.name)}`,
          itemId: part.itemId || null,
          name: part.name,
          sku: part.sku || null,
          quantity,
          currentStock: remainingStock,
          category: part.category,
          isAvailable: part.isAvailable,
          source: part.source
        }
      ];
    });

    setSelectedPartId('');
    setSelectedPartQty('');
    setPartSearchInput('');
    setSelectedPartSuggestion(null);
    setFilteredParts([]);
    setShowPartDropdown(false);
  };

  const deductInventoryForSelectedParts = async () => {
    for (const item of selectedParts) {
      if (!item.itemId) {
        continue;
      }

      const part = inventoryItems.find(i => i.itemId === item.itemId);
      if (!part) {
        continue;
      }

      const remaining = part.quantity - item.quantity;
      if (remaining < 0) {
        continue;
      }

      const stockResponse = await fetch(`${API_BASE_URL}/inventory/${item.itemId}/stock?quantity=${remaining}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        }
      });

      if (!stockResponse.ok) {
        const errorText = await stockResponse.json().catch(() => ({}));
        throw new Error(errorText?.message || `Failed to update stock for ${item.name}`);
      }
    }

    await fetchInventoryItems();
  };

  const handleSubmitJob = async (e) => {
    e.preventDefault();
    
    if (!description || !vehicleId || !customerId) {
      setErrorMessage('Please fill in all required fields');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    if (selectedParts.some(item => item.quantity <= 0)) {
      setErrorMessage('All selected parts must have a positive quantity');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      if (selectedParts.length > 0) {
        await deductInventoryForSelectedParts();
      }

      const jobData = {
        vehicleId: parseInt(vehicleId, 10),
        customerId: parseInt(customerId, 10),
        description: description.trim(),
        customerNotes: customerNotes.trim() || null,
        jobCode: 'JOB-' + Date.now(),
        status: jobStatus,
        priority: priority,
        totalHoursSpent: totalHours ? parseFloat(totalHours) : 0,
        totalCost: estimateCost ? parseFloat(estimateCost) : 0,
        replacedParts: selectedParts.length > 0 ? selectedParts.map(p => `${p.name} x${p.quantity}`).join(', ') : null,
        technicianNotes: tasks.trim() || null
      };

      if (technicianId) {
        jobData.technicianId = parseInt(technicianId, 10);
      }

      if (startDate) {
        jobData.startDate = toApiDateTime(startDate);
      }

      const response = await fetch(`${API_BASE_URL}/service-jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        },
        body: JSON.stringify(jobData)
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Failed to create job'));
      }

      setSuccessMessage('✓ Collision repair job created successfully');
      // Reset form
      setDescription('');
      setVehicleId('');
      setVehicleSearchInput('');
      setFilteredVehicles([]);
      setShowVehicleDropdown(false);
      setCustomerId('');
      setJobStatus('OPEN');
      setPriority('MEDIUM');
      setTechnicianId('');
      setStartDate('');
      setTotalHours('');
      setEstimateCost('');
      setReplacedParts('');
      setTasks('');
      setCustomerNotes('');
      setSelectedPartId('');
      setSelectedPartQty('');
      setSelectedParts([]);
      setPartSearchInput('');
      setSelectedPartSuggestion(null);
      setFilteredParts([]);
      setShowPartDropdown(false);
      setShowCreateForm(false);
      await fetchJobs();
      await fetchInventoryItems();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setErrorMessage(`✗ Error: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleAddChecklistItem = (jobId) => {
    const newItem = newChecklistItems[jobId]?.trim() || '';
    if (!newItem) return;

    setJobChecklists(prev => ({
      ...prev,
      [jobId]: [...(prev[jobId] || []), { id: Date.now(), text: newItem, completed: false }]
    }));
    setNewChecklistItems(prev => ({
      ...prev,
      [jobId]: ''
    }));
  };

  const handleRemoveChecklistItem = (jobId, itemId) => {
    setJobChecklists(prev => ({
      ...prev,
      [jobId]: prev[jobId].filter(item => item.id !== itemId)
    }));
  };

  const handleToggleChecklistItem = (jobId, itemId) => {
    setJobChecklists(prev => ({
      ...prev,
      [jobId]: prev[jobId].map(item =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      )
    }));
  };

  const handleStartEditChecklistItem = (jobId, item) => {
    setEditingChecklistItem({ jobId, itemId: item.id, text: item.text });
  };

  const handleSaveChecklistEdit = (jobId) => {
    const { itemId, text } = editingChecklistItem;
    if (!itemId || !text.trim()) {
      setErrorMessage('Please enter a valid task description');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setJobChecklists(prev => ({
      ...prev,
      [jobId]: prev[jobId].map(item =>
        item.id === itemId ? { ...item, text: text.trim() } : item
      )
    }));

    setEditingChecklistItem({ jobId: null, itemId: null, text: '' });
  };

  const handleCancelChecklistEdit = () => {
    setEditingChecklistItem({ jobId: null, itemId: null, text: '' });
  };

  const calculateProgress = (jobId) => {
    const items = jobChecklists[jobId] || [];
    if (items.length === 0) return 0;
    const completed = items.filter(item => item.completed).length;
    return Math.round((completed / items.length) * 100);
  };

  const handleSubmitAssessment = async (e) => {
    e.preventDefault();
    
    if (!assessmentNotes || !assessorName) {
      setErrorMessage('Please fill in assessment details');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      const assessmentData = {
        notes: assessmentNotes,
        assessorName,
        timestamp: new Date().toISOString()
      };

      setSuccessMessage('✓ Damage assessment submitted successfully');
      setAssessmentNotes('');
      setAssessorName('');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setErrorMessage(`✗ Error: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPhoto = async (jobId, e) => {
    e.preventDefault();
    
    const fileInput = e.target.querySelector('input[type="file"]');
    const files = fileInput?.files;
    
    if (!files || files.length === 0) {
      setErrorMessage('Please select an image');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const file = files[0];
    
    if (!file.type.startsWith('image/')) {
      setErrorMessage(`${file.name} is not an image file`);
      setTimeout(() => setErrorMessage(''), 3000);
      fileInput.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(`${file.name} is too large (max 5MB)`);
      setTimeout(() => setErrorMessage(''), 3000);
      fileInput.value = '';
      return;
    }

    try {
      const { width, height } = await getImageResolution(file);
      const largerSide = Math.max(width, height);
      const smallerSide = Math.min(width, height);

      if (largerSide < MIN_DAMAGE_PHOTO_WIDTH || smallerSide < MIN_DAMAGE_PHOTO_HEIGHT) {
        setErrorMessage(
          `${file.name} is too low resolution. Minimum required image size is ${MIN_DAMAGE_PHOTO_WIDTH}x${MIN_DAMAGE_PHOTO_HEIGHT} pixels.`
        );
        setTimeout(() => setErrorMessage(''), 4000);
        fileInput.value = '';
        return;
      }
    } catch (error) {
      setErrorMessage(`Unable to validate ${file.name}. Please choose a different image.`);
      setTimeout(() => setErrorMessage(''), 3000);
      fileInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const nextPhoto = {
        id: Date.now() + Math.random(),
        url: event.target.result,
        uploadedAt: new Date().toLocaleString(),
        fileName: file.name
      };
      const currentPhotos = photos[jobId] || [];
      const nextPhotos = [...currentPhotos, nextPhoto];

      setLoading(true);
      try {
        const updatedJob = await persistJobPhotos(jobId, nextPhotos);
        setPhotos(prev => ({
          ...prev,
          [jobId]: nextPhotos
        }));
        setJobs(prev => prev.map(job => job.jobId === jobId ? updatedJob : job));
        setSuccessMessage('✓ Photo added successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
        fileInput.value = '';
      } catch (err) {
        setErrorMessage(`✗ Error: ${err.message}`);
        setTimeout(() => setErrorMessage(''), 3000);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async (jobId, id) => {
    const currentPhotos = photos[jobId] || [];
    const nextPhotos = currentPhotos.filter(photo => photo.id !== id);

    setLoading(true);
    try {
      const updatedJob = await persistJobPhotos(jobId, nextPhotos);
      setPhotos(prev => ({
        ...prev,
        [jobId]: nextPhotos
      }));
      setJobs(prev => prev.map(job => job.jobId === jobId ? updatedJob : job));
      setSuccessMessage('✓ Photo removed successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setErrorMessage(`✗ Error: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveJob = async (jobId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/service-jobs/${jobId}/archive`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to archive job');
      }

      setSuccessMessage('✓ Job archived successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
      await fetchJobs();
    } catch (err) {
      setErrorMessage(`✗ Error: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    }
  };

  const restockInventoryPart = async (partText) => {
    const parsed = partText.match(/^(.*)\s+x(\d+)$/);
    if (!parsed) return;

    const partName = parsed[1].trim();
    const quantityToRestock = parseInt(parsed[2], 10);

    const partItem = inventoryItems.find(item => item.name.toLowerCase() === partName.toLowerCase() || item.sku?.toLowerCase() === partName.toLowerCase());
    if (!partItem) return;

    const newQuantity = partItem.quantity + quantityToRestock;
    await fetch(`${API_BASE_URL}/inventory/${partItem.itemId}/stock?quantity=${newQuantity}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Role': user?.role || 'UNKNOWN'
      }
    });
  };

  const handleRemoveReplacedPart = async (jobId, partText) => {
    try {
      const job = jobs.find(j => j.jobId === jobId);
      if (!job || !job.replacedParts) return;

      const parts = job.replacedParts.split(',').map(p => p.trim()).filter(p => p && p !== partText);
      const updatedParts = parts.length ? parts.join(', ') : null;

      const response = await fetch(`${API_BASE_URL}/service-jobs/${jobId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        },
        body: JSON.stringify({ replacedParts: updatedParts })
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Failed to remove replaced part')); 
      }

      await restockInventoryPart(partText);
      setSuccessMessage(`✓ Removed replaced part: ${partText}`);
      setTimeout(() => setSuccessMessage(''), 3000);
      await fetchJobs();
      await fetchInventoryItems();
    } catch (err) {
      setErrorMessage(`✗ Error: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (window.confirm('Are you sure you want to permanently delete this job? This action cannot be undone.')) {
      try {
        const response = await fetch(`${API_BASE_URL}/service-jobs/${jobId}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
          throw new Error('Failed to delete job');
        }

        setSuccessMessage('✓ Job deleted successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
        await fetchJobs();
      } catch (err) {
        setErrorMessage(`✗ Error: ${err.message}`);
        setTimeout(() => setErrorMessage(''), 3000);
      }
    }
  };

  const handleEditJob = (job) => {
    setEditingJob(job);
    setEditFormData({
      customerNotes: job.description || job.customerNotes || '',
      status: job.status || 'OPEN',
      priority: job.priority || 'MEDIUM',
      technicianId: job.technicianId || '',
      startDate: toDateInputValue(job.startDate),
      totalHours: job.totalHoursSpent || '',
      estimateCost: job.totalCost || '',
      replacedParts: job.replacedParts || '',
      tasks: job.technicianNotes || ''
    });
    setEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setEditModalOpen(false);
    setEditingJob(null);
    setEditFormData({
      customerNotes: '',
      status: 'OPEN',
      priority: 'MEDIUM'
    });
  };

  const handleUpdateJob = async () => {
    if (!editingJob || !editFormData.customerNotes.trim()) {
      setErrorMessage('Please fill in all required fields');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      const updateData = {
        description: editFormData.customerNotes.trim(),
        status: editFormData.status,
        priority: editFormData.priority
      };

      if (editFormData.technicianId) {
        updateData.technicianId = parseInt(editFormData.technicianId, 10);
      }
      if (editFormData.startDate) {
        updateData.startDate = toApiDateTime(editFormData.startDate);
      }
      if (editFormData.totalHours) {
        updateData.totalHoursSpent = parseFloat(editFormData.totalHours);
      }
      if (editFormData.estimateCost) {
        updateData.totalCost = parseFloat(editFormData.estimateCost);
      }
      if (editFormData.replacedParts) {
        updateData.replacedParts = editFormData.replacedParts.trim();
      }
      if (editFormData.tasks) {
        updateData.technicianNotes = editFormData.tasks.trim();
      }

      const response = await fetch(`${API_BASE_URL}/service-jobs/${editingJob.jobId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN'
        },
        body: JSON.stringify(updateData)
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, 'Failed to update job'));
      }

      setSuccessMessage('✓ Job updated successfully');
      handleCloseEditModal();
      setTimeout(() => setSuccessMessage(''), 3000);
      await fetchJobs();
    } catch (err) {
      setErrorMessage(`✗ Error: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleAddStatusUpdate = (jobId, e) => {
    e.preventDefault();
    
    const updateText = jobStatusUpdates[jobId]?.trim() || '';
    if (!updateText) {
      setErrorMessage('Please enter a status update');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setJobStatusUpdateLists(prev => ({
      ...prev,
      [jobId]: [...(prev[jobId] || []), {
        id: Date.now(),
        message: updateText,
        timestamp: new Date().toLocaleString(),
        by: user?.fullName || 'Unknown'
      }]
    }));
    setJobStatusUpdates(prev => ({ ...prev, [jobId]: '' }));
    setSuccessMessage('✓ Update added successfully');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const getStatusLabel = (status) => {
    switch (status?.toUpperCase()) {
      case 'IN_PROGRESS': return 'IN PROGRESS';
      case 'COMPLETED': return 'COMPLETED';
      case 'PENDING': return 'PENDING';
      case 'CANCELLED': return 'CANCELLED';
      default: return status || 'PENDING';
    }
  };

  const getPdfImageFormat = (dataUrl) => {
    if (!dataUrl || typeof dataUrl !== 'string') {
      return 'JPEG';
    }

    if (dataUrl.startsWith('data:image/png')) {
      return 'PNG';
    }

    return 'JPEG';
  };

  const convertImageToJpeg = (dataUrl) => new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;

      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
      resolve(canvas.toDataURL('image/jpeg', 0.92));
    };

    image.onerror = () => reject(new Error('Failed to load image for PDF export'));
    image.src = dataUrl;
  });

  const normalizePhotoForPdf = async (photoUrl) => {
    if (!photoUrl || typeof photoUrl !== 'string') {
      throw new Error('Invalid photo data');
    }

    if (
      photoUrl.startsWith('data:image/png') ||
      photoUrl.startsWith('data:image/jpeg') ||
      photoUrl.startsWith('data:image/jpg')
    ) {
      return {
        dataUrl: photoUrl,
        format: getPdfImageFormat(photoUrl)
      };
    }

    const jpegDataUrl = await convertImageToJpeg(photoUrl);
    return {
      dataUrl: jpegDataUrl,
      format: 'JPEG'
    };
  };

  const getImageSize = (dataUrl) => new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      resolve({ width: image.width, height: image.height });
    };

    image.onerror = () => reject(new Error('Failed to read image size'));
    image.src = dataUrl;
  });

  const handleExportPDF = async (job) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;

    // Title
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Damage Assessment Report', pageWidth / 2, y, { align: 'center' });
    y += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Theekshana Motors - Collision Repairs & Detailing', pageWidth / 2, y, { align: 'center' });
    y += 12;

    // Horizontal line
    doc.setDrawColor(41, 98, 255);
    doc.setLineWidth(0.5);
    doc.line(14, y, pageWidth - 14, y);
    y += 10;

    // Job Info
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Job Details', 14, y);
    y += 8;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');

    const vehicle = vehicles.find(v => v.vehicleId === job.vehicleId);
    const vehicleText = vehicle
      ? `${vehicle.vehicleRegistration} - ${vehicle.make} ${vehicle.model} (${vehicle.year})`
      : `Vehicle ID: ${job.vehicleId}`;

    const customer = customers.find(c => c.customerId === job.customerId);
    const customerText = customer ? customer.fullName || customer.name || `ID: ${job.customerId}` : '';

    const technician = technicians.find(t => t.technicianId === job.technicianId);
    const technicianText = technician ? technician.fullName || technician.name || `ID: ${job.technicianId}` : 'Unassigned';

    const details = [
      ['Job ID:', `#${job.jobId}`],
      ['Job Code:', job.jobCode || 'N/A'],
      ['Status:', getStatusLabel(job.status)],
      ['Vehicle:', vehicleText],
      ['Customer:', customerText],
      ['Technician:', technicianText],
      ['Priority:', job.priority || 'N/A'],
      ['Created:', job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'N/A'],
      ['Start Date:', job.startDate ? new Date(job.startDate).toLocaleDateString() : 'N/A'],
      ['Estimate Cost:', job.totalCost ? `$${job.totalCost}` : 'N/A'],
      ['Total Hours:', job.totalHoursSpent ? `${job.totalHoursSpent} hrs` : 'N/A'],
    ];

    details.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(String(value || ''), 55, y);
      y += 7;
    });
    y += 5;

    // Replaced Parts
    if (job.replacedParts) {
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Replaced Parts', 14, y);
      y += 8;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      job.replacedParts.split(',').forEach(part => {
        doc.text(`• ${part.trim()}`, 18, y);
        y += 6;
      });
      y += 5;
    }

    // Damage Assessment
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Damage Assessment', 14, y);
    y += 8;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    const severity = jobDamageSeverities[job.jobId] || 'Not assessed';
    doc.setFont('helvetica', 'bold');
    doc.text('Severity:', 14, y);
    doc.setFont('helvetica', 'normal');
    doc.text(severity, 55, y);
    y += 7;

    if (assessorName) {
      doc.setFont('helvetica', 'bold');
      doc.text('Assessor:', 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(assessorName, 55, y);
      y += 7;
    }

    if (assessmentNotes) {
      doc.setFont('helvetica', 'bold');
      doc.text('Notes:', 14, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      const noteLines = doc.splitTextToSize(assessmentNotes, pageWidth - 32);
      noteLines.forEach(line => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(line, 18, y);
        y += 6;
      });
      y += 5;
    }

    // Customer Notes
    if (job.customerNotes) {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Customer Notes', 14, y);
      y += 8;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      const custNoteLines = doc.splitTextToSize(job.customerNotes, pageWidth - 32);
      custNoteLines.forEach(line => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(line, 18, y);
        y += 6;
      });
      y += 5;
    }

    // Checklist
    const checklist = jobChecklists[job.jobId] || [];
    if (checklist.length > 0) {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Repair Checklist', 14, y);
      y += 8;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      checklist.forEach(item => {
        if (y > 270) { doc.addPage(); y = 20; }
        const mark = item.completed ? '[✓]' : '[ ]';
        doc.text(`${mark} ${item.text}`, 18, y);
        y += 6;
      });
      y += 5;
    }

    // Photos
    const jobPhotos = photos[job.jobId] || [];
    if (jobPhotos.length > 0) {
      doc.addPage();
      y = 20;
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Photos', 14, y);
      y += 10;

      for (const photo of jobPhotos) {
        if (y > 200) { doc.addPage(); y = 20; }
        try {
          const normalizedPhoto = await normalizePhotoForPdf(photo.url);
          const dimensions = await getImageSize(normalizedPhoto.dataUrl);
          const maxWidth = 80;
          const maxHeight = 60;
          const ratio = Math.min(maxWidth / dimensions.width, maxHeight / dimensions.height);
          const renderWidth = Math.max(20, dimensions.width * ratio);
          const renderHeight = Math.max(15, dimensions.height * ratio);

          doc.addImage(normalizedPhoto.dataUrl, normalizedPhoto.format, 14, y, renderWidth, renderHeight);
          doc.setFontSize(9);
          doc.setFont('helvetica', 'normal');
          doc.text(`Uploaded: ${photo.uploadedAt}`, 100, y + 10);
          if (photo.fileName) {
            doc.text(`File: ${photo.fileName}`, 100, y + 16);
          }
          y += Math.max(renderHeight + 8, 68);
        } catch (err) {
          doc.setFontSize(9);
          doc.text(`[Photo could not be embedded: ${photo.fileName || 'unknown'}]`, 14, y);
          y += 10;
        }
      }
    }

    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(150);
      doc.text(`Generated on ${new Date().toLocaleString()} | Page ${i} of ${pageCount}`, pageWidth / 2, 290, { align: 'center' });
      doc.setTextColor(0);
    }

    doc.save(`Damage_Assessment_Job_${job.jobId}.pdf`);
  };

  return (
    <div className="collision-repairs-container">
      
      <div className="collision-content">
        <div className="dashboard-header">
          <div className="header-content">
            <h1>🚗 Collision Repairs & Detailing</h1>
            <p className="subtitle">Manage collision repair and detailing jobs professionally</p>
          </div>
          <div className="header-actions">
            <button 
              className="btn-create-job"
              onClick={() => setShowCreateForm(true)}
            >
              + Create New Job Card
            </button>
          </div>
        </div>

        {successMessage && <div className="alert alert-success">{successMessage}</div>}
        {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

        {/* Create Form Modal */}
        {showCreateForm && (
          <div className="collision-create-form-container">
            <div
              className="collision-create-form-backdrop"
              onClick={() => setShowCreateForm(false)}
              aria-hidden="true"
            ></div>
            <div className="collision-create-form" role="dialog" aria-modal="true" aria-labelledby="collision-create-job-title">
              <h2 id="collision-create-job-title">Create New Collision Repair Job</h2>
              <form onSubmit={handleSubmitJob}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Vehicle *</label>
                    <div className="collision-vehicle-search-container">
                      <input
                        type="text"
                        value={vehicleSearchInput}
                        onChange={handleVehicleSearch}
                        onFocus={() => setShowVehicleDropdown(true)}
                        placeholder="Type vehicle number or model..."
                        autoComplete="off"
                        required
                      />
                      {vehicleSearchInput && (
                        <button
                          type="button"
                          className="collision-clear-btn"
                          onClick={handleClearVehicle}
                          title="Clear selection"
                        >
                          ✕
                        </button>
                      )}
                      {showVehicleDropdown && (
                        <div className="collision-vehicle-dropdown">
                          {filteredVehicles.length > 0 ? (
                            filteredVehicles.map(vehicle => (
                              <div
                                key={vehicle.vehicleId}
                                className="collision-vehicle-option"
                                onClick={() => handleSelectVehicle(vehicle)}
                              >
                                <div className="collision-vehicle-reg">{vehicle.vehicleRegistration}</div>
                                <div className="collision-vehicle-details">{vehicle.make} {vehicle.model} ({vehicle.year})</div>
                              </div>
                            ))
                          ) : vehicleSearchInput ? (
                            <div className="collision-no-results">No vehicles found</div>
                          ) : (
                            <div className="collision-no-results">Start typing to search vehicles...</div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Customer *</label>
                    <select 
                      value={customerId} 
                      onChange={(e) => setCustomerId(e.target.value)}
                      required
                    >
                      <option value="">Select a customer</option>
                      {customers.map(customer => (
                        <option key={customer.customerId} value={customer.customerId}>
                          {customer.user?.fullName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Status</label>
                    <select 
                      value={jobStatus} 
                      onChange={(e) => setJobStatus(e.target.value)}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="ON_HOLD">On Hold</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Priority</label>
                    <select 
                      value={priority} 
                      onChange={(e) => setPriority(e.target.value)}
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
                    <label>Assigned Technician</label>
                    <select 
                      value={technicianId} 
                      onChange={(e) => setTechnicianId(e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {technicians.map(tech => (
                        <option key={tech.technicianId} value={tech.technicianId}>
                          {tech.fullName || tech.specialization || `Technician ${tech.technicianId}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Estimated Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      placeholder="e.g. 8"
                      value={totalHours}
                      onChange={(e) => setTotalHours(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Estimated Cost ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Auto-calculated"
                      value={estimateCost}
                      readOnly
                    />
                    <small>Auto = (${LABOR_RATE_PER_HOUR}/hour x hours) + selected parts cost</small>
                  </div>
                </div>

                <div className="form-group">
                  <label>Description *</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the collision repairs and detailing required..."
                    rows="4"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Replaced Parts</label>
                  <div className="part-selector-row">
                    <div className="collision-part-search-container">
                      <input
                        type="text"
                        value={partSearchInput}
                        onChange={handlePartSearchChange}
                        onFocus={() => {
                          setShowPartDropdown(true);
                          setFilteredParts(buildPartSuggestions(partSearchInput, partsCatalog));
                        }}
                        onBlur={() => setTimeout(() => setShowPartDropdown(false), 120)}
                        placeholder="Type vehicle part name or SKU..."
                      />
                      {partSearchInput && (
                        <button
                          type="button"
                          className="collision-clear-btn"
                          onClick={handleClearPartSelection}
                          aria-label="Clear part selection"
                        >
                          ×
                        </button>
                      )}

                      {showPartDropdown && (
                        <div className="collision-part-dropdown">
                          {filteredParts.length > 0 ? (
                            filteredParts.map((item) => {
                              const availableStock = item.availableStock || 0;
                              const inStock = item.isAvailable;

                              return (
                                <div
                                  key={item.suggestionKey}
                                  className="collision-part-option"
                                  onMouseDown={() => handleSelectPart(item)}
                                >
                                  <div className="collision-part-name">{formatPartDisplayLabel(item)}</div>
                                  <div className="collision-part-meta">{item.category}</div>
                                  <div className={`collision-part-stock ${inStock ? 'in-stock' : 'out-stock'}`}>
                                    {inStock ? `Available ${availableStock}` : 'Not Available in Inventory'}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="collision-no-results">No matching inventory part found</div>
                          )}
                        </div>
                      )}
                    </div>
                    <input
                      type="number"
                      min="1"
                      max="999"
                      value={selectedPartQty}
                      onChange={(e) => setSelectedPartQty(e.target.value)}
                      placeholder="Qty"
                    />
                    <button type="button" className="btn-add-part" onClick={handleAddSelectedPart}>
                      Add
                    </button>
                  </div>

                  {partSearchInput && (
                    <div className="part-availability-hint">
                      {(() => {
                        const selectedPart = selectedPartSuggestion;
                        if (!selectedPart) {
                          return <span className="status-not-available">Select a suggested part</span>;
                        }

                        const availableStock = selectedPart.availableStock || 0;
                        return selectedPart.isAvailable ? (
                          <span className="status-available">Available {availableStock}</span>
                        ) : (
                          <span className="status-not-available">Not Available in Inventory</span>
                        );
                      })()}
                    </div>
                  )}

                  {selectedParts.length > 0 && (
                    <div className="selected-parts-list">
                      {selectedParts.map(item => (
                        <div key={item.localKey} className="selected-part-item">
                          <span>
                            {item.name} (x{item.quantity})
                            {item.isAvailable ? ` • Available ${item.currentStock}` : ' • Not Available'}
                          </span>
                          <button
                            type="button"
                            className="btn-remove"
                            onClick={() => setSelectedParts(prev => prev.filter(p => p.localKey !== item.localKey))}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>Work Tasks</label>
                  <textarea
                    value={tasks}
                    onChange={(e) => setTasks(e.target.value)}
                    placeholder="Break down the work into specific tasks..."
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label>Additional Customer Notes</label>
                  <textarea
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Additional notes visible to customer..."
                    rows="2"
                  />
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn-submit" disabled={loading}>
                    {loading ? 'Creating...' : 'Create Job'}
                  </button>
                  <button 
                    type="button" 
                    className="btn-cancel" 
                    onClick={() => {
                      setShowCreateForm(false);
                      setDescription('');
                      setVehicleId('');
                      setVehicleSearchInput('');
                      setFilteredVehicles([]);
                      setShowVehicleDropdown(false);
                      setCustomerId('');
                      setJobStatus('OPEN');
                      setPriority('MEDIUM');
                      setTechnicianId('');
                      setStartDate('');
                      setTotalHours('');
                      setEstimateCost('');
                      setReplacedParts('');
                      setTasks('');
                      setCustomerNotes('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Jobs Grid */}
        <div className="jobs-grid">
          {jobs.length === 0 ? (
            <div className="no-jobs">
              <p>No collision repair jobs yet.</p>
              <p>Click "Create New Job Card" to get started.</p>
            </div>
          ) : (
            jobs.map(job => (
              <div key={job.jobId} className="job-card">
                {/* Card Header */}
                <div className="card-header">
                  <div className="card-title-section">
                    <h3 className="job-title">Job #{job.jobId}</h3>
                    <span className={`status-badge status-${job.status?.toLowerCase()}`}>
                      {getStatusLabel(job.status)}
                    </span>
                  </div>
                  <div className="card-action-buttons">
                    <button 
                      className="btn-export-pdf" 
                      onClick={() => handleExportPDF(job)} 
                      title="Export damage assessment as PDF"
                    >
                      📄 Export PDF
                    </button>
                    {isManager() && (
                      <>
                        <button 
                          className="btn-update" 
                          onClick={() => handleEditJob(job)} 
                          title="Update this job"
                        >
                          Update
                        </button>
                        <button 
                          className="btn-edit" 
                          onClick={() => handleEditJob(job)} 
                          title="Edit this job"
                        >
                          Edit
                        </button>
                        <button 
                          className="btn-archive" 
                          onClick={() => handleArchiveJob(job.jobId)} 
                          title="Archive this job"
                        >
                          Archive
                        </button>
                        <button 
                          className="btn-delete" 
                          onClick={() => handleDeleteJob(job.jobId)} 
                          title="Delete this job"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Job Info */}
                <div className="card-info">
                  <div className="info-item">
                    <span className="label">Vehicle:</span>
                    <span className="value">{job.vehicleId}</span>
                  </div>
                  <div className="info-item">
                    <span className="label">Code:</span>
                    <span className="value">{job.jobCode}</span>
                  </div>
                  <div className="info-item">
                    <span className="label">Created:</span>
                    <span className="value">{new Date(job.createdAt).toLocaleDateString()}</span>
                  </div>
                  {job.replacedParts && (
                    <div className="info-item">
                      <span className="label">Replaced Parts:</span>
                      <div className="replaced-parts-list">
                        {job.replacedParts.split(',').map((part, index) => {
                          const partText = part.trim();
                          return (
                            <div key={`${job.jobId}-part-${index}`} className="replaced-part-item">
                              <span className="replaced-part-text">{partText}</span>
                              <button
                                type="button"
                                className="btn-remove-part"
                                onClick={() => handleRemoveReplacedPart(job.jobId, partText)}
                                title="Remove part and restock"
                              >
                                ✕
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Progress */}
                {(jobChecklists[job.jobId]?.length || 0) > 0 && (
                  <div className="progress-section">
                    <div className="progress-header">
                      <span>TASKS</span>
                      <span className="progress-percent">{calculateProgress(job.jobId)}% Complete</span>
                    </div>
                    <div className="progress-bar-container">
                      <div className="progress-bar-fill" style={{ width: `${calculateProgress(job.jobId)}%` }}></div>
                    </div>
                  </div>
                )}

                {/* Collapsible Sections */}
                <div className="card-sections">
                  {/* Damage Assessment */}
                  <details className="collapsible-section">
                    <summary className="section-title">Damage Assessment</summary>
                    <div className="section-content">
                      <form onSubmit={handleSubmitAssessment}>
                        <div className="form-group">
                          <input
                            type="text"
                            value={assessorName}
                            onChange={(e) => setAssessorName(e.target.value)}
                            placeholder="Assessor Name"
                          />
                        </div>
                        <div className="form-group">
                          <textarea
                            value={assessmentNotes}
                            onChange={(e) => setAssessmentNotes(e.target.value)}
                            placeholder="Assessment Notes"
                            rows="3"
                          />
                        </div>
                        <div className="form-group">
                          <label>Damage Severity</label>
                          <select
                            value={jobDamageSeverities[job.jobId] || 'MEDIUM'}
                            onChange={(e) => setJobDamageSeverities(prev => ({ ...prev, [job.jobId]: e.target.value }))}
                          >
                            <option value="MINOR">Minor - Small scratches, minor dents</option>
                            <option value="MODERATE">Moderate - Visible damage, functional issues</option>
                            <option value="SEVERE">Severe - Major damage, structural concerns</option>
                          </select>
                        </div>
                        <button type="submit" className="btn-secondary">Submit Assessment</button>
                      </form>
                    </div>
                  </details>

                  {/* Photo Uploads */}
                  <details className="collapsible-section">
                    <summary className="section-title">Photo Uploads</summary>
                    <div className="section-content">
                      <form onSubmit={(e) => handleUploadPhoto(job.jobId, e)}>
                        <div className="form-group">
                          <input type="file" accept="image/*" />
                        </div>
                        <button type="submit" className="btn-secondary">Add Photo</button>
                      </form>
                      {(photos[job.jobId] || []).length > 0 && (
                        <div className="photos-gallery">
                          <h5>🖼️ Photos ({photos[job.jobId].length})</h5>
                          <div className="photos-grid">
                            {photos[job.jobId].map(photo => (
                              <div key={photo.id} className="photo-item">
                                <div className="photo-preview"><img src={photo.url} alt="Repair" /></div>
                                <div className="photo-info">
                                  <small><strong>Uploaded:</strong> {photo.uploadedAt}</small>
                                  <button type="button" onClick={() => handleRemovePhoto(job.jobId, photo.id)} className="btn-remove-photo">Remove</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </details>

                  {/* Technician Notes */}
                  <details className="collapsible-section">
                    <summary className="section-title">Technician Notes & Updates</summary>
                    <div className="section-content">
                      <form onSubmit={(e) => handleAddStatusUpdate(job.jobId, e)}>
                        <div className="form-group">
                          <textarea
                            value={jobStatusUpdates[job.jobId] || ''}
                            onChange={(e) => setJobStatusUpdates(prev => ({ ...prev, [job.jobId]: e.target.value }))}
                            placeholder="Add technician notes or status update..."
                            rows="3"
                          />
                        </div>
                        <button type="submit" className="btn-secondary">Add Update</button>
                      </form>
                      {(jobStatusUpdateLists[job.jobId]?.length || 0) > 0 && (
                        <div className="notes-list">
                          {jobStatusUpdateLists[job.jobId].map(update => (
                            <div key={update.id} className="note-item">
                              <strong>{update.by}</strong>
                              <small>{update.timestamp}</small>
                              <p>{update.message}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </details>

                  {/* Checklist */}
                  <details className="collapsible-section">
                    <summary className="section-title">Repair Checklist</summary>
                    <div className="section-content">
                      <div className="checklist-container">
                        {(jobChecklists[job.jobId]?.length || 0) > 0 && (
                          jobChecklists[job.jobId].map(item => {
                            const isEditing = editingChecklistItem.jobId === job.jobId && editingChecklistItem.itemId === item.id;
                            return (
                              <div key={item.id} className="checklist-item">
                                <input
                                  type="checkbox"
                                  checked={item.completed}
                                  onChange={() => handleToggleChecklistItem(job.jobId, item.id)}
                                />
                                {isEditing ? (
                                  <input
                                    className="checklist-edit-input"
                                    type="text"
                                    value={editingChecklistItem.text}
                                    onChange={(e) => setEditingChecklistItem(prev => ({ ...prev, text: e.target.value }))}
                                  />
                                ) : (
                                  <span className={item.completed ? 'completed' : ''}>{item.text}</span>
                                )}
                                {isEditing ? (
                                  <>
                                    <button type="button" onClick={() => handleSaveChecklistEdit(job.jobId)} className="btn-small btn-save">Save</button>
                                    <button type="button" onClick={handleCancelChecklistEdit} className="btn-small btn-cancel">Cancel</button>
                                  </>
                                ) : (
                                  <>
                                    <button type="button" onClick={() => handleStartEditChecklistItem(job.jobId, item)} className="btn-small btn-edit-task">Edit</button>
                                    <button type="button" onClick={() => handleRemoveChecklistItem(job.jobId, item.id)} className="btn-remove">✕</button>
                                  </>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                      <div className="checklist-input">
                        <input
                          type="text"
                          value={newChecklistItems[job.jobId] || ''}
                          onChange={(e) => setNewChecklistItems(prev => ({ ...prev, [job.jobId]: e.target.value }))}
                          placeholder="Add checklist item"
                          onKeyPress={(e) => e.key === 'Enter' && handleAddChecklistItem(job.jobId)}
                        />
                        <button type="button" onClick={() => handleAddChecklistItem(job.jobId)} className="btn-small">+ Add</button>
                      </div>
                    </div>
                  </details>
                </div>

                {/* Card Footer */}
                <div className="card-footer">
                  <small>Created on {new Date(job.createdAt).toLocaleDateString()}</small>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Job Modal */}
      {editModalOpen && (
        <div className="modal-overlay" onClick={handleCloseEditModal}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Job #{editingJob?.jobId}</h2>
              <button className="modal-close" onClick={handleCloseEditModal}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-field">
                  <label>Status</label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="ON_HOLD">On Hold</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Priority</label>
                  <select
                    value={editFormData.priority}
                    onChange={(e) => setEditFormData({ ...editFormData, priority: e.target.value })}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Assigned Technician</label>
                  <select
                    value={editFormData.technicianId}
                    onChange={(e) => setEditFormData({ ...editFormData, technicianId: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {technicians.map(tech => (
                      <option key={tech.technicianId} value={tech.technicianId}>
                        {tech.fullName || tech.specialization || `Technician ${tech.technicianId}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={editFormData.startDate}
                    onChange={(e) => setEditFormData({ ...editFormData, startDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Estimated Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="e.g. 8"
                    value={editFormData.totalHours}
                    onChange={(e) => setEditFormData({ ...editFormData, totalHours: e.target.value })}
                  />
                </div>

                <div className="form-field">
                  <label>Estimated Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 1500.00"
                    value={editFormData.estimateCost}
                    onChange={(e) => setEditFormData({ ...editFormData, estimateCost: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-field">
                <label>Job Description</label>
                <textarea
                  value={editFormData.customerNotes}
                  onChange={(e) => setEditFormData({ ...editFormData, customerNotes: e.target.value })}
                  placeholder="Job description..."
                  rows="4"
                />
              </div>

              <div className="form-field">
                <label>Replaced Parts</label>
                <textarea
                  value={editFormData.replacedParts}
                  onChange={(e) => setEditFormData({ ...editFormData, replacedParts: e.target.value })}
                  placeholder="List parts that need to be replaced..."
                  rows="3"
                />
              </div>

              <div className="form-field">
                <label>Work Tasks</label>
                <textarea
                  value={editFormData.tasks}
                  onChange={(e) => setEditFormData({ ...editFormData, tasks: e.target.value })}
                  placeholder="Break down the work into specific tasks..."
                  rows="3"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={handleCloseEditModal} disabled={loading}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateJob} disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollisionRepairsAndDetailing;
