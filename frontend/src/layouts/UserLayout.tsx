import { Outlet } from "react-router-dom";

export function UserLayout() {
  return (
    <div className="page-width workspace">
      <Outlet />
    </div>
  );
}
