import { apiRequest } from "./queryClient";

export interface User {
  id: string;
  username: string;
  email: string;
  level: number;
  streak: number;
  totalPoints: number;
  weeklyGoal: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

class AuthService {
  private token: string | null = null;
  private user: User | null = null;

  constructor() {
    this.token = localStorage.getItem('lingua_token');
    const savedUser = localStorage.getItem('lingua_user');
    if (savedUser) {
      try {
        this.user = JSON.parse(savedUser);
      } catch {
        localStorage.removeItem('lingua_user');
      }
    }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await apiRequest('POST', '/api/auth/login', { email, password });
    const data = await response.json();
    
    this.setAuth(data.token, data.user);
    return data;
  }

  async register(username: string, email: string, password: string): Promise<AuthResponse> {
    const response = await apiRequest('POST', '/api/auth/register', { username, email, password });
    const data = await response.json();
    
    this.setAuth(data.token, data.user);
    return data;
  }

  private setAuth(token: string, user: User) {
    this.token = token;
    this.user = user;
    localStorage.setItem('lingua_token', token);
    localStorage.setItem('lingua_user', JSON.stringify(user));
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('lingua_token');
    localStorage.removeItem('lingua_user');
  }

  getToken(): string | null {
    return this.token;
  }

  getUser(): User | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return !!this.token && !!this.user;
  }

  updateUser(user: User) {
    this.user = user;
    localStorage.setItem('lingua_user', JSON.stringify(user));
  }

  getAuthHeaders(): Record<string, string> {
    if (!this.token) return {};
    return {
      'Authorization': `Bearer ${this.token}`
    };
  }
}

export const authService = new AuthService();

// Enhanced API request function with auth
export async function authenticatedRequest(
  method: string,
  url: string,
  data?: unknown
): Promise<Response> {
  const headers: Record<string, string> = {
    ...authService.getAuthHeaders(),
  };

  let body: string | FormData | undefined;
  
  if (data instanceof FormData) {
    // Don't set Content-Type for FormData, let browser set it with boundary
    body = data;
  } else if (data) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(data);
  }

  const res = await fetch(url, {
    method,
    headers,
    body,
    credentials: "include",
  });

  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }

  return res;
}
