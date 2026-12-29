import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { ApiError } from "../api/client.ts";
import { useAuth } from "../auth/useAuth.ts";

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (loading) return <p>Loading…</p>;
  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await register({ email, password, full_name: fullName });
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
      <h1>Register</h1>
      <p className="muted auth-sub">Create an account to start booking.</p>
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Full name
          <input
            autoComplete="name"
            required
            maxLength={255}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </label>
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
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <small>At least 8 characters</small>
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending}>
          {pending ? "Creating account…" : "Register"}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
