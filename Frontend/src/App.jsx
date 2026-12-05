import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import Dispatcher from './pages/Dispatcher';
import Paramedic from './pages/Paramedic';
import HospitalER from './pages/HospitalER';
import ActivityLog from './pages/ActivityLog';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dispatcher" element={<Dispatcher />} />
        <Route path="/paramedic" element={<Paramedic />} />
        <Route path="/hospital-er" element={<HospitalER />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/activity-log" element={<ActivityLog />} />
      </Routes>
    </BrowserRouter>
  );
}
