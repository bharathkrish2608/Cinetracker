import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Loading } from "../../components/common/Loading";
import { useAuth } from "../../context/AuthContext";
import {
  getAdminUserDetail,
  getAdminUsers,
  updateAdminUser,
} from "../../services/authService";
import type { AdminUser, UserProfile } from "../../types/auth";
import "./admin-pages.css";

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const users = useQuery({
    queryKey: ["admin-users", submittedSearch],
    queryFn: () => getAdminUsers(submittedSearch),
  });

  const userDetail = useQuery({
    queryKey: ["admin-user-detail", selectedUserId],
    queryFn: () => getAdminUserDetail(selectedUserId as number),
    enabled: selectedUserId !== null,
  });

  const update = useMutation({
    mutationFn: ({
      userId,
      changes,
    }: {
      userId: number;
      changes: {
        role?: UserProfile["role"];
        account_status?: UserProfile["account_status"];
      };
    }) => updateAdminUser(userId, changes),
    onSuccess: (result) => {
      setNotice(`Updated ${result.user.username}.`);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-user-detail", result.user.id],
      });
    },
    onError: () => setNotice(""),
  });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedSearch(search);
  }

  function changeUser(
    targetUser: AdminUser,
    changes: {
      role?: UserProfile["role"];
      account_status?: UserProfile["account_status"];
    },
  ) {
    setNotice("");
    update.mutate({ userId: targetUser.id, changes });
  }

  return (
    <section className="admin-page">
      <div className="admin-page__heading">
        <div>
          <p className="eyebrow">CineTrack / Administration</p>
          <h1 className="display-type">User accounts.</h1>
        </div>
      </div>

      <form className="admin-search" onSubmit={handleSearch}>
        <Input
          id="admin-user-search"
          name="search"
          label="Search username or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Button type="submit" variant="quiet">
          Search
        </Button>
      </form>

      {users.isPending && <Loading label="Loading user accounts" />}
      {users.isError && <ErrorMessage message={errorMessage(users.error)} />}
      {update.isError && <ErrorMessage message={errorMessage(update.error)} />}
      {notice && (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      )}

      {users.data && (
        <>
          <p className="admin-result-count">{users.data.count} accounts</p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.data.results.map((account) => {
                  const isSelf = currentUser?.id === account.id;
                  return (
                    <tr key={account.id}>
                      <td>
                        <strong>{account.username}</strong>
                        <span>{account.email}</span>
                      </td>
                      <td>
                        <label
                          className="visually-hidden"
                          htmlFor={`role-${account.id}`}
                        >
                          Role for {account.username}
                        </label>
                        <select
                          id={`role-${account.id}`}
                          value={account.role}
                          disabled={isSelf || update.isPending}
                          onChange={(event) =>
                            changeUser(account, {
                              role: event.target.value as UserProfile["role"],
                            })
                          }
                        >
                          <option value="USER">User</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </td>
                      <td>
                        <label
                          className="visually-hidden"
                          htmlFor={`status-${account.id}`}
                        >
                          Status for {account.username}
                        </label>
                        <select
                          id={`status-${account.id}`}
                          value={account.account_status}
                          disabled={isSelf || update.isPending}
                          onChange={(event) =>
                            changeUser(account, {
                              account_status: event.target
                                .value as UserProfile["account_status"],
                            })
                          }
                        >
                          <option value="ACTIVE">Active</option>
                          <option value="SUSPENDED">Suspended</option>
                          <option value="DISABLED">Disabled</option>
                        </select>
                      </td>
                      <td>
                        {new Date(account.date_joined).toLocaleDateString()}
                      </td>
                      <td className="admin-table__actions">
                        <button
                          type="button"
                          className="admin-inline-btn"
                          onClick={() => setSelectedUserId(account.id)}
                        >
                          Details
                        </button>
                        {!isSelf && account.account_status === "ACTIVE" && (
                          <button
                            type="button"
                            className="admin-inline-btn admin-inline-btn--warn"
                            disabled={update.isPending}
                            onClick={() =>
                              changeUser(account, {
                                account_status: "SUSPENDED",
                              })
                            }
                          >
                            Suspend
                          </button>
                        )}
                        {!isSelf && account.account_status !== "ACTIVE" && (
                          <button
                            type="button"
                            className="admin-inline-btn"
                            disabled={update.isPending}
                            onClick={() =>
                              changeUser(account, { account_status: "ACTIVE" })
                            }
                          >
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {users.data.results.length === 0 && (
              <p className="admin-empty">No matching accounts.</p>
            )}
          </div>
        </>
      )}

      {selectedUserId !== null && (
        <aside className="admin-inspector" aria-label="Account details">
          <div className="admin-inspector__header">
            <div>
              <p className="eyebrow">Account details</p>
              <h2 className="display-type">
                {userDetail.data?.user.username ?? "Loading..."}
              </h2>
            </div>
            <button
              type="button"
              className="admin-inline-btn"
              onClick={() => setSelectedUserId(null)}
            >
              Close
            </button>
          </div>

          {userDetail.isPending && <Loading label="Loading account details" />}
          {userDetail.isError && (
            <ErrorMessage message={errorMessage(userDetail.error)} />
          )}
          {userDetail.data && (
            <dl className="admin-detail-grid">
              <div>
                <dt>Email</dt>
                <dd>{userDetail.data.user.email}</dd>
              </div>
              <div>
                <dt>Name</dt>
                <dd>
                  {[
                    userDetail.data.user.first_name,
                    userDetail.data.user.last_name,
                  ]
                    .filter(Boolean)
                    .join(" ") || "—"}
                </dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{userDetail.data.user.role}</dd>
              </div>
              <div>
                <dt>Account status</dt>
                <dd>
                  {userDetail.data.user.account_status} (
                  {userDetail.data.user.is_active ? "Active flag" : "Inactive"})
                </dd>
              </div>
              <div>
                <dt>Joined</dt>
                <dd>
                  {new Date(userDetail.data.user.date_joined).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt>Last login</dt>
                <dd>
                  {userDetail.data.user.last_login
                    ? new Date(userDetail.data.user.last_login).toLocaleString()
                    : "Never"}
                </dd>
              </div>
              <div>
                <dt>Library entries</dt>
                <dd>{userDetail.data.activity.libraryCount}</dd>
              </div>
              <div>
                <dt>Watch diary entries</dt>
                <dd>{userDetail.data.activity.watchHistoryCount}</dd>
              </div>
              <div>
                <dt>Reviews</dt>
                <dd>{userDetail.data.activity.reviewCount}</dd>
              </div>
              <div>
                <dt>Collections</dt>
                <dd>{userDetail.data.activity.collectionCount}</dd>
              </div>
            </dl>
          )}
        </aside>
      )}
    </section>
  );
}
