import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { loginRequest } from '../services/api.js';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await loginRequest({ email, password });
      const payload = response?.data ?? response;
      const customer = payload?.customer;
      const role = payload?.role ?? customer?.role;
      login({ customer, token: payload?.token, role });
      const destination = location.state?.from?.pathname || (role === 'agent' ? '/agent' : '/book');
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (token) {
    return <div className="centered-page"><p className="notice">You are already signed in.</p></div>;
  }

  return (
    <section className="login-layout">
      <div className="login-intro">
        <span className="section-kicker">SwiftParcel</span>
        <h1>Every delivery,<br />on the right track.</h1>
        <p>Book a courier, follow its journey, and keep every shipment in one simple place.</p>
        <div className="trust-note"><span className="trust-dot" /> Fast, dependable parcel delivery</div>
      </div>
      <div className="panel login-panel">
        <span className="section-kicker">Welcome back</span>
        <h2>Sign in to your account</h2>
        <p className="muted">Enter your account details to continue.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Email address
            <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
          </label>
          <label>
            Password
            <input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
          </label>
          {error && <p className="message message-error" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={loading} type="submit">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </section>
  );
}
