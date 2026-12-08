const STATUS_COLORS = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8' },
  'in-transit': { backgroundColor: '#fef3c7', color: '#b45309' },
  'out-for-delivery': { backgroundColor: '#ede9fe', color: '#6d28d9' },
  delivered: { backgroundColor: '#dcfce7', color: '#15803d' },
  cancelled: { backgroundColor: '#f3f4f6', color: '#4b5563' },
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
  const badgeStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <span className="tracking-id">{trackingId}</span>
        {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      </div>

      <span className="status-pill" style={badgeStyle}>
        {status}
      </span>

      <div className="parcel-details">
        <div>
          <strong>Destination:</strong> {destinationCity}
        </div>
        <div>
          <strong>Weight:</strong> {weightKg} kg
        </div>
        <div>
          <strong>Service:</strong> {serviceType}
        </div>
        <div>
          <strong>Charge:</strong> ₹{charge}
        </div>
      </div>

      {status === 'booked' && typeof onCancel === 'function' && (
        <button
          type="button"
          className="btn-danger"
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
