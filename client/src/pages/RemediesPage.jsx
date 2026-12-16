import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';
import WeatherBanner from '../components/WeatherBanner';
import CommercialRemedyCard from '../components/CommercialRemedyCard';

export default function RemediesPage() {
  const { addFlash } = useFlash();
  const [remedies, setRemedies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [govtPortalUrl, setGovtPortalUrl] = useState(
    'https://ppqs.gov.in/divisions/cib-rc/registered-products'
  );
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getClasses()
      .then((data) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getRemedies({
        q: query || undefined,
        category: category || undefined,
        crop: selectedCrop || undefined,
      })
      .then((data) => {
        if (cancelled) return;
        setRemedies(data.remedies || []);
        if (data.govtPortalUrl) setGovtPortalUrl(data.govtPortalUrl);
      })
      .catch((err) => {
        if (!cancelled) addFlash(err.message || 'Failed to load remedies.', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, category, selectedCrop, addFlash]);

  const selectedCropMeta = categories
    .flatMap((g) => g.crops)
    .find((c) => c.key === selectedCrop);

  return (
    <main className="page-main">
      <div className="container">
        <WeatherBanner />

        <div className="table-card" style={{ marginBottom: '1.5rem' }}>
          <div className="page-header" style={{ marginBottom: '1rem' }}>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.55rem' }}>
                🛒{' '}
                {selectedCrop
                  ? `Commercial Remedies for ${selectedCropMeta?.label || selectedCrop}`
                  : 'Fertilizer & Pesticide Recommendations Module'}
              </h1>
              <p className="page-subtitle">
                Verified treatment products categorized by crop, disease, pack size, dose, INR
                price, and direct official Government / IFFCO Bazar Cooperative purchase links.
              </p>
            </div>
            <a
              href={govtPortalUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              🏛️ GOI CIB&amp;RC Registry ↗
            </a>
          </div>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-input"
              style={{ flex: 2, minWidth: '200px' }}
              placeholder="Search remedy, brand, or disease (e.g. Saaf, Amistar, Cotton, Blight)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="form-input"
              style={{ flex: 1, minWidth: '190px' }}
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
            >
              <option value="">All Crops (सभी फसलें)</option>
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
            <select
              className="form-input"
              style={{ flex: 1, minWidth: '180px' }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="Chemical">Chemical (CIBRC)</option>
              <option value="Organic">Organic / Bio-Control</option>
              <option value="Nutrient">Nutrient &amp; Immunity</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading commercial remedies...</p>
          </div>
        ) : remedies.length === 0 ? (
          <div className="empty-state">
            <h3>No remedies matched your filter</h3>
            <p>Try clearing the search query or selecting a different crop.</p>
          </div>
        ) : (
          <div className="species-grid">
            {remedies.map((rem) => (
              <CommercialRemedyCard key={rem.id} remedy={rem} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
