import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
});

export const getApplicants = (search = "") => {
  return API.get(`/api/applicants?search=${encodeURIComponent(search)}`);
};

export const uploadCSV = (file) => {
  const formData = new FormData();
  formData.append("file", file);

  return API.post("/api/applicants/upload", formData);
};

export const removeDuplicates = () => {
  return API.post("/api/applicants/deduplicate");
};