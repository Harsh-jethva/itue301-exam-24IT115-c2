import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function AgentPanel() {
  const { token } = useAuth();
  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      const res = await fetch(`${API_URL}/parcels/${parcelId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed');
      }

      setMessage(`Parcel ${data.data.trackingId} updated to "${data.data.status}".`);
      setParcelId('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card" style={{ maxWidth: '580px', margin: '0 auto' }}>
      <h1 className="page-title" style={{ marginBottom: '0.5rem' }}>
        Agent Operations Panel
      </h1>
      <p style={{ color: '#64748b', marginBottom: '1.25rem' }}>
        Placeholder for agent parcel status updates and hub management tools.
      </p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleStatusUpdate}>
        <div className="form-group">
          <label className="form-label" htmlFor="parcelId">
            Parcel Tracking ID or MongoDB ID
          </label>
          <input
            id="parcelId"
            type="text"
            className="form-control"
            placeholder="e.g. SP1733649000123"
            value={parcelId}
            onChange={(e) => setParcelId(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="nextStatus">
            Next Status
          </label>
          <select
            id="nextStatus"
            className="form-control"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
          >
            <option value="in-transit">in-transit</option>
            <option value="out-for-delivery">out-for-delivery</option>
            <option value="delivered">delivered</option>
          </select>
        </div>

        <button type="submit" className="btn-primary">
          Update Parcel Status
        </button>
      </form>
    </div>
  );
}
