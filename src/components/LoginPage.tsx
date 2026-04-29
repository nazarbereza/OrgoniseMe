"use client";

import { useState } from "react";
import { loginUser, registerUser, User } from "@/lib/auth";

interface Props {
  onAuthenticated: (user: User) => void;
}

export default function LoginPage({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [logoError, setLogoError] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    setTimeout(() => {
      if (mode === "login") {
        const user = loginUser(email, password);
        if (user) {
          onAuthenticated(user);
        } else {
          setError("Incorrect email or password.");
          setLoading(false);
        }
      } else {
        if (!name.trim()) { setError("Please enter your name."); setLoading(false); return; }
        if (password.length < 6) { setError("Password must be at least 6 characters."); setLoading(false); return; }
        const result = registerUser(name, email, password);
        if (result === "email_taken") {
          setError("An account with this email already exists.");
          setLoading(false);
        } else {
          onAuthenticated(result);
        }
      }
    }, 300);
  };

  const switchMode = () => {
    setMode(m => m === "login" ? "signup" : "login");
    setError("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          {!logoError ? (
            <img
              src="/logo.png"
              alt="OrgoniseME"
              className="h-24 mb-3 object-contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center mb-3 shadow-lg">
              <span className="text-white font-bold text-2xl">O</span>
            </div>
          )}
          <h1 className="text-2xl font-bold text-gray-900">OrgoniseME</h1>
          <p className="text-xs text-gray-400 tracking-widest uppercase mt-1 font-medium">
            AI Organises. You Achieve.
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl px-8 py-8">
          <h2 className="text-base font-semibold text-gray-800 mb-5 text-center">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your full name"
                required
                className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all"
              />
            )}
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email address"
              required
              className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all"
            />
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all"
            />

            {error && (
              <p className="text-xs text-red-500 text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-violet-500 to-blue-500 text-white text-sm font-semibold rounded-xl hover:from-violet-600 hover:to-blue-600 transition-all shadow-md disabled:opacity-60 mt-1"
            >
              {loading ? "…" : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            {mode === "login" ? "New to OrgoniseME?" : "Already have an account?"}{" "}
            <button
              onClick={switchMode}
              className="text-violet-600 font-medium hover:underline"
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
