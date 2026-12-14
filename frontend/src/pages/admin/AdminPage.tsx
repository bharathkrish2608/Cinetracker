import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Loading } from "../../components/common/Loading";
import { getAdminStats } from "../../services/authService";
import "./admin-pages.css";

export function AdminPage() {
  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: getAdminStats });

  return (
    <section className="admin-page">
      <div className="admin-page__heading">
        <div>
          <p className="eyebrow">CineTrack / Administration</p>
          <h1 className="display-type">Platform overview.</h1>
        </div>
        <div className="admin-page__actions">
          <Link className="text-link" to="/admin/users">
            Manage users
          </Link>
          <Link className="text-link" to="/admin/catalogue">
            Manage catalogue
          </Link>
        </div>
      </div>
      {stats.isPending && <Loading label="Loading platform statistics" />}
      {stats.isError && <ErrorMessage message={errorMessage(stats.error)} />}
      {stats.data && (
        <>
          <dl className="admin-stats">
            <div>
              <dt>Registered users</dt>
              <dd>{stats.data.totalUsers}</dd>
            </div>
            <div>
              <dt>Active users</dt>
              <dd>{stats.data.activeUsers}</dd>
            </div>
            <div>
              <dt>Suspended users</dt>
              <dd>{stats.data.suspendedUsers}</dd>
            </div>
            <div>
              <dt>Administrators</dt>
              <dd>{stats.data.adminUsers}</dd>
            </div>
            <div>
              <dt>Cached movies</dt>
              <dd>{stats.data.totalMovies}</dd>
            </div>
            <div>
              <dt>Cached TV shows</dt>
              <dd>{stats.data.totalTvShows}</dd>
            </div>
            <div>
              <dt>Library entries</dt>
              <dd>{stats.data.totalLibraryEntries}</dd>
            </div>
            <div>
              <dt>Reviews</dt>
              <dd>{stats.data.totalReviews}</dd>
            </div>
          </dl>

          <section className="admin-section" aria-labelledby="recent-users-heading">
            <div className="admin-section__header">
              <h2 className="display-type" id="recent-users-heading">
                Recent user registrations
              </h2>
              <Link className="text-link" to="/admin/users">
                View all users
              </Link>
            </div>
            {stats.data.recentUsers.length === 0 ? (
              <p className="admin-empty">No registered users yet.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.data.recentUsers.map((account) => (
                      <tr key={account.id}>
                        <td>
                          <strong>{account.username}</strong>
                        </td>
                        <td>{account.role}</td>
                        <td>{account.account_status}</td>
                        <td>
                          {new Date(account.date_joined).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
