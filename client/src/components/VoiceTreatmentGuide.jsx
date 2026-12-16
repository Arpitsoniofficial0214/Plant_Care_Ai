import { useEffect, useMemo, useRef, useState } from 'react';

export default function VoiceTreatmentGuide({ diagnosis }) {
  const audioRef = useRef(null);
  const objectUrlRef = useRef('');

  const [lang, setLang] = useState('hi');
  const [showText, setShowText] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | loading | playing | paused
  const [errorMsg, setErrorMsg] = useState('');

  const cleanupAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = '';
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
  };

  useEffect(() => {
    cleanupAudio();
    return () => cleanupAudio();
  }, [diagnosis, lang]);

  const spokenText = useMemo(() => {
    if (!diagnosis) return '';
    const crop = diagnosis.detected_crop || 'पौधा';
    const condition =
      diagnosis.recommendations?.display_name || diagnosis.top_prediction || 'रोग';
    const cibrc = diagnosis.cibrc_compliance;

    if (lang === 'hi') {
      if (cibrc?.isHealthy) {
        return `फसल: ${crop}। परिणाम: आपका पौधा स्वस्थ है। देखभाल: ${cibrc.applicationMethod}`;
      }
      return (
        `फसल: ${crop}। रोग की पहचान: ${condition}। गंभीरता: ${diagnosis.severity}। ` +
        `सिफारिश की गई दवा: ${cibrc?.recommendedPesticide || 'दवा'}। ` +
        `मात्रा: ${cibrc?.verifiedDosage || 'लेबल के अनुसार'}। ` +
        `जैविक विकल्प: ${cibrc?.organicAlternative?.bioAgent || 'नीम तेल'} (${
          cibrc?.organicAlternative?.rate || ''
        })। ` +
        `सुरक्षा चेतावनी: छिड़काव के समय दस्ताने और मास्क पहनें।`
      );
    }

    if (cibrc?.isHealthy) {
      return `Crop: ${crop}. Result: ${condition}. Your plant is healthy. ${cibrc.applicationMethod}`;
    }

    return (
      `Crop: ${crop}. Detected disease: ${condition}. Severity: ${diagnosis.severity}. ` +
      `Recommended pesticide: ${cibrc?.recommendedPesticide || 'See prescriptions'}. ` +
      `Verified dosage: ${cibrc?.verifiedDosage || 'Follow label'}. ` +
      `Application method: ${cibrc?.applicationMethod || ''}. ` +
      `Organic alternative: ${cibrc?.organicAlternative?.bioAgent || ''} at ${
        cibrc?.organicAlternative?.rate || ''
      }. ` +
      `Safety notice: ${cibrc?.safety?.phi || ''}. Wear ${cibrc?.safety?.ppe || 'protective gear'}.`
    );
  }, [diagnosis, lang]);

  const speakWithBrowserFallback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorMsg('Voice playback is not supported in this browser.');
      setStatus('idle');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    const voices = window.speechSynthesis.getVoices();
    const targetPrefix = lang === 'hi' ? 'hi' : 'en';
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ||
      voices.find((v) => v.lang.toLowerCase().includes('in')) ||
      voices[0];

    if (matchingVoice) {
      utterance.voice = matchingVoice;
      utterance.lang = matchingVoice.lang;
    } else {
      utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    }

    utterance.rate = 0.95;
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => setStatus('idle');
    setStatus('playing');
    window.speechSynthesis.speak(utterance);
  };

  const handlePlay = async () => {
    if (!spokenText) return;
    setErrorMsg('');

    // If already loaded and paused, resume directly
    if (audioRef.current && status === 'paused') {
      try {
        await audioRef.current.play();
        setStatus('playing');
        return;
      } catch {
        // fall through to reload
      }
    }

    cleanupAudio();
    setStatus('loading');

    try {
      const apiBase = import.meta.env.VITE_API_URL || '/api';
      const ttsUrl = `${apiBase}/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(
        spokenText
      )}`;
      const res = await fetch(ttsUrl);
      if (!res.ok) {
        throw new Error(`TTS HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objUrl;

      const audio = new Audio(objUrl);
      audioRef.current = audio;
      audio.onended = () => setStatus('idle');
      audio.onerror = () => {
        speakWithBrowserFallback();
      };

      await audio.play();
      setStatus('playing');
    } catch {
      speakWithBrowserFallback();
    }
  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
      return;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  };

  const handleResume = async () => {
    if (audioRef.current) {
      try {
        await audioRef.current.play();
        setStatus('playing');
      } catch {
        // ignore
      }
      return;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.resume();
      setStatus('playing');
    }
  };

  const handleStop = () => {
    cleanupAudio();
  };

  if (!diagnosis) return null;

  return (
    <div className="voice-guide-box">
      <div className="voice-guide-title">🔊 Voice Treatment Guide (आवाज़ में उपचार सुनें)</div>
      <p className="voice-guide-sub">
        Reads disease, pesticide, dosage, water quantity, application steps &amp; safety warnings.
      </p>

      <div className="voice-controls-row">
        <div className="voice-lang-group">
          <button
            type="button"
            className={`voice-lang-btn${lang === 'en' ? ' active' : ''}`}
            onClick={() => setLang('en')}
          >
            English
          </button>
          <button
            type="button"
            className={`voice-lang-btn${lang === 'hi' ? ' active' : ''}`}
            onClick={() => setLang('hi')}
          >
            हिंदी (Hindi)
          </button>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={handlePlay}
          disabled={status === 'loading'}
        >
          🔊{' '}
          {status === 'loading'
            ? 'Loading Voice...'
            : status === 'playing'
              ? 'Restart Voice'
              : 'Listen to Treatment'}
        </button>
      </div>

      <div className="voice-playback-row">
        <button
          type="button"
          className="voice-mini-btn"
          onClick={handlePlay}
          disabled={status === 'loading'}
        >
          ▶ Play
        </button>
        <button
          type="button"
          className="voice-mini-btn"
          onClick={handlePause}
          disabled={status !== 'playing'}
        >
          ⏸ Pause
        </button>
        <button
          type="button"
          className="voice-mini-btn"
          onClick={handleResume}
          disabled={status !== 'paused'}
        >
          ↻ Resume
        </button>
        <button type="button" className="voice-mini-btn" onClick={handleStop}>
          ⏹ Stop
        </button>
        <button
          type="button"
          className="btn-link"
          style={{ marginLeft: 'auto', fontSize: '0.82rem' }}
          onClick={() => setShowText((s) => !s)}
        >
          {showText ? 'Hide Spoken Text' : 'Show Spoken Text'}
        </button>
      </div>

      {errorMsg && (
        <div style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '0.4rem' }}>{errorMsg}</div>
      )}

      {showText && <div className="voice-spoken-preview">{spokenText}</div>}
    </div>
  );
}
