import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { ApiError } from "../api/client.ts";
import { useAuth } from "../auth/useAuth.ts";

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Page the guard sent the user from, so they land back there after login
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  if (loading) return <p>Loading…</p>;
  if (user) return <Navigate to={from} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Can't reach the server",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-card">
      <h1>Log in</h1>
      <p className="muted auth-sub">Book rooms on campus in a few clicks.</p>
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="auth-switch">
        No account? <Link to="/register">Register</Link>
      </p>
    </div>
  );
}
