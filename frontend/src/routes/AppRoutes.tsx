import { Navigate, Route, Routes } from "react-router-dom";
import { SiteLayout } from "../components/layout/SiteLayout";
import { AdminRoute } from "../components/auth/AdminRoute";
import { ProtectedRoute } from "../components/auth/ProtectedRoute";
import { AdminLayout } from "../layouts/AdminLayout";
import { UserLayout } from "../layouts/UserLayout";
import { AdminCataloguePage } from "../pages/admin/AdminCataloguePage";
import { AdminPage } from "../pages/admin/AdminPage";
import { AdminUsersPage } from "../pages/admin/AdminUsersPage";
import { CatalogueBrowsePage } from "../pages/explore/CatalogueBrowsePage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { ExplorePage } from "../pages/explore/ExplorePage";
import { HomePage } from "../pages/home/HomePage";
import { LibraryPage } from "../pages/library/LibraryPage";
import { MoviePage } from "../pages/movie/MoviePage";
import { TVPage } from "../pages/movie/TVPage";
import { DiaryPage } from "../pages/diary/DiaryPage";
import { ProfilePage } from "../pages/profile/ProfilePage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { CollectionsPage } from "../pages/collections/CollectionsPage";
import { CollectionDetailPage } from "../pages/collections/CollectionDetailPage";
import { DashboardPage } from "../pages/dashboard/DashboardPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route
          path="explore/movies"
          element={<CatalogueBrowsePage mediaType="movie" />}
        />
        <Route
          path="explore/tv"
          element={<CatalogueBrowsePage mediaType="tv" />}
        />
        <Route path="movie/:id" element={<MoviePage />} />
        <Route path="tv/:id" element={<TVPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="sign-in" element={<Navigate to="/login" replace />} />
        <Route path="register" element={<RegisterPage />} />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="library"
          element={
            <ProtectedRoute>
              <LibraryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="diary"
          element={
            <ProtectedRoute>
              <DiaryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="collections"
          element={
            <ProtectedRoute>
              <CollectionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="collections/:id"
          element={
            <ProtectedRoute>
              <CollectionDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="app"
          element={
            <ProtectedRoute>
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="explore" replace />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="library" element={<Navigate to="/library" replace />} />
          <Route path="movie/:movieId" element={<MoviePage />} />
        </Route>
        <Route path="admin" element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="catalogue" element={<AdminCataloguePage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
