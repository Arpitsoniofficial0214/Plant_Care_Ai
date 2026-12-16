import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';

export default function RemindersPage() {
  const { addFlash } = useFlash();
  const [data, setData] = useState({ overdue: [], today: [], upcoming: [], total: 0 });
  const [loading, setLoading] = useState(true);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getReminders();
      setData(res);
    } catch (err) {
      addFlash(err.message || 'Failed to load reminders.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addFlash]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const handleMarkDone = async (id) => {
    try {
      await api.markReminderDone(id);
      addFlash('Reminder marked as done!', 'success');
      loadReminders();
    } catch (err) {
      addFlash(err.message || 'Failed to update reminder.', 'error');
    }
  };

  const renderGroup = (title, items, badgeClass) => (
    <div className="table-card" style={{ marginBottom: '1.5rem' }}>
      <div className="table-header">
        <h2 className="table-title">{title}</h2>
        <span className={`severity-badge ${badgeClass}`}>{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No reminders in this group.</p>
      ) : (
        <div className="predictions-list">
          {items.map((rem) => (
            <div
              className="rec-card"
              key={rem._id}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <div className="rec-category">
                  {rem.plant?.name || 'Plant'} — {rem.type}
                </div>
                <div className="rec-text">
                  Due: {String(rem.nextDueDate).slice(0, 10)}
                  {rem.plant?.location ? ` • ${rem.plant.location}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '0.5rem 1rem', width: 'auto' }}
                onClick={() => handleMarkDone(rem._id)}
              >
                Mark Done
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <main className="dashboard-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">⏰ Care Reminders</h1>
            <p className="page-subtitle">Stay on top of overdue, today&apos;s, and upcoming plant care tasks</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading reminders...</p>
          </div>
        ) : (
          <>
            {renderGroup('Overdue', data.overdue || [], 'severity-high')}
            {renderGroup('Due Today', data.today || [], 'severity-medium')}
            {renderGroup('Upcoming', data.upcoming || [], 'severity-low')}
          </>
        )}
      </div>
    </main>
  );
}
