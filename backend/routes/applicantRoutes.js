const express = require("express");
const multer = require("multer");

const {
  getApplicants,
  uploadCSV,
  removeDuplicates,
} = require("../controllers/applicantController");

const router = express.Router();

// Store uploaded CSV in memory
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith(".csv")) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV files are allowed"));
    }
  },
});

// Fetch and search applicants
router.get("/", getApplicants);

// Upload CSV
router.post("/upload", upload.single("file"), uploadCSV);

// Remove duplicate applicants
router.post("/deduplicate", removeDuplicates);

module.exports = router;