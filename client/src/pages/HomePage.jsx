import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';
import WeatherBanner from '../components/WeatherBanner';
import CommercialRemedyCard from '../components/CommercialRemedyCard';
import VoiceTreatmentGuide from '../components/VoiceTreatmentGuide';
import CibrcComplianceCard from '../components/CibrcComplianceCard';
import {
  downloadPlantDiagnosisPdf,
  saveActivePlantReport,
} from '../utils/plantReportDownload';

const VALID_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp'];
const MAX_MB = 10;

function formatLabel(label) {
  return String(label || '')
    .replace(/___/g, ' → ')
    .replace(/_/g, ' ');
}

export default function HomePage() {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const { addFlash } = useFlash();

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [classes, setClasses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [targetCrop, setTargetCrop] = useState('auto');
  const [visionEngine, setVisionEngine] = useState('edge');
  const [diagnosisResult, setDiagnosisResult] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    api
      .getClasses()
      .then((data) => {
        setClasses(data.classes || []);
        setCategories(data.categories || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const openCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      cameraInputRef.current?.click();
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const fileNamePrefix = targetCrop !== 'auto' ? targetCrop.toLowerCase() : 'camera';
        const capturedFile = new File([blob], `${fileNamePrefix}_leaf_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopCamera();
        handleFileSelect(capturedFile);
      },
      'image/jpeg',
      0.92
    );
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    const allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'bmp'];
    if (!VALID_TYPES.includes(file.type) && !allowedExts.includes(ext)) {
      addFlash('Unsupported file type. Please upload JPG, PNG, WEBP, or BMP.', 'error');
      return;
    }

    if (file.size > MAX_MB * 1024 * 1024) {
      addFlash(
        `File too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Max limit is ${MAX_MB} MB.`,
        'error'
      );
      return;
    }

    setSelectedFile(file);
    setDiagnosisResult(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(String(e.target?.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    stopCamera();
    setSelectedFile(null);
    setPreviewUrl('');
    setDiagnosisResult(null);
    setTargetCrop('auto');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      addFlash('Please select or capture a leaf photo first.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.diagnoseImage(selectedFile, targetCrop);
      setDiagnosisResult(result);
      saveActivePlantReport(result);
      addFlash('AI Pathology diagnosis complete!', 'success');
    } catch (err) {
      addFlash(err.message || 'Diagnosis failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCropMeta = categories
    .flatMap((g) => g.crops)
    .find((c) => c.key === targetCrop);

  const recs = diagnosisResult?.recommendations || null;
  const healthLevel = diagnosisResult
    ? diagnosisResult.health_score >= 70
      ? 'high'
      : diagnosisResult.health_score >= 40
        ? 'medium'
        : 'low'
    : 'high';

  return (
    <>
      <section className="hero hero-compact">
        <div className="container">
          <WeatherBanner />
          <div className="hero-badge">
            <span className="badge-dot" />
            Smart Agricultural Intelligence &amp; Pathology System
          </div>
          <h1 className="hero-title">
            Detect Plant Diseases{' '}
            <span className="gradient-text">Instantly &amp; Accurately</span>
          </h1>
          <p className="hero-subtitle" style={{ marginBottom: '2rem' }}>
            Select your target crop or use Auto-Detect, upload or capture a leaf photo, and receive
            instant AI pathology, voice guidance, and CIBRC-verified prescriptions.
          </p>

          {/* Two-Column Pathology Workspace */}
          <div className="pathology-grid">
            {/* Left Card: Leaf Photo Upload & AI Pathology */}
            <div className="pathology-card">
              <div className="pathology-card-header">
                <h2 className="pathology-card-title">📤 Leaf Photo Upload &amp; AI Pathology</h2>
                <p className="pathology-card-sub">
                  Advanced Multi-Spectral Computer Vision &amp; CIBRC Chemical / Organic Treatment
                  System.
                </p>
              </div>

              <div className="target-crop-box" style={{ marginBottom: '1rem' }}>
                <label htmlFor="vision-engine" className="target-crop-label">
                  ✨ AI Vision Engine:
                </label>
                <select
                  id="vision-engine"
                  className="form-input target-crop-select"
                  value={visionEngine}
                  onChange={(e) => setVisionEngine(e.target.value)}
                >
                  <option value="edge">⚡ Edge Multi-Spectral ML (100% Offline)</option>
                  <option value="morphology">🔬 High-Sensitivity Spot &amp; Morphology Scan</option>
                </select>
              </div>

              <div className="target-crop-box">
                <label htmlFor="target-crop" className="target-crop-label">
                  🌱 Target Crop / Plant Species (फसल या पौधा चुनें):
                </label>
                <select
                  id="target-crop"
                  className="form-input target-crop-select"
                  value={targetCrop}
                  onChange={(e) => setTargetCrop(e.target.value)}
                >
                  <option value="auto">
                    🔍 Auto-Detect Crop Species (स्वचालित AI पहचान)
                  </option>
                  {categories.map((group) => (
                    <optgroup key={group.group} label={`${group.icon} ${group.group}`}>
                      {group.crops.map((crop) => (
                        <option key={crop.key} value={crop.key}>
                          {crop.icon} {crop.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <p className="target-crop-hint">
                  💡 <strong>Exact Crop Guarantee:</strong> Auto-Detect automatically identifies any
                  random leaf via visual morphology and metadata. Or pick a species above to lock
                  diagnosis.
                </p>
                <div className="target-crop-status">
                  {targetCrop === 'auto' ? (
                    <span>
                      Target Mode:{' '}
                      <strong>
                        Auto-Detect (All {categories.reduce((a, g) => a + g.crops.length, 0) || 24}{' '}
                        Crops)
                      </strong>
                    </span>
                  ) : (
                    <span>
                      Locked Crop:{' '}
                      <strong>
                        {selectedCropMeta?.icon || '🌿'} {selectedCropMeta?.label || targetCrop}
                      </strong>{' '}
                      — Upload this crop&apos;s leaf photo below
                    </span>
                  )}
                </div>
              </div>

              {/* Drop Zone & Camera Capture */}
              <div
                className={`drop-zone${dragOver ? ' dragover' : ''}`}
                id="drop-zone"
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOver(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOver(false);
                }}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  id="file-input"
                  name="image"
                  accept=".jpg,.jpeg,.png,.webp,.bmp"
                  hidden
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFileSelect(e.target.files[0]);
                    }
                  }}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  hidden
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFileSelect(e.target.files[0]);
                    }
                  }}
                />

                {!previewUrl ? (
                  <>
                    <div className="drop-icon">⬆️</div>
                    <div className="drop-text">
                      <h3>
                        {targetCrop === 'auto'
                          ? 'Upload Leaf Photo or Capture with Camera'
                          : `Upload ${selectedCropMeta?.label || targetCrop} Leaf Photo`}
                      </h3>
                      <p>Drag &amp; drop an image here, or choose an option below</p>
                      <span className="file-hint">Supports: JPG, PNG, WEBP, BMP — Max 10 MB</span>
                    </div>
                  </>
                ) : (
                  <div className="preview-container">
                    <img src={previewUrl} className="image-preview" alt="Leaf Preview" />
                    <div className="preview-info">
                      <span className="file-name">{selectedFile?.name}</span>
                      <span className="file-size">
                        ({((selectedFile?.size || 0) / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                  </div>
                )}

                <div className="upload-action-row" onClick={(e) => e.stopPropagation()}>
                  {previewUrl ? (
                    <>
                      <button type="button" className="btn-secondary" onClick={openCamera}>
                        📷 Retake with Camera
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        📤 Change Photo
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        📁 Browse Files / Gallery
                      </button>
                      <button type="button" className="btn-secondary" onClick={openCamera}>
                        📷 Open Camera
                      </button>
                    </>
                  )}
                </div>
              </div>

              {cameraOpen && (
                <div className="camera-box">
                  <video ref={videoRef} autoPlay playsInline className="camera-video" />
                  <div className="camera-actions">
                    <button type="button" className="btn-primary" onClick={captureFromCamera}>
                      📸 Capture Leaf Photo
                    </button>
                    <button type="button" className="btn-secondary" onClick={stopCamera}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="diagnose-submit-row">
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1 }}
                  id="btn-upload"
                  disabled={!selectedFile || submitting}
                >
                  <span>🩺</span>
                  <span>
                    {submitting ? 'Running AI Diagnosis...' : 'Run AI Diagnosis & Treatment'}
                  </span>
                </button>
                {(selectedFile || diagnosisResult) && (
                  <button type="button" className="btn-secondary" onClick={handleReset}>
                    Reset
                  </button>
                )}
              </form>

              <div className="upload-stats">
                <div className="stat-item">
                  <span>⚡</span>
                  <span>&lt;2s Analysis</span>
                </div>
                <div className="stat-item">
                  <span>🌾</span>
                  <span>24 Crops / 6 Categories</span>
                </div>
                <div className="stat-item">
                  <span>💊</span>
                  <span>CIBRC Prescriptions</span>
                </div>
              </div>
            </div>

            {/* Right Card: Diagnostic Results & Prescriptions */}
            <div className="pathology-card">
              <div className="pathology-card-header">
                <h2 className="pathology-card-title">✅ Diagnostic Results &amp; Prescriptions</h2>
              </div>

              {!diagnosisResult ? (
                <div className="awaiting-panel">
                  <div className="awaiting-icon">⬆️</div>
                  <h3>Awaiting Leaf Photo (पौधे के पत्ते की फोटो अपलोड करें)</h3>
                  <p>
                    AI द्वारा पत्ते की जांच के लिए पहले बाईं ओर <strong>Browse Files / Gallery</strong>{' '}
                    या <strong>Open Camera</strong> से असली पत्ते की फोटो अपलोड करें। उसके बाद{' '}
                    <strong>Run AI Diagnosis &amp; Treatment</strong> दबाएं।
                  </p>
                  <div className="step-pill-bar">
                    <span>1️⃣ फोटो अपलोड करें</span>
                    <span>→</span>
                    <span>2️⃣ Run AI Diagnosis दबाएं</span>
                    <span>→</span>
                    <span>3️⃣ परिणाम व दवाइयाँ देखें</span>
                  </div>
                </div>
              ) : (
                <div className="inline-results">
                  {/* Species & Verified Engine Badges */}
                  <div className="result-badges-bar">
                    <span className="crop-pill">
                      🌿 {diagnosisResult.detected_crop}{' '}
                      {diagnosisResult.species_info?.scientific_name
                        ? `(${diagnosisResult.species_info.scientific_name})`
                        : ''}
                    </span>
                    <span className="crop-pill">⚡ Edge Botanical AI (Offline Verified)</span>
                  </div>

                  {/* Summary Card */}
                  <div className="diagnosis-summary-box">
                    <div className={`health-circle health-circle-${healthLevel}`} style={{ margin: 0, width: '92px', height: '92px', flexShrink: 0 }}>
                      <span className="circle-score" style={{ fontSize: '1.75rem' }}>
                        {diagnosisResult.health_score}
                      </span>
                      <span className="circle-max">/100</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 className="inline-condition-title">
                        {diagnosisResult.detected_crop} →{' '}
                        {recs?.display_name || formatLabel(diagnosisResult.top_prediction)}
                      </h3>
                      <div className="summary-meta-line">
                        <span
                          className={`severity-badge severity-${String(
                            diagnosisResult.severity
                          ).toLowerCase()}`}
                        >
                          SEVERITY: {diagnosisResult.severity}
                        </span>
                        <span>🔬 Pathogen: {diagnosisResult.pathogen_type || 'Fungus'}</span>
                        <span>🎯 Confidence: {diagnosisResult.top_confidence_pct}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Multi-Lesion Detector Visualization */}
                  {previewUrl && diagnosisResult.lesion_detections?.length > 0 && (
                    <div className="lesion-section">
                      <div className="lesion-header-row">
                        <span className="lesion-tag">🎯 Multi-Lesion Detector</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {diagnosisResult.lesion_detections.length} spot regions highlighted
                        </span>
                      </div>
                      <div className="lesion-canvas-wrap">
                        <img src={previewUrl} alt="Lesion Scan" className="lesion-scan-img" />
                        {diagnosisResult.lesion_detections.map((det, idx) => (
                          <div
                            key={idx}
                            className={`lesion-bbox lesion-bbox-${det.colorType}`}
                            style={{
                              left: `${det.bbox.xPct}%`,
                              top: `${det.bbox.yPct}%`,
                              width: `${det.bbox.wPct}%`,
                              height: `${det.bbox.hPct}%`,
                            }}
                          >
                            <span className="lesion-bbox-label">
                              {det.label} {Math.round(det.confidence * 100)}%
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="lesion-chips-row">
                        {diagnosisResult.lesion_detections.map((det, idx) => (
                          <span key={idx} className={`lesion-chip lesion-chip-${det.colorType}`}>
                            ● {det.label} ({det.hindiLabel}) ({Math.round(det.confidence * 100)}%)
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Voice Treatment Guide */}
                  <VoiceTreatmentGuide diagnosis={diagnosisResult} />

                  {/* CIBRC Label Verified Pesticide & Safety Compliance + Organic Bio Alternative */}
                  <CibrcComplianceCard
                    cibrc={diagnosisResult.cibrc_compliance}
                    cropName={diagnosisResult.detected_crop}
                  />

                  {/* Commercial Remedies (Govt / IFFCO Bazar Store) */}
                  {diagnosisResult.commercial_remedies?.length > 0 && (
                    <div style={{ marginTop: '1.25rem' }}>
                      <h4 className="commercial-section-heading">
                        🛒 Commercial Remedies for {diagnosisResult.detected_crop} (Govt / IFFCO Store)
                      </h4>
                      <div className="recs-grid">
                        {diagnosisResult.commercial_remedies.slice(0, 2).map((rem) => (
                          <CommercialRemedyCard key={rem.id} remedy={rem} />
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: '1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => downloadPlantDiagnosisPdf(diagnosisResult)}
                    >
                      ⬇ Download Plant Details (PDF)
                    </button>
                    {diagnosisResult.diagnosis_id && (
                      <Link to={`/result/${diagnosisResult.diagnosis_id}`} className="btn-view">
                        Open Full Diagnosis Report →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🌱</div>
              <h3>Select Crop or Auto-Detect</h3>
              <p>
                Choose from 24 supported crops across 6 agricultural categories or let AI auto-detect
                your leaf species.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📸</div>
              <h3>Upload or Capture</h3>
              <p>
                Drag &amp; drop a leaf photo, browse your gallery, or capture live directly with your
                device camera.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔊</div>
              <h3>Voice &amp; CIBRC Compliance</h3>
              <p>
                Listen to treatment instructions in English or Hindi with verified PHI/REI safety
                compliance.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🏛️</div>
              <h3>Genuine Govt Store Links</h3>
              <p>
                Buy inputs directly from official IFFCO eBazar cooperative stores and verify on GOI
                CIB&amp;RC.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Detectable Conditions */}
      <section className="conditions-section">
        <div className="container">
          <h2 className="section-title">Detectable Conditions ({classes.length})</h2>
          <div className="conditions-grid">
            {classes.map((item) => (
              <div
                key={item.label}
                className={`condition-chip ${item.is_healthy ? 'healthy' : 'disease'}`}
              >
                {item.is_healthy ? '🌿' : '⚠️'} {item.display_name || item.label}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
