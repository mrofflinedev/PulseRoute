import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PhoneCall, MapPin, Send, BedDouble, Ambulance as AmbulanceIcon } from 'lucide-react';
import api from '../services/api';
import { connectTrackingSocket } from '../services/socket';
import Navbar from '../components/Navbar';
import LiveMap from '../components/LiveMap';

const COUNTY_HUBS = [
  { name: 'All 9 Counties', coords: [-0.05, 34.6] },
  { name: 'Homa Bay', coords: [-0.5273, 34.4571] },
  { name: 'Kisumu', coords: [-0.0894, 34.772] },
  { name: 'Kakamega', coords: [0.2736, 34.7519] },
  { name: 'Migori', coords: [-1.0634, 34.4731] },
  { name: 'Bungoma', coords: [0.5695, 34.5584] },
  { name: 'Kitale', coords: [1.0157, 35.0062] },
];

export default function Dispatcher() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  const [selectedCoords, setSelectedCoords] = useState({ lat: -0.5245, lng: 34.4552 });
  const [callerPhone, setCallerPhone] = useState('0712345678');
  const [severity, setSeverity] = useState('CRITICAL');
  const [submitting, setSubmitting] = useState(false);
  const [focusCoords, setFocusCoords] = useState(null);

  const username = localStorage.getItem('username') || 'dispatch_admin';
  const role = localStorage.getItem('role') || 'DISPATCHER';

  const fetchAllData = useCallback(async () => {
    try {
      const [hospRes, ambRes, incRes] = await Promise.all([
        api.get('/hospitals/'),
        api.get('/dispatch/ambulances/'),
        api.get('/dispatch/incidents/'),
      ]);
      setHospitals(Array.isArray(hospRes.data) ? hospRes.data : hospRes.data.results || []);
      setAmbulances(Array.isArray(ambRes.data) ? ambRes.data : ambRes.data.results || []);
      setIncidents(Array.isArray(incRes.data) ? incRes.data : incRes.data.results || []);
    } catch (error) {
      console.error('Error loading regional telemetry:', error);
      console.error('Backend said:', error.response?.data || error.message);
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

  const handleDispatch = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/dispatch/incidents/create/', {
        pickup_lat: Number(selectedCoords.lat),
        pickup_lng: Number(selectedCoords.lng),
        caller_phone: callerPhone,
        severity,
      });
      console.log('DISPATCH OK:', res.data);
      await fetchAllData();
      alert('Dispatched successfully!');
    } catch (err) {
      console.log('DISPATCH ERROR:', err.response?.data || err.message);
      alert('Failed: ' + JSON.stringify(err.response?.data || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const totalOpenIcu = hospitals.reduce((sum, h) => sum + (h.available_icu_beds || 0), 0);
  const idleUnits = ambulances.filter((a) => a.status === 'IDLE' || a.status === 'AVAILABLE').length;

  return (
    <div className="d-flex flex-column vh-100">
      <Navbar role={role} username={username} wsConnected={wsConnected} onLogout={handleLogout} />

      <div className="container-fluid flex-grow-1 p-0">
        <div className="row g-0 h-100">
          <div className="col-md-4 col-lg-3 bg-white border-end sidebar-scroll p-3">
            <div className="row g-2 mb-3">
              <div className="col-6">
                <div className="bg-clinical border rounded p-2 text-center">
                  <div className="small text-muted d-flex align-items-center justify-content-center gap-1">
                    <BedDouble size={14} className="text-success" /> Open ICU Beds
                  </div>
                  <div className="h5 fw-bold text-success mb-0">{totalOpenIcu}</div>
                </div>
              </div>
              <div className="col-6">
                <div className="bg-clinical border rounded p-2 text-center">
                  <div className="small text-muted d-flex align-items-center justify-content-center gap-1">
                    <AmbulanceIcon size={14} className="text-medical-navy" /> Idle Units
                  </div>
                  <div className="h5 fw-bold text-medical-navy mb-0">
                    {idleUnits} / {ambulances.length}
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-3">
              <div className="small fw-semibold text-muted mb-1">Quick County Camera Focus</div>
              <div className="d-flex flex-wrap gap-1">
                {COUNTY_HUBS.map((hub) => (
                  <button
                    key={hub.name}
                    type="button"
                    onClick={() => setFocusCoords({ lat: hub.coords[0], lng: hub.coords[1] })}
                    className="btn btn-outline-secondary btn-sm py-0 px-2"
                    style={{ fontSize: '0.75rem' }}
                  >
                    {hub.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="card border-medical-teal shadow-sm mb-3">
              <div className="card-header bg-medical-teal text-white py-2 fw-semibold small">
                Log Emergency & Auto-Dispatch
              </div>
              <div className="card-body p-3">
                <div className="alert alert-info py-1 px-2 small mb-2">
                  <MapPin size={13} className="me-1" />
                  Click anywhere on the map to set pickup pin.
                </div>

                <form onSubmit={handleDispatch}>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label small text-muted mb-0">Latitude</label>
                      <input
                        type="text"
                        className="form-control form-control-sm bg-light"
                        value={Number(selectedCoords.lat).toFixed(5)}
                        readOnly
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small text-muted mb-0">Longitude</label>
                      <input
                        type="text"
                        className="form-control form-control-sm bg-light"
                        value={Number(selectedCoords.lng).toFixed(5)}
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="mb-2">
                    <label className="form-label small fw-semibold mb-1">
                      <PhoneCall size={13} className="me-1" /> Caller Phone
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={callerPhone}
                      onChange={(e) => setCallerPhone(e.target.value)}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold mb-1">Triage Severity</label>
                    <select
                      className="form-select form-select-sm"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                    >
                      <option value="CRITICAL">CRITICAL (Requires ICU Bed)</option>
                      <option value="MODERATE">MODERATE (General ER Ward)</option>
                      <option value="MINOR">MINOR (Outpatient Trauma)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-danger btn-sm w-100 fw-semibold d-flex align-items-center justify-content-center gap-1"
                  >
                    <Send size={14} />
                    {submitting ? 'Dispatching...' : 'Dispatch Nearest Ambulance'}
                  </button>
                </form>
              </div>
            </div>

            <h6 className="fw-bold text-medical-navy small text-uppercase mb-2">
              Active Emergency Operations ({incidents.length})
            </h6>
            {incidents.length === 0 ? (
              <div className="text-muted small text-center border rounded p-3 bg-light">
                No active emergencies. Click the map to simulate a 999/112 distress call.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {incidents.map((inc) => (
                  <div key={inc.id} className="card border-start border-4 border-danger shadow-sm">
                    <div className="card-body p-2 small">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-bold text-danger">Incident #{inc.id}</span>
                        <span className="badge bg-dark">{inc.status}</span>
                      </div>
                      <div>
                        Unit: <strong className="text-medical-navy">{inc.ambulance_plate || 'Pending'}</strong>
                      </div>
                      {inc.hospital_name && (
                        <div className="text-success fw-semibold mt-1">
                          Locked ER: {inc.hospital_name} ({inc.eta_minutes} min)
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="col-md-8 col-lg-9 p-0">
            <LiveMap
              hospitals={hospitals}
              ambulances={ambulances}
              incidents={incidents}
              onMapClick={(latlng) => setSelectedCoords(latlng)}
              focusCoords={focusCoords}
            />
          </div>
        </div>
      </div>
    </div>
  );
}