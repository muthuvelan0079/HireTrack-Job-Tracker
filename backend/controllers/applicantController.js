const Applicant = require("../models/Applicant");
const csv = require("csv-parser");
const { Readable } = require("stream");

// GET: Fetch all applicants and search
const getApplicants = async (req, res) => {
  try {
    const search = req.query.search || "";

    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { role_applied: { $regex: search, $options: "i" } },
          ],
        }
      : {};

    const applicants = await Applicant.find(filter).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      applicants,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch applicants",
    });
  }
};

// POST: Upload CSV
const uploadCSV = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a CSV file",
      });
    }

    const applicants = [];

    await new Promise((resolve, reject) => {
      Readable.from(req.file.buffer)
        .pipe(
          csv({
            mapHeaders: ({ header }) =>
              header.replace(/^\uFEFF/, "").trim().toLowerCase(),
          })
        )
        .on("data", (row) => applicants.push(row))
        .on("end", resolve)
        .on("error", reject);
    });

    const requiredColumns = [
      "name",
      "email",
      "role_applied",
      "city",
    ];

    if (
      applicants.length > 0 &&
      !requiredColumns.every((column) =>
        Object.hasOwn(applicants[0], column)
      )
    ) {
      return res.status(400).json({
        message: "CSV must contain name, email, role_applied and city columns",
      });
    }

    let duplicatesRemoved = 0;
    let invalidRows = 0;
    const seenEmails = new Set();
    const validApplicants = [];

    for (const row of applicants) {
      const name = (row.name || "").trim();
      const email = (row.email || "").trim().toLowerCase();
      const role = (row.role_applied || "").trim();
      const city = (row.city || "").trim();

      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name || !emailValid || !role || !city) {
        invalidRows++;
        continue;
      }

      if (seenEmails.has(email)) {
        duplicatesRemoved++;
        continue;
      }

      seenEmails.add(email);

      validApplicants.push({
        name,
        email,
        role_applied: role,
        city,
      });
    }

    // Check emails already present in MongoDB
    const emails = validApplicants.map((item) => item.email);

    const existingApplicants = await Applicant.find(
      { email: { $in: emails } },
      { email: 1 }
    );

    const existingEmails = new Set(
      existingApplicants.map((item) => item.email)
    );

    const newApplicants = validApplicants.filter((item) => {
      if (existingEmails.has(item.email)) {
        duplicatesRemoved++;
        return false;
      }

      return true;
    });

    if (newApplicants.length > 0) {
      try {
        await Applicant.insertMany(newApplicants, {
          ordered: false,
        });
      } catch (error) {
        if (error.code !== 11000 && !error.writeErrors) {
          throw error;
        }

        // Count records rejected by the unique index
        duplicatesRemoved += error.writeErrors?.length || 0;
      }
    }

    res.status(201).json({
      success: true,
      message: "CSV processed successfully",
      totalRecords: applicants.length,
      insertedRecords: newApplicants.length,
      duplicatesRemoved,
      invalidRows,
    });
  } catch (error) {
    console.error("CSV Upload Error:", error);

    res.status(500).json({
      message: "CSV processing failed",
    });
  }
};

// POST: Remove existing duplicate records
const removeDuplicates = async (req, res) => {
  try {
    const applicants = await Applicant.find()
      .sort({ createdAt: 1, _id: 1 })
      .select("_id email");

    const seenEmails = new Set();
    const duplicateIds = [];

    for (const applicant of applicants) {
      if (seenEmails.has(applicant.email)) {
        duplicateIds.push(applicant._id);
      } else {
        seenEmails.add(applicant.email);
      }
    }

    let duplicatesRemoved = 0;

    if (duplicateIds.length > 0) {
      const result = await Applicant.deleteMany({
        _id: { $in: duplicateIds },
      });

      duplicatesRemoved = result.deletedCount;
    }

    res.status(200).json({
      success: true,
      message: "Duplicate removal completed",
      duplicatesRemoved,
    });
  } catch (error) {
    console.error("Duplicate Removal Error:", error);

    res.status(500).json({
      message: "Failed to remove duplicates",
    });
  }
};

module.exports = {
  getApplicants,
  uploadCSV,
  removeDuplicates,
};