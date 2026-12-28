import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { NotificationPage } from '../types/api';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

interface PortalShellProps {
  portalTitle: string;
  navItems: NavItem[];
  notificationsPath: string;
}

export const PortalShell: React.FC<PortalShellProps> = ({ portalTitle, navItems, notificationsPath }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications-badge', user?.userId],
    queryFn: async () => (await api.get<NotificationPage>('/notifications?page=0&size=1')).data,
    refetchInterval: 30_000,
    enabled: Boolean(user && !user.mustChangePassword),
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="portal-shell">
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`} aria-label="Portal navigation">
        <div className="sidebar-heading">
          <div className="brand">
            <div className="brand-mark">SH</div>
            <div>
              <div className="sidebar-brand-name">SHMS</div>
              <div className="sidebar-brand-caption">Hospital Management</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm mobile-menu-btn"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="nav-list">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-account">
          <div className="sidebar-user-avatar" aria-hidden="true">
            {user?.fullName?.slice(0, 1).toUpperCase() || 'U'}
          </div>
          <div className="sidebar-user-details">
            <div className="sidebar-user-name">{user?.fullName}</div>
            <div className="sidebar-user-role">{portalTitle}</div>
          </div>
          <button type="button" className="sidebar-logout" onClick={handleLogout} aria-label="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="row">
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-btn"
              aria-label="Open navigation"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={18} />
            </button>
            <span className="topbar-context">{portalTitle}</span>
          </div>
          <div className="row">
            <NavLink to={notificationsPath} className="btn btn-secondary btn-sm" aria-label="Notifications">
              <Bell size={15} />
              <span className="topbar-notifications-label">Notifications</span>
              {Boolean(notifData?.unreadCount) && (
                <span className="badge badge-warning">{notifData?.unreadCount}</span>
              )}
            </NavLink>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
