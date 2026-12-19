require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const applicantRoutes = require("./routes/applicantRoutes");

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  })
);

app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "Job Application Tracker API is running",
  });
});

// Applicant routes
app.use("/api/applicants", applicantRoutes);

// Handle upload and other errors
app.use((error, req, res, next) => {
  console.error(error.message);

  res.status(error instanceof require("multer").MulterError ? 400 : 500).json({
    message: error.message || "Internal server error",
  });
});

// Connect database and start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();