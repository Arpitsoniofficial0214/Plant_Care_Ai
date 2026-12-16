export default function CibrcComplianceCard({ cibrc, cropName }) {
  if (!cibrc) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
      {/* AI Pesticide Recommendation (CIBRC Label Verified) */}
      <div className="cibrc-panel">
        <div className="cibrc-heading">🧪 AI Pesticide Recommendation (CIBRC Label Verified)</div>
        <span className="cibrc-verified-pill">✅ {cibrc.badge}</span>

        <div className="cibrc-grid-2">
          <div className="cibrc-field-box">
            <div className="cibrc-field-label">RECOMMENDED PESTICIDE</div>
            <div className="cibrc-field-val cibrc-red">{cibrc.recommendedPesticide}</div>
          </div>
          <div className="cibrc-field-box">
            <div className="cibrc-field-label">ACTIVE INGREDIENT</div>
            <div className="cibrc-field-val">{cibrc.activeIngredient}</div>
          </div>
          <div className="cibrc-field-box">
            <div className="cibrc-field-label">FORMULATION</div>
            <div className="cibrc-field-val">{cibrc.formulation}</div>
          </div>
          <div className="cibrc-field-box">
            <div className="cibrc-field-label">VERIFIED LABEL DOSAGE</div>
            <div className="cibrc-field-val cibrc-green">⚗️ {cibrc.verifiedDosage}</div>
          </div>
        </div>

        {cibrc.brandAlternatives?.length > 0 && (
          <div style={{ marginTop: '0.85rem' }}>
            <div className="cibrc-sub-title">Verified Brand Alternatives (Label-Approved):</div>
            <div className="cibrc-brands-row">
              {cibrc.brandAlternatives.map((b) => (
                <a
                  key={b.name}
                  href={b.buyUrl || 'https://iffcobazar.co.in/en/category/pesticide'}
                  target="_blank"
                  rel="noreferrer"
                  className="cibrc-brand-chip"
                >
                  <strong>{b.name}</strong>
                  <span>
                    {b.brand} • {b.pack}
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="cibrc-field-box" style={{ marginTop: '0.85rem' }}>
          <div className="cibrc-sub-title">Application Method ({cropName || 'Crop'}):</div>
          <p className="cibrc-method-text">{cibrc.applicationMethod}</p>
        </div>

        {/* Agricultural Safety & Label Compliance */}
        <div className="cibrc-safety-wrap">
          <div className="cibrc-safety-heading">🛡️ Agricultural Safety &amp; Label Compliance</div>
          <div className="cibrc-grid-2">
            <div className="cibrc-safety-box">
              <div className="cibrc-safety-label">🕒 PRE-HARVEST INTERVAL (PHI)</div>
              <div className="cibrc-safety-val">{cibrc.safety?.phi}</div>
            </div>
            <div className="cibrc-safety-box">
              <div className="cibrc-safety-label">🛡️ RESTRICTED-ENTRY INTERVAL (REI)</div>
              <div className="cibrc-safety-val">{cibrc.safety?.rei}</div>
            </div>
            <div className="cibrc-safety-box">
              <div className="cibrc-safety-label">🦺 REQUIRED PPE</div>
              <div className="cibrc-safety-val">{cibrc.safety?.ppe}</div>
            </div>
            <div className="cibrc-safety-box">
              <div className="cibrc-safety-label">🚫 MAX APPLICATION LIMIT</div>
              <div className="cibrc-safety-val">{cibrc.safety?.maxLimit}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Organic & Biological Alternative */}
      {cibrc.organicAlternative && (
        <div className="organic-alt-panel">
          <div className="organic-alt-heading">
            🌿 Organic &amp; Biological Alternative (जैविक व प्राकृतिक उपचार)
          </div>
          <span className="cibrc-verified-pill" style={{ marginBottom: '0.6rem' }}>
            Eco-Safe Bio-Control
          </span>
          <div className="organic-alt-lines">
            <div>
              <strong>Bio-Agent / Botanical:</strong> {cibrc.organicAlternative.bioAgent}
            </div>
            <div>
              <strong>Recommended Rate:</strong> {cibrc.organicAlternative.rate}
            </div>
            <div>💡 {cibrc.organicAlternative.tip}</div>
          </div>
        </div>
      )}
    </div>
  );
}
