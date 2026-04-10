// --------------------------- CONFIG ---------------------------
const API_URL = "http://localhost:5001";

// --------------------------- AUTH HELPERS ---------------------------
function getToken() {
  return localStorage.getItem("token");
}

function setAuth(token, role) {
  localStorage.setItem("token", token);
  localStorage.setItem("role", role);
}

function getRole() {
  return localStorage.getItem("role");
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  alert("Logged out successfully");
  window.location.href = "indexlogin.html";
}

// --------------------------- GENERIC REQUEST WRAPPER ---------------------------
async function apiRequest(endpoint, method = "GET", data = null, auth = false) {
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
  const headers = {};

  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (auth && getToken()) {
    headers["Authorization"] = `Bearer ${getToken()}`;
  }

  const options = { method, headers };

  if (data) {
    options.body = isFormData ? data : JSON.stringify(data);
  }

  const res = await fetch(`${API_URL}${endpoint}`, options);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || json.message || "API Error");
  return json;
}

// --------------------------- AUTH ---------------------------

// Register User
async function registerUser(fullname, email, password, role) {
  return apiRequest("/api/auth/register", "POST", { name: fullname, email, password, role });
}

// Login User
async function loginUser(email, password) {
  const res = await apiRequest("/api/auth/login", "POST", { email, password });
  setAuth(res.token, res.user?.role || res.role);
  return res;
}

// --------------------------- IDEAS (CREATOR) ---------------------------

// Add new idea
async function addIdea(title, description, tags = "", reward = 0, file = null) {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("description", description);
  formData.append("tags", tags);
  formData.append("reward", reward);

  if (file) {
    formData.append("file", file);
  }

  return apiRequest("/api/ideas/upload", "POST", formData, true);
}

// Get logged-in creator ideas
async function getAllIdeas() {
  return apiRequest("/api/ideas/my", "GET", null, true);
}

// Update idea
async function updateIdea(id, data) {
  return apiRequest(`/api/ideas/${id}`, "PUT", data, true);
}

// Delete idea
async function deleteIdea(id) {
  return apiRequest(`/api/ideas/${id}`, "DELETE", null, true);
}

async function getIdeaById(id) {
  return apiRequest(`/api/ideas/by-id/${id}`, "GET", null, true);
}

async function getIdeasByCreator(creatorId) {
  return apiRequest(`/api/ideas/by-creator/${creatorId}`, "GET", null, true);
}

// --------------------------- REQUIREMENTS (COMPANY) ---------------------------

// Add new requirement
async function addRequirement(title, details, industry = "", budget = "", deadline = "") {
  return apiRequest(
    "/api/requirements",
    "POST",
    { title, description: details, industry, budget, deadline },
    true
  );
}

// Get all requirements
async function getAllRequirements(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== "")
  ).toString();

  return apiRequest(`/api/requirements${query ? `?${query}` : ""}`, "GET");
}

// Update requirement
async function updateRequirement(id, data) {
  return apiRequest(`/api/requirements/${id}`, "PUT", data, true);
}

// Delete requirement
async function deleteRequirement(id) {
  return apiRequest(`/api/requirements/${id}`, "DELETE", null, true);
}

async function getMyRequirements() {
  return apiRequest("/api/requirements/my", "GET", null, true);
}
