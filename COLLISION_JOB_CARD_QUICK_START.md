# Collision Repair Job Card System - Quick Start Guide

## System Architecture Overview

The collision repair job card system follows a senior developer architectural pattern with:
- **Clear separation of concerns**: Service layer handles business logic, Controller handles API, Entity handles data
- **Intelligent auto-matching**: Uses case-insensitive exact match, falls back to fuzzy matching
- **Cost transparency**: Separates inventory vs out-of-stock costs for procurement planning
- **Multi-role workflow**: Technician → Manager → Inventory Manager approval chain
- **Audit trail**: All costs, statuses, and approvals are tracked with timestamps

---

## How It Works - User Flow

### Step 1: Technician Creates Job Card
1. Navigate to "Create Job Card" (JobCardForm)
2. Select vehicle (auto-loads customer info)
3. Select technician assignment
4. Describe collision damage
5. Click "+ Add Parts"
6. Add part requests:
   - **Part Name**: e.g., "Left Side Panel", "Front Bumper"
   - **Specification**: e.g., "Red OEM", "Includes mounting hardware"
   - **Quantity**: Amount needed

### Step 2: System Auto-Matches Parts to Inventory
- When part added, service automatically searches inventory
- **Exact Match** (preferred): "Left Side Panel" → finds "Left Side Panel" in stock
- **Fuzzy Match** (fallback): "Door Panel" → finds "Panel Assembly" in inventory
- **Cost Population**: Unit price loaded from matched inventory item
- **Stock Detection**: Checks if quantity > 0 to mark "In Stock"

### Step 3: View Parts Table (The Key UI Feature)
All parts displayed in a comprehensive table:

```
Part Name | Spec | Qty | Inventory Status | Unit $ | Total $ | Status
----------|------|-----|------------------|--------|---------|--------
Left Panel| Red  | 1   | ✓ In Stock      | $250   | $250    | MATCHED
Door      | Blue | 2   | ✗ Out of Stock  | $150   | $300    | MATCHED
Bumper    | OEM  | 1   | ✓ In Stock      | $400   | $400    | MATCHED
```

**Cost Breakdown Summary Below Table:**
- **In Stock Parts**: 2 parts, $650 total
- **Out of Stock Parts**: 1 part, $300 total
- **Estimated Total**: $950
- **Actual Total**: $650 (when approved)

### Step 4: Technician Submits for Approval
- Clicks "Submit for Manager Approval"
- Job card status → PENDING_MANAGER_APPROVAL
- Manager gets notification

### Step 5: Manager Reviews & Approves
1. Manager views job card in their dashboard
2. Reviews parts table and cost breakdown
3. Can approve/reject individual parts or entire job
4. Can add approval notes
5. Submits approval → PENDING_INVENTORY_APPROVAL

### Step 6: Inventory Manager Allocates & Deducts
1. Inventory manager reviews approved job card
2. Views confirmed cost allocation
3. Approves allocation
4. **System automatically**:
   - Deducts allocated parts from inventory
   - Updates inventory balances
   - Records transaction details
5. Job card → IN_PROGRESS (technician can now start work)

### Step 7: Technician Completes Work
- Updates status to COMPLETED
- Can add completion notes
- Job card archived

---

## Backend API Reference

### Create Job Card
```bash
POST /api/job-cards
Content-Type: application/json

{
  "vehicleId": 1,
  "customerId": 1,
  "technicianId": 1,
  "issueDescription": "Front-end collision damage...",
  "priority": "HIGH"
}

Response: JobCard object with jobCardCode "JC-000001"
```

### Add Part (Triggers Auto-Matching)
```bash
POST /api/job-cards/1/parts
Content-Type: application/json

{
  "partName": "Left Side Panel",
  "specification": "Red OEM",
  "quantity": 1
}

Response: JobCardPart with:
- inventoryItemId: 5 (matched)
- isInStock: true
- unitPrice: 250.00
- totalPrice: 250.00
- status: MATCHED
- inventoryMatchNotes: "Found in inventory: 3 units available at $250.00"
```

### Get Cost Summary (Key Endpoint)
```bash
GET /api/job-cards/1/cost-summary

Response: JobCardCostSummary {
  estimatedTotal: 950.00,
  actualTotal: 650.00,
  inStockCost: 650.00,
  outOfStockCost: 300.00,
  inStockPartsCount: 2,
  outOfStockPartsCount: 1,
  totalPartsCount: 3
}
```

### Get Job Card with Parts
```bash
GET /api/job-cards/1

Response includes requestedParts array with each part showing:
- partName, specification, quantity
- isInStock (boolean)
- unitPrice, totalPrice
- status (REQUESTED, MATCHED, UNMATCHED, APPROVED, REJECTED, ALLOCATED, COMPLETED)
- inventoryMatchNotes
```

### Workflow Endpoints
```bash
# Technician submits
POST /api/job-cards/1/submit-manager-approval
Content-Type: application/json
{ "notes": "All parts ready for review" }

# Manager approves and forwards
POST /api/job-cards/1/manager-approve
Content-Type: application/json
{
  "managerId": 123,
  "approvalNotes": "Approved. Good to go."
}

# Inventory manager approves and allocates
POST /api/job-cards/1/inventory-approve
Content-Type: application/json
{
  "inventoryManagerId": 456,
  "approvalNotes": "Inventory allocated and deducted"
}
# This endpoint AUTOMATICALLY deducts inventory!

# Complete job
POST /api/job-cards/1/complete
Content-Type: application/json
{ "completionNotes": "All work done. Quality check passed." }

# Archive completed job
POST /api/job-cards/1/archive
```

---

## Database Integration

### New Tables Created
1. **job_card**: Main job card records
2. **job_card_part**: Parts requested for each job

### Linked to Existing Tables
- `vehicle` table (via vehicleId)
- `customer` table (via customerId)
- `technician` table (via technicianId)
- `inventory_items` table (via inventoryItemId for auto-matching)
- `user` table (via approverIds)

### Sample Data Structure
```sql
INSERT INTO job_card VALUES (
  1, 'JC-000001', 1, 1, 1,
  'Front-end collision damage needs repair',
  'DRAFT', 'HIGH',
  NULL, NULL, NULL, NULL,
  950.00, 650.00,
  NOW(), NOW(), NULL, NULL, FALSE, NULL
);

INSERT INTO job_card_part VALUES (
  1, 1, 'Left Side Panel', 'Red OEM', 1,
  5, TRUE, 250.00, 250.00, 'MATCHED',
  'Found in inventory: 1 units available at $250.00',
  NOW(), NOW()
);
```

---

## Cost Calculation Logic

### Estimated Cost
```
= SUM of all MATCHED parts with unitPrice
  ONLY for in-stock parts AND manager-approved parts
```

### Actual Cost
```
= SUM of ALLOCATED parts
  (parts actually deducted from inventory)
```

### In-Stock vs Out-of-Stock Breakdown
```
In-Stock Cost = SUM of parts where isInStock = TRUE & status = APPROVED/ALLOCATED
Out-of-Stock Cost = SUM of parts where isInStock = FALSE & status = APPROVED/ALLOCATED
```

---

## Auto-Matching Algorithm (Senior Dev Feature)

The system uses intelligent fuzzy matching:

```java
private void autoMatchPartToInventory(JobCardPart part) {
  String requestedName = part.getPartName().toLowerCase().trim();
  
  // 1. Exact Match (preferred, highest confidence)
  InventoryItem = findByNameExact(requestedName);
  if (found) {
    linkAndMark(part, item);
    return;
  }
  
  // 2. Fuzzy Match (contains or is contained)
  InventoryItem = findByNameContains(requestedName);
  if (found) {
    linkAndMark(part, item);
    return;
  }
  
  // 3. No match
  part.status = UNMATCHED;
  part.notes = "No matching inventory item found. Order required.";
}
```

**Advantages:**
- Exact matches guarantee correct part
- Fuzzy fallback handles typos and abbreviations
- Transparent: each part includes explanation notes
- Progressive: manual override possible during approval

---

## Testing Checklist

### ✅ Backend Testing
- [ ] Backend JAR running on port 8080
- [ ] Database tables created (job_card, job_card_part)
- [ ] Can hit GET /api/job-cards (empty list)

### ✅ Frontend Testing
- [ ] JobCardForm renders on /collision-repair-jobs/new
- [ ] Can select vehicle, technician
- [ ] Can add parts
- [ ] Submit creates job card

### ✅ Auto-Matching Testing
- [ ] Add part "Left Side Panel" if exists in inventory
- [ ] Verify auto-matches and shows price
- [ ] Check isInStock and cost in response

### ✅ Cost Display Testing
- [ ] JobCardDetail shows cost summary
- [ ] Correct in-stock vs out-of-stock count
- [ ] Parts table shows Unit Price and Total Price
- [ ] Inventory status badges visible (✓ In Stock / ✗ Out)

### ✅ Approval Workflow Testing
- [ ] Submit for manager approval works
- [ ] Manager sees pending jobs in their dashboard
- [ ] Manager approve endpoint changes status
- [ ] Inventory manager approve deducts inventory
- [ ] Inventory quantities decrease after allocation

---

## Role-Based Views

### Technician Dashboard
- New Job Card button
- My Job Cards list (DRAFT, PENDING, IN_PROGRESS, COMPLETED)
- Can only view/edit own cards
- Cannot approve

### Manager Dashboard
- Pending Approvals list (PENDING_MANAGER_APPROVAL status)
- Reviews cost breakdown
- Can approve/reject/request changes

### Inventory Manager Dashboard
- Pending Allocations list (PENDING_INVENTORY_APPROVAL status)
- Views confirmed costs
- Approves inventory deduction
- Manually adjust if needed

### Admin Dashboard
- View all job cards
- Filter by status, technician, vehicle
- Generate reports

---

## Troubleshooting

### Issue: Parts not auto-matching
**Solution**: Check inventory item names match exactly or use similar keywords

### Issue: Costs showing $0
**Solution**: Verify inventory items have unitPrice field populated

### Issue: Inventory not deducting
**Solution**: Ensure inventory-approve endpoint is called (not just manager-approve)

### Issue: Cannot modify job card
**Solution**: Job card must be in DRAFT status. Once submitted, only managers can modify.

---

## Performance Considerations

- Auto-matching happens at ADD TIME (not on demand)
- Cost calculations cached on job card object
- Inventory deduction is transactional (atomic operation)
- Large job cards (100+ parts) may need pagination
