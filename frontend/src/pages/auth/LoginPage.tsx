import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { useAuth } from "../../context/AuthContext";
import "./account-pages.css";

interface LoginLocationState {
  from?: string;
  message?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LoginLocationState | null;
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login(identifier, password);
      navigate(state?.from ?? "/profile", { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="account-page page-width">
      <div className="account-page__intro">
        <p className="eyebrow">CineTrack / Sign in</p>
        <h1 className="display-type">Welcome back.</h1>
        <p>Your film life is right where you left it.</p>
      </div>
      <form className="account-form" onSubmit={handleSubmit}>
        {state?.message && (
          <p className="form-success" role="status">
            {state.message}
          </p>
        )}
        <Input
          id="login-identifier"
          name="identifier"
          label="Email or username"
          autoComplete="username"
          required
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
        />
        <Input
          id="login-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <ErrorMessage message={error} />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      <p className="account-page__switch">
        New to CineTrack? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}
