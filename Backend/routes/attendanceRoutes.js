const express = require("express");

const {
    createAttendance,
    getAttendance,
    updateAttendance,
    deleteAttendance
} = require("../controllers/attendanceController");

const {
    protect,
    adminOnly
} = require("../middleware/authMiddleware");

const router = express.Router();


// Employee + Admin
router.post(
    "/",
    protect,
    createAttendance
);


// Employee → own
// Admin → all
router.get(
    "/",
    protect,
    getAttendance
);


router.put("/:id", protect, adminOnly, updateAttendance);

// Admin only
router.delete(
    "/:id",
    protect,
    adminOnly,
    deleteAttendance
);


module.exports = router;