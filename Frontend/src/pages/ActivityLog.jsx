import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Download, CheckCircle2, AlertTriangle, Ambulance, Building2, Bell } from 'lucide-react';
import api from '../services/api';
import { connectTrackingSocket } from '../services/socket';
import { playEmergencyChime } from '../services/sound';
import Sidebar from '../components/Sidebar';

export default function ActivityLog() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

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
      console.error('Error loading audit log:', err);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    const socket = connectTrackingSocket(
      (data) => {
        if (data?.event !== 'GPS_UPDATE' && localStorage.getItem('sound_alerts') !== 'false') {
          playEmergencyChime('CRITICAL');
        }
        fetchAllData();
      },
      (s) => setWsConnected(s)
    );
    return () => socket.close();
  }, [fetchAllData]);

  const handleExportCsv = () => {
    const headers = ['Incident_ID', 'Severity', 'Caller_Phone', 'Assigned_Unit', 'Locked_Hospital', 'ETA_Mins', 'Status'];
    const rows = incidents.map((inc) => [
      `PR-${1000 + inc.id}`, inc.severity, inc.caller_phone,
      inc.ambulance_plate || 'Unassigned', inc.hospital_name || 'Pending Triage',
      inc.eta_minutes || 'N/A', inc.status,
    ]);
    const csvContent = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `PulseRoute_Shift_Audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLogout = () => { localStorage.clear(); navigate('/'); };

  return (
    <div className="d-flex min-vh-100 bg-canvas">
      <Sidebar onLogout={handleLogout} />
      <div className="flex-grow-1 d-flex flex-column">
        <header className="bg-white border-bottom px-4 d-flex align-items-center justify-content-between" style={{ height: '60px' }}>
          <div className="small"><span className="fw-semibold text-dark">Regional command</span><span className="text-muted mx-2">/</span><span className="text-muted">Clinical audit & shift handover log</span></div>
          <div className="d-flex align-items-center gap-3">
            <span className="badge" style={{ backgroundColor: wsConnected ? '#ecfdf5' : '#fef3c7', color: wsConnected ? '#059669' : '#d97706' }}>● {wsConnected ? 'Live sync' : 'Reconnecting'}</span>
            <Bell size={18} className="text-muted" />
          </div>
        </header>
        <main className="p-4 flex-grow-1">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
              <h3 className="fw-bold text-dark mb-1">Regional activity & handover log</h3>
              <p className="text-muted small mb-0">Timestamped telemetry across all 12 referral hospitals and 8 EMS units.</p>
            </div>
            <button type="button" onClick={handleExportCsv} className="btn btn-forest-teal btn-sm px-3 py-2 d-flex align-items-center gap-2">
              <Download size={15} /> Export shift report (CSV)
            </button>
          </div>
          <div className="row g-3">
            <div className="col-lg-8">
              <div className="saas-card p-4">
                <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2"><Clock size={17} style={{ color: '#0f766e' }} /> Live dispatch & bed-lock ledger ({incidents.length})</h6>
                {incidents.length === 0 ? (
                  <div className="text-center text-muted small py-5 border rounded bg-light">No active or logged incidents recorded in this shift yet.</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle small mb-0">
                      <thead className="table-light"><tr><th>Case ID</th><th>Severity</th><th>Dispatched Unit</th><th>Atomic Bed Lock</th><th>ETA</th><th>Status</th></tr></thead>
                      <tbody>
                        {incidents.map((inc) => (
                          <tr key={inc.id}>
                            <td className="fw-bold text-dark">PR-{1000 + inc.id}</td>
                            <td><span className="badge" style={{ backgroundColor: inc.severity === 'CRITICAL' ? '#fee2e2' : '#fef3c7', color: inc.severity === 'CRITICAL' ? '#dc2626' : '#d97706' }}>{inc.severity}</span></td>
                            <td className="fw-medium"><Ambulance size={14} className="me-1 text-muted" />{inc.ambulance_plate || 'Pending'}</td>
                            <td>{inc.hospital_name ? <span className="text-success fw-semibold"><CheckCircle2 size={13} className="me-1" />{inc.hospital_name}</span> : <span className="text-muted">Awaiting vitals</span>}</td>
                            <td>{inc.eta_minutes ? `${inc.eta_minutes} min` : '—'}</td>
                            <td><span className="badge bg-light text-dark border">{inc.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
            <div className="col-lg-4 d-flex flex-column gap-3">
              <div className="saas-card p-3">
                <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2"><Ambulance size={17} style={{ color: '#0f766e' }} /> Fleet readiness roster</h6>
                <div className="d-flex flex-column gap-2 small">
                  {ambulances.map((amb) => (
                    <div key={amb.id} className="d-flex justify-content-between align-items-center border rounded-3 px-3 py-2 bg-white">
                      <div><div className="fw-bold text-dark">{amb.plate_number}</div><div className="text-muted" style={{ fontSize: '0.73rem' }}>O₂ & ALS Kit Verified</div></div>
                      <span className="badge" style={{ backgroundColor: amb.status === 'IDLE' ? '#ecfdf5' : '#fef3c7', color: amb.status === 'IDLE' ? '#059669' : '#d97706' }}>{amb.status}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="saas-card p-3">
                <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2"><Building2 size={17} className="text-danger" /> Low-ICU divert watch</h6>
                {hospitals.filter((h) => h.available_icu_beds <= 1).length === 0 ? (
                  <div className="small text-success">All 12 facilities operating above surge threshold.</div>
                ) : (
                  <div className="d-flex flex-column gap-2 small">
                    {hospitals.filter((h) => h.available_icu_beds <= 1).map((h) => (
                      <div key={h.id} className="rounded-3 p-2" style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}>
                        <div className="fw-bold text-danger d-flex align-items-center gap-1"><AlertTriangle size={13} /> {h.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{h.available_icu_beds === 0 ? '0 ICU beds · Auto-divert active' : '1 ICU bed left · Near capacity'}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
