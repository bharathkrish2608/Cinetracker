import { ArrowLeft } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";

export function AdminLayout() {
  return (
    <div className="page-width workspace">
      <div className="admin-subnav">
        <Link className="back-link" to="/">
          <ArrowLeft size={14} /> CineTrack
        </Link>
        <nav className="admin-subnav__links" aria-label="Admin sections">
          <NavLink to="/admin" end>
            Overview
          </NavLink>
          <NavLink to="/admin/users">Users</NavLink>
          <NavLink to="/admin/catalogue">Catalogue</NavLink>
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
