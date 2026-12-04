import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ShieldAlert, Ambulance, Building2, Lock } from 'lucide-react';
import api from '../services/api';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (loginUser, loginPass) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login/', {
        username: loginUser,
        password: loginPass,
      });

      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('username', res.data.username);
      localStorage.setItem('role', res.data.role);

      const userRole = (res.data.role || '').toLowerCase();
      if (userRole === 'paramedic') {
        navigate('/paramedic');
      } else if (userRole === 'admin' || userRole === 'hospital_admin') {
        navigate('/hospital-er');
      } else {
        navigate('/dispatcher');
      }
    } catch (err) {
      // Show the REAL error, not generic message
      console.log('LOGIN ERROR:', err.response || err.message);

      if (!err.response) {
        setError('Cannot reach Django server. Make sure Django is running on http://127.0.0.1:8000');
      } else if (err.response.status === 401) {
        setError('Wrong username or password. User does not exist or password is incorrect. (Django returned 401)');
      } else if (err.response.status === 404) {
        setError('Login URL not found (404). Check Django urls.py — expected /api/auth/login/');
      } else {
        setError('Login failed: ' + JSON.stringify(err.response.data));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleLogin(username, password);
  };

  const fillCredentials = (demoUser) => {
    setUsername(demoUser);
    setPassword('Pulse@2026');
    setError('');
  };

  return (
    <div className="container-fluid p-0">
      <div className="row g-0 min-vh-100">
        {/* Left Clinical Showcase Column */}
        <div className="col-lg-6 bg-medical-navy text-white d-flex flex-column justify-content-center p-5">
          <div className="d-flex align-items-center mb-4">
            <Activity size={36} className="text-info me-3" />
            <div>
              <h2 className="fw-bold mb-0">PulseRoute EMS</h2>
              <span className="text-info small">Western & Lake Region Referral Network</span>
            </div>
          </div>

          <img
            src="/images/ambulance_hero.jpg"
            alt="Emergency Response Fleet"
            className="img-fluid rounded shadow mb-4"
            style={{ maxHeight: '240px', objectFit: 'cover' }}
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />

          <h4 className="fw-semibold mb-3">Eliminating Blind Ambulance Transfers</h4>
          <p className="text-white-50 mb-4">
            Real-time ICU bed telemetry, automated OSRM road-routing, and atomic bed reservation across
            12 referral hospitals spanning Homa Bay, Kisumu, Kakamega, Migori, Siaya, Vihiga, Busia,
            Bungoma, and Trans Nzoia.
          </p>

          <div className="row g-3">
            <div className="col-4">
              <div className="border border-info border-opacity-25 rounded p-3 text-center">
                <div className="h4 fw-bold text-info mb-0">9</div>
                <div className="small text-white-50">Counties Linked</div>
              </div>
            </div>
            <div className="col-4">
              <div className="border border-info border-opacity-25 rounded p-3 text-center">
                <div className="h4 fw-bold text-info mb-0">12</div>
                <div className="small text-white-50">Referral Hospitals</div>
              </div>
            </div>
            <div className="col-4">
              <div className="border border-info border-opacity-25 rounded p-3 text-center">
                <div className="h4 fw-bold text-info mb-0">8</div>
                <div className="small text-white-50">Active EMS Units</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Staff Login Column */}
        <div className="col-lg-6 bg-clinical d-flex align-items-center justify-content-center p-4">
          <div className="card shadow-sm border-0 p-4" style={{ maxWidth: '440px', width: '100%' }}>
            <div className="text-center mb-4">
              <div className="badge bg-medical-teal px-3 py-2 mb-2">
                <Lock size={14} className="me-1" /> Clinical Operations Portal
              </div>
              <h4 className="fw-bold text-medical-navy">Sign In to Command Center</h4>
            </div>

            {error && <div className="alert alert-danger small py-2">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Staff Username</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter authorized staff ID"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn bg-medical-navy text-white w-100 fw-semibold py-2"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-4 pt-3 border-top">
              <div className="small text-muted text-center mb-2">Select Operational Role</div>
              <div className="d-flex justify-content-center gap-2">
                <button
                  type="button"
                  onClick={() => fillCredentials('dispatch_admin')}
                  className="btn btn-outline-primary btn-sm d-flex align-items-center gap-1"
                >
                  <ShieldAlert size={14} /> Dispatcher
                </button>
                <button
                  type="button"
                  onClick={() => fillCredentials('paramedic_01')}
                  className="btn btn-outline-success btn-sm d-flex align-items-center gap-1"
                >
                  <Ambulance size={14} /> Paramedic
                </button>
                <button
                  type="button"
                  onClick={() => fillCredentials('er_homabay')}
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
                >
                  <Building2 size={14} /> Hospital ER
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}