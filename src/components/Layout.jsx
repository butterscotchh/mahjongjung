import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';

function navLinkClass({ isActive }) {
  return isActive
    ? 'text-black underline underline-offset-4 font-semibold'
    : 'text-gray-600 hover:text-black';
}

export default function Layout() {
  return (
    <div className="min-h-screen bg-white text-black">
      <header className="border-b border-gray-300">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/" className="text-base font-bold text-black">
            mahjongjung
          </NavLink>
          <nav className="flex items-center gap-4 text-sm">
            <NavLink to="/" end className={navLinkClass}>
              Masuk Kode
            </NavLink>
            <NavLink to="/leaderboard" className={navLinkClass}>
              Leaderboard
            </NavLink>
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
