import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Radio, LogOut, ShieldAlert, Ambulance, Building2 } from 'lucide-react';

export default function Navbar({ role, username, wsConnected, onLogout }) {
  const location = useLocation();

  return (
    <nav className="navbar navbar-expand-lg bg-medical-navy navbar-dark px-4 shadow-sm" style={{ height: '60px' }}>
      <div className="container-fluid">
        {/* Clinical Brand */}
        <Link className="navbar-brand d-flex align-items-center fw-bold" to="/dispatcher">
          <Activity className="me-2 text-info" size={24} />
          <span>PulseRoute</span>
          <span className="badge bg-medical-teal ms-2 fw-normal" style={{ fontSize: '0.72rem' }}>
            9-County EMS Network
          </span>
        </Link>

        {/* Quick Demo Dashboard Switcher */}
        <div className="d-none d-md-flex gap-2">
          <Link
            to="/dispatcher"
            className={`btn btn-sm d-flex align-items-center gap-1 ${
              location.pathname === '/dispatcher' ? 'btn-light text-medical-navy fw-semibold' : 'btn-outline-light'
            }`}
          >
            <ShieldAlert size={15} />
            Dispatch Command
          </Link>
          <Link
            to="/paramedic"
            className={`btn btn-sm d-flex align-items-center gap-1 ${
              location.pathname === '/paramedic' ? 'btn-light text-medical-navy fw-semibold' : 'btn-outline-light'
            }`}
          >
            <Ambulance size={15} />
            Paramedic Unit
          </Link>
          <Link
            to="/hospital-er"
            className={`btn btn-sm d-flex align-items-center gap-1 ${
              location.pathname === '/hospital-er' ? 'btn-light text-medical-navy fw-semibold' : 'btn-outline-light'
            }`}
          >
            <Building2 size={15} />
            Hospital ER
          </Link>
        </div>

        {/* Live WebSocket Status & Staff Profile */}
        <div className="d-flex align-items-center gap-3">
          <span
            className={`badge d-flex align-items-center gap-1 px-2 py-1 ${
              wsConnected ? 'bg-success' : 'bg-warning text-dark'
            }`}
          >
            <Radio size={13} />
            {wsConnected ? 'LIVE STREAM' : 'RECONNECTING'}
          </span>

          <div className="text-light small d-none d-sm-block">
            <span className="fw-semibold">{username || 'Staff'}</span>
            <span className="text-white-50 ms-1">({role || 'EMS'})</span>
          </div>

          <button onClick={onLogout} className="btn btn-sm btn-outline-light d-flex align-items-center gap-1">
            <LogOut size={15} />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
