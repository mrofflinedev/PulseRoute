// force redeploy
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ShieldAlert, Ambulance, Building2, Lock, CheckCircle2 } from 'lucide-react';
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
        username: loginUser.trim(),
        password: loginPass,
      });

      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('username', res.data.username);
      localStorage.setItem('role', res.data.role);

      const userRole = (res.data.role || '').toLowerCase();
      if (userRole === 'paramedic') navigate('/paramedic');
      else if (userRole === 'admin' || userRole === 'hospital_admin') navigate('/hospital-er');
      else navigate('/dispatcher');
    } catch (err) {
      if (!err.response) {
        setError('Server is waking up or unreachable. Please wait 20 seconds and click Sign in again.');
      } else if (err.response.status === 401) {
        setError('Invalid staff username or password. Select an operational role below.');
      } else {
        setError('Authentication error: ' + JSON.stringify(err.response.data));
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
        {/* Left Deep Forest-Teal Brand Panel */}
        <div className="col-lg-6 text-white d-flex flex-column justify-content-between p-4 p-xl-5" style={{ backgroundColor: '#112f2c' }}>
          <div className="d-flex align-items-center gap-3">
            <div className="d-flex align-items-center justify-content-center rounded-3" style={{ width: '42px', height: '42px', backgroundColor: '#14b8a6', color: '#0f2926' }}>
              <Activity size={25} strokeWidth={2.5} />
            </div>
            <div>
              <h4 className="fw-bold mb-0 text-white">PulseRoute</h4>
              <span className="text-uppercase fw-semibold" style={{ fontSize: '0.72rem', color: '#5eead4', letterSpacing: '0.07em' }}>
                REGIONAL RESPONSE · WESTERN & LAKE REGION
              </span>
            </div>
          </div>

          {/* Enlarged 9-County Referral Architecture Card */}
          <div className="my-4">
            <div className="rounded-4 p-4 mb-4 shadow-sm" style={{ backgroundColor: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(94, 234, 212, 0.28)' }}>
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-secondary border-opacity-25">
                <span className="text-uppercase fw-bold" style={{ fontSize: '0.82rem', color: '#5eead4', letterSpacing: '0.07em' }}>
                  ACTIVE REFERRAL TOPOLOGY
                </span>
                <span className="badge px-3 py-2" style={{ backgroundColor: 'rgba(20, 184, 166, 0.22)', color: '#5eead4', fontSize: '0.78rem' }}>
                  ● Telemetry Online
                </span>
              </div>

              <div className="d-flex flex-column gap-3">
                <div className="d-flex justify-content-between align-items-start rounded-3 p-3" style={{ backgroundColor: 'rgba(15, 23, 42, 0.42)' }}>
                  <div>
                    <div className="fw-bold text-white fs-6 mb-1">Kisumu County · Level 6 Regional Apex Hub</div>
                    <div style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>
                      JOOTRH Kisumu · Aga Khan Hospital Kisumu · Avenue Hospital Kisumu
                    </div>
                  </div>
                  <span className="badge bg-success bg-opacity-25 text-info px-2 py-1">Kisumu (3)</span>
                </div>

                <div className="d-flex justify-content-between align-items-start rounded-3 p-3" style={{ backgroundColor: 'rgba(15, 23, 42, 0.42)' }}>
                  <div>
                    <div className="fw-bold text-white fs-6 mb-1">Lake Basin & South Nyanza Referral Nodes</div>
                    <div style={{ color: '#cbd5e1', fontSize: '0.85rem', lineHeight: 1.5 }}>
                      <strong>Homa Bay County:</strong> Homa Bay County Referral & Kendu Adventist<br />
                      <strong>Migori County:</strong> Migori County Referral & St. Joseph Ombo<br />
                      <strong>Siaya County:</strong> Siaya County Referral Hospital
                    </div>
                  </div>
                  <span className="badge bg-info bg-opacity-10 text-info px-2 py-1">3 Counties (5)</span>
                </div>

                <div className="d-flex justify-content-between align-items-start rounded-3 p-3" style={{ backgroundColor: 'rgba(15, 23, 42, 0.42)' }}>
                  <div>
                    <div className="fw-bold text-white fs-6 mb-1">Western & North Rift Referral Nodes</div>
                    <div style={{ color: '#cbd5e1', fontSize: '0.85rem', lineHeight: 1.5 }}>
                      <strong>Kakamega County:</strong> Kakamega County General Hospital<br />
                      <strong>Bungoma & Busia Counties:</strong> Bungoma & Busia County Referrals<br />
                      <strong>Vihiga & Trans Nzoia Counties:</strong> Vihiga & Kitale County Referrals
                    </div>
                  </div>
                  <span className="badge bg-info bg-opacity-10 text-info px-2 py-1">5 Counties (5)</span>
                </div>
              </div>
            </div>

            <h3 className="fw-bold mb-2">One connected network. Every second counts.</h3>
            <div className="d-flex flex-column gap-2 small" style={{ color: '#cbd5e1' }}>
              <div className="d-flex align-items-center gap-2"><CheckCircle2 size={16} style={{ color: '#14b8a6' }} /><span>Atomic ICU & general ward bed locking across all 9 counties</span></div>
              <div className="d-flex align-items-center gap-2"><CheckCircle2 size={16} style={{ color: '#14b8a6' }} /><span>Real-time WebSocket GPS tracking & pre-arrival ER vitals sync</span></div>
            </div>
          </div>

          {/* Bottom Network Metrics */}
          <div className="row g-3 pt-3 border-top border-secondary border-opacity-25">
            <div className="col-4"><div className="h4 fw-bold mb-0" style={{ color: '#5eead4' }}>09</div><div className="small" style={{ color: '#94a3b8' }}>Counties linked</div></div>
            <div className="col-4"><div className="h4 fw-bold mb-0" style={{ color: '#5eead4' }}>12</div><div className="small" style={{ color: '#94a3b8' }}>Referral facilities</div></div>
            <div className="col-4"><div className="h4 fw-bold mb-0" style={{ color: '#5eead4' }}>08</div><div className="small" style={{ color: '#94a3b8' }}>Ambulance units</div></div>
          </div>
        </div>

        {/* Right Soft Canvas Login Column */}
        <div className="col-lg-6 bg-canvas d-flex align-items-center justify-content-center p-4">
          <div className="saas-card p-4 p-md-5" style={{ maxWidth: '440px', width: '100%' }}>
            <div className="mb-4">
              <span className="badge d-inline-flex align-items-center gap-1 px-2 py-1 mb-2" style={{ backgroundColor: '#f0fdfa', color: '#0f766e', border: '1px solid #ccfbf1' }}>
                <Lock size={12} /> Central Dispatch & EMS Access
              </span>
              <h4 className="fw-bold text-dark mb-1">Sign in to workspace</h4>
              <p className="small text-muted mb-0">Enter your assigned regional command credentials below.</p>
            </div>

            {error && <div className="alert alert-danger small py-2">{error}</div>}

            <form onSubmit={handleSubmit} autoComplete="off">
              <div className="mb-3">
                <label className="form-label small fw-semibold text-dark">Staff username</label>
                <input type="text" name="ems_staff_user" autoComplete="off" className="form-control" placeholder="e.g. dispatch_admin" value={username} onChange={(e) => setUsername(e.target.value)} required />
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold text-dark">Password</label>
                <input type="password" name="ems_staff_pass" autoComplete="new-password" className="form-control" placeholder="••••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>

              <button type="submit" disabled={loading} className="btn btn-forest-teal w-100 py-2">
                {loading ? 'Signing in...' : 'Sign in to command'}
              </button>
            </form>

            <div className="mt-4 pt-3 border-top">
              <div className="small text-muted text-center mb-2">Select operational role to fill credentials</div>
              <div className="d-flex justify-content-center gap-2 flex-wrap">
                <button type="button" onClick={() => fillCredentials('dispatch_admin')} className="btn btn-sm border bg-white text-dark d-flex align-items-center gap-1" style={{ borderRadius: '8px' }}>
                  <ShieldAlert size={14} style={{ color: '#0f766e' }} /><span>Dispatcher</span>
                </button>
                <button type="button" onClick={() => fillCredentials('paramedic_01')} className="btn btn-sm border bg-white text-dark d-flex align-items-center gap-1" style={{ borderRadius: '8px' }}>
                                    <Ambulance size={14} style={{ color: '#059669' }} /><span>Paramedic</span>
                </button>
                <button type="button" onClick={() => fillCredentials('er_homabay')} className="btn btn-sm border bg-white text-dark d-flex align-items-center gap-1" style={{ borderRadius: '8px' }}>
                  <Building2 size={14} style={{ color: '#dc2626' }} /><span>Hospital ER</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

