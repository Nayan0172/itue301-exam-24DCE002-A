import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { createParcel, getHubs, extractList } from '../services/api.js';

export default function BookParcelPage() {
  const { token } = useAuth();
  const [originHub, setOriginHub] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [hubError, setHubError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      setLoadingHubs(true);
      try {
        const response = await getHubs();
        if (active) setHubs(extractList(response, 'hubs'));
      } catch (error) {
        if (active) setHubError(`Could not load origin hubs: ${error.message}`);
      } finally {
        if (active) setLoadingHubs(false);
      }
    }
    loadHubs();
    return () => { active = false; };
  }, []);

  const weight = Number.parseFloat(weightKg);
  const baseCharge = 50 + 20 * weight;
  const estimatedCharge = Number.isFinite(weight) && weight > 0
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : null;

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const response = await createParcel({
        originHubId: originHub,
        destinationCity,
        weightKg: Number(weightKg),
        serviceType,
      }, token);
      const payload = response?.data ?? response;
      setMessage({
        type: 'success',
        text: payload?.trackingId
          ? `Parcel booked successfully. Tracking ID: ${payload.trackingId}`
          : payload?.message || 'Parcel booked successfully.',
      });
      setOriginHub('');
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Could not book the parcel.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="content-narrow">
      <div className="page-heading">
        <span className="section-kicker">Ship something</span>
        <h1>Book a parcel</h1>
        <p className="muted">Enter the parcel details to see an estimate and place your booking.</p>
      </div>
      <div className="panel">
        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Origin Hub
              {hubs.length > 0 ? (
                <select onChange={(event) => setOriginHub(event.target.value)} required value={originHub}>
                  <option value="">Select a hub</option>
                  {hubs.map((hub) => {
                    return (
                      <option disabled={!hub.isOperational} key={hub._id} value={hub._id}>
                        {hub.name} — {hub.city}{hub.isOperational ? '' : ' (not operational)'}
                      </option>
                    );
                  })}
                </select>
              ) : (
                <select disabled required value="">
                  <option value="">{loadingHubs ? 'Loading hubs…' : 'No hubs available'}</option>
                </select>
              )}
            </label>
            <label>
              Destination City
              <input onChange={(event) => setDestinationCity(event.target.value)} placeholder="e.g. Pune" required value={destinationCity} />
            </label>
            <label>
              Weight (kg)
              <input min="0.1" onChange={(event) => setWeightKg(event.target.value)} placeholder="e.g. 2.5" required step="0.1" type="number" value={weightKg} />
            </label>
            <label>
              Service Type
              <select onChange={(event) => setServiceType(event.target.value)} value={serviceType}>
                <option value="standard">Standard</option>
                <option value="express">Express</option>
              </select>
            </label>
          </div>
          {hubError && <p className="message message-error" role="alert">{hubError}</p>}
          <div className="estimate-box">
            <span>Estimated charge:</span>
            <strong>{estimatedCharge === null ? 'Enter a weight to calculate' : `₹${estimatedCharge}`}</strong>
          </div>
          {message && <p className={`message message-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</p>}
          <button className="button button-primary" disabled={submitting} type="submit">
            {submitting ? 'Submitting booking…' : 'Book parcel'}
          </button>
        </form>
      </div>
    </section>
  );
}
