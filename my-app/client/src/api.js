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

//localStorage is okay for side projects and prototypes, but not best for production.
/**
    XSS(Cross-Site Scripting) Vulnerability: Anything stored in localStorage is accessible to any JS running on our page.
    
    No Instant Revocation (Stateless JWT trap): User clicks log out, changes password, or account got hacked, deleting
    the token from localStorage only removes it from that browser, someone who copied the token can keep hitting the routes.

    Manual Request Attachment: Every fetch call in api.js has to manually read localStorage and attach the Bearer header

    Bassicaly user sessions are stored within the browser, meaning multiple instances of the application don't all save
    that user session, so if they ever get redirected to a different instance, their user session is lost. 

  Why Redis is more effective.

    Instant Revocation

    Works across Horizontal Scaling (ECS Fargate), Redis is a shared state store that all containers read from and write to.

    In-Memory speed, Redis lives in RAM so session lookups take sub-millisecond time

    Smaller request payloads and hidden metadata
    
    Can also move sliding-window counter out of an in-memoryt Map into Redis so rate limits stay accurate across multiple
    ECS tasks and survive container restarts

    Caching frequent DB queries, to help alleviate load on the DB/RDS

    Distributed Locks
 */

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

  //Wipe expired token and reload, except on auth routes so login errors can render
  if (res.status === 401) {
    setToken(null);
    if (!path.startsWith("/auth/")) {
      window.location.reload();
    }
    const errData = await res.json().catch(() => null);
    throw new Error(errData?.error || "Invalid email or password");
  }

  //Keep token on rate limit; surface Retry-After if the server sends it
  if (res.status === 429) {
    const errData = await res.json().catch(() => null);
    const retryAfter = res.headers.get("Retry-After");
    const suffix = retryAfter ? ` Retry in ${retryAfter}s.` : "";
    throw new Error(errData?.error ? `${errData.error}${suffix}` : `Rate limit exceeded.${suffix}`);
  }

  //Empty response (e.g. DELETE)
  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }

  return data;
}

//Auth Endpoints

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

//Task Endpoints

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