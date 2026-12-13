import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { AuthLayout } from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const passwordProblem = password && password.length < 8 ? "Use at least 8 characters." : null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (passwordProblem) return;
    setBusy(true);
    setError(null);
    try {
      await register(name.trim(), email.trim(), password);
      navigate("/events", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-extrabold sm:text-4xl">Create your account</h1>
      <p className="mt-3 text-gray-600">It takes less than a minute.</p>
      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input id="name" autoComplete="name" required className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" required className="input" value={email}
                 onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" autoComplete="new-password" required className="input" value={password}
                 aria-describedby="password-help" aria-invalid={!!passwordProblem} onChange={(e) => setPassword(e.target.value)} />
          <p id="password-help" className={`mt-1.5 text-xs ${passwordProblem ? "text-red-700" : "text-gray-600"}`}>
            {passwordProblem ?? "At least 8 characters."}
          </p>
        </div>
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy || !name.trim() || !email || password.length < 8}>
          {busy ? "Creating account..." : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-600">
        Already registered? <Link to="/login" className="font-medium text-gray-700 hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  );
}
