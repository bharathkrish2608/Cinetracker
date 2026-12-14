import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { useAuth } from "../../context/AuthContext";
import "./account-pages.css";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await register({
        username,
        email,
        password,
        confirm_password: confirmPassword,
      });
      navigate("/login", {
        replace: true,
        state: { message: "Your account is ready. Sign in to continue." },
      });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="account-page page-width">
      <div className="account-page__intro">
        <p className="eyebrow">CineTrack / Join</p>
        <h1 className="display-type">A place for your stories.</h1>
        <p>Start a personal record of what you watch.</p>
      </div>
      <form className="account-form" onSubmit={handleSubmit}>
        <Input
          id="register-username"
          name="username"
          label="Username"
          autoComplete="username"
          required
          minLength={3}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <Input
          id="register-email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          id="register-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Input
          id="register-confirm-password"
          name="confirm_password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
        <ErrorMessage message={error} />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
      <p className="account-page__switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </section>
  );
}
