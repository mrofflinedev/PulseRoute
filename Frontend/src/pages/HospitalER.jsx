import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, BedDouble, PlusCircle, Siren, UserCheck } from 'lucide-react';
import api from '../services/api';
import { connectTrackingSocket } from '../services/socket';
import Navbar from '../components/Navbar';

export default function HospitalER() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState(1);
  const [wsConnected, setWsConnected] = useState(false);

  const username = localStorage.getItem('username') || 'er_homabay';
  const role = localStorage.getItem('role') || 'HOSPITAL_ADMIN';

  const fetchAllData = useCallback(async () => {
    try {
      const [hospRes, incRes] = await Promise.all([
        api.get('/hospitals/'),
        api.get('/dispatch/incidents/'),
      ]);
      setHospitals(hospRes.data);
      setIncidents(incRes.data);
    } catch (error) {
      console.error('Error loading hospital ER telemetry:', error);
      console.error('Error loading hospital ER telemetry:', err);
    }
  }, []);

  useEffect(() => {
    fetchAllData();

    const socket = connectTrackingSocket(
      () => {
        fetchAllData();
      },
      (status) => setWsConnected(status)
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

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const activeHospital =
    hospitals.find((h) => h.id === Number(selectedHospitalId)) || hospitals[0] || null;

  const incomingTransfers = activeHospital
    ? incidents.filter((inc) => inc.destination_hospital === activeHospital.id)
    : [];

  return (
    <div className="d-flex flex-column min-vh-100 bg-clinical">
      <Navbar role={role} username={username} wsConnected={wsConnected} onLogout={handleLogout} />

      <div className="container py-4">
        {/* Facility Header & Hospital Switcher */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div className="d-flex align-items-center gap-3">
              <div className="bg-medical-navy text-white p-3 rounded">
                <Building2 size={28} />
              </div>
              <div>
                <span className="badge bg-medical-teal mb-1">ER Triage & Bed Telemetry Station</span>
                <h4 className="fw-bold text-medical-navy mb-0">
                  {activeHospital ? activeHospital.name : 'Loading Facility...'}
                </h4>
                <div className="text-muted small">
                  {activeHospital?.location_name} — Real-Time Atomic Bed Inventory
                </div>
              </div>
            </div>

            <div style={{ minWidth: '280px' }}>
              <label className="form-label small fw-semibold text-muted mb-1">
                Inspect Regional Referral Facility
              </label>
              <select
                className="form-select form-select-sm"
                value={selectedHospitalId}
                onChange={(e) => setSelectedHospitalId(Number(e.target.value))}
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} (ICU: {h.available_icu_beds}/{h.total_icu_beds})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Live Bed Inventory & Specialist Status */}
        {activeHospital && (
          <div className="row g-4 mb-4">
            {/* ICU Beds Card */}
            <div className="col-md-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold text-medical-navy d-flex align-items-center gap-1">
                      <BedDouble size={18} className="text-danger" /> Critical Care (ICU)
                    </span>
                    <span
                      className={`badge ${
                        activeHospital.available_icu_beds > 0 ? 'bg-success' : 'bg-danger'
                      }`}
                    >
                      {activeHospital.available_icu_beds > 0 ? 'ACCEPTING ICU' : 'ICU FULL'}
                    </span>
                  </div>

                  <div className="display-6 fw-bold text-dark my-2">
                    {activeHospital.available_icu_beds}{' '}
                    <span className="fs-6 text-muted fw-normal">
                      / {activeHospital.total_icu_beds} beds open
                    </span>
                  </div>

                  <div className="progress mb-3" style={{ height: '8px' }}>
                    <div
                      className={`progress-bar ${
                        activeHospital.available_icu_beds > 0 ? 'bg-success' : 'bg-danger'
                      }`}
                      style={{
                        width: `${
                          activeHospital.total_icu_beds > 0
                            ? (activeHospital.available_icu_beds / activeHospital.total_icu_beds) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleReleaseBed(activeHospital.id, 'ICU')}
                    disabled={activeHospital.available_icu_beds >= activeHospital.total_icu_beds}
                    className="btn btn-outline-success btn-sm w-100 d-flex align-items-center justify-content-center gap-1"
                  >
                    <PlusCircle size={15} /> Release / Discharge 1 ICU Bed
                  </button>
                </div>
              </div>
            </div>

            {/* General Ward Card */}
            <div className="col-md-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold text-medical-navy d-flex align-items-center gap-1">
                      <BedDouble size={18} className="text-medical-teal" /> General Emergency Ward
                    </span>
                    <span className="badge bg-info text-dark">ACTIVE WARD</span>
                  </div>

                  <div className="display-6 fw-bold text-dark my-2">
                    {activeHospital.available_general_beds}{' '}
                    <span className="fs-6 text-muted fw-normal">
                      / {activeHospital.total_general_beds} beds open
                    </span>
                  </div>

                  <div className="progress mb-3" style={{ height: '8px' }}>
                    <div
                      className="progress-bar bg-medical-teal"
                      style={{
                        width: `${
                          activeHospital.total_general_beds > 0
                            ? (activeHospital.available_general_beds /
                                activeHospital.total_general_beds) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleReleaseBed(activeHospital.id, 'GENERAL')}
                    disabled={
                      activeHospital.available_general_beds >= activeHospital.total_general_beds
                    }
                    className="btn btn-outline-primary btn-sm w-100 d-flex align-items-center justify-content-center gap-1"
                  >
                    <PlusCircle size={15} /> Release / Discharge 1 Ward Bed
                  </button>
                </div>
              </div>
            </div>

            {/* On-Call Trauma & Specialist Roster */}
            <div className="col-md-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="fw-bold text-medical-navy mb-3 d-flex align-items-center gap-1">
                    <UserCheck size={18} className="text-primary" /> Specialist Coverage
                  </div>

                  <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2 small">
                    <span>Trauma Surgeon On-Call</span>
                    <span
                      className={`badge ${
                        activeHospital.has_trauma_surgeon ? 'bg-success' : 'bg-secondary'
                      }`}
                    >
                      {activeHospital.has_trauma_surgeon ? 'AVAILABLE' : 'OFF-SITE'}
                    </span>
                  </div>

                  <div className="d-flex justify-content-between align-items-center small">
                    <span>Emergency Cardiologist</span>
                    <span
                      className={`badge ${
                        activeHospital.has_cardiologist ? 'bg-success' : 'bg-secondary'
                      }`}
                    >
                      {activeHospital.has_cardiologist ? 'AVAILABLE' : 'OFF-SITE'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Incoming Referral Transfers */}
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0 pt-3 pb-2">
            <h6 className="fw-bold text-medical-navy mb-0 d-flex align-items-center gap-2">
              <Siren size={18} className="text-danger" />
              Incoming Referral Transfers ({incomingTransfers.length})
            </h6>
          </div>
          <div className="card-body p-3">
            {incomingTransfers.length === 0 ? (
              <div className="text-muted small text-center border rounded p-3 bg-light">
                No active ambulances are currently routed to this facility.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-hover align-middle mb-0">
                  <thead>
                    <tr className="text-muted small">
                      <th>Incident</th>
                      <th>Ambulance</th>
                      <th>Severity</th>
                      <th>Status</th>
                      <th>ETA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {incomingTransfers.map((incident) => (
                      <tr key={incident.id} className="small">
                        <td className="fw-semibold">#{incident.id}</td>
                        <td>{incident.ambulance_plate || 'Assigning...'}</td>
                        <td>
                          <span
                            className={`badge ${
                              incident.severity === 'CRITICAL'
                                ? 'bg-danger'
                                : incident.severity === 'MODERATE'
                                  ? 'bg-warning text-dark'
                                  : 'bg-secondary'
                            }`}
                          >
                            {incident.severity}
                          </span>
                        </td>
                        <td>{incident.status}</td>
                        <td>{incident.eta_minutes ? `${incident.eta_minutes} min` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
