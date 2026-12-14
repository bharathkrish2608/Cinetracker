import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { useAuth } from "../../context/AuthContext";
import "../auth/account-pages.css";

export function SettingsPage() {
  const { changePassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      navigate("/login", {
        replace: true,
        state: {
          from: location.pathname,
          message: "Password changed. Sign in again.",
        },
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
        <p className="eyebrow">CineTrack / Settings</p>
        <h1 className="display-type">Account security.</h1>
        <p>Changing your password signs you out on this device.</p>
      </div>
      <form className="account-form" onSubmit={handleSubmit}>
        <Input
          id="current-password"
          name="current_password"
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
        <Input
          id="new-password"
          name="new_password"
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
        <Input
          id="confirm-new-password"
          name="confirm_password"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
        <ErrorMessage message={error} />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Updating..." : "Update password"}
        </Button>
      </form>
    </section>
  );
}
