import { Navigate, Outlet } from "react-router-dom";
import { Loading } from "../common/Loading";
import { useAuth } from "../../context/AuthContext";

export function AdminRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading)
    return (
      <div className="route-loading page-width">
        <Loading label="Checking administrator access" />
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "ADMIN") return <Navigate to="/app/explore" replace />;
  return <Outlet />;
}
