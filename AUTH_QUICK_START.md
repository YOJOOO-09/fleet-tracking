# 🔐 AUTHENTICATION QUICK START GUIDE

## 🎯 Test the Authentication System

### 1️⃣ Open Login Page
```
http://localhost:3000/login
```

### 2️⃣ Test Login Credentials

#### Admin Account (Full Access)
```
Email: admin@fleet.com
Password: admin123
```
**Can access:** Admin Dashboard, Analytics, All features

#### Driver Account
```
Email: driver@fleet.com
Password: driver123
```
**Can access:** Driver-specific features (to be built)

#### Customer Account
```
Email: customer@fleet.com
Password: customer123
```
**Can access:** Order tracking, Customer features

---

## 🧪 Testing Checklist

### ✅ Login Flow
- [ ] Go to http://localhost:3000/login
- [ ] Enter admin@fleet.com / admin123
- [ ] Click "Sign In"
- [ ] Should redirect to Admin Dashboard
- [ ] Header should show "Admin User" with role badge

### ✅ Protected Routes
- [ ] Logout (click logout button in header)
- [ ] Try accessing http://localhost:3000/admin
- [ ] Should redirect to /login
- [ ] Login again → Should redirect back to /admin

### ✅ Registration
- [ ] Go to http://localhost:3000/register
- [ ] Fill in: Name, Email, Password, Phone, Role
- [ ] Click "Register"
- [ ] Should auto-login and redirect

### ✅ Logout
- [ ] Click logout button in header
- [ ] Should redirect to login page
- [ ] Try accessing /admin → Should redirect to /login

---

## 📋 API Testing

### Test Login API
```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@fleet.com","password":"admin123"}'
```

### Test Register API
```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "test123",
    "phone": "+1234567890",
    "role": "customer"
  }'
```

### Test Get Profile (need token from login)
```bash
TOKEN="your-jwt-token-here"
curl http://localhost:5001/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🎨 Pages Available

| Page | URL | Access |
|------|-----|--------|
| Login | http://localhost:3000/login | Public |
| Register | http://localhost:3000/register | Public |
| Admin Dashboard | http://localhost:3000/admin | Admin Only |
| Analytics | http://localhost:3000/analytics | Admin Only |
| Track Order | http://localhost:3000/track/:orderId | Public |

---

## 🔧 Quick Troubleshooting

### Issue: Can't login
**Solution:**
1. Check backend is running: `curl http://localhost:5001/health`
2. Check test users exist in database
3. Clear browser localStorage: `localStorage.clear()`
4. Try again

### Issue: Protected routes not working
**Solution:**
1. Open browser console (F12)
2. Check for errors in Console tab
3. Check Network tab for API calls
4. Verify token in localStorage: `localStorage.getItem('token')`

### Issue: Token expired
**Solution:**
1. Logout and login again (tokens expire in 7 days)
2. Or clear localStorage: `localStorage.clear()`

---

## 🚀 Next Session Preview

### Session 8: Notifications System 🔔

Features to build:
- Real-time notifications via WebSocket
- Bell icon with badge count
- Notification dropdown
- Mark as read/unread
- Notification types:
  - Order assigned to driver
  - Order status changed
  - New order received
  - Delivery completed
  - Driver arrived at location

**Ready to build?** Just ask! 🎯
