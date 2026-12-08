import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="site-header">
      <div className="nav-inner">
        <Link className="brand" to={token ? '/book' : '/'}>
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SwiftParcel</span>
        </Link>
        {token ? (
          <nav className="nav-links" aria-label="Main navigation">
            <NavLink to="/book">Book a parcel</NavLink>
            <NavLink to="/my-parcels">My parcels</NavLink>
            {role === 'agent' && <NavLink to="/agent">Agent panel</NavLink>}
            <span className="nav-greeting">{customer?.name || customer?.email || 'Welcome'}</span>
            <button className="button button-quiet button-small" onClick={handleLogout} type="button">
              Sign out
            </button>
          </nav>
        ) : (
          <span className="nav-caption">Courier booking &amp; tracking</span>
        )}
      </div>
    </header>
  );
}
