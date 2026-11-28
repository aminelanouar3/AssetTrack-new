const express = require("express");
const router = express.Router();

const {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee
} = require("../controllers/employeeController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Authentication for all routes
router.use(protect);

// Admin and technician: read-only access
router.get("/", authorize("admin", "technician"), getEmployees);
router.get("/search", authorize("admin", "technician"), getEmployees);
router.get("/:id", authorize("admin", "technician"), getEmployeeById);

// Admin only: write operations
router.post("/", authorize("admin"), createEmployee);
router.put("/:id", authorize("admin"), updateEmployee);
router.delete("/:id", authorize("admin"), deleteEmployee);

module.exports = router;