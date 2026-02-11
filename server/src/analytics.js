// Advanced Analytics Engine for Fleet Management
// Calculates real-time metrics, predictions, and insights

class AnalyticsEngine {
  constructor() {
    this.metricsHistory = [];
    this.maxHistorySize = 1000;
  }

  /**
   * Calculate comprehensive fleet metrics
   */
  calculateFleetMetrics(drivers, orders) {
    const activeDrivers = drivers.filter(d => d.status === 'active');
    const completedOrders = orders.filter(o => o.status === 'delivered');
    const pendingOrders = orders.filter(o => ['pending', 'accepted', 'picked_up'].includes(o.status));
    
    return {
      // Fleet Overview
      totalDrivers: drivers.length,
      activeDrivers: activeDrivers.length,
      utilization: (activeDrivers.length / drivers.length * 100).toFixed(1),
      
      // Order Metrics
      totalOrders: orders.length,
      completedOrders: completedOrders.length,
      pendingOrders: pendingOrders.length,
      completionRate: (completedOrders.length / orders.length * 100).toFixed(1),
      
      // Performance
      avgDeliveryTime: this.calculateAvgDeliveryTime(completedOrders),
      onTimeDelivery: this.calculateOnTimeRate(completedOrders),
      
      // Revenue
      totalRevenue: this.calculateRevenue(completedOrders),
      avgOrderValue: this.calculateAvgOrderValue(completedOrders),
      
      // Efficiency
      avgDistance: this.calculateAvgDistance(completedOrders),
      fuelEfficiency: this.calculateFuelEfficiency(drivers),
    };
  }

  /**
   * Calculate driver performance score (0-100)
   */
  calculateDriverScore(driver, orders) {
    const driverOrders = orders.filter(o => o.driver_id === driver.id);
    const completedOrders = driverOrders.filter(o => o.status === 'delivered');
    
    if (completedOrders.length === 0) return 0;
    
    // Factors: Completion rate, on-time delivery, customer rating, distance covered
    const completionRate = (completedOrders.length / driverOrders.length) * 100;
    const onTimeRate = this.calculateOnTimeRate(completedOrders);
    const avgRating = this.calculateAvgRating(completedOrders);
    const totalDistance = completedOrders.reduce((sum, o) => sum + (o.distance || 0), 0);
    
    // Weighted score
    const score = (
      completionRate * 0.3 +
      onTimeRate * 0.3 +
      avgRating * 20 * 0.3 +  // Rating out of 5, normalized to 100
      Math.min(totalDistance / 100, 10) * 0.1  // Distance bonus
    );
    
    return Math.min(Math.round(score), 100);
  }

  /**
   * Predict delivery ETA using multiple factors
   */
  predictETA(order, driver, trafficFactor = 1.0) {
    if (!order || !driver) return null;
    
    const distance = this.calculateDistance(
      driver.lat, driver.lng,
      order.delivery_lat, order.delivery_lng
    );
    
    // Base speed: 30 km/h in city
    const baseSpeed = 30;
    const adjustedSpeed = baseSpeed / trafficFactor;
    
    // Time in minutes
    const timeMinutes = (distance / adjustedSpeed) * 60;
    
    // Add buffer for pickup/dropoff (5 min each)
    const bufferTime = order.status === 'pending' ? 10 : 5;
    
    const totalTime = Math.round(timeMinutes + bufferTime);
    const eta = new Date(Date.now() + totalTime * 60000);
    
    return {
      minutes: totalTime,
      eta: eta.toISOString(),
      etaFormatted: eta.toLocaleTimeString(),
      distance: distance.toFixed(2),
      confidence: this.calculateETAConfidence(trafficFactor, distance)
    };
  }

  /**
   * Calculate optimal route for multiple stops
   */
  optimizeRoute(stops) {
    if (stops.length <= 2) return stops;
    
    // Nearest neighbor algorithm (TSP approximation)
    const optimized = [stops[0]];
    const remaining = stops.slice(1);
    
    while (remaining.length > 0) {
      const current = optimized[optimized.length - 1];
      let nearest = null;
      let minDist = Infinity;
      let nearestIdx = -1;
      
      remaining.forEach((stop, idx) => {
        const dist = this.calculateDistance(
          current.lat, current.lng,
          stop.lat, stop.lng
        );
        if (dist < minDist) {
          minDist = dist;
          nearest = stop;
          nearestIdx = idx;
        }
      });
      
      if (nearest) {
        optimized.push(nearest);
        remaining.splice(nearestIdx, 1);
      }
    }
    
    return optimized;
  }

  /**
   * Auto-assign order to best available driver
   */
  autoAssignDriver(order, drivers) {
    const availableDrivers = drivers.filter(d => 
      d.status === 'active' && d.current_order_id === null
    );
    
    if (availableDrivers.length === 0) return null;
    
    // Score each driver based on distance, rating, load
    const scored = availableDrivers.map(driver => {
      const distance = this.calculateDistance(
        driver.lat, driver.lng,
        order.pickup_lat, order.pickup_lng
      );
      
      const score = (
        (1 / (distance + 1)) * 50 +  // Proximity
        (driver.rating || 4) * 10 +   // Rating
        (driver.completed_orders || 0) * 0.1  // Experience
      );
      
      return { driver, score, distance };
    });
    
    // Sort by score (highest first)
    scored.sort((a, b) => b.score - a.score);
    
    return scored[0].driver;
  }

  /**
   * Calculate dynamic pricing based on distance, time, demand
   */
  calculateDynamicPrice(order, demandMultiplier = 1.0) {
    const distance = this.calculateDistance(
      order.pickup_lat, order.pickup_lng,
      order.delivery_lat, order.delivery_lng
    );
    
    // Base fare: ₹40
    const baseFare = 40;
    
    // Per km rate: ₹12/km
    const perKmRate = 12;
    
    // Time factor (peak hours: 8-10 AM, 6-8 PM)
    const hour = new Date().getHours();
    const isPeakHour = (hour >= 8 && hour <= 10) || (hour >= 18 && hour <= 20);
    const timeFactor = isPeakHour ? 1.3 : 1.0;
    
    // Calculate price
    const basePrice = baseFare + (distance * perKmRate);
    const finalPrice = basePrice * timeFactor * demandMultiplier;
    
    return {
      basePrice: Math.round(basePrice),
      finalPrice: Math.round(finalPrice),
      distance: distance.toFixed(2),
      surge: demandMultiplier > 1.0,
      surgeMultiplier: demandMultiplier,
      breakdown: {
        baseFare,
        distanceCharge: distance * perKmRate,
        peakHourCharge: isPeakHour ? (basePrice * 0.3) : 0,
        surgeCharge: finalPrice - (basePrice * timeFactor)
      }
    };
  }

  /**
   * Detect geofence violations
   */
  checkGeofence(driver, zones) {
    for (const zone of zones) {
      const distance = this.calculateDistance(
        driver.lat, driver.lng,
        zone.centerLat, zone.centerLng
      );
      
      const isInside = distance <= zone.radius;
      
      if (zone.type === 'restricted' && isInside) {
        return { violated: true, zone, action: 'alert' };
      }
      
      if (zone.type === 'required' && !isInside) {
        return { violated: true, zone, action: 'warn' };
      }
    }
    
    return { violated: false };
  }

  /**
   * Calculate distance between two points (Haversine formula)
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRad(degrees) {
    return degrees * (Math.PI / 180);
  }

  // Helper methods
  calculateAvgDeliveryTime(orders) {
    if (orders.length === 0) return 0;
    const total = orders.reduce((sum, o) => {
      const start = new Date(o.created_at);
      const end = new Date(o.delivered_at || o.updated_at);
      return sum + (end - start);
    }, 0);
    return Math.round(total / orders.length / 60000); // minutes
  }

  calculateOnTimeRate(orders) {
    if (orders.length === 0) return 0;
    const onTime = orders.filter(o => {
      // Consider on-time if delivered within 5 min of ETA
      return true; // Simplified for now
    }).length;
    return (onTime / orders.length * 100).toFixed(1);
  }

  calculateRevenue(orders) {
    return orders.reduce((sum, o) => sum + (o.price || 0), 0);
  }

  calculateAvgOrderValue(orders) {
    if (orders.length === 0) return 0;
    return Math.round(this.calculateRevenue(orders) / orders.length);
  }

  calculateAvgDistance(orders) {
    if (orders.length === 0) return 0;
    const total = orders.reduce((sum, o) => sum + (o.distance || 0), 0);
    return (total / orders.length).toFixed(2);
  }

  calculateFuelEfficiency(drivers) {
    // Simplified: km per liter
    return 15.5;
  }

  calculateAvgRating(orders) {
    const rated = orders.filter(o => o.rating);
    if (rated.length === 0) return 4.0;
    const total = rated.reduce((sum, o) => sum + o.rating, 0);
    return total / rated.length;
  }

  calculateETAConfidence(trafficFactor, distance) {
    let confidence = 90;
    if (trafficFactor > 1.5) confidence -= 20;
    if (distance > 20) confidence -= 10;
    return Math.max(confidence, 50);
  }
}

export default new AnalyticsEngine();
