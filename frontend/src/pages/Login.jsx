import { useState } from "react";
import { Link, Navigate, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/useAuth";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Preserve both pathname and ?url=... search query
  const fromObj = location.state?.from;
  const fromState =
    typeof fromObj === "string"
      ? fromObj
      : fromObj?.pathname
        ? `${fromObj.pathname}${fromObj.search || ""}`
        : null;

  const rawDestination = fromState || searchParams.get("redirect");
  const destination =
    rawDestination && rawDestination.startsWith("/") && !rawDestination.startsWith("//")
      ? rawDestination
      : "/dashboard";

  // If already logged in, redirect away from /login
  if (user) {
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err) {
      if (!err.response) {
        setError("Can't reach the server.");
      } else if (err.response.status === 429) {
        setError("Too many attempts, try again in 15 minutes.");
      } else if (err.response.status === 401) {
        setError("Invalid email or password");
      } else {
        setError(err.response?.data?.error || "Failed to log in. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 px-4">
      <div className="bg-white border border-border rounded-xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-ink mb-2">Welcome back</h1>
        <p className="text-sm text-muted mb-6">
          Log in to see your tracked products
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-caution-50 border border-caution-600 text-caution-600 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label
              className="block text-sm font-medium text-ink mb-1"
              htmlFor="email"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium text-ink mb-1"
              htmlFor="password"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 pr-10 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-700"
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full bg-brand-700 hover:bg-brand-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {submitting && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {submitting ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          New here?{" "}
          <Link
            to={
              destination !== "/dashboard"
                ? `/register?redirect=${encodeURIComponent(destination)}`
                : "/register"
            }
            state={{ from: fromObj }}
            className="text-brand-700 font-semibold hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}