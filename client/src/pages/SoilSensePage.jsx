import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';

export default function SoilSensePage() {
  const fileInputRef = useRef(null);
  const { addFlash } = useFlash();

  const [zones, setZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState('indo-gangetic');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const loadInitial = useCallback(async () => {
    try {
      const [zData, hData] = await Promise.all([api.getSoilZones(), api.getSoilHistory()]);
      setZones(zData.zones || []);
      setHistory(hData.analyses || []);
    } catch (err) {
      addFlash(err.message || 'Failed to load SoilSense AI data.', 'error');
    }
  }, [addFlash]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handleFileChange = (file) => {
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreviewUrl(String(e.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.analyzeSoil(selectedFile, selectedZone);
      setResult(res);
      addFlash('SoilSense AI optical & agro-climatic analysis complete!', 'success');
      loadInitial();
    } catch (err) {
      addFlash(err.message || 'Soil analysis failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              🪨 SoilSense AI Suite <span className="badge-new">NEW</span>
            </h1>
            <p className="page-subtitle">
              Optical soil clod analysis, Indian agro-climatic zoning, texture estimation, and
              verified crop suitability recommendations.
            </p>
          </div>
        </div>

        <div className="pathology-grid">
          <div className="pathology-card">
            <h2 className="pathology-card-title">📸 Soil Clod Upload &amp; Agro-Climatic Zone</h2>
            <form onSubmit={handleAnalyze}>
              <div className="target-crop-box">
                <label htmlFor="agro-zone" className="target-crop-label">
                  🗺️ Indian Agro-Climatic Zone:
                </label>
                <select
                  id="agro-zone"
                  className="form-input target-crop-select"
                  value={selectedZone}
                  onChange={(e) => setSelectedZone(e.target.value)}
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className="drop-zone"
                onClick={() => fileInputRef.current?.click()}
                style={{ textAlign: 'center' }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.bmp"
                  hidden
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFileChange(e.target.files[0]);
                  }}
                />
                {!previewUrl ? (
                  <>
                    <div className="drop-icon">🪨</div>
                    <div className="drop-text">
                      <h3>Upload Soil Clod Photo (Optional)</h3>
                      <p>Optical RGB colorimetry estimates clay/loam/laterite texture &amp; organic carbon</p>
                    </div>
                  </>
                ) : (
                  <div className="preview-container">
                    <img src={previewUrl} className="image-preview" alt="Soil Sample" />
                    <span className="file-name">{selectedFile?.name}</span>
                  </div>
                )}
              </div>

              <button type="submit" className="btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Analyzing Soil Sample...' : '✨ Run SoilSense Analysis'}
              </button>
            </form>
          </div>

          <div className="pathology-card">
            <h2 className="pathology-card-title">📊 Soil Texture &amp; Crop Suitability</h2>
            {!result ? (
              <div className="awaiting-panel">
                <div className="awaiting-icon">🪨</div>
                <h3>Ready for Soil Intelligence</h3>
                <p>
                  Select your Indian agro-climatic zone and optionally upload a soil clod photo to
                  get texture estimation, pH range, and verified crop recommendations.
                </p>
              </div>
            ) : (
              <div className="inline-results">
                <div className="info-box">
                  <h3>Detected Soil Type &amp; Texture</h3>
                  <p>
                    <strong>{result.soilType}</strong> — {result.texture}
                  </p>
                </div>
                <div className="species-details" style={{ marginBottom: '1rem' }}>
                  <div>
                    <strong>Agro-Climatic Zone:</strong> {result.agroZone}
                  </div>
                  <div>
                    <strong>Estimated pH:</strong> {result.estimatedPh}
                  </div>
                  <div>
                    <strong>Organic Carbon:</strong> {result.organicCarbon}
                  </div>
                  <div>
                    <strong>Moisture Status:</strong> {result.moistureStatus}
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <h4 style={{ marginBottom: '0.5rem' }}>Verified Suitable Crops:</h4>
                  <div className="chips-wrap">
                    {(result.suitableCrops || []).map((crop) => (
                      <span className="condition-chip healthy" key={crop}>
                        🌱 {crop}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="recs-grid">
                  {(result.amendments || []).map((tip, idx) => (
                    <div className="rec-card" key={idx}>
                      <div className="rec-category">Soil Amendment</div>
                      <div className="rec-text">{tip}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {history.length > 0 && (
          <div className="table-card" style={{ marginTop: '2rem' }}>
            <div className="table-header">
              <h2 className="table-title">Recent SoilSense Reports</h2>
              <span className="table-count">{history.length} saved</span>
            </div>
            <div className="table-scroll">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Soil Type</th>
                    <th>Texture</th>
                    <th>Agro Zone</th>
                    <th>Est. pH</th>
                    <th>Suitable Crops</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item._id}>
                      <td>{item.soilType}</td>
                      <td>{item.texture}</td>
                      <td>{item.agroZone}</td>
                      <td>{item.estimatedPh}</td>
                      <td>{(item.suitableCrops || []).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
