const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

// ==================================
// ADMIN AUTHENTICATION
// ==================================

export const loginAdmin = async (email, password) => {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Login failed");
  }

  return data;
};

// ==================================
// PROJECT APIs
// ==================================

// Get all projects.
export const getProjects = async () => {
  const response = await fetch(`${API_URL}/projects`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Could not load projects");
  }

  return data;
};

// Create project.
export const createProject = async (project) => {
  const token = localStorage.getItem("adminToken");

  const response = await fetch(`${API_URL}/projects`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(project),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Could not create project");
  }

  return data;
};

// Update project.
export const updateProject = async (id, project) => {
  const token = localStorage.getItem("adminToken");

  const response = await fetch(`${API_URL}/projects/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(project),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to update project.");
  }

  return data;
};

// Delete project.
export const deleteProject = async (id) => {
  const token = localStorage.getItem("adminToken");

  const response = await fetch(`${API_URL}/projects/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Could not delete project");
  }

  return data;
};

// ==================================
// CUSTOMER ENQUIRY APIs
// ==================================

// Get all enquiries.
export const getInquiries = async () => {
  const token = localStorage.getItem("adminToken");

  const response = await fetch(`${API_URL}/inquiries`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load enquiries.");
  }

  return data;
};

// Update enquiry status.
export const updateInquiryStatus = async (id, status) => {
  const token = localStorage.getItem("adminToken");

  const response = await fetch(`${API_URL}/inquiries/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to update enquiry.");
  }

  return data;
};

// ==================================
// SITE VISIT SCHEDULING APIs
// ==================================

// Submit a site visit request (public).
export const createSiteVisitRequest = async (request) => {
  const response = await fetch(`${API_URL}/site-visits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to submit the site visit request."
    );
  }

  return data;
};

// Get all site visit requests (admin).
export const getSiteVisits = async () => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Please log in as admin first.");
  }

  const response = await fetch(`${API_URL}/site-visits`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Unable to load site visits.");
  }

  return data;
};

// Update a site visit (admin).
export const updateSiteVisit = async (id, updates) => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Please log in as admin first.");
  }

  const response = await fetch(`${API_URL}/site-visits/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Unable to update the site visit.");
  }

  return data;
};
// ==================================
// CLOUDINARY IMAGE APIs
// ==================================

// Upload multiple property images to Cloudinary.
export const uploadProjectImages = async (files) => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Please log in as admin first.");
  }

  const formData = new FormData();
  Array.from(files).forEach((file) => {
    formData.append("images", file);
  });

  const response = await fetch(`${API_URL}/uploads`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Image upload failed.");
  }

  return data.images;
};

// Get all images from Cloudinary.
export const getUploadedImages = async () => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Please log in as admin.");
  }

  const response = await fetch(`${API_URL}/uploads`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load images.");
  }

  return data.images || [];
};

// Delete an unused Cloudinary image.
export const deleteUploadedImage = async (publicId) => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Please log in as admin.");
  }

  const response = await fetch(`${API_URL}/uploads/delete`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ publicId }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to delete image.");
  }

  return data;
};

// ==================================
// CLOUDINARY PROPERTY DOCUMENT API
// ==================================

// Upload one PDF brochure or floor plan to Cloudinary.
// The backend returns the public Secure URL; the Document Manager
// then stores that URL on the selected project in MongoDB.
export const uploadPropertyDocument = async (file) => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Please log in as admin first.");
  }

  if (!(file instanceof File)) {
    throw new Error("Choose a PDF document before uploading.");
  }

  if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Only PDF documents are allowed.");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("PDF must be 10 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("document", file);

  const response = await fetch(`${API_URL}/uploads/documents`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an unreadable upload response.");
  }

  if (!response.ok) {
    throw new Error(data.message || "PDF upload failed.");
  }

  const document = data.document || data;
  if (!document.url && !document.secureUrl) {
    throw new Error("Cloudinary upload succeeded but no document URL was returned.");
  }

  return {
    ...document,
    url: document.url || document.secureUrl,
  };
};

// ==================================
// COMPANY SETTINGS APIs
// ==================================

// Get company settings (public).
export const getSettings = async () => {
  const response = await fetch(`${API_URL}/settings`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to load settings.");
  }

  return data.settings;
};

// Update company settings (admin only).
export const updateSettings = async (settings) => {
  const token = localStorage.getItem("adminToken");

  if (!token) {
    throw new Error("Please log in as admin.");
  }

  const response = await fetch(`${API_URL}/settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to update settings.");
  }

  return data.settings;
};

