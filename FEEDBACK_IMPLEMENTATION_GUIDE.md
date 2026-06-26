# User Feedback System - Implementation Guide

## 🎯 Overview

This document describes how to integrate the User Feedback system into your Garage Management and Vehicle Service Tracking System.

## 📋 What's New

### Backend Components
- **Entity**: `Feedback.java` - Core feedback model with rating, status, and approval workflow
- **DTOs**: 
  - `FeedbackDTO.java` - Full feedback data transfer object
  - `FeedbackSubmitDTO.java` - Input validation for feedback submissions
- **Repository**: `FeedbackRepository.java` - Database queries for feedback
- **Service**: `FeedbackService.java` - Business logic for feedback operations
- **Controller**: `FeedbackController.java` - REST API endpoints

### Frontend Components
- **`FeedbackForm.jsx`** - Submission form for logged-in users
- **`Testimonials.jsx`** - Public testimonials carousel for landing page
- **`MyFeedback.jsx`** - User's feedback dashboard
- **Styles**: CSS files for all components

### Database
You need to create the `feedback` table. Run this SQL:

```sql
CREATE TABLE feedback (
  feedback_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  message TEXT,
  status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  admin_notes TEXT,
  is_deleted BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
);
```

## 🚀 Integration Steps

### Step 1: Database Setup
Execute the SQL above to create the feedback table.

### Step 2: Backend Integration
The backend is already complete. Just ensure:
1. All `.java` files are in the correct packages
2. Run `mvn clean package` to rebuild
3. Test endpoints using Postman/Insomnia

### Step 3: Frontend Integration

#### Add to `App.js`:
```jsx
import FeedbackForm from './components/FeedbackForm';
import MyFeedback from './components/MyFeedback';
import Testimonials from './components/Testimonials';

// Add routes for feedback pages:
<Route 
  path="/feedback" 
  element={
    <ProtectedRoute>
      <PageLayout>
        <FeedbackForm 
          userId={user?.userId} 
          isLoggedIn={!!user}
          onSuccess={() => console.log('Feedback submitted')}
        />
      </PageLayout>
    </ProtectedRoute>
  } 
/>

<Route 
  path="/my-feedback" 
  element={
    <ProtectedRoute>
      <PageLayout>
        <MyFeedback 
          userId={user?.userId} 
          isLoggedIn={!!user}
        />
      </PageLayout>
    </ProtectedRoute>
  } 
/>
```

#### Add to Navigation/Menu:
```jsx
<Link to="/feedback">Give Feedback</Link>
<Link to="/my-feedback">My Feedback</Link>
```

#### Landing Page is Already Updated:
The `LandingPage.jsx` has been updated to include the `Testimonials` component which displays approved public feedback.

### Step 4: Test the System

#### As a Customer (Logged-in User):
1. Go to `/feedback`
2. Fill in the form with title, message, and rating
3. Submit feedback (will be PENDING initially)
4. Go to `/my-feedback` to see all your submitted feedback

#### As Admin:
Use these API endpoints to manage feedback:

**Get Pending Feedback (for review):**
```
GET /feedback/admin/pending
Headers: X-User-Role: ADMIN
```

**Approve Feedback:**
```
PUT /feedback/admin/approve/{feedbackId}
Query Params: makePublic=true&adminNotes=Optional+notes
Headers: X-User-Role: ADMIN
```

**Reject Feedback:**
```
PUT /feedback/admin/reject/{feedbackId}
Query Params: reason=Rejection+reason
Headers: X-User-Role: ADMIN
```

**Get Feedback Statistics:**
```
GET /feedback/admin/stats
Headers: X-User-Role: ADMIN
```

#### Public Endpoints:
```
GET /feedback/public/testimonials  (No auth required)
```

## 📱 Features

### User Features
- ⭐ Submit feedback with 1-5 star rating
- ✏️ Add feedback title and detailed message
- 📋 View their own feedback with status
- 👁️ See if their feedback is public
- 📅 Track submission and approval dates

### Admin Features
- ⏳ Review pending feedback
- ✓ Approve and make public
- ✗ Reject with reason
- 📊 View feedback statistics (total, pending, approved, average rating)
- 🗑️ Soft delete feedback
- 📝 Add admin notes to feedback

### Public Features
- 🎬 Browse approved testimonials carousel on landing page
- ⭐ See ratings and customer names
- ↔️ Navigate between testimonials
- 📱 Responsive design

## 🔌 API Endpoints

### Public
- `GET /feedback/public/testimonials` - Get approved public feedback for landing page

### User (Authenticated)
- `POST /feedback/submit` - Submit new feedback
- `GET /feedback/my-feedback` - Get user's feedback
- `GET /feedback/{feedbackId}` - Get specific feedback

### Admin (Admin Role Required)
- `GET /feedback/admin/all` - Get all feedback
- `GET /feedback/admin/pending` - Get pending feedback
- `PUT /feedback/admin/approve/{feedbackId}` - Approve feedback
- `PUT /feedback/admin/reject/{feedbackId}` - Reject feedback
- `DELETE /feedback/admin/delete/{feedbackId}` - Delete feedback
- `GET /feedback/admin/stats` - Get statistics

## 🎨 Component Props

### FeedbackForm
```jsx
<FeedbackForm 
  userId={number}           // Current user's ID
  isLoggedIn={boolean}      // Auth status
  onSuccess={function}      // Callback on success
/>
```

### MyFeedback
```jsx
<MyFeedback 
  userId={number}           // Current user's ID
  isLoggedIn={boolean}      // Auth status
/>
```

### Testimonials
```jsx
<Testimonials />            // No props needed
```

## 🎯 Best Practices

1. **User Experience**
   - Show feedback form after service completion
   - Display testimonials prominently on landing page
   - Allow users to edit/delete their feedback (future enhancement)

2. **Admin Workflow**
   - Review feedback regularly
   - Approve quality feedback for public display
   - Respond to rejected feedback with constructive reasons

3. **Data Privacy**
   - Only display approved feedback publicly
   - Use soft deletes (is_deleted flag)
   - Soft delete sensitive feedback if needed

4. **Performance**
   - Cache public testimonials on frontend
   - Implement pagination for admin panels (future enhancement)
   - Add search/filter for admin (future enhancement)

## 🔍 Troubleshooting

### Feedback not submitting?
- Check user authentication
- Verify X-User-Id header is being sent
- Check browser console for errors
- Ensure backend is running on port 8080

### Testimonials not showing?
- Ensure feedback has been approved
- Check is_public flag is true
- Verify backend is running
- Check CORS configuration

### Admin endpoints not working?
- Verify X-User-Role header is "ADMIN"
- Check user has admin role in database
- Ensure request headers are correct

## 📈 Future Enhancements

1. **User Features**
   - Edit/update feedback
   - Delete own feedback
   - Attachments (images/files)
   - Response to admin notes

2. **Admin Features**
   - Bulk approve/reject
   - Search and filter
   - Export feedback data
   - Feedback analytics/reports
   - Rating trends over time

3. **System Features**
   - Email notifications on feedback approval
   - Sentiment analysis
   - Helpful votes on testimonials
   - Feedback categories/tags

## 📞 Support

For issues or questions, refer to the API documentation or check the browser console for error messages.
