export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Project {
  id: string;
  owner_id: string;
  name: string;
  research_topic: string | null;
  description: string | null;
  paper_count: number;
  created_at: string;
}

export interface Paper {
  id: string;
  project_id: string;
  project_name: string | null;
  owner_id: string;
  filename: string;
  file_size: number;
  content_type: string;
  status: string;
  created_at: string;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      const first = data.detail[0];
      if (typeof first?.msg === "string") {
        return first.msg;
      }
    }
  } catch {
    // Ignore non-JSON error body
  }
  return `Request failed with status ${response.status}`;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  if (!isFormData && !headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  return response.json() as Promise<T>;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutUser(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/api/auth/logout", {
    method: "POST",
  });
}

export async function fetchCurrentUser(token?: string | null): Promise<User> {
  return apiRequest<User>("/api/auth/me", { method: "GET" }, token);
}

export async function createProject(payload: {
  name: string;
  research_topic?: string;
  description?: string;
}): Promise<Project> {
  return apiRequest<Project>("/api/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listProjects(): Promise<Project[]> {
  return apiRequest<Project[]>("/api/projects", { method: "GET" });
}

export async function getProject(projectId: string): Promise<Project> {
  return apiRequest<Project>(`/api/projects/${projectId}`, { method: "GET" });
}

export async function deleteProject(
  projectId: string
): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(`/api/projects/${projectId}`, {
    method: "DELETE",
  });
}

export async function listProjectPapers(projectId: string): Promise<Paper[]> {
  return apiRequest<Paper[]>(`/api/projects/${projectId}/papers`, {
    method: "GET",
  });
}

export async function listUserPapers(): Promise<Paper[]> {
  return apiRequest<Paper[]>("/api/papers", { method: "GET" });
}

export async function uploadProjectPapers(
  projectId: string,
  files: File[]
): Promise<Paper[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  return apiRequest<Paper[]>(`/api/projects/${projectId}/papers`, {
    method: "POST",
    body: formData,
  });
}

export async function deletePaper(
  paperId: string
): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(`/api/papers/${paperId}`, {
    method: "DELETE",
  });
}

export function getPaperFileUrl(paperId: string): string {
  return `${API_BASE_URL}/api/papers/${paperId}/file`;
}
