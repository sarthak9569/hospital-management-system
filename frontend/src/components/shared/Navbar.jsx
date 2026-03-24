import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const loc = useLocation();
  const links = [
    { to: '/', label: '🧍 Join Queue' },
    { to: '/status', label: '📋 My Status' },
    { to: '/doctor', label: '👨‍⚕️ Doctor' },
    { to: '/admin', label: '⚙️ Admin' },
    { to: '/kiosk', label: '🖥️ Kiosk' },
    { to: '/ivr', label: '📞 IVR' },
  ];
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="navbar-logo">🏥</div>
        <div>
          <div className="navbar-title">CareQueue</div>
          <div className="navbar-subtitle">Hospital Queue System</div>
        </div>
      </div>
      <div className="navbar-links hide-mobile">
        {links.map(l => (
          <Link key={l.to} to={l.to}
            className={`navbar-link${loc.pathname === l.to ? ' active' : ''}`}>
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
