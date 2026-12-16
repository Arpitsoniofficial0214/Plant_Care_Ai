import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function WeatherBanner() {
  const [region, setRegion] = useState('local');
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getWeatherRisk({ region })
      .then((data) => {
        if (!cancelled) setWeather(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [region]);

  if (!weather) return null;

  const badgeClass =
    weather.riskCode === 'HIGH'
      ? 'risk-pill risk-high'
      : weather.riskCode === 'MEDIUM'
        ? 'risk-pill risk-medium'
        : 'risk-pill risk-low';

  return (
    <div className="weather-banner">
      <div className="weather-banner-left">
        <span className="weather-icon">⛅</span>
        <div>
          <div className="weather-title">Weather Disease Risk Forecast</div>
          <div className="weather-meta">
            <select
              aria-label="Select region"
              className="weather-region-select"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              {(weather.regions || []).map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
            <span>
              • Temp: {weather.tempC}°C • Humidity: {weather.humidity}%
            </span>
          </div>
        </div>
      </div>

      <div className="weather-banner-right">
        <span className={badgeClass}>{weather.riskLevel}</span>
        <span className="weather-advice">{weather.advice}</span>
      </div>
    </div>
  );
}
