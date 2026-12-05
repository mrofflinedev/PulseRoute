import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, BedDouble, PlusCircle, Siren, Activity, UserCheck, Bell, Clock } from 'lucide-react';
import api from '../services/api';
import { connectTrackingSocket } from '../services/socket';
import { calculateNews2Score, getGoldenHourRemaining } from '../services/clinical';
import { playEmergencyChime } from '../services/sound';
import Sidebar from '../components/Sidebar';

export default function HospitalER() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState(1);
  const [wsConnected, setWsConnected] = useState(false);

  const fetchAllData = useCallback(async () => {
    try {
      const [hospRes, incRes] = await Promise.all([api.get('/hospitals/'), api.get('/dispatch/incidents/')]);
      setHospitals(hospRes.data);
      setIncidents(incRes.data);
    } catch (err) {
      console.error('Error loading ER telemetry:', err);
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

  const handleReleaseBed = async (hospitalId, bedType) => {
    try {
      await api.post(`/hospitals/${hospitalId}/release-bed/`, { bed_type: bedType });
      await fetchAllData();
    } catch {
      alert('Failed to update bed count.');
    }
  };

  const handleLogout = () => { localStorage.clear(); navigate('/'); };
  const hosp = hospitals.find((h) => h.id === Number(selectedHospitalId)) || hospitals[0] || null;
  const transfers = hosp ? incidents.filter((i) => i.destination_hospital === hosp.id) : [];
  const icuPct = hosp?.total_icu_beds > 0 ? (hosp.available_icu_beds / hosp.total_icu_beds) * 100 : 0;
  const wardPct = hosp?.total_general_beds > 0 ? (hosp.available_general_beds / hosp.total_general_beds) * 100 : 0;

  return (
    <div className="d-flex min-vh-100 bg-canvas">
      <Sidebar onLogout={handleLogout} />
      <div className="flex-grow-1 d-flex flex-column">
        <header className="bg-white border-bottom px-4 d-flex align-items-center justify-content-between" style={{ height: '60px' }}>
          <div className="small"><span className="fw-semibold text-dark">Hospital network</span><span className="text-muted mx-2">/</span><span className="text-muted">ER triage & bed inventory</span></div>
          <div className="d-flex align-items-center gap-3">
            <span className="badge bg-light text-secondary border fw-normal d-none d-sm-inline">Live workspace</span>
            <span className="badge" style={{ backgroundColor: wsConnected ? '#ecfdf5' : '#fef3c7', color: wsConnected ? '#059669' : '#d97706' }}>● {wsConnected ? 'Live sync' : 'Reconnecting'}</span>
            <Bell size={18} className="text-muted" />
            <div className="d-flex align-items-center gap-2 border-start ps-3">
              <div className="rounded-circle d-flex align-items-center justify-content-center fw-bold small" style={{ width: '32px', height: '32px', backgroundColor: '#ccfbf1', color: '#0f766e' }}>HS</div>
              <div className="lh-1"><div className="small fw-semibold text-dark">Hospital Staff</div><div className="text-muted" style={{ fontSize: '0.72rem' }}>ER Admin</div></div>
            </div>
          </div>
        </header>
        <main className="p-4 flex-grow-1">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
              <h3 className="fw-bold text-dark mb-1">{hosp ? hosp.name : 'Hospital ER telemetry'}</h3>
              <p className="text-muted small mb-0">{hosp?.location_name} · Atomic bed inventory & pre-arrival NEWS2 alerts</p>
            </div>
            <select className="form-select form-select-sm fw-medium" style={{ width: '290px' }} value={selectedHospitalId} onChange={(e) => setSelectedHospitalId(Number(e.target.value))}>
              {hospitals.map((h) => (<option key={h.id} value={h.id}>{h.name} (ICU: {h.available_icu_beds}/{h.total_icu_beds})</option>))}
            </select>
          </div>

          {hosp && (
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <div className="saas-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2"><span className="small text-muted fw-medium">Critical care (ICU)</span><div className="kpi-icon-box"><BedDouble size={17} /></div></div>
                  <div className="d-flex align-items-baseline justify-content-between mb-2">
                    <div><span className="h2 fw-bold">{hosp.available_icu_beds}</span><span className="small text-muted ms-1">/ {hosp.total_icu_beds} open</span></div>
                    <span className="badge" style={{ backgroundColor: hosp.available_icu_beds > 0 ? '#ecfdf5' : '#fee2e2', color: hosp.available_icu_beds > 0 ? '#059669' : '#dc2626' }}>{hosp.available_icu_beds > 0 ? 'Accepting ICU' : 'ICU full'}</span>
                  </div>
                  <div className="progress mb-3" style={{ height: '6px' }}><div className="progress-bar" style={{ backgroundColor: hosp.available_icu_beds > 0 ? '#0f766e' : '#dc2626', width: `${icuPct}%` }} /></div>
                  <button type="button" onClick={() => handleReleaseBed(hosp.id, 'ICU')} disabled={hosp.available_icu_beds >= hosp.total_icu_beds} className="btn btn-sm border bg-white text-dark w-100 d-flex align-items-center justify-content-center gap-1"><PlusCircle size={14} style={{ color: '#0f766e' }} /> Release 1 ICU bed</button>
                </div>
              </div>
              <div className="col-md-4">
                <div className="saas-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-2"><span className="small text-muted fw-medium">General emergency ward</span><div className="kpi-icon-box"><Building2 size={17} /></div></div>
                  <div className="d-flex align-items-baseline justify-content-between mb-2">
                    <div><span className="h2 fw-bold">{hosp.available_general_beds}</span><span className="small text-muted ms-1">/ {hosp.total_general_beds} open</span></div>
                    <span className="badge" style={{ backgroundColor: '#f0fdfa', color: '#0f766e' }}>Active ward</span>
                  </div>
                  <div className="progress mb-3" style={{ height: '6px' }}><div className="progress-bar" style={{ backgroundColor: '#14b8a6', width: `${wardPct}%` }} /></div>
                  <button type="button" onClick={() => handleReleaseBed(hosp.id, 'GENERAL')} disabled={hosp.available_general_beds >= hosp.total_general_beds} className="btn btn-sm border bg-white text-dark w-100 d-flex align-items-center justify-content-center gap-1"><PlusCircle size={14} style={{ color: '#0f766e' }} /> Release 1 ward bed</button>
                </div>
              </div>
              <div className="col-md-4">
                <div className="saas-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3"><span className="small text-muted fw-medium">On-call specialist roster</span><div className="kpi-icon-box"><UserCheck size={17} /></div></div>
                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2 small"><span className="fw-medium">Trauma surgeon</span><span className="badge" style={{ backgroundColor: hosp.has_trauma_surgeon ? '#ecfdf5' : '#f1f5f9', color: hosp.has_trauma_surgeon ? '#059669' : '#64748b' }}>{hosp.has_trauma_surgeon ? 'On duty' : 'Off-site'}</span></div>
                  <div className="d-flex justify-content-between align-items-center small"><span className="fw-medium">Emergency cardiologist</span><span className="badge" style={{ backgroundColor: hosp.has_cardiologist ? '#ecfdf5' : '#f1f5f9', color: hosp.has_cardiologist ? '#059669' : '#64748b' }}>{hosp.has_cardiologist ? 'On duty' : 'Off-site'}</span></div>
                </div>
              </div>
            </div>
          )}

          <div className="saas-card p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2"><Siren size={19} className="text-danger" /><h6 className="fw-bold text-dark mb-0">Incoming pre-arrival ambulance transfers ({transfers.length})</h6></div>
              <span className="small text-muted">Synced via live WebSocket stream</span>
            </div>
            {transfers.length === 0 ? (
              <div className="text-center text-muted small py-5 border rounded bg-light">No incoming ambulances locked to <strong>{hosp?.name}</strong> right now.</div>
            ) : (
              <div className="row g-3">
                {transfers.map((inc) => {
                  const news2 = calculateNews2Score(inc.patient_vitals || {});
                  const goldenHour = getGoldenHourRemaining(inc.created_at);
                  return (
                    <div key={inc.id} className="col-md-6">
                      <div className="border rounded-3 p-3 bg-white border-start border-4 border-danger">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="fw-bold text-dark">🚑 {inc.ambulance_plate} · PR-{1000 + inc.id}</span>
                          <span className="badge" style={{ backgroundColor: '#fee2e2', color: '#dc2626' }}>ETA {inc.eta_minutes} min</span>
                        </div>
                                                <div className="d-flex flex-wrap gap-2 mb-2 small">
                          <span className="badge bg-dark">{inc.severity}</span>
                          <span className="badge" style={{ backgroundColor: news2.bg, color: news2.color }}>NEWS2: {news2.score}</span>
                        </div>
                        <div className="rounded-3 px-3 py-2 my-2 d-flex align-items-center justify-content-between fw-bold" style={{ backgroundColor: goldenHour.urgent ? '#fee2e2' : '#f0fdfa', color: goldenHour.urgent ? '#dc2626' : '#0f766e', border: `1px solid ${goldenHour.urgent ? '#fca5a5' : '#99f6e4'}`, fontSize: '0.92rem' }}>
                          <span className="d-flex align-items-center gap-2"><Clock size={17} /><span>{goldenHour.text}</span></span>
                          <span className="text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.05em' }}>{goldenHour.urgent ? 'CRITICAL WINDOW' : 'TRAUMA TIMER'}</span>
                        </div>
                        {inc.patient_vitals && Object.keys(inc.patient_vitals).length > 0 && (
                          <div className="rounded p-2 mt-2 small border" style={{ backgroundColor: '#f7fafa' }}>
                            <div className="fw-bold mb-1 d-flex align-items-center gap-1"><Activity size={14} className="text-danger" /> Pre-arrival vitals</div>
                            <div className="row g-2 text-center my-1">
                              <div className="col-4"><div className="bg-white border rounded p-1"><div className="text-muted" style={{ fontSize: '0.68rem' }}>BP</div><div className="fw-bold">{inc.patient_vitals.bp || 'N/A'}</div></div></div>
                              <div className="col-4"><div className="bg-white border rounded p-1"><div className="text-muted" style={{ fontSize: '0.68rem' }}>PULSE</div><div className="fw-bold">{inc.patient_vitals.pulse || 'N/A'} bpm</div></div></div>
                              <div className="col-4"><div className="bg-white border rounded p-1"><div className="text-muted" style={{ fontSize: '0.68rem' }}>SpO₂</div><div className="fw-bold text-danger">{inc.patient_vitals.spo2 || 'N/A'}%</div></div></div>
                            </div>
                            {inc.patient_vitals.notes && <div className="text-muted mt-1"><strong>Notes:</strong> {inc.patient_vitals.notes}</div>}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

