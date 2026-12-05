import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  Building2,
  MapPin,
  Plus,
  Bell,
  Layers,
  X,
  Send,
} from 'lucide-react';
import api from '../services/api';
import { connectTrackingSocket } from '../services/socket';
import Sidebar from '../components/Sidebar';
import LiveMap from '../components/LiveMap';

const COUNTY_OPTIONS = [
  { name: 'All 9 counties', coords: [-0.05, 34.6] },
  { name: 'Homa Bay', coords: [-0.5273, 34.4571] },
  { name: 'Kisumu', coords: [-0.0894, 34.772] },
  { name: 'Kakamega', coords: [0.2736, 34.7519] },
  { name: 'Migori', coords: [-1.0634, 34.4731] },
  { name: 'Siaya', coords: [0.0612, 34.2882] },
  { name: 'Vihiga', coords: [0.0768, 34.7223] },
  { name: 'Busia', coords: [0.4608, 34.1115] },
  { name: 'Bungoma', coords: [0.5695, 34.5584] },
  { name: 'Trans Nzoia (Kitale)', coords: [1.0157, 35.0062] },
];

export default function Dispatcher() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  const [selectedCounty, setSelectedCounty] = useState('All 9 counties');
  const [focusCoords, setFocusCoords] = useState(null);
  const [incidentFilter, setIncidentFilter] = useState('ALL');

  // Log Emergency Drawer/Modal State
  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState({ lat: -0.5245, lng: 34.4552 });
  const [callerPhone, setCallerPhone] = useState('0712345678');
  const [severity, setSeverity] = useState('CRITICAL');
  const [submitting, setSubmitting] = useState(false);

  const username = localStorage.getItem('username') || 'A. Otieno';
  const role = localStorage.getItem('role') || 'Dispatcher';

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
      console.error('Error loading regional telemetry:', err);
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

    return () => socket.close();
  }, [fetchAllData]);

  const handleCountyChange = (e) => {
    const chosen = COUNTY_OPTIONS.find((c) => c.name === e.target.value);
    setSelectedCounty(e.target.value);
    if (chosen) {
      setFocusCoords([...chosen.coords]);
    }
  };

  const handleMapClick = (latlng) => {
    setSelectedCoords(latlng);
    setShowLogModal(true);
  };

  const handleDispatch = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/dispatch/incidents/create/', {
        pickup_lat: Number(selectedCoords.lat).toFixed(6),
        pickup_lng: Number(selectedCoords.lng).toFixed(6),
        caller_phone: callerPhone,
        severity,
      });
      await fetchAllData();
      setShowLogModal(false);
    } catch (err) {
      alert('Failed to dispatch incident. Ensure Django backend is running.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  // KPI Calculations
  const criticalCount = incidents.filter((i) => i.severity === 'CRITICAL').length;
  const unassignedCount = incidents.filter((i) => !i.assigned_ambulance).length;
  const idleUnits = ambulances.filter((a) => a.status === 'IDLE').length;
  const busyUnits = ambulances.length - idleUnits;
  const totalOpenIcu = hospitals.reduce((sum, h) => sum + h.available_icu_beds, 0);

  const filteredIncidents = incidents.filter((inc) => {
    if (incidentFilter === 'CRITICAL') return inc.severity === 'CRITICAL';
    if (incidentFilter === 'UNASSIGNED') return !inc.assigned_ambulance;
    return true;
  });

  const padZero = (num) => String(num).padStart(2, '0');

  return (
    <div className="d-flex min-vh-100 bg-canvas">
      {/* Left Forest-Teal Sidebar */}
      <Sidebar onLogout={handleLogout} />

      {/* Main Content Area */}
      <div className="flex-grow-1 d-flex flex-column">
        {/* Top White Utility Header */}
        <header className="bg-white border-bottom px-4 d-flex align-items-center justify-content-between" style={{ height: '60px' }}>
          <div className="d-flex align-items-center gap-2 small">
            <span className="fw-semibold text-dark">Central dispatch</span>
            <span className="text-muted">/</span>
            <span className="text-muted">Regional command</span>
          </div>

          <div className="d-flex align-items-center gap-3">
            <span className="badge bg-light text-secondary border px-2 py-1 fw-normal">
              Live workspace
            </span>

            <span
              className="badge d-flex align-items-center gap-1 px-2 py-1"
              style={{
                backgroundColor: wsConnected ? '#ecfdf5' : '#fef3c7',
                color: wsConnected ? '#059669' : '#d97706',
                border: `1px solid ${wsConnected ? '#a7f3d0' : '#fde68a'}`,
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: wsConnected ? '#10b981' : '#f59e0b',
                }}
              />
              {wsConnected ? 'Live sync' : 'Reconnecting'}
            </span>

            <Bell size={18} className="text-muted" />

            <div className="d-flex align-items-center gap-2 border-start ps-3">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center fw-bold small"
                style={{ width: '32px', height: '32px', backgroundColor: '#ccfbf1', color: '#0f766e' }}
              >
                {username.slice(0, 2).toUpperCase()}
              </div>
              <div className="lh-1">
                <div className="small fw-semibold text-dark">{username}</div>
                <div className="text-muted text-capitalize" style={{ fontSize: '0.72rem' }}>
                  {role}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Body */}
        <main className="p-4 flex-grow-1">
          {/* Page Header & Action Controls */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
              <h3 className="fw-bold text-dark mb-1">Regional dispatch</h3>
              <p className="text-muted small mb-0">One connected network. Every second counts.</p>
            </div>

            <div className="d-flex align-items-center gap-2">
              <div className="input-group input-group-sm" style={{ width: '190px' }}>
                <span className="input-group-text bg-white border-end-0">
                  <MapPin size={14} className="text-muted" />
                </span>
                <select
                  className="form-select border-start-0 fw-medium"
                  value={selectedCounty}
                  onChange={handleCountyChange}
                >
                  {COUNTY_OPTIONS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowLogModal(true)}
                className="btn btn-forest-teal btn-sm px-3 py-2 d-flex align-items-center gap-1 shadow-sm"
              >
                <Plus size={16} />
                <span>Log emergency</span>
              </button>
            </div>
          </div>

          {/* 4-Column KPI Row */}
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3">
              <div className="saas-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small text-muted fw-medium">Active incidents</span>
                  <div className="kpi-icon-box">
                    <Activity size={17} />
                  </div>
                </div>
                <div className="d-flex align-items-baseline gap-2">
                  <span className="h2 fw-bold mb-0">{padZero(incidents.length)}</span>
                  <span className="small text-muted">{criticalCount} require critical care</span>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-3">
              <div className="saas-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small text-muted fw-medium">Ambulances on duty</span>
                  <div className="kpi-icon-box">
                    <Ambulance size={17} />
                  </div>
                </div>
                <div className="d-flex align-items-baseline gap-2">
                  <span className="h2 fw-bold mb-0">{padZero(ambulances.length)}</span>
                  <span className="small text-muted">
                    {idleUnits} idle · {busyUnits} on assignment
                  </span>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-3">
              <div className="saas-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small text-muted fw-medium">Available ICU beds</span>
                  <div className="kpi-icon-box"><Building2 size={17} /></div>
                </div>
                <div className="d-flex align-items-baseline gap-2">
                  <span className="h2 fw-bold mb-0">{padZero(totalOpenIcu)}</span>
                  <span className="small text-muted">Across {hospitals.length} facilities</span>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-3">
              <div className="saas-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small text-muted fw-medium">Counties connected</span>
                  <div className="kpi-icon-box"><MapPin size={17} /></div>
                </div>
                <div className="d-flex align-items-baseline gap-2">
                  <span className="h2 fw-bold mb-0">09</span>
                  <span className="small text-muted">All facilities reporting</span>
                </div>
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-lg-8">
              <div className="saas-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <span className="fw-bold text-dark me-2">Live regional map</span>
                    <span className="small text-muted">{hospitals.length} facilities · {ambulances.length} units (Click map to log)</span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge fw-medium px-2 py-1" style={{ backgroundColor: '#f0fdfa', color: '#0f766e' }}>All resources</span>
                    <Layers size={16} className="text-muted" />
                  </div>
                </div>

                <LiveMap
                  hospitals={hospitals}
                  ambulances={ambulances}
                  incidents={incidents}
                  onMapClick={handleMapClick}
                  focusCoords={focusCoords}
                />
              </div>
            </div>

            <div className="col-lg-4">
              <div className="saas-card p-3 h-100 d-flex flex-column">
                <h6 className="fw-bold text-dark mb-3">Active incidents</h6>

                <div className="d-flex gap-3 border-bottom pb-2 mb-3 small">
                  <button type="button" onClick={() => setIncidentFilter('ALL')} className={`btn btn-link btn-sm p-0 text-decoration-none ${incidentFilter === 'ALL' ? 'fw-bold text-dark' : 'text-muted'}`}>
                    All incidents
                  </button>
                  <button type="button" onClick={() => setIncidentFilter('CRITICAL')} className={`btn btn-link btn-sm p-0 text-decoration-none ${incidentFilter === 'CRITICAL' ? 'fw-bold text-dark' : 'text-muted'}`}>
                    Critical {criticalCount}
                  </button>
                  <button type="button" onClick={() => setIncidentFilter('UNASSIGNED')} className={`btn btn-link btn-sm p-0 text-decoration-none ${incidentFilter === 'UNASSIGNED' ? 'fw-bold text-dark' : 'text-muted'}`}>
                    Unassigned {unassignedCount}
                  </button>
                </div>

                <div className="d-flex flex-column gap-2 overflow-auto" style={{ maxHeight: '430px' }}>
                  {filteredIncidents.length === 0 ? (
                    <div className="text-center text-muted small py-5 border rounded bg-light">
                      No incidents in this view. Click <strong>+ Log emergency</strong> or click any point on the map.
                    </div>
                  ) : (
                    filteredIncidents.map((inc) => (
                      <div key={inc.id} className="border rounded-3 p-3 bg-white">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-bold text-dark small">PR-{1000 + inc.id}</span>
                          <span className="badge" style={{ backgroundColor: inc.severity === 'CRITICAL' ? '#fee2e2' : '#fef3c7', color: inc.severity === 'CRITICAL' ? '#dc2626' : '#d97706' }}>
                            {inc.severity}
                          </span>
                        </div>
                        <div className="small fw-medium text-dark mb-1">Emergency Call · {inc.caller_phone}</div>
                        <div className="small text-muted mb-2">
                          <strong className="text-dark">{inc.ambulance_plate || 'Assigning...'}</strong> · {inc.status}
                        </div>
                        {inc.hospital_name && (
                          <div className="small fw-semibold px-2 py-1 rounded d-inline-block" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
                            {inc.hospital_name} · {inc.eta_minutes ? `ETA ${inc.eta_minutes} min` : 'ICU bed reserved'}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {showLogModal && (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 1050 }}>
          <div className="saas-card p-4" style={{ width: '100%', maxWidth: '420px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Log regional emergency</h5>
              <button type="button" onClick={() => setShowLogModal(false)} className="btn btn-sm btn-light"><X size={18} /></button>
            </div>

            <form onSubmit={handleDispatch}>
              <div className="row g-2 mb-3">
                <div className="col-6">
                  <label className="form-label small text-muted mb-1">Pickup Latitude</label>
                  <input type="text" className="form-control form-control-sm bg-light" value={Number(selectedCoords.lat).toFixed(5)} readOnly />
                </div>
                <div className="col-6">
                  <label className="form-label small text-muted mb-1">Pickup Longitude</label>
                  <input type="text" className="form-control form-control-sm bg-light" value={Number(selectedCoords.lng).toFixed(5)} readOnly />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold mb-1">Caller Phone Number</label>
                <input type="text" className="form-control form-control-sm" value={callerPhone} onChange={(e) => setCallerPhone(e.target.value)} required />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold mb-1">Triage Severity</label>
                <select className="form-select form-select-sm" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="CRITICAL">CRITICAL (Locks ICU Bed)</option>
                  <option value="MODERATE">MODERATE (General Ward)</option>
                  <option value="MINOR">MINOR (Outpatient)</option>
                </select>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button type="button" onClick={() => setShowLogModal(false)} className="btn btn-light btn-sm px-3">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-forest-teal btn-sm px-3 d-flex align-items-center gap-1">
                  <Send size={14} /> {submitting ? 'Dispatching...' : 'Dispatch nearest unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
