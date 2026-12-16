import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';
import CommercialRemedyCard from '../components/CommercialRemedyCard';
import {
  downloadPlantDiagnosisPdf,
  saveActivePlantReport,
} from '../utils/plantReportDownload';

function formatLabel(label) {
  return String(label || '')
    .replace(/___/g, ' → ')
    .replace(/_/g, ' ');
}

export default function ResultPage() {
  const { id } = useParams();
  const location = useLocation();
  const { addFlash } = useFlash();

  const [record, setRecord] = useState(null);
  const [result, setResult] = useState(location.state?.diagnosisResult?.recommendations || null);
  const [predictions, setPredictions] = useState(location.state?.diagnosisResult?.predictions || []);
  const [remedies, setRemedies] = useState(
    location.state?.diagnosisResult?.commercial_remedies || []
  );
  const [loading, setLoading] = useState(!location.state?.diagnosisResult);

  useEffect(() => {
    if (id === 'preview' && location.state?.diagnosisResult) {
      setResult(location.state.diagnosisResult.recommendations);
      setPredictions(location.state.diagnosisResult.predictions || []);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    api
      .getDiagnosisById(id)
      .then((data) => {
        if (cancelled) return;
        setRecord(data);
        setResult(data.recommendations);
        setPredictions(data.all_predictions || []);
        saveActivePlantReport(data);
        const cropName =
          data.detected_crop ||
          String(data.top_prediction || '').split('___')[0].split('_(')[0].split(',')[0];
        if (cropName) {
          api
            .getRemedies({ crop: cropName })
            .then((r) => {
              if (!cancelled) setRemedies(r.remedies || []);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!cancelled) {
          addFlash(err.message || `Diagnosis ${id} not found.`, 'error');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, location.state, addFlash]);

  if (loading) {
    return (
      <main className="result-main">
        <div className="container">
          <div className="result-card">
            <p>Loading diagnosis result...</p>
          </div>
        </div>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="result-main">
        <div className="container">
          <div className="empty-state">
            <h3>Diagnosis not found</h3>
            <Link to="/dashboard" className="btn-primary">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const healthLevel =
    result.health_score >= 70 ? 'high' : result.health_score >= 40 ? 'medium' : 'low';
  const severityLower = String(result.severity || 'LOW').toLowerCase();
  const displayPredictions =
    predictions.length > 0
      ? predictions
      : [{ label: result.condition, confidence: result.confidence || 0 }];

  const detectedCrop =
    record?.detected_crop ||
    location.state?.diagnosisResult?.detected_crop ||
    String(result.condition || '').split('___')[0].split('_(')[0].split(',')[0];
  const targetCropMode =
    record?.target_crop || location.state?.diagnosisResult?.target_crop || 'auto';

  return (
    <main className="result-main">
      <div className="container">
        <div className="result-header">
          <Link to="/dashboard" className="back-link">
            ← Back to Dashboard
          </Link>
          <div className="result-title-wrap">
            <h1 className="result-title">
              {result.display_name || formatLabel(result.condition)}
            </h1>
            {detectedCrop && (
              <span className="crop-pill">
                🌱 Crop: {detectedCrop}{' '}
                ({targetCropMode && targetCropMode !== 'auto' ? 'Locked Target' : 'Auto-Detected'})
              </span>
            )}
            <span className={`severity-badge severity-${severityLower}`}>
              Severity: {result.severity}
            </span>
            <button
              type="button"
              className="btn-secondary"
              style={{ marginLeft: 'auto' }}
              onClick={() =>
                downloadPlantDiagnosisPdf(
                  record || location.state?.diagnosisResult || { recommendations: result }
                )
              }
            >
              ⬇ Download Plant Details (PDF)
            </button>
          </div>
        </div>

        <div className="result-grid">
          {/* Left Column */}
          <div className="result-card left-card">
            <h2 className="card-title">Plant Health Assessment</h2>

            <div className="gauge-container">
              <div className={`health-circle health-circle-${healthLevel}`}>
                <span className="circle-score">{result.health_score}</span>
                <span className="circle-max">/100</span>
              </div>
              <div className="gauge-label">
                {result.health_score >= 80 ? (
                  <span className="text-healthy">Excellent Condition</span>
                ) : result.health_score >= 50 ? (
                  <span className="text-warning">Moderate Health — Treatment Recommended</span>
                ) : (
                  <span className="text-danger">Critical Health — Immediate Care Needed</span>
                )}
              </div>
            </div>

            {record?.image_name && (
              <div className="info-box">
                <h3>Analyzed Sample</h3>
                <p>{record.image_name}</p>
              </div>
            )}

            <h3 className="subsection-title">Top Predictions</h3>
            <div className="predictions-list">
              {displayPredictions.map((pred) => {
                const pct = (pred.confidence * 100).toFixed(1);
                return (
                  <div className="prediction-item" key={pred.label}>
                    <div className="pred-info">
                      <span className="pred-label">{formatLabel(pred.label)}</span>
                      <span className="pred-pct">{pct}%</span>
                    </div>
                    <div className="progress-bar-bg">
                      <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column */}
          <div className="result-card right-card">
            <h2 className="card-title">Care &amp; Treatment Recommendations</h2>

            {result.description && (
              <div className="info-box">
                <h3>About this Condition</h3>
                <p>{result.description}</p>
              </div>
            )}

            {result.causes && (
              <div className="info-box">
                <h3>Possible Causes</h3>
                <p>{result.causes}</p>
              </div>
            )}

            <div className="recommendations-container">
              <h3 className="subsection-title">Actionable Steps</h3>
              <div className="recs-grid">
                {(result.recommendations || []).map((rec, idx) => (
                  <div className="rec-card" key={`${rec.category}-${idx}`}>
                    <div className="rec-category">{rec.category}</div>
                    <div className="rec-text">{rec.text}</div>
                  </div>
                ))}
              </div>
            </div>

            {remedies.length > 0 && (
              <div style={{ marginTop: '2rem' }}>
                <h3 className="commercial-section-heading">
                  🛒 Commercial Remedies for {detectedCrop || 'Your Crop'}
                </h3>
                <div className="recs-grid">
                  {remedies.map((rem) => (
                    <CommercialRemedyCard key={rem.id} remedy={rem} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
