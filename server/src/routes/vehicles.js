import express from "express";
import pool from "../db.js";
import { authenticateToken, authorizeRole } from "../middleware/auth.js";

const router = express.Router();

// GET all vehicles
router.get("/", authenticateToken, authorizeRole("admin", "driver"), async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = `
      SELECT v.*, u.name as driver_name
      FROM vehicles v
      LEFT JOIN users u ON v.driver_id = u.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (status) {
      params.push(status);
      query += ` AND v.status = $${params.length}`;
    }
    
    query += ` ORDER BY v.vehicle_number`;
    
    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error("Error fetching vehicles:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET single vehicle
router.get("/:id", authenticateToken, authorizeRole("admin", "driver"), async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT v.*, u.name as driver_name, u.phone as driver_phone
       FROM vehicles v
       LEFT JOIN users u ON v.driver_id = u.id
       WHERE v.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Vehicle not found" });
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Error fetching vehicle:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST create new vehicle
router.post("/", authenticateToken, authorizeRole("admin"), async (req, res) => {
  try {
    const { vehicle_number, vehicle_type, capacity_kg, driver_id } = req.body;
    
    if (!vehicle_number || !vehicle_type) {
      return res.status(400).json({ 
        success: false, 
        error: "vehicle_number and vehicle_type are required" 
      });
    }
    
    const result = await pool.query(
      `INSERT INTO vehicles (vehicle_number, vehicle_type, capacity_kg, driver_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [vehicle_number, vehicle_type, capacity_kg, driver_id]
    );
    
    res.status(201).json({ 
      success: true, 
      data: result.rows[0],
      message: "Vehicle created successfully" 
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ 
        success: false, 
        error: "Vehicle number already exists" 
      });
    }
    console.error("Error creating vehicle:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH update vehicle
router.patch("/:id", authenticateToken, authorizeRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, driver_id, capacity_kg } = req.body;
    
    const updates = [];
    const params = [];
    
    if (status) {
      params.push(status);
      updates.push(`status = $${params.length}`);
    }
    
    if (driver_id !== undefined) {
      params.push(driver_id);
      updates.push(`driver_id = $${params.length}`);
    }
    
    if (capacity_kg) {
      params.push(capacity_kg);
      updates.push(`capacity_kg = $${params.length}`);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: "No fields to update" 
      });
    }
    
    params.push(id);
    const query = `UPDATE vehicles SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`;
    
    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: "Vehicle not found" });
    }
    
    res.json({ 
      success: true, 
      data: result.rows[0],
      message: "Vehicle updated successfully" 
    });
  } catch (error) {
    console.error("Error updating vehicle:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE vehicle
router.delete("/:id", authenticateToken, authorizeRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `DELETE FROM vehicles WHERE id = $1 AND status != 'busy' RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: "Vehicle not found or currently in use" 
      });
    }
    
    res.json({ 
      success: true, 
      message: "Vehicle deleted successfully" 
    });
  } catch (error) {
    console.error("Error deleting vehicle:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
