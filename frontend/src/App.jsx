import { useEffect, useState } from "react";
import {
  getApplicants,
  uploadCSV,
  removeDuplicates,
} from "./services/api";
import "./App.css";

function App() {
  const [applicants, setApplicants] = useState([]);
  const [search, setSearch] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [duplicatesRemoved, setDuplicatesRemoved] = useState(0);

  // Fetch applicants
  const fetchApplicants = async (value = search) => {
    try {
      setLoading(true);

      const response = await getApplicants(value);

      setApplicants(response.data.applicants || []);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to connect to server."
      );
    } finally {
      setLoading(false);
    }
  };

  // Load applicants when page opens
  useEffect(() => {
    fetchApplicants("");
  }, []);

  // Search applicants
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchApplicants(search);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Upload CSV
  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select a CSV file.");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setMessage("Only CSV files are allowed.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await uploadCSV(file);

      setDuplicatesRemoved(
        response.data.duplicatesRemoved || 0
      );

      setMessage(
        response.data.message || "CSV uploaded successfully."
      );

      setFile(null);

      await fetchApplicants(search);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "CSV upload failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Remove duplicate applicants
  const handleRemoveDuplicates = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await removeDuplicates();

      setDuplicatesRemoved(
        response.data.duplicatesRemoved || 0
      );

      setMessage(
        response.data.message || "Duplicate records processed."
      );

      await fetchApplicants(search);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to remove duplicates."
      );
    } finally {
      setLoading(false);
    }
  };

  const totalApplicants = applicants.length;

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>HireTrack</h2>

        <p className="sidebar-label">WORKSPACE</p>

        <div className="nav-item active">
          <span>▦</span> Applicants
        </div>

        <div className="nav-item">
          <span>⇧</span> CSV Import
        </div>

        <div className="sidebar-bottom">
          HR Management System
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <h2>Applicant Management</h2>
            <p>Manage and organize your job applicants</p>
          </div>

          <div className="profile">
            <div className="avatar">HR</div>
            <span>HR Admin</span>
          </div>
        </header>

        <section className="dashboard">

          {/* Statistics */}
          <div className="stats-grid">

            <div className="stat-card">
              <p>Total Applicants</p>
              <h2>{totalApplicants}</h2>
              <span>Current search results</span>
            </div>

            <div className="stat-card">
              <p>Duplicate Records Removed</p>
              <h2>{duplicatesRemoved}</h2>
              <span>Last operation</span>
            </div>

            <div className="stat-card">
              <p>Unique Applicants</p>
              <h2>{totalApplicants}</h2>
              <span>Records displayed</span>
            </div>

          </div>

          {/* CSV Upload */}
          <div className="upload-card">

            <div>
              <h3>Import Applicants</h3>
              <p>Upload your applicant CSV file</p>
            </div>

            <div className="upload-controls">

              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) =>
                  setFile(e.target.files[0] || null)
                }
              />

              <button
                className="primary-btn"
                onClick={handleUpload}
                disabled={loading}
              >
                {loading ? "Processing..." : "Upload CSV"}
              </button>

            </div>

            {file && (
              <p className="file-name">
                Selected: {file.name}
              </p>
            )}

          </div>

          {/* Applicants Table */}
          <div className="table-card">

            <div className="table-header">
              <div>
                <h3>All Applicants</h3>
                <p>View and search applicant records</p>
              </div>

              <button
                className="secondary-btn"
                onClick={handleRemoveDuplicates}
                disabled={loading}
              >
                Remove Duplicates
              </button>
            </div>

            {/* Search */}
            <div className="search-box">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search by name or role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Messages */}
            {message && (
              <div className="message">
                {message}
              </div>
            )}

            {/* Table */}
            <div className="table-wrapper">

              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Applicant Name</th>
                    <th>Email</th>
                    <th>Role Applied</th>
                    <th>City</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && applicants.length === 0 ? (
                    <tr>
                      <td colSpan="5">Loading applicants...</td>
                    </tr>
                  ) : applicants.length > 0 ? (
                    applicants.map((applicant, index) => (
                      <tr key={applicant.id || applicant.email}>
                        <td>{index + 1}</td>

                        <td className="applicant-name">
                          {applicant.name}
                        </td>

                        <td>{applicant.email}</td>

                        <td>
                          <span className="role-badge">
                            {applicant.role_applied}
                          </span>
                        </td>

                        <td>{applicant.city}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="empty">
                        No applicants found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

            </div>

            <div className="table-footer">
              Showing {applicants.length} applicant(s)
            </div>

          </div>

        </section>

      </main>
    </div>
  );
}

export default App;