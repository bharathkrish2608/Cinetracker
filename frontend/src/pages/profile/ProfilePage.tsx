import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { useAuth } from "../../context/AuthContext";
import "../auth/account-pages.css";

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [firstName, setFirstName] = useState(user?.first_name ?? "");
  const [lastName, setLastName] = useState(user?.last_name ?? "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    setIsSubmitting(true);
    try {
      await updateProfile({
        username,
        email,
        first_name: firstName,
        last_name: lastName,
      });
      setSaved(true);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="account-page page-width">
      <div className="account-page__intro">
        <p className="eyebrow">CineTrack / Profile</p>
        <h1 className="display-type">Your details.</h1>
        <p>
          Signed in as <strong>{user?.username}</strong>.
        </p>
      </div>
      <form className="account-form" onSubmit={handleSubmit}>
        <Input
          id="profile-username"
          name="username"
          label="Username"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <Input
          id="profile-email"
          name="email"
          label="Email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          id="profile-first-name"
          name="first_name"
          label="First name"
          autoComplete="given-name"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
        />
        <Input
          id="profile-last-name"
          name="last_name"
          label="Last name"
          autoComplete="family-name"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
        />
        {saved && (
          <p className="form-success" role="status">
            Profile saved.
          </p>
        )}
        <ErrorMessage message={error} />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save profile"}
        </Button>
      </form>
      <p className="account-page__switch">
        <Link to="/settings">Change password</Link>
      </p>
    </section>
  );
}
