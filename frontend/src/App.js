import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/shared/Navbar';
import JoinQueuePage from './pages/JoinQueuePage';
import StatusPage from './pages/StatusPage';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import KioskPage from './pages/KioskPage';
import IVRPage from './pages/IVRPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/kiosk" element={<KioskPage />} />
        <Route path="/*" element={
          <>
            <Navbar />
            <Routes>
              <Route path="/" element={<JoinQueuePage />} />
              <Route path="/join" element={<JoinQueuePage />} />
              <Route path="/status" element={<StatusPage />} />
              <Route path="/doctor" element={<DoctorDashboard />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/ivr" element={<IVRPage />} />
            </Routes>
          </>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
