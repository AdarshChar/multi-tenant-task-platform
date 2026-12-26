const API_BASE = import.meta.env.VITE_API_BASE ?? "/api";

let authToken = localStorage.getItem("token") || null;

export function getToken() {
  return authToken;
}

export function setToken(token) {
  authToken = token;
  if (token) {
    localStorage.setItem("token", token);
  } else {
    localStorage.removeItem("token");
  }
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  // Wipe expired token and reload, except on auth routes so login errors can render
  if (res.status === 401) {
    setToken(null);
    if (!path.startsWith("/auth/")) {
      window.location.reload();
    }
    const errData = await res.json().catch(() => null);
    throw new Error(errData?.error || "Invalid email or password");
  }

  // Keep token on rate limit; surface Retry-After if the server sends it
  if (res.status === 429) {
    const errData = await res.json().catch(() => null);
    const retryAfter = res.headers.get("Retry-After");
    const suffix = retryAfter ? ` Retry in ${retryAfter}s.` : "";
    throw new Error(errData?.error ? `${errData.error}${suffix}` : `Rate limit exceeded.${suffix}`);
  }

  // Empty response (e.g. DELETE)
  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }

  return data;
}

// --- Auth Endpoints ---

export async function login(email, password) {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  return data;
}

export async function register(email, password) {
  const data = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  return data;
}

export function logout() {
  setToken(null);
}

// --- Task Endpoints ---

export async function listTasks() {
  return request("/tasks");
}

export async function createTask(title, description, dueDate) {
  const formattedDueDate =
    typeof dueDate === "string" && dueDate.trim() !== "" ? dueDate.trim() : null;

  return request("/tasks", {
    method: "POST",
    body: JSON.stringify({
      title,
      description,
      dueDate: formattedDueDate,
    }),
  });
}

export async function updateTask(id, updates) {
  return request(`/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export async function setCompleted(id, completed) {
  return updateTask(id, { completed });
}

export async function deleteTask(id) {
  return request(`/tasks/${id}`, {
    method: "DELETE",
  });
}

export const setTaskCompleted = setCompleted;