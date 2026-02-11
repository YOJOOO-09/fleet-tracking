# 🧪 Analytics Testing Guide

## Quick Test Checklist ✅

### 1. Access Dashboard
- [ ] Open http://localhost:3000
- [ ] Login as admin (check your users)
- [ ] Click "📊 Advanced Analytics" button in sidebar
- [ ] Dashboard loads without errors

### 2. Visual Tests
- [ ] 6 KPI cards display (Active Drivers, Completed Orders, etc.)
- [ ] Line chart shows "Orders Trend"
- [ ] Bar chart shows "Revenue Trend"
- [ ] Time range selector works (24h, 7d, 30d, 90d)
- [ ] Activity feed updates
- [ ] Auto-refresh indicator shows

### 3. API Endpoint Tests

#### Test 1: Dashboard Data
```bash
curl http://localhost:5001/api/analytics/dashboard?timeRange=24h
```
**Expected:** JSON with metrics, trends, topDrivers

#### Test 2: Driver Performance
```bash
curl http://localhost:5001/api/analytics/driver/1/performance
```
**Expected:** Driver stats, score, history

#### Test 3: ETA Prediction
```bash
curl -X POST http://localhost:5001/api/analytics/predict-eta \
  -H "Content-Type: application/json" \
  -d '{"orderId": 1, "driverId": 1}'
```
**Expected:** ETA with confidence, factors

#### Test 4: Route Optimization
```bash
curl -X POST http://localhost:5001/api/analytics/optimize-route \
  -H "Content-Type: application/json" \
  -d '{
    "driverId": 1,
    "stops": [
      {"lat": 28.6139, "lng": 77.2090},
      {"lat": 28.7041, "lng": 77.1025}
    ]
  }'
```
**Expected:** Optimized route with distance, duration

#### Test 5: Auto-Assign Driver
```bash
curl -X POST http://localhost:5001/api/analytics/auto-assign \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": 1,
    "pickupLat": 28.6139,
    "pickupLng": 77.2090
  }'
```
**Expected:** Best driver recommendation

#### Test 6: Dynamic Pricing
```bash
curl -X POST http://localhost:5001/api/analytics/calculate-price \
  -H "Content-Type: application/json" \
  -d '{
    "pickupLat": 28.6139,
    "pickupLng": 77.2090,
    "deliveryLat": 28.7041,
    "deliveryLng": 77.1025
  }'
```
**Expected:** Price breakdown with base, distance, surge

#### Test 7: Heatmap Data
```bash
curl http://localhost:5001/api/analytics/heatmap
```
**Expected:** Array of delivery hotspots

## 4. Browser Console Tests

Open browser console (F12) and run:

```javascript
// Test 1: Fetch dashboard data
fetch('http://localhost:5001/api/analytics/dashboard?timeRange=7d')
  .then(r => r.json())
  .then(data => console.log('Dashboard:', data));

// Test 2: Test auto-assign
fetch('http://localhost:5001/api/analytics/auto-assign', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    orderId: 1,
    pickupLat: 28.6139,
    pickupLng: 77.2090
  })
})
  .then(r => r.json())
  .then(data => console.log('Auto-assign:', data));

// Test 3: Test dynamic pricing
fetch('http://localhost:5001/api/analytics/calculate-price', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    pickupLat: 28.6139,
    pickupLng: 77.2090,
    deliveryLat: 28.7041,
    deliveryLng: 77.1025
  })
})
  .then(r => r.json())
  .then(data => console.log('Pricing:', data));
```

## 5. Performance Tests

### Check Response Times
```bash
# Should be < 200ms
time curl -s http://localhost:5001/api/analytics/dashboard?timeRange=24h > /dev/null

# Should be < 100ms
time curl -s http://localhost:5001/api/analytics/driver/1/performance > /dev/null
```

### Check Memory Usage
```bash
# Backend memory
ps aux | grep "node.*server" | grep -v grep

# Frontend bundle size
ls -lh client/build/static/js/*.js
```

## 6. Edge Case Tests

### Test Empty Data
```bash
# No orders in database
curl http://localhost:5001/api/analytics/dashboard?timeRange=90d
```
**Should:** Return zeros gracefully, not crash

### Test Invalid Driver
```bash
curl http://localhost:5001/api/analytics/driver/99999/performance
```
**Should:** Return 404 or empty data

### Test Invalid Coordinates
```bash
curl -X POST http://localhost:5001/api/analytics/calculate-price \
  -H "Content-Type: application/json" \
  -d '{"pickupLat": 999, "pickupLng": 999, "deliveryLat": 0, "deliveryLng": 0}'
```
**Should:** Return error or calculate distance as 0

## 7. Integration Tests

### Full User Flow
1. Login as admin
2. Click "Advanced Analytics"
3. Change time range to "7d"
4. Verify charts update
5. Wait 30 seconds, verify auto-refresh
6. Check browser console for errors
7. Check Network tab for failed requests

### Driver Scoring Validation
```bash
# Check driver scores are 0-100
curl http://localhost:5001/api/analytics/dashboard?timeRange=24h | jq '.topDrivers[].score'
```

### ETA Prediction Validation
```bash
# Check ETA is reasonable (5-60 minutes)
curl -X POST http://localhost:5001/api/analytics/predict-eta \
  -H "Content-Type: application/json" \
  -d '{"orderId": 1, "driverId": 1}' | jq '.eta'
```

## 8. Bug Checks

### Common Issues
- [ ] "Cannot read property" errors → Check null/undefined handling
- [ ] CORS errors → Check server CORS config
- [ ] 404 on API calls → Check route registration in index.js
- [ ] Empty charts → Check data format matches Recharts
- [ ] Slow loading → Check database queries have indexes
- [ ] Memory leaks → Check socket disconnect handlers
- [ ] Stale data → Check auto-refresh timer

### Error Scenarios
```bash
# Test with no auth token
curl http://localhost:5001/api/analytics/dashboard

# Test with invalid JSON
curl -X POST http://localhost:5001/api/analytics/predict-eta \
  -H "Content-Type: application/json" \
  -d '{invalid json'

# Test with missing fields
curl -X POST http://localhost:5001/api/analytics/calculate-price \
  -H "Content-Type: application/json" \
  -d '{}'
```

## 9. Logistics Company Interview Demo Checklist

- [ ] App loads instantly (< 2s)
- [ ] No console errors
- [ ] All 6 KPI cards show data
- [ ] Charts render smoothly
- [ ] Can explain each algorithm
- [ ] Can show code for driver scoring
- [ ] Can show code for ETA prediction
- [ ] Can explain tech stack
- [ ] Can discuss scalability
- [ ] Can show mobile responsiveness

## 10. Production Readiness

- [ ] Environment variables configured
- [ ] API keys secured
- [ ] Error boundaries in place
- [ ] Loading states everywhere
- [ ] Empty states handled
- [ ] Database indexes added
- [ ] Redis caching working
- [ ] WebSocket reconnection works
- [ ] HTTPS ready (for production)
- [ ] Docker files ready (optional)

## Quick Fix Commands

### Restart Everything
```bash
cd /Users/priyanshubirla/Desktop/fleet-tracker
./stop-all.sh
sleep 3
./start-all.sh
```

### Check Logs
```bash
# Backend logs
tail -f server/src/*.log

# Check running processes
ps aux | grep node

# Check ports
lsof -i :3000
lsof -i :5001
```

### Reset Database
```bash
cd server
psql -U postgres -d fleet_tracker < database/schema.sql
node src/setup-db.js
node create-test-users.js
node create-test-orders.js
```

## Success Criteria ✨

Your app is Logistics Company-ready when:
1. ✅ All API endpoints return valid JSON
2. ✅ Dashboard loads in < 2 seconds
3. ✅ No errors in browser console
4. ✅ Charts display real data
5. ✅ Auto-refresh works (30s interval)
6. ✅ You can explain every algorithm
7. ✅ Code is clean and documented
8. ✅ Mobile responsive (test on phone)
9. ✅ Can run complete demo in 10 minutes
10. ✅ Confident to present!

---

**🎯 Pro Tip:** Run through the entire demo 3 times before interview. Practice explaining algorithms out loud!
