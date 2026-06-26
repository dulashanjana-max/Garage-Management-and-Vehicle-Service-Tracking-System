# Collision Repair Job Card System - Implementation Guide

## Overview

The Collision Repair Job Card System is an advanced feature that allows technicians to request parts for collision repair jobs, with automatic inventory matching and cost tracking. The system provides role-based workflows for technicians, managers, and inventory managers.

## Key Features (As Requested)

### 1. **Technician Part Request**
- Technician creates a job card with vehicle, customer, and issue description
- Technician adds parts they need (free text input)
- Parts are stored with name, specification, and quantity
- **Auto-Inventory Matching**: System automatically matches requested parts to inventory items

### 2. **Auto-Inventory Matching** (Senior Developer Feature)
The system intelligently matches technician requests to inventory:
- **Exact Name Match**: First tries exact case-insensitive match
- **Fuzzy/Partial Match**: If exact not found, tries category or partial name matching
- **In Stock Detection**: Automatically marks parts as in-stock or out-of-stock based on quantity
- **Cost Integration**: Pulls unit prices from inventory system

### 3. **Cost Table** (Key UI Feature)
The detailed job card view shows a comprehensive table with:
- **Part Name & Specification**
- **Quantity Requested**
- **Inventory Status**: ✓ In Stock vs ✗ Out of Stock (color-coded)
- **Unit Price**: From matched inventory item
- **Total Price**: Quantity × Unit Price
- **Part Status**: REQUESTED, MATCHED, APPROVED, ALLOCATED, etc.

### 4. **Cost Breakdown Summary**
Shows separate costs for:
- In-stock parts (ready to use)
- Out-of-stock parts (needs to be ordered)
- Estimated total cost
- Actual allocated cost

### 5. **Multi-Step Approval Workflow**
1. **Technician**: Creates job card with parts
2. **Manager**: Reviews and approves job card
3. **Inventory Manager**: Approves parts allocation and deducts from inventory

## Backend Architecture

### Entities Created

#### 1. `JobCard.java`
```
- jobCardId (PK, AUTO_INCREMENT)
- jobCardCode (Unique, auto-generated like "JC-000001")
- vehicleId (FK)
- customerId (FK)
- technicianId (FK)
- issueDescription (TEXT)
- status (DRAFT, PENDING_MANAGER_APPROVAL, PENDING_INVENTORY_APPROVAL, APPROVED, IN_PROGRESS, COMPLETED, ARCHIVED, CANCELLED)
- priority (LOW, MEDIUM, HIGH, URGENT)
- estimatedTotalCost
- actualTotalCost
- approvedByManagerId, approvedByInventoryManagerId
- managerApprovalNotes, inventoryApprovalNotes
- timestamps: createdAt, updatedAt, startDate, completionDate, archivedDate
```

#### 2. `JobCardPart.java`
```
- partId (PK, AUTO_INCREMENT)
- jobCardId (FK to JobCard)
- partName (What technician requested)
- specification (Additional details)
- quantity
- inventoryItemId (FK, NULL if not matched)
- isInStock (Boolean, derived from inventory quantity)
- unitPrice (From InventoryItem)
- totalPrice (unitPrice × quantity)
- status (REQUESTED, MATCHED, UNMATCHED, APPROVED, REJECTED, ALLOCATED, COMPLETED)
- inventoryMatchNotes (Explains the matching result)
- timestamps: createdAt, updatedAt
```

#### 3. `Priority.java` (Shared Enum)
```
- LOW, MEDIUM, HIGH, URGENT
```

### Repositories
- `JobCardRepository`: CRUD + queries by vehicle, customer, technician, status
- `JobCardPartRepository`: Queries by job card, inventory item, status

### Service Layer: `JobCardService.java`

**Key Method: Auto-Matching Logic**
```java
private void autoMatchPartToInventory(JobCardPart jobCardPart) {
  // 1. Try exact name match (case-insensitive)
  // 2. Try fuzzy/partial match
  // 3. If found, link to inventory and set pricing
  // 4. If not found, mark as UNMATCHED with explanation
}
```

**Core Functionality:**
- `createJobCard()` - Create new job card
- `addPartToJobCard()` - Add part with auto-matching
- `updatePartStatus()` - Manager/Inventory approval
- `submitForManagerApproval()` - Technician workflow
- `approveByManager()` - Manager approval
- `approveByInventoryManager()` - Inventory manager approval + allocation
- `allocateInventoryForJobCard()` - Deduct allocated items from inventory
- `completeJobCard()` - Mark job as done
- `recalculateJobCardCosts()` - Automatic cost calculation
- `getCostSummary()` - Breakdown of in-stock vs out-of-stock costs

### API Endpoints

```
=== List & Retrieve ===
GET  /api/job-cards                           # All active job cards
GET  /api/job-cards/{jobCardId}              # Job card details
GET  /api/job-cards/technician/{techId}      # Technician's job cards
GET  /api/job-cards/status/{status}          # By status
GET  /api/job-cards/{jobCardId}/parts        # All parts for job card
GET  /api/job-cards/{jobCardId}/cost-summary # Cost breakdown

=== Create & Modify ===
POST /api/job-cards                          # Create new job card
POST /api/job-cards/{jobCardId}/parts        # Add part (triggers auto-match)
PUT  /api/job-cards/{jobCardId}/parts/{partId}/status

=== Workflow ===
POST /api/job-cards/{jobCardId}/submit-manager-approval
POST /api/job-cards/{jobCardId}/manager-approve
POST /api/job-cards/{jobCardId}/manager-reject
POST /api/job-cards/{jobCardId}/inventory-approve  # Allocates inventory
POST /api/job-cards/{jobCardId}/complete
POST /api/job-cards/{jobCardId}/archive
```

## Frontend Architecture

### Components Created

#### 1. `JobCardForm.jsx`
**Purpose**: Technician creates job cards and adds parts
**Features:**
- Vehicle selection with owner info
- Technician assignment
- Issue description
- Priority selection
- Parts addition interface (name, specification, qty)
- Parts list with remove functionality
- Submit for manager approval

**State Management:**
- formData: Basic job card info
- parts: Array of parts to add
- newPart: Current part being added
- loading / showPartsInput

#### 2. `JobCardDetail.jsx` (KEY COMPONENT)
**Purpose**: Display complete job card with parts cost table
**Key Features:**
- Job card summary (vehicle, customer, technician, priority)
- **Cost Summary Panel** showing:
  - Number and cost of in-stock parts
  - Number and cost of out-of-stock parts
  - Total estimated and actual costs
- **Parts Detail Table** with:
  - Part name and specification
  - Quantity
  - **Inventory Status Badge** (✓ In Stock / ✗ Out of Stock)
  - Unit price and total price
  - Part status
  - Manager/Inventory Manager actions (Status updates)
- Inventory matching notes explanation
- Approval section (for managers/inventory managers)

**Displays Table Like:**
```
| Part Name | Spec | Qty | In Stock? | Unit $ | Total $ | Status | Action |
|-----------|------|-----|-----------|--------|---------|--------|--------|
| Left Panel| Red  | 1   | ✓ In Stock| $250   | $250    | MATCHED| [Approve]
| Hood      | Blue | 1   | ✗ Out    | $150   | $150    | UNMATCHED| [Reject]
```

#### 3. `JobCardList.jsx`
**Purpose**: List and filter job cards
**Features:**
- Display all job cards in table format
- Role-based filtering:
  - Technicians: See only their job cards
  - Managers: See cards pending manager approval
  - Inventory Managers: See cards pending inventory approval
- Shows cost, parts count, status
- Click to view details

### Styling: `JobCard.css`
- Professional form sections with left border accent
- Color-coded status badges
- Table styling with hover effects
- Responsive grid layout for cost summary
- Stock status color coding (green for in-stock, red for out-of-stock)
- Modal-like detail view
- Mobile-responsive design

## Workflow Example

### Scenario: Technician requests parts for collision repair

1. **Technician creates job card:**
   - Vehicle: 2020 Honda Civic
   - Customer: John Smith
   - Technician: Mike (self-assigned)
   - Issue: "Front-end collision damage - bumper, hood, and left panel need replacement"
   - Priority: HIGH

2. **Technician adds parts:**
   - Part 1: "Front Bumper Red OEM" - Qty 1
   - Part 2: "Hood Red OEM" - Qty 1
   - Part 3: "Left Side Panel Red" - Qty 1

3. **Auto-Matching Happens:**
   - Front Bumper → Matched to InventoryItem "Front Bumper Red" - $250, In Stock (2 units)
   - Hood → Matched to "Hood Red" - $150, In Stock (1 unit)
   - Left Panel → No exact match, fuzzy matched to "Side Panel Assembly" - $300, Out of Stock

4. **Technician submits for approval**
   - Status changes to PENDING_MANAGER_APPROVAL

5. **Manager reviews:**
   - Sees: 2 parts in stock ($400), 1 part out of stock ($300)
   - Total estimated: $700
   - Can approve job or reject parts

6. **Inventory Manager approves:**
   - System deducts: -1 Hood, -1 Front Bumper from inventory
   - Status → IN_PROGRESS
   - Technician can now start work

7. **Technician marks complete:**
   - Status → COMPLETED
   - Can be archived

## Cost Calculation

The system maintains both **estimated** and **actual** costs:

```
Estimated Cost = Sum of all MATCHED parts with UnitPrice (in-stock preferred)
Actual Cost = Sum of ALLOCATED parts (inventory was actually deducted)

In-Stock Parts Cost = Sum of parts where isInStock = TRUE
Out-of-Stock Cost = Sum of parts where isInStock = FALSE
```

## Database Schema Integration

The job card system integrates seamlessly with existing tables:
- Links to `vehicle` table
- Links to `customer` table
- Links to `technician` table
- Links to `inventory_items` table (for auto-matching)
- Links to `user` table (for approvers)

## Senior Developer Design Notes

### Auto-Matching Algorithm (Intelligent Lookup)
1. **Exact Match Priority**: Case-insensitive exact name match performs best
2. **Fuzzy Match Fallback**: Substring matching provides flexibility for typos/abbreviations
3. **Out-Of-Stock Detection**: Checks quantity field to mark unavailable items
4. **Notes Field**: Provides transparency on why a match succeeded/failed

### Status Workflow States
- Controls what actions are available at each stage
- Prevents premature allocation
- Ensures manager sign-off before inventory deduction
- Clear audit trail of who approved what and when

### Cost Tracking Strategy
- Maintains separate estimated vs actual to track accuracy
- Separates in-stock vs out-of-stock for procurement planning
- Automatic recalculation on part status changes
- Supports financial reporting

### Role-Based Access Control
- Technician: Can only create and edit DRAFT job cards
- Manager: Can approve/reject PENDING_MANAGER_APPROVAL cards
- Inventory Manager: Can approve allocations and control inventory deduction
- Admin: Has full visibility and control

## Testing the System

### 1. Create a Job Card (Technician View)
- Navigate to JobCardForm
- Select vehicle, customer, technician
- Describe collision damage
- Add parts: "Front Bumper", "Hood", "Door Panel"
- Submit

### 2. View Parts Table (Detail View)
- Auto-matching shows inventory status
- In-stock parts display unit prices
- Out-of-stock parts show $0 or "TBD"
- Cost summary shows breakdown

### 3. Manager Approval
- Manager reviews job card
- Approves parts or requests rejection
- Job card moves to PENDING_INVENTORY_APPROVAL

### 4. Inventory Deduction
- Inventory manager approves
- System deducts allocated parts from inventory
- Inventory balance decreases
- Job card moves to IN_PROGRESS

## Future Enhancements

1. **Supplier Integration**: Auto-create purchase orders for out-of-stock parts
2. **Cost Estimation**: Show discrepancies between estimated and actual
3. **Part Images**: Upload/view part images in job card
4. **Warranty Tracking**: Track warranty periods for parts
5. **Labor Hours**: Add labor cost estimation
6. **Part Substitution**: Allow alternative part suggestions if exact match unavailable
7. **Batch Processing**: Create multiple job cards from repair checklist template
