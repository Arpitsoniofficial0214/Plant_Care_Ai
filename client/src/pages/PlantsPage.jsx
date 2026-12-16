import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';
import { downloadSpeciesPdf } from '../utils/plantReportDownload';

export default function PlantsPage() {
  const [speciesList, setSpeciesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addFlash } = useFlash();

  useEffect(() => {
    let cancelled = false;
    api
      .getSpecies()
      .then((data) => {
        if (!cancelled) {
          setSpeciesList(data.species || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          addFlash(err.message || 'Failed to load species guide.', 'error');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [addFlash]);

  return (
    <main className="plants-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">🌱 Species Knowledge Base</h1>
            <p className="page-subtitle">Botanical guides and care profiles for supported crop families</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading plant species...</p>
          </div>
        ) : (
          <div className="species-grid">
            {speciesList.map((sp) => (
              <div className="species-card" key={sp.name}>
                <div className="species-header">
                  <h2 className="species-name">{sp.name}</h2>
                  <span className="scientific-name">
                    <em>{sp.scientific_name}</em>
                  </span>
                </div>
                <p className="species-desc">{sp.description}</p>

                <div className="species-details">
                  <div className="detail-row">
                    <strong>Family:</strong> {sp.family}
                  </div>
                  <div className="detail-row">
                    <strong>Sunlight:</strong> {sp.sun_requirements}
                  </div>
                  <div className="detail-row">
                    <strong>Watering:</strong> {sp.water_requirements}
                  </div>
                  <div className="detail-row">
                    <strong>Soil:</strong> {sp.soil_preference}
                  </div>
                </div>

                <div className="disease-list">
                  <h4>Known Susceptibilities:</h4>
                  <div className="chips-wrap">
                    {(sp.common_diseases || []).map((dis) => (
                      <span className="chip chip-disease" key={dis}>
                        {dis}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ width: '100%' }}
                    onClick={() => downloadSpeciesPdf(sp)}
                  >
                    ⬇ Download {sp.name} Details (PDF)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
