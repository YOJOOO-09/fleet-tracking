/**
 * 🧪 CREATE TEST ORDERS - Quick Script to Add Sample Orders
 * 
 * What this does:
 * - Creates several test orders with different statuses
 * - Helps test the order management UI
 * - Run this after starting the backend server
 * 
 * How to run:
 * 1. Make sure backend is running: npm run dev (in server folder)
 * 2. Run this script: node create-test-orders.js
 */

import fetch from 'node-fetch';

const API_URL = 'http://localhost:5001/api';

// Sample orders to create
const testOrders = [
  {
    customer_id: 4,
    pickup_address: 'Indiranagar, Bangalore',
    pickup_lat: 12.9716,
    pickup_lng: 77.5946,
    delivery_address: 'Koramangala, Bangalore',
    delivery_lat: 12.9352,
    delivery_lng: 77.6245,
    weight_kg: 5.5,
    price: 150.00,
  },
  {
    customer_id: 4,
    pickup_address: 'MG Road, Bangalore',
    pickup_lat: 12.9754,
    pickup_lng: 77.6063,
    delivery_address: 'Whitefield, Bangalore',
    delivery_lat: 12.9698,
    delivery_lng: 77.7500,
    weight_kg: 10.2,
    price: 250.00,
  },
  {
    customer_id: 4,
    pickup_address: 'Electronic City, Bangalore',
    pickup_lat: 12.8451,
    pickup_lng: 77.6621,
    delivery_address: 'Hebbal, Bangalore',
    delivery_lat: 13.0358,
    delivery_lng: 77.5970,
    weight_kg: 8.0,
    price: 300.00,
  },
  {
    customer_id: 4,
    pickup_address: 'JP Nagar, Bangalore',
    pickup_lat: 12.9083,
    pickup_lng: 77.5851,
    delivery_address: 'Jayanagar, Bangalore',
    delivery_lat: 12.9250,
    delivery_lng: 77.5938,
    weight_kg: 3.5,
    price: 100.00,
  },
  {
    customer_id: 4,
    pickup_address: 'Marathahalli, Bangalore',
    pickup_lat: 12.9591,
    pickup_lng: 77.6974,
    delivery_address: 'Bellandur, Bangalore',
    delivery_lat: 12.9266,
    delivery_lng: 77.6780,
    weight_kg: 15.0,
    price: 180.00,
  }
];

/**
 * Create orders one by one
 */
async function createTestOrders() {
  console.log('🚀 Starting to create test orders...\n');
  
  for (let i = 0; i < testOrders.length; i++) {
    const order = testOrders[i];
    
    try {
      console.log(`📦 Creating order ${i + 1}/${testOrders.length}...`);
      console.log(`   From: ${order.pickup_address}`);
      console.log(`   To: ${order.delivery_address}`);
      
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(order),
      });
      
      const data = await response.json();
      
      if (data.success) {
        console.log(`   ✅ Created! Order ID: ${data.data.id}\n`);
      } else {
        console.error(`   ❌ Failed: ${data.error}\n`);
      }
      
      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 200));
      
    } catch (error) {
      console.error(`   ❌ Error: ${error.message}\n`);
    }
  }
  
  console.log('🎉 All done! Check your dashboard at http://localhost:3000');
}

// Run the script
createTestOrders();

/**
 * 💡 WHAT HAPPENS:
 * 
 * 1. Script connects to backend API (http://localhost:5001)
 * 2. Creates 5 test orders with different pickup/delivery locations
 * 3. All orders start with status "pending"
 * 4. You can then:
 *    - Assign drivers to these orders
 *    - Update their status
 *    - View routes on map
 *    - Test the entire order management workflow!
 * 
 * NOTE: Make sure you have customer_id: 4 in your users table
 * (This was created by the sample data in schema.sql)
 */
