import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  LayoutGrid,
  Map,
  Ambulance,
  Building2,
  Clock,
  LogOut,
  Menu,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playEmergencyChime } from '../services/sound';

export default function Sidebar({ onLogout }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem('sound_alerts') !== 'false'
  );

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem('sound_alerts', String(next));
    if (next) playEmergencyChime('INFO');
  };

  const navItems = [
    { label: 'Overview', path: '/dispatcher', icon: LayoutGrid },
    { label: 'Live dispatch', path: '/dispatcher', icon: Map, primary: true },
    { label: 'Ambulance fleet', path: '/paramedic', icon: Ambulance },
    { label: 'Hospital network', path: '/hospital-er', icon: Building2 },
    { label: 'Activity log', path: '/activity-log', icon: Clock },
  ];

  const renderNavContent = () => (
    <div className="d-flex flex-column justify-content-between h-100 p-3">
      <div>
        <div className="d-flex align-items-center justify-content-between px-2 py-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <div
              className="d-flex align-items-center justify-content-center rounded"
              style={{ width: '34px', height: '34px', backgroundColor: '#14b8a6', color: '#0f2926' }}
            >
              <Activity size={20} strokeWidth={2.5} />
            </div>
            <span className="fs-5 fw-bold text-white">PulseRoute</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="btn btn-sm text-white d-lg-none p-1"
          >
            <X size={20} />
          </button>
        </div>

        <hr className="border-secondary opacity-25 my-2" />

        <div className="px-2 mt-3 mb-3">
          <div
            className="text-uppercase fw-bold"
            style={{ fontSize: '0.65rem', color: '#5eead4', letterSpacing: '0.06em' }}
          >
            REGIONAL RESPONSE
          </div>
          <div className="small text-white fw-semibold">Western & Lake Region</div>
        </div>

        <nav className="d-flex flex-column gap-1 mt-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              (item.primary && location.pathname === '/dispatcher') ||
              (!item.primary && item.label !== 'Overview' && location.pathname === item.path);

            return (
              <Link
                key={item.label}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-3 border-top border-secondary border-opacity-25 d-flex flex-column gap-2">
        <button
          type="button"
          onClick={toggleSound}
          className="btn btn-sm w-100 text-start text-white d-flex align-items-center justify-content-between px-2 py-2 rounded"
          style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}
        >
          <span className="d-flex align-items-center gap-2 small">
            {soundEnabled ? (
              <Volume2 size={16} style={{ color: '#5eead4' }} />
            ) : (
              <VolumeX size={16} className="text-muted" />
            )}
            <span>Audio alerts</span>
          </span>
          <span
            className="badge"
            style={{ backgroundColor: soundEnabled ? '#0f766e' : '#334155', fontSize: '0.68rem' }}
          >
            {soundEnabled ? 'ON' : 'MUTED'}
          </span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="btn btn-sm w-100 text-start text-white-50 d-flex align-items-center gap-2 px-2 py-2"
        >
          <LogOut size={16} />
          <span>Sign out workspace</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="sidebar-forest d-none d-lg-flex flex-column">
        {renderNavContent()}
      </aside>

      <div
        className="d-lg-none position-fixed top-0 start-0 w-100 px-3 d-flex align-items-center justify-content-between text-white shadow-sm"
        style={{ height: '54px', backgroundColor: '#112f2c', zIndex: 1040 }}
      >
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="btn btn-sm text-white p-1"
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>
          <Activity size={20} style={{ color: '#14b8a6' }} />
          <span className="fw-bold">PulseRoute</span>
        </div>

        <button
          type="button"
          onClick={toggleSound}
          className="btn btn-sm text-white d-flex align-items-center gap-1"
        >
          {soundEnabled ? <Volume2 size={18} style={{ color: '#5eead4' }} /> : <VolumeX size={18} />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1060 }}
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="sidebar-forest h-100"
            style={{ width: '260px' }}
            onClick={(e) => e.stopPropagation()}
          >
            {renderNavContent()}
          </div>
        </div>
      )}
    </>
  );
}
