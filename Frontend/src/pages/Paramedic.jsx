import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Navigation,
  CheckCircle2,
  Play,
  Square,
  Bell,
  Activity,
  MapPin,
} from 'lucide-react';
import api from '../services/api';
import { connectTrackingSocket } from '../services/socket';
import Sidebar from '../components/Sidebar';
import LiveMap from '../components/LiveMap';

export default function Paramedic() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  const [severity, setSeverity] = useState('CRITICAL');
  const [bp, setBp] = useState('90/60');
  const [pulse, setPulse] = useState('118');
  const [spo2, setSpo2] = useState('91');
  const [notes, setNotes] = useState('Trauma patient stabilized with IV line');
  const [submitting, setSubmitting] = useState(false);
  const [simulating, setSimulating] = useState(false);

  const socketRef = useRef(null);
  const simIntervalRef = useRef(null);

  const username = localStorage.getItem('username') || 'paramedic_01';
  const role = localStorage.getItem('role') || 'Paramedic';

  const fetchAllData = useCallback(async () => {
    try {
      const [hospRes, ambRes, incRes] = await Promise.all([
        api.get('/hospitals/'),
        api.get('/dispatch/ambulances/'),
        api.get('/dispatch/incidents/'),
      ]);
      setHospitals(hospRes.data);
      setAmbulances(ambRes.data);
      setIncidents(incRes.data);
    } catch (err) {
      console.error('Error loading paramedic telemetry:', err);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    const socket = connectTrackingSocket(
      (data) => {
        if (data.event === 'GPS_UPDATE') {
          setAmbulances((prev) =>
            prev.map((amb) =>
              amb.id === data.ambulance_id
                ? { ...amb, current_lat: data.lat, current_lng: data.lng }
                : amb
            )
          );
        } else {
          fetchAllData();
        }
      },
      (status) => setWsConnected(status)
    );
    socketRef.current = socket;

    return () => {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
      socket.close();
    };
  }, [fetchAllData]);

  const activeIncident = incidents.length > 0 ? incidents[0] : null;
  const activeUnit = activeIncident
    ? ambulances.find((a) => a.id === activeIncident.assigned_ambulance)
    : ambulances[0] || null;

  const handleMapClick = (latlng) => {
    const unitId = activeUnit?.id;
    if (!unitId) return;

    setAmbulances((prev) =>
      prev.map((amb) =>
        amb.id === unitId ? { ...amb, current_lat: latlng.lat, current_lng: latlng.lng } : amb
      )
    );

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          event: 'GPS_UPDATE',
          ambulance_id: unitId,
          lat: latlng.lat,
          lng: latlng.lng,
        })
      );
    }
  };

  const handleTriageSubmit = async (e) => {
    e.preventDefault();
    if (!activeIncident) {
      alert('No active incident assigned yet. Log an emergency on Live Dispatch first.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/dispatch/incidents/${activeIncident.id}/triage/`, {
        severity,
        patient_vitals: { bp, pulse, spo2, notes },
      });
      await fetchAllData();
    } catch {
      alert('Triage submission failed. Check Django backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateDrive = () => {
    if (simulating) {
      clearInterval(simIntervalRef.current);
      setSimulating(false);
      return;
    }

    const unitId = activeUnit?.id;
    if (!unitId) return;

    let coords = activeIncident?.route_geometry;
    if (!Array.isArray(coords) || coords.length < 2) {
      const startLat = parseFloat(activeUnit.current_lat || -0.5273);
      const startLng = parseFloat(activeUnit.current_lng || 34.4571);
      const destHosp = hospitals.find((h) => h.id === activeIncident?.destination_hospital) || hospitals[0];
      const endLat = parseFloat(destHosp?.latitude || -0.5236);
      const endLng = parseFloat(destHosp?.longitude || 34.4581);

      coords = Array.from({ length: 15 }, (_, idx) => {
        const t = (idx + 1) / 15;
        return [startLat + (endLat - startLat) * t, startLng + (endLng - startLng) * t];
      });
    }

    setSimulating(true);
    const stepSize = Math.max(1, Math.floor(coords.length / 15));
    let index = 0;

    simIntervalRef.current = setInterval(() => {
      if (index >= coords.length) {
        clearInterval(simIntervalRef.current);
        setSimulating(false);
        return;
      }

      const [lat, lng] = coords[index];
      setAmbulances((prev) =>
        prev.map((amb) => (amb.id === unitId ? { ...amb, current_lat: lat, current_lng: lng } : amb))
      );

      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            event: 'GPS_UPDATE',
            ambulance_id: unitId,
            lat,
            lng,
          })
        );
      }
      index += stepSize;
    }, 900);
  };

  const handleCompleteHandover = async () => {
    if (!activeIncident) {
      alert('No active incident to complete handover for.');
      return;
    }
    if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    setSimulating(false);
    try {
      await api.post(`/dispatch/incidents/${activeIncident.id}/complete/`);
      await fetchAllData();
    } catch {
      alert('Failed to complete patient handover.');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div className="d-flex min-vh-100 bg-canvas">
      <Sidebar onLogout={handleLogout} />

      <div className="flex-grow-1 d-flex flex-column">
        <header className="bg-white border-bottom px-4 d-flex align-items-center justify-content-between" style={{ height: '60px' }}>
          <div className="small">
            <span className="fw-semibold text-dark">Ambulance fleet</span>
            <span className="text-muted mx-2">/</span>
            <span className="text-muted">Field paramedic terminal</span>
          </div>

          <div className="d-flex align-items-center gap-3">
            <span className="badge bg-light text-secondary border fw-normal">Live workspace</span>
            <span className="badge" style={{ backgroundColor: wsConnected ? '#ecfdf5' : '#fef3c7', color: wsConnected ? '#059669' : '#d97706' }}>
              ● {wsConnected ? 'Live sync' : 'Reconnecting'}
            </span>
            <Bell size={18} className="text-muted" />
            <div className="d-flex align-items-center gap-2 border-start ps-3">
              <div className="rounded-circle d-flex align-items-center justify-content-center fw-bold small" style={{ width: '32px', height: '32px', backgroundColor: '#ccfbf1', color: '#0f766e' }}>
                {username.slice(0, 2).toUpperCase()}
              </div>
              <div className="lh-1">
                <div className="small fw-semibold text-dark">{username}</div>
                <div className="text-muted text-capitalize" style={{ fontSize: '0.72rem' }}>{role}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 flex-grow-1">
          <div className="mb-4">
            <h3 className="fw-bold text-dark mb-1">Field paramedic triage & telemetry</h3>
            <p className="text-muted small mb-0">
              Record patient vitals, lock an open ICU bed, simulate road transit, and hand over to the ER.
            </p>
          </div>

          <div className="row g-3">
            <div className="col-lg-5 d-flex flex-column gap-3">
              {/* 1. Active Mission & Drive / Handover Controls */}
              <div className="saas-card p-3 border-start border-4 border-danger">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fw-bold text-danger small d-flex align-items-center gap-1">
                    <HeartPulse size={16} />
                    {activeIncident ? `MISSION PR-${1000 + activeIncident.id}` : 'STANDBY UNIT'}
                  </span>
                  <span className="badge" style={{ backgroundColor: '#f0fdfa', color: '#0f766e' }}>
                    UNIT: {activeIncident?.ambulance_plate || activeUnit?.plate_number || 'KDG 101A'}
                  </span>
                </div>

                {activeIncident ? (
                  <div className="small mb-3">
                    <div className="text-dark">Caller: <strong>{activeIncident.caller_phone}</strong></div>
                    <div className="text-success fw-semibold mt-1">
                      <Navigation size={13} className="me-1" />
                      {activeIncident.hospital_name
                        ? `Destination ER: ${activeIncident.hospital_name} (${activeIncident.eta_minutes} min)`
                        : 'Scene pinned on map · Ready for vitals'}
                    </div>
                  </div>
                ) : (
                  <div className="small text-muted mb-3">
                    No active dispatch assigned yet. Log an emergency on <strong>Live dispatch</strong> or test live drive below.
                  </div>
                )}

                <div className="d-grid gap-2">
                  <button
                    type="button"
                    onClick={handleSimulateDrive}
                    className={`btn btn-sm d-flex align-items-center justify-content-center gap-1 ${
                                            simulating ? 'btn-warning fw-semibold' : 'btn-forest-teal'
                    }`}
                  >
                    {simulating ? <Square size={14} /> : <Play size={14} />}
                    {simulating ? 'Stop live road drive' : 'Simulate live road drive'}
                  </button>

                  <button
                    type="button"
                    onClick={handleCompleteHandover}
                    disabled={!activeIncident}
                    className="btn btn-outline-success btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1"
                  >
                    <CheckCircle2 size={15} />
                    Complete patient handover at ER
                  </button>
                </div>
              </div>

              {/* 2. Patient Vitals & Triage Form */}
              <div className="saas-card p-3">
                <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                  <Activity size={17} style={{ color: '#0f766e' }} />
                  Patient vitals & ICU bed lock
                </h6>

                <form onSubmit={handleTriageSubmit}>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold mb-1">Clinical severity</label>
                    <select
                      className="form-select form-select-sm"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                    >
                      <option value="CRITICAL">CRITICAL (Locks ICU Bed)</option>
                      <option value="MODERATE">MODERATE (Locks General Ward)</option>
                      <option value="MINOR">MINOR (Outpatient)</option>
                    </select>
                  </div>

                  <div className="row g-2 mb-2">
                    <div className="col-4">
                      <label className="form-label small text-muted mb-0">BP (mmHg)</label>
                      <input type="text" className="form-control form-control-sm" value={bp} onChange={(e) => setBp(e.target.value)} required />
                    </div>
                    <div className="col-4">
                      <label className="form-label small text-muted mb-0">Pulse (bpm)</label>
                      <input type="text" className="form-control form-control-sm" value={pulse} onChange={(e) => setPulse(e.target.value)} required />
                    </div>
                    <div className="col-4">
                      <label className="form-label small text-muted mb-0">SpO₂ (%)</label>
                      <input type="text" className="form-control form-control-sm" value={spo2} onChange={(e) => setSpo2(e.target.value)} required />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold mb-1">Clinical notes</label>
                    <textarea rows="2" className="form-control form-control-sm" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </div>

                  <button type="submit" disabled={submitting || !activeIncident} className="btn btn-forest-teal btn-sm w-100 py-2">
                    {submitting ? 'Matching nearest ICU...' : 'Submit vitals & lock ICU bed'}
                  </button>
                </form>
              </div>
            </div>

            {/* Right Interactive Map Card */}
            <div className="col-lg-7">
              <div className="saas-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <span className="fw-bold text-dark me-2">Live ambulance route telemetry</span>
                    <span className="small text-muted">
                      <MapPin size={13} className="me-1" />Click anywhere on map to move unit pin
                    </span>
                  </div>
                  <span className="badge fw-medium px-2 py-1" style={{ backgroundColor: '#f0fdfa', color: '#0f766e' }}>
                    OSRM active routing
                  </span>
                </div>

                <LiveMap
                  hospitals={hospitals}
                  ambulances={ambulances}
                  incidents={incidents}
                  onMapClick={handleMapClick}
                  focusCoords={
                    activeIncident
                      ? [parseFloat(activeIncident.pickup_lat), parseFloat(activeIncident.pickup_lng)]
                      : null
                  }
                />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

