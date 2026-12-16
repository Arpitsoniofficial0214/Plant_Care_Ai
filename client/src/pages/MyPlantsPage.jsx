import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';
import { downloadSavedPlantPdf } from '../utils/plantReportDownload';

const INITIAL_FORM = {
  name: '',
  species: '',
  location: '',
  wateringFrequencyDays: 7,
  sunlight: 'Bright indirect light',
  photoUrl: '',
  notes: '',
};

export default function MyPlantsPage() {
  const { addFlash } = useFlash();
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [activePlant, setActivePlant] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logForm, setLogForm] = useState({ type: 'watered', note: '' });

  const loadPlants = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getPlants();
      setPlants(data.plants || []);
    } catch (err) {
      addFlash(err.message || 'Failed to load your plants.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addFlash]);

  useEffect(() => {
    loadPlants();
  }, [loadPlants]);

  const handleSavePlant = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await api.updatePlant(editingId, form);
        addFlash('Plant updated successfully.', 'success');
      } else {
        await api.createPlant(form);
        addFlash('Plant added with watering reminder!', 'success');
      }
      setForm(INITIAL_FORM);
      setEditingId(null);
      loadPlants();
    } catch (err) {
      addFlash(err.message || 'Failed to save plant.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (plant) => {
    setEditingId(plant._id);
    setForm({
      name: plant.name || '',
      species: plant.species || '',
      location: plant.location || '',
      wateringFrequencyDays: plant.wateringFrequencyDays || 7,
      sunlight: plant.sunlight || '',
      photoUrl: plant.photoUrl || '',
      notes: plant.notes || '',
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this plant and its care logs?')) return;
    try {
      await api.deletePlant(id);
      addFlash('Plant deleted.', 'success');
      if (activePlant?._id === id) {
        setActivePlant(null);
        setLogs([]);
      }
      loadPlants();
    } catch (err) {
      addFlash(err.message || 'Failed to delete plant.', 'error');
    }
  };

  const openLogs = async (plant) => {
    setActivePlant(plant);
    try {
      const data = await api.getPlantLogs(plant._id);
      setLogs(data.logs || []);
    } catch (err) {
      addFlash(err.message || 'Failed to load care logs.', 'error');
    }
  };

  const handleAddLog = async (e) => {
    e.preventDefault();
    if (!activePlant) return;
    try {
      const data = await api.createPlantLog(activePlant._id, logForm);
      addFlash(
        logForm.type === 'watered'
          ? 'Watering logged & next reminder scheduled!'
          : 'Care log recorded!',
        'success'
      );
      setLogForm({ type: 'watered', note: '' });
      setLogs((prev) => [data.log, ...prev]);
      if (data.plant) {
        setActivePlant(data.plant);
      }
      loadPlants();
    } catch (err) {
      addFlash(err.message || 'Failed to add care log.', 'error');
    }
  };

  return (
    <main className="plants-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">🪴 My Plants &amp; Care Logs</h1>
            <p className="page-subtitle">Manage your personal plants, watering schedules, and care history</p>
          </div>
        </div>

        <div className="contact-grid">
          <div className="contact-card">
            <h2 style={{ marginBottom: '1rem' }}>{editingId ? 'Edit Plant' : 'Add a New Plant'}</h2>
            <form onSubmit={handleSavePlant}>
              <div className="form-group">
                <label htmlFor="plant-name">Plant Name</label>
                <input
                  id="plant-name"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Monstera Deliciosa"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="plant-species">Species</label>
                <input
                  id="plant-species"
                  className="form-input"
                  value={form.species}
                  onChange={(e) => setForm({ ...form, species: e.target.value })}
                  placeholder="Monstera deliciosa"
                />
              </div>
              <div className="form-group">
                <label htmlFor="plant-location">Location</label>
                <input
                  id="plant-location"
                  className="form-input"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Living room window"
                />
              </div>
              <div className="form-group">
                <label htmlFor="plant-freq">Watering Frequency (days)</label>
                <input
                  id="plant-freq"
                  type="number"
                  min="1"
                  max="365"
                  className="form-input"
                  value={form.wateringFrequencyDays}
                  onChange={(e) =>
                    setForm({ ...form, wateringFrequencyDays: Number(e.target.value) || 7 })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="plant-sunlight">Sunlight</label>
                <input
                  id="plant-sunlight"
                  className="form-input"
                  value={form.sunlight}
                  onChange={(e) => setForm({ ...form, sunlight: e.target.value })}
                  placeholder="Bright indirect light"
                />
              </div>
              <div className="form-group">
                <label htmlFor="plant-notes">Notes</label>
                <textarea
                  id="plant-notes"
                  className="form-input"
                  rows="2"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Care notes..."
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="submit" className="btn-primary btn-block" disabled={submitting}>
                  {submitting ? 'Saving...' : editingId ? 'Update Plant' : 'Add Plant'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="page-btn"
                    onClick={() => {
                      setEditingId(null);
                      setForm(INITIAL_FORM);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="contact-info-card">
            <h2>{activePlant ? `Care Logs: ${activePlant.name}` : 'Your Plant Collection'}</h2>
            {activePlant ? (
              <div>
                <button
                  type="button"
                  className="page-btn"
                  style={{ marginBottom: '1rem' }}
                  onClick={() => setActivePlant(null)}
                >
                  ← All Plants
                </button>
                <form onSubmit={handleAddLog} style={{ marginBottom: '1.5rem' }}>
                  <div className="form-group">
                    <label htmlFor="log-type">Care Action</label>
                    <select
                      id="log-type"
                      className="form-input"
                      value={logForm.type}
                      onChange={(e) => setLogForm({ ...logForm, type: e.target.value })}
                    >
                      <option value="watered">Watered</option>
                      <option value="fertilized">Fertilized</option>
                      <option value="pruned">Pruned</option>
                      <option value="repotted">Repotted</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="log-note">Note</label>
                    <input
                      id="log-note"
                      className="form-input"
                      value={logForm.note}
                      onChange={(e) => setLogForm({ ...logForm, note: e.target.value })}
                      placeholder="Optional note..."
                    />
                  </div>
                  <button type="submit" className="btn-primary btn-block">
                    Log Care Action
                  </button>
                </form>

                <div className="predictions-list">
                  {logs.length === 0 ? (
                    <p>No care logs recorded yet.</p>
                  ) : (
                    logs.map((log) => (
                      <div className="rec-card" key={log._id}>
                        <div className="rec-category">
                          {log.type} — {String(log.date).slice(0, 10)}
                        </div>
                        {log.note && <div className="rec-text">{log.note}</div>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : loading ? (
              <p>Loading your plants...</p>
            ) : plants.length === 0 ? (
              <p>No plants yet. Add your first plant using the form!</p>
            ) : (
              <div className="predictions-list">
                {plants.map((plant) => (
                  <div className="rec-card" key={plant._id}>
                    <div className="rec-category">{plant.name}</div>
                    <div className="rec-text" style={{ marginBottom: '0.5rem' }}>
                      {plant.species || 'Unknown species'} • {plant.location || 'No location'} • Every{' '}
                      {plant.wateringFrequencyDays}d
                      {plant.lastWatered
                        ? ` • Last watered: ${String(plant.lastWatered).slice(0, 10)}`
                        : ''}
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <button type="button" className="btn-view" onClick={() => openLogs(plant)}>
                        Care Logs
                      </button>
                      <button
                        type="button"
                        className="btn-view"
                        onClick={() => downloadSavedPlantPdf(plant)}
                      >
                        ⬇ Plant PDF
                      </button>
                      <button type="button" className="btn-view" onClick={() => handleEdit(plant)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-delete"
                        onClick={() => handleDelete(plant._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
