const statusColors = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const color = statusColors[status] || 'grey';

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div>
          <p className="eyebrow">Tracking ID</p>
          <h3>{trackingId}</h3>
        </div>
        <span className={`status-pill status-${color}`}>{status}</span>
      </div>
      <div className="parcel-details">
        <div><span>Destination</span><strong>{destinationCity}</strong></div>
        <div><span>Weight</span><strong>{weightKg} kg</strong></div>
        <div>
          <span>Service</span>
          <strong>
            {serviceType}
            {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          </strong>
        </div>
        <div><span>Charge</span><strong>₹{charge}</strong></div>
      </div>
      {status === 'booked' && (
        <button className="button button-outline button-small" onClick={() => onCancel?.(trackingId)} type="button">
          Cancel parcel
        </button>
      )}
    </article>
  );
}
