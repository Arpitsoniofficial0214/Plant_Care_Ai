export default function CommercialRemedyCard({ remedy }) {
  if (!remedy) return null;

  const govtStoreUrl = remedy.buyUrl || 'https://iffcobazar.co.in/en/category/pesticide';
  const govtVerifyUrl =
    remedy.govtVerifyUrl || 'https://ppqs.gov.in/divisions/cib-rc/registered-products';

  return (
    <div className="commercial-remedy-card">
      <div className="remedy-top-row">
        <div className="remedy-icon-box">🌱</div>
        <div className="remedy-price">₹{remedy.priceInr}</div>
      </div>

      <h3 className="remedy-title">{remedy.name}</h3>
      <div className="remedy-brand">Brand: {remedy.brand}</div>
      <div className="remedy-type">{remedy.typeLabel || remedy.category}</div>

      <div className="remedy-meta-list">
        <div className="remedy-meta-item">
          <strong>🌱 Suitable Crop &amp; Disease:</strong>{' '}
          {remedy.suitableSummary || remedy.targetDiseases?.join(', ')}
        </div>
        <div className="remedy-meta-item">
          <strong>📦 Pack Size:</strong> {remedy.packSize || '500 grams'}
        </div>
        <div className="remedy-meta-item">
          <strong>💊 Dosage &amp; Application Method:</strong> {remedy.dosage}
        </div>
      </div>

      {remedy.safetyNotes && (
        <div className="remedy-warning-box">
          <span>⚠️</span>
          <span>{remedy.safetyNotes}</span>
        </div>
      )}

      <div className="remedy-footer">
        <span className="remedy-updated">
          🏛️ Genuine Govt / Co-op Source • {remedy.updatedAt || '22-Aug-2026'}
        </span>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <a
            href={govtVerifyUrl}
            target="_blank"
            rel="noreferrer"
            className="remedy-verify-link"
            title="Verify on Directorate of Plant Protection, Quarantine & Storage (GOI)"
          >
            GOI CIBRC ↗
          </a>
          <a
            href={govtStoreUrl}
            target="_blank"
            rel="noreferrer"
            className="remedy-buy-link"
            title="Buy directly from IFFCO Bazar (Official Cooperative Store)"
          >
            Buy on Govt / IFFCO Store ↗
          </a>
        </div>
      </div>
    </div>
  );
}
