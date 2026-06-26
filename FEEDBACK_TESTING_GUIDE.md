# 🚀 User Feedback System - Quick Setup & Testing Guide

## ⚡ Quick Start (5 minutes)

### 1. Database Setup (1 min)
```bash
# Open your database client and run:
# Option 1: Copy & paste from feedback_schema.sql file
# Option 2: Command line
mysql -u root -p your_database < feedback_schema.sql
```

### 2. Backend Build (2 min)
```bash
cd backend
mvn clean package -DskipTests
```

### 3. Frontend Integration (1 min)
Add these imports and routes to `App.js`:

```jsx
import FeedbackForm from './components/FeedbackForm';
import MyFeedback from './components/MyFeedback';
import AdminFeedbackManagement from './components/AdminFeedbackManagement';
```

### 4. Test the System (1 min)
- Start backend and frontend
- Visit landing page → See testimonials section
- Login → Go to feedback page → Submit feedback
- View your feedback → Dashboard shows status

---

## 🧪 Testing Scenarios

### Test 1: Customer Submits Feedback
**Steps:**
1. Sign up/Login as a customer
2. Navigate to `/feedback`
3. Fill form:
   - Title: "Great service experience"
   - Rating: 5 stars
   - Message: "The team was professional and efficient..."
4. Click "Submit Feedback"
5. See success message
6. Go to `/my-feedback`
7. See feedback with "PENDING" status

**Expected**: Feedback appears in user dashboard with PENDING status

### Test 2: Admin Approves Feedback
**Steps:**
1. Login as ADMIN user
2. Navigate to `/admin/feedback`
3. Click "Pending" tab (shows 1 feedback)
4. Add optional admin notes
5. Click "Approve & Publish"
6. See success message
7. Pending count decreases

**Expected**: Feedback status changes to APPROVED, appears on landing page

### Test 3: Public Testimonials on Landing Page
**Steps:**
1. Logout (or open in incognito)
2. Visit `/` (landing page)
3. Scroll to Testimonials section
4. See approved feedback displayed
5. Click next/previous arrows
6. Click on dots to jump to specific testimonial

**Expected**: Approved feedback displays in carousel, navigation works

### Test 4: Admin Rejects Feedback
**Steps:**
1. Login as ADMIN
2. Go to `/admin/feedback`
3. Click "Pending" tab
4. Add rejection reason
5. Click "Reject"
6. Check feedback status changed to REJECTED

**Expected**: Feedback marked as REJECTED, doesn't appear publicly

### Test 5: Admin Views Statistics
**Steps:**
1. Login as ADMIN
2. Go to `/admin/feedback`
3. See stat cards at top showing:
   - Total feedback count
   - Pending count
   - Approved count
   - Rejected count
   - Average rating

**Expected**: All stats display correctly

### Test 6: Mobile Responsiveness
**Steps:**
1. Open feedback form on mobile/tablet
2. Scroll through form - all fields visible
3. Submit feedback - works smoothly
4. View testimonials - carousel responsive

**Expected**: All features work on mobile screens

---

## 🔍 Debugging Checklist

### Backend Issues

**"404 - Feedback table not found"**
- ✓ Run SQL schema script
- ✓ Verify table created: `SHOW TABLES LIKE 'feedback';`

**"No mapping for POST /feedback/submit"**
- ✓ Rebuild backend: `mvn clean package`
- ✓ Restart backend application
- ✓ Check FeedbackController is in correct package

**"Feedback not persisting"**
- ✓ Check database connection in `application.properties`
- ✓ Verify JPA is configured correctly
- ✓ Check user ID being sent exists in database

### Frontend Issues

**"FeedbackForm shows login prompt when logged in"**
- ✓ Check if `user` object is being passed correctly
- ✓ Verify `isLoggedIn` prop is `true`
- ✓ Check browser console for errors

**"Testimonials not showing on landing page"**
- ✓ Open browser console - check for API errors
- ✓ Make sure at least one feedback is APPROVED and PUBLIC
- ✓ Check backend is running on port 8080
- ✓ Verify CORS is configured

**"API calls failing with 403 Forbidden"**
- ✓ Admin endpoints need `X-User-Role: ADMIN` header
- ✓ User endpoints need `X-User-Id` header
- ✓ Check user has correct role in database

---

## 📊 API Testing with Postman

### Test 1: Get Public Testimonials (No Auth)
```
GET http://localhost:8080/feedback/public/testimonials
```
**Expected Response:**
```json
{
  "message": "Public testimonials retrieved successfully",
  "data": [...],
  "count": 3
}
```

### Test 2: Submit Feedback (With Auth)
```
POST http://localhost:8080/feedback/submit
Headers:
  Content-Type: application/json
  X-User-Id: 1

Body:
{
  "title": "Excellent Service",
  "message": "The team was very professional and efficient.",
  "rating": 5
}
```

### Test 3: Get Admin Stats (Admin Only)
```
GET http://localhost:8080/feedback/admin/stats
Headers:
  X-User-Role: ADMIN
```
**Expected Response:**
```json
{
  "message": "Feedback statistics retrieved successfully",
  "data": {
    "total": 10,
    "pending": 2,
    "approved": 7,
    "rejected": 1,
    "averageRating": 4.5
  }
}
```

---

## 🐛 Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Feedback not submitting | Check X-User-Id header, verify user exists |
| No testimonials showing | Ensure feedback is APPROVED and PUBLIC |
| Admin endpoints 403 | Add X-User-Role: ADMIN header |
| Form validation errors | Check message/title length (10+ and 5+) |
| Carousel not working | Check browser console for JS errors |
| Database errors | Run schema script again, check constraints |

---

## ✅ Final Verification Checklist

Before deploying to production:

- [ ] Database table created successfully
- [ ] Backend builds without errors
- [ ] Feedback endpoint returns 200 OK
- [ ] Customer can submit feedback
- [ ] Admin can approve/reject feedback
- [ ] Testimonials appear on landing page
- [ ] Admin dashboard shows correct stats
- [ ] Mobile responsive works
- [ ] No console errors in browser
- [ ] All 8 API endpoints tested

---

## 📱 URLs to Test

| Page | URL | Auth Required | Role |
|------|-----|---------------|------|
| Landing Page | `http://localhost:3000/` | No | Public |
| Feedback Form | `http://localhost:3000/feedback` | Yes | Customer |
| My Feedback | `http://localhost:3000/my-feedback` | Yes | Customer |
| Admin Dashboard | `http://localhost:3000/admin/feedback` | Yes | Admin |
| API: Public Testimonials | `http://localhost:8080/feedback/public/testimonials` | No | Public |
| API: Submit Feedback | `http://localhost:8080/feedback/submit` | Yes | Customer |
| API: Admin Stats | `http://localhost:8080/feedback/admin/stats` | Yes | Admin |

---

## 🎓 Learning Resources

- **Backend**: Spring Boot JPA with custom queries
- **Frontend**: React hooks, Axios, CSS animations
- **Database**: MySQL indexes, foreign keys, soft deletes
- **API**: REST principles, status codes, error handling

---

**Ready to go! Happy testing! 🎉**

For detailed documentation, see: `FEEDBACK_IMPLEMENTATION_GUIDE.md`
