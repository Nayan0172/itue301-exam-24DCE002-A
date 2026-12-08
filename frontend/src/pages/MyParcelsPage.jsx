import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { cancelParcel, extractList, getParcels } from '../services/api.js';

function parcelListFromResponse(payload) {
  return extractList(payload?.data ?? payload, 'parcels');
}

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getParcels(token);
      setParcels(parcelListFromResponse(response));
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError('Unable to load your parcels. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [logout, navigate, token]);

  useEffect(() => {
    loadParcels();
  }, [loadParcels]);

  async function handleCancel(trackingId) {
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel) return;
    setCancellingId(parcel._id);
    setError('');
    try {
      const response = await cancelParcel(parcel._id, token);
      const updatedParcel = response?.data;
      if (!updatedParcel) throw new Error('The server did not return the updated parcel.');
      setParcels((current) => current.map((item) => (
        item._id === updatedParcel._id ? updatedParcel : item
      )));
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(requestError.message || 'Could not cancel this parcel.');
    } finally {
      setCancellingId('');
    }
  }

  return (
    <section>
      <div className="page-heading heading-row">
        <div>
          <span className="section-kicker">Your shipments</span>
          <h1>My parcels</h1>
          <p className="muted">Track your bookings and check their latest status.</p>
        </div>
        {!loading && <span className="count-chip">{parcels.length} {parcels.length === 1 ? 'parcel' : 'parcels'}</span>}
      </div>
      <label className="filter-control">
        Filter by status
        <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
          {['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </label>
      {error && <p className="message message-error" role="alert">{error}</p>}
      {loading ? (
        <p className="notice">Loading your parcels…</p>
      ) : parcels.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">↗</span>
          <h2>No parcels yet</h2>
          <p className="muted">Your bookings will appear here once you book a parcel.</p>
        </div>
      ) : (
        <div className="parcel-grid">
          {parcels.filter((parcel) => statusFilter === 'All' || parcel.status === statusFilter).map((parcel) => (
            <div className="parcel-wrapper" key={parcel._id}>
              {cancellingId === parcel._id && <span className="cancel-progress">Cancelling…</span>}
              <ParcelCard
                charge={parcel.charge}
                destinationCity={parcel.destinationCity}
                onCancel={handleCancel}
                serviceType={parcel.serviceType}
                status={parcel.status}
                trackingId={parcel.trackingId}
                weightKg={parcel.weightKg}
              />
            </div>
          ))}
          {parcels.filter((parcel) => statusFilter === 'All' || parcel.status === statusFilter).length === 0 && (
            <p className="notice">No parcels match this status.</p>
          )}
        </div>
      )}
    </section>
  );
}
