import { Link, NavLink, Outlet } from "react-router-dom";
import { Search } from "lucide-react";
import { AccountMenu } from "./AccountMenu";
import "./site-layout.css";

export function SiteLayout() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="page-width site-header__inner">
          <Link className="brand" to="/" aria-label="CineTrack home">
            <span className="brand__mark">C</span>
            <span>CineTrack</span>
          </Link>
          <nav className="primary-nav" aria-label="Main navigation">
            <NavLink to="/explore">Explore</NavLink>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/library">My Library</NavLink>
            <NavLink to="/diary">Watch Diary</NavLink>
            <NavLink to="/collections">Collections</NavLink>
          </nav>
          <div className="header-actions">
            <Link
              className="search-trigger"
              to="/explore"
              aria-label="Search films and TV"
            >
              <Search size={17} strokeWidth={1.8} />
              <span>Search films or TV</span>
              <kbd>/</kbd>
            </Link>
            <AccountMenu />
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer page-width">
        <span>CineTrack</span>
        <span>A quieter place for your film life.</span>
        <div className="tmdb-attribution">
          <a
            href="https://www.themoviedb.org"
            target="_blank"
            rel="noreferrer"
            aria-label="The Movie Database"
          >
            <img
              src="https://www.themoviedb.org/assets/v4/logos/v2/blue_long_2-9665a76b1ae401a510ec1e0ca40ddcb3b0cfe45f1d51b77a308fea0845885648.svg"
              alt="TMDB"
            />
          </a>
          <span>
            This product uses the TMDB API but is not endorsed or certified by
            TMDB.
          </span>
        </div>
      </footer>
    </div>
  );
}
