import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';

export default function MspPricesPage() {
  const { addFlash } = useFlash();
  const [prices, setPrices] = useState([]);
  const [states, setStates] = useState([]);
  const [officialPortals, setOfficialPortals] = useState({
    agmarknet: 'https://agmarknet.gov.in/',
    enam: 'https://enam.gov.in/web/',
  });
  const [selectedCropId, setSelectedCropId] = useState('wheat');
  const [selectedState, setSelectedState] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getMspPrices({ state: selectedState })
      .then((data) => {
        if (cancelled) return;
        const list = data.prices || [];
        setPrices(list);
        if (data.states) setStates(data.states);
        if (data.officialPortals) setOfficialPortals(data.officialPortals);
        if (list.length > 0 && !list.some((p) => p.id === selectedCropId)) {
          setSelectedCropId(list[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) addFlash(err.message || 'Failed to load MSP & mandi prices.', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedState, selectedCropId, addFlash]);

  const activeCrop = prices.find((p) => p.id === selectedCropId) || prices[0] || null;
  const mandiRates = activeCrop?.mandiRates || [];

  return (
    <main className="page-main">
      <div className="container">
        <div className="table-card">
          <div className="page-header" style={{ marginBottom: '1rem' }}>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.6rem' }}>
                📈 Crop Prices &amp; Government MSP Module
              </h1>
              <p className="page-subtitle">
                Official Government Minimum Support Price (MSP) in ₹ per quintal and live Mandi
                market rates across major agricultural hubs.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <a
                href={officialPortals.enam}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                🏛️ eNAM Portal (GOI) ↗
              </a>
              <a
                href={officialPortals.agmarknet}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                🏛️ Agmarknet (GOI) ↗
              </a>
            </div>
          </div>

          <div className="msp-filter-row">
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label htmlFor="msp-crop-select">🌾 Select Crop:</label>
              <select
                id="msp-crop-select"
                className="form-input"
                value={activeCrop?.id || ''}
                onChange={(e) => setSelectedCropId(e.target.value)}
              >
                {prices.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.crop} ({p.category})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label htmlFor="msp-state-select">📍 Filter State / Region:</label>
              <select
                id="msp-state-select"
                className="form-input"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
              >
                <option value="all">All States &amp; Mandis</option>
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading Government MSP and Mandi market prices...</p>
            </div>
          ) : activeCrop ? (
            <>
              <div className="msp-hero-box">
                <div>
                  <div className="msp-hero-eyebrow">GOVERNMENT MSP RATE (2025–26)</div>
                  <div className="msp-hero-crop">{activeCrop.crop}</div>
                </div>
                <div className="msp-hero-price-wrap">
                  <div className="msp-hero-price">
                    {activeCrop.mspInr
                      ? `₹${activeCrop.mspInr.toLocaleString('en-IN')}`
                      : `₹${activeCrop.marketAvgInr.toLocaleString('en-IN')}`}
                  </div>
                  <div className="msp-hero-unit">
                    {activeCrop.mspInr ? 'per quintal (100 kg)' : 'Mandi benchmark / quintal'}
                  </div>
                </div>
              </div>

              <h2 className="commercial-section-heading" style={{ marginTop: '1.5rem' }}>
                📊 Live Mandi Market Prices (₹ / Quintal)
              </h2>

              {mandiRates.length === 0 ? (
                <div className="empty-state">
                  <p>No mandis listed for the selected state. Try &quot;All States &amp; Mandis&quot;.</p>
                </div>
              ) : (
                <div className="mandi-grid">
                  {mandiRates.map((m) => {
                    const diff = activeCrop.mspInr ? m.modalPrice - activeCrop.mspInr : null;
                    return (
                      <div className="mandi-card" key={`${m.mandi}-${m.state}`}>
                        <div className="mandi-card-top">
                          <span className="mandi-name">📍 {m.mandi}</span>
                          <span className="mandi-state">{m.state}</span>
                        </div>

                        <div className="mandi-price-row">
                          <div>
                            <div className="mandi-label">Modal (Average) Price:</div>
                            <div className="mandi-minmax">Min: ₹{m.minPrice}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="mandi-modal-price">₹{m.modalPrice}</div>
                            <div className="mandi-minmax">Max: ₹{m.maxPrice}</div>
                          </div>
                        </div>

                        <div className="mandi-vs-row">
                          <span>Trade vs Govt MSP:</span>
                          {diff !== null ? (
                            <span className={`mandi-diff-pill ${diff >= 0 ? 'above' : 'below'}`}>
                              {diff >= 0 ? `+₹${diff} Above MSP` : `₹${Math.abs(diff)} Below MSP`}
                            </span>
                          ) : (
                            <span className="mandi-diff-pill above">Mandi Benchmark</span>
                          )}
                        </div>

                        <div className="mandi-footer">
                          <span>Arrivals: {m.arrivalsQuintals} Quintals</span>
                          <span>Updated: {m.updatedAt}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}
