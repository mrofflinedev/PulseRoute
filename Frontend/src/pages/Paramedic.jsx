import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartPulse, Navigation, CheckCircle2, Play, Square, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { connectTrackingSocket } from '../services/socket';
import Navbar from '../components/Navbar';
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
  const role = localStorage.getItem('role') || 'PARAMEDIC';

  const fetchAllData = useCallback(async () => {
    try {
      const [hospRes, ambRes, incRes] = await Promise.all([
        api.get('/hospitals/'),
        api.get('/dispatch/ambulances/'),
        api.get('/dispatch/incidents/'),
      ]);
      setHospitals(Array.isArray(hospRes.data) ? hospRes.data : hospRes.data.results || []);
      setAmbulances(Array.isArray(ambRes.data) ? ambRes.data : ambRes.data.results || []);
      const incList = Array.isArray(incRes.data) ? incRes.data : incRes.data.results || [];
      setIncidents(incList);
    } catch (error) {
      console.error('Error loading paramedic telemetry:', error);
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

  const activeIncident = incidents.find((i) => i.status !== 'COMPLETED' && i.status !== 'CLOSED') || incidents[0] || null;

  const handleTriageSubmit = async (e) => {
    e.preventDefault();
    console.log('BUTTON CLICKED!', activeIncident);
    if (!activeIncident) {
      alert('No active incident found!');
      return;
    }
    if (!activeIncident.id) {
      alert('Incident has no ID! Data: ' + JSON.stringify(activeIncident));
      return;
    }
    const url = `/dispatch/incidents/${activeIncident.id}/triage/`;
    console.log('SENDING POST TO:', url);
    setSubmitting(true);
    try {
      const res = await api.post(url, {
        severity,
        patient_vitals: { bp, pulse: Number(pulse), spo2: Number(spo2), notes },
      });
      console.log('TRIAGE SUCCESS:', res.data);
      alert('Triage submitted! Bed locked.');
      await fetchAllData();
    } catch (err) {
      console.error('TRIAGE FAILED:', err.response?.status, err.response?.data, err.message);
      alert(`Triage failed: ${err.response?.status} - ${JSON.stringify(err.response?.data || err.message)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateDrive = () => {
    if (!activeIncident) return;

    // 1. Try OSRM route first
    let coords = Array.isArray(activeIncident.route_geometry) ? activeIncident.route_geometry : [];

    // 2. FALLBACK: If no OSRM route, build straight line Pickup -> Hospital
    if (coords.length < 2) {
      console.log('No OSRM route, using fallback straight line', activeIncident);
      const startLat = Number(activeIncident.pickup_lat);
      const startLng = Number(activeIncident.pickup_lng);
      const endLat = Number(activeIncident.hospital_lat || activeIncident.hospital_latitude || startLat + 0.05);
      const endLng = Number(activeIncident.hospital_lng || activeIncident.hospital_longitude || startLng + 0.05);

      if (!startLat || !startLng) {
        alert('No pickup GPS found for this incident.');
        return;
      }
      coords = [];
      for (let i = 0; i <= 20; i++) {
        coords.push([startLat + (endLat - startLat) * (i / 20), startLng + (endLng - startLng) * (i / 20)]);
      }
    }

    if (simulating) {
      clearInterval(simIntervalRef.current);
      setSimulating(false);
      return;
    }

    setSimulating(true);
    const stepSize = Math.max(1, Math.floor(coords.length / 20));
    let index = 0;

    simIntervalRef.current = setInterval(() => {
      if (index >= coords.length) {
        clearInterval(simIntervalRef.current);
        setSimulating(false);
        return;
      }
      const [lat, lng] = coords[index];
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({
          event: 'GPS_UPDATE',
          ambulance_id: activeIncident.assigned_ambulance,
          lat,
          lng,
        }));
      }
      index += stepSize;
    }, 1000);
  };

  const handleCompleteHandover = async () => {
    if (!activeIncident) return;
    if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    setSimulating(false);

    console.log('HANDOVER TRYING FOR:', activeIncident.id);

    // Try 1: POST /complete/
    try {
      const res = await api.post(`/dispatch/incidents/${activeIncident.id}/complete/`);
      console.log('HANDOVER SUCCESS:', res.data);
      alert('Handover complete! Patient delivered to ER.');
      await fetchAllData();
      return;
    } catch (err1) {
      console.error('HANDOVER TRY 1 FAILED:', err1.response?.status, err1.response?.data);
    }

    // Try 2: PATCH status = COMPLETED
    try {
      const res = await api.patch(`/dispatch/incidents/${activeIncident.id}/`, { status: 'COMPLETED' });
      console.log('HANDOVER PATCH SUCCESS:', res.data);
      alert('Handover complete! Patient delivered to ER.');
      await fetchAllData();
      return;
    } catch (err2) {
      console.error('HANDOVER TRY 2 FAILED:', err2.response?.status, err2.response?.data);
    }

    // Try 3: POST with status in body
    try {
      const res = await api.post(`/dispatch/incidents/${activeIncident.id}/complete/`, { status: 'COMPLETED' });
      console.log('HANDOVER TRY 3 SUCCESS:', res.data);
      alert('Handover complete!');
      await fetchAllData();
      return;
    } catch (err3) {
      console.error('HANDOVER ALL FAILED:', err3.response?.status, err3.response?.data);
      alert(`Handover failed: ${err3.response?.status} - ${JSON.stringify(err3.response?.data || err3.message)}`);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div className="d-flex flex-column vh-100">
      <Navbar role={role} username={username} wsConnected={wsConnected} onLogout={handleLogout} />
      <div className="container-fluid flex-grow-1 p-0">
        <div className="row g-0 h-100">
          <div className="col-md-5 col-lg-4 bg-white border-end sidebar-scroll p-3">
            <h5 className="fw-bold text-medical-navy mb-3 d-flex align-items-center gap-2">
              <HeartPulse className="text-danger" size={22} />
              Field Paramedic Terminal
            </h5>
            {!activeIncident ? (
              <div className="alert alert-secondary small">
                No active dispatch assigned right now. Switch to <strong>Dispatch Command</strong> and click the map to log an emergency call.
              </div>
            ) : (
              <>
                <div className="card border-danger mb-3 shadow-sm">
                  <div className="card-header bg-danger text-white py-2 d-flex justify-content-between align-items-center small fw-bold">
                    <span>ACTIVE RESCUE #{activeIncident.id}</span>
                    <span>UNIT: {activeIncident.ambulance_plate}</span>
                  </div>
                  <div className="card-body p-3 small">
                    <div>Caller Phone: <strong>{activeIncident.caller_phone}</strong></div>
                    <div>
                      Pickup GPS: {Number(activeIncident.pickup_lat).toFixed(4)}, {Number(activeIncident.pickup_lng).toFixed(4)}
                    </div>
                    <div className="mt-1">
                      Mission Status: <span className="badge bg-medical-navy">{activeIncident.status}</span>
                    </div>
                  </div>
                </div>

                {activeIncident.hospital_name && (
                  <div className="card border-success mb-3 shadow-sm">
                    <div className="card-header bg-success text-white py-2 small fw-bold d-flex align-items-center gap-1">
                      <Navigation size={15} /> Atomic Bed Lock Confirmed
                    </div>
                    <div className="card-body p-3 small">
                      <div className="fw-bold text-success fs-6">{activeIncident.hospital_name}</div>
                      <div className="text-muted mb-2">
                        OSRM Driving ETA: <strong>{activeIncident.eta_minutes} mins</strong>
                      </div>
                      <div className="alert alert-light border py-1 px-2 text-muted mb-3" style={{ fontSize: '0.75rem' }}>
                        <AlertTriangle size={13} className="text-warning me-1" />
                        Triage Engine bypassed 0-ICU hospitals and atomically reserved 1 bed.
                      </div>
                      <div className="d-grid gap-2">
                        <button type="button" onClick={handleSimulateDrive} className={`btn btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1 ${simulating ? 'btn-warning' : 'bg-medical-navy text-white'}`}>
                          {simulating ? <Square size={14} /> : <Play size={14} />}
                          {simulating ? 'Stop GPS Simulation' : 'Simulate Live Road Drive'}
                        </button>
                        <button type="button" onClick={handleCompleteHandover} className="btn btn-outline-success btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1">
                          <CheckCircle2 size={15} />
                          Complete Patient Handover at ER
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="card border-medical-teal shadow-sm">
                  <div className="card-header bg-medical-teal text-white py-2 small fw-semibold">
                    Submit Field Vitals & Lock Nearest ICU
                  </div>
                  <div className="card-body p-3">
                    <form onSubmit={handleTriageSubmit}>
                      <div className="mb-2">
                        <label className="form-label small fw-semibold mb-1">Clinical Severity</label>
                        <select className="form-select form-select-sm" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                          <option value="CRITICAL">CRITICAL (Locks ICU Bed)</option>
                          <option value="MODERATE">MODERATE (Locks General Ward)</option>
                          <option value="MINOR">MINOR (Outpatient)</option>
                        </select>
                      </div>
                      <div className="row g-2 mb-2">
                        <div className="col-4">
                          <label className="form-label small text-muted mb-0">Blood Pressure</label>
                          <input type="text" className="form-control form-control-sm" value={bp} onChange={(e) => setBp(e.target.value)} required />
                        </div>
                        <div className="col-4">
                          <label className="form-label small text-muted mb-0">Pulse</label>
                          <input type="number" className="form-control form-control-sm" value={pulse} onChange={(e) => setPulse(e.target.value)} required />
                        </div>
                        <div className="col-4">
                          <label className="form-label small text-muted mb-0">SpO2</label>
                          <input type="number" className="form-control form-control-sm" value={spo2} onChange={(e) => setSpo2(e.target.value)} required />
                        </div>
                      </div>
                      <div className="mb-3">
                        <label className="form-label small fw-semibold mb-1">Clinical Notes</label>
                        <textarea className="form-control form-control-sm" rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} required />
                      </div>
                      <button type="submit" disabled={submitting} className="btn bg-medical-teal text-white btn-sm w-100 fw-semibold">
                        {submitting ? 'Submitting...' : 'Submit Vitals & Lock Hospital Bed'}
                      </button>
                    </form>
                  </div>
                </div>
              </>
            )}
          </div>
          <div className="col-md-7 col-lg-8 p-0">
            <LiveMap hospitals={hospitals} ambulances={ambulances} incidents={incidents} />
          </div>
        </div>
      </div>
    </div>
  );
}