import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  LayoutGrid,
  Map,
  Ambulance,
  Building2,
  Clock,
  LogOut,
} from 'lucide-react';

export default function Sidebar({ onLogout }) {
  const location = useLocation();

  const navItems = [
    { label: 'Overview', path: '/dispatcher', icon: LayoutGrid },
    { label: 'Live dispatch', path: '/dispatcher', icon: Map, primary: true },
    { label: 'Ambulance fleet', path: '/paramedic', icon: Ambulance },
    { label: 'Hospital network', path: '/hospital-er', icon: Building2 },
    { label: 'Activity log', path: '/hospital-er', icon: Clock },
  ];

  return (
    <aside className="sidebar-forest d-none d-lg-flex flex-column justify-content-between p-3">
      <div>
        {/* Brand Header */}
        <div className="d-flex align-items-center gap-2 px-2 py-2 mb-3">
          <div
            className="d-flex align-items-center justify-content-center rounded"
            style={{ width: '34px', height: '34px', backgroundColor: '#14b8a6', color: '#0f2926' }}
          >
            <Activity size={20} strokeWidth={2.5} />
          </div>
          <span className="fs-5 fw-bold text-white tracking-tight">PulseRoute</span>
        </div>

        <hr className="border-secondary opacity-25 my-2" />

        {/* Regional Subtitle */}
        <div className="px-2 mt-3 mb-3">
          <div className="text-uppercase fw-bold" style={{ fontSize: '0.65rem', color: '#5eead4', letterSpacing: '0.06em' }}>
            REGIONAL RESPONSE
          </div>
          <div className="small text-white fw-semibold">Western & Lake Region</div>
        </div>

        {/* Navigation Links */}
        <nav className="d-flex flex-column gap-1 mt-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              (item.primary && location.pathname === '/dispatcher') ||
              (!item.primary && item.label !== 'Overview' && item.label !== 'Activity log' && location.pathname === item.path);

            return (
              <Link
                key={item.label}
                to={item.path}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Sign-Out Action */}
      <div className="pt-3 border-top border-secondary border-opacity-25">
        <button
          onClick={onLogout}
          className="btn btn-sm w-100 text-start text-white-50 d-flex align-items-center gap-2 px-2 py-2"
        >
          <LogOut size={16} />
          <span>Sign out workspace</span>
        </button>
      </div>
    </aside>
  );
}
