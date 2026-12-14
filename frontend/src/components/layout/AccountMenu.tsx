import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function AccountMenu() {
  const { user, logout, isLoading } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  if (isLoading) return null;
  if (!user) {
    return (
      <div className="account-menu">
        <Link className="sign-in-link" to="/login">
          Sign in
        </Link>
        <Link className="header-register" to="/register">
          Join
        </Link>
      </div>
    );
  }

  return (
    <div className="account-menu">
      <Link className="account-menu__user" to="/profile">
        {user.username}
      </Link>
      {user.role === "ADMIN" && (
        <Link className="sign-in-link" to="/admin">
          Admin
        </Link>
      )}
      <button
        className="sign-in-link account-menu__logout"
        type="button"
        onClick={handleLogout}
      >
        Sign out
      </button>
    </div>
  );
}
