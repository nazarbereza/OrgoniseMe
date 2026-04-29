export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
}

function simpleHash(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
}

const USERS_KEY = "orgoniseme_users";
const SESSION_KEY = "orgoniseme_session";

function getUsers(): User[] {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) ?? "[]"); }
  catch { return []; }
}

function saveUsers(users: User[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSession(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SESSION_KEY);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getCurrentUser(): User | null {
  const id = getSession();
  if (!id) return null;
  return getUsers().find(u => u.id === id) ?? null;
}

export function loginUser(email: string, password: string): User | null {
  const hash = simpleHash(password);
  const user = getUsers().find(
    u => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === hash
  );
  if (user) localStorage.setItem(SESSION_KEY, user.id);
  return user ?? null;
}

export function registerUser(name: string, email: string, password: string): User | "email_taken" {
  const users = getUsers();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) return "email_taken";
  const user: User = {
    id: `u_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: simpleHash(password),
  };
  saveUsers([...users, user]);
  localStorage.setItem(SESSION_KEY, user.id);
  return user;
}
