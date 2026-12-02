const express = require("express");
const router = express.Router();
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect, adminOnly);

const {
    getLeads,
    createLead,
    updateLead,
    deleteLead
} = require("../controllers/leadController");

router.get("/", getLeads);
router.post("/", createLead);
router.put("/:id", updateLead);
router.delete("/:id", deleteLead);

module.exports = router;
