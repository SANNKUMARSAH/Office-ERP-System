const express = require("express");
const router = express.Router();
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.use(protect, adminOnly);

const {
    getFollowUps,
    createFollowUp,
    updateFollowUp,
    deleteFollowUp
} = require("../controllers/followUpController");

router.get("/", getFollowUps);
router.post("/", createFollowUp);
router.put("/:id", updateFollowUp);
router.delete("/:id", deleteFollowUp);

module.exports = router;
