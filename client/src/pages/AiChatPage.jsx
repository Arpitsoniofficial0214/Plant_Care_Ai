import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';

export default function AiChatPage() {
  const { addFlash } = useFlash();
  const [plants, setPlants] = useState([]);
  const [selectedPlantId, setSelectedPlantId] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api
      .getPlants()
      .then((data) => setPlants(data.plants || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .getAiHistory(selectedPlantId || undefined)
      .then((data) => {
        const list = data.histories || [];
        const match = selectedPlantId
          ? list.find((h) => h.plant?._id === selectedPlantId || h.plant === selectedPlantId)
          : list.find((h) => !h.plant);
        setMessages(match?.messages || []);
      })
      .catch(() => {});
  }, [selectedPlantId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setSending(true);
    try {
      const data = await api.aiChat({
        message: input.trim(),
        plantId: selectedPlantId || null,
      });
      setMessages(data.messages || []);
      setInput('');
    } catch (err) {
      addFlash(err.message || 'AI chat failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="page-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="page-title">🤖 Plant Care AI Assistant</h1>
            <p className="page-subtitle">Ask questions with optional context from your saved plants</p>
          </div>
        </div>

        <div className="table-card">
          <div className="form-group">
            <label htmlFor="chat-plant-select">Plant Context (optional)</label>
            <select
              id="chat-plant-select"
              className="form-input"
              value={selectedPlantId}
              onChange={(e) => setSelectedPlantId(e.target.value)}
            >
              <option value="">General Plant Care</option>
              {plants.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.species || 'Plant'})
                </option>
              ))}
            </select>
          </div>

          <div
            className="predictions-list"
            style={{ minHeight: '220px', maxHeight: '420px', overflowY: 'auto', marginBottom: '1.25rem' }}
          >
            {messages.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>
                Start a conversation below to get personalized plant care guidance.
              </p>
            ) : (
              messages.map((m, idx) => (
                <div className="rec-card" key={`${m.role}-${idx}`}>
                  <div className="rec-category">{m.role === 'user' ? 'You' : 'Plant Care AI'}</div>
                  <div className="rec-text" style={{ whiteSpace: 'pre-wrap' }}>
                    {m.content}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.75rem' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Ask about watering, yellowing leaves, sunlight..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button
              type="submit"
              className="btn-primary"
              style={{ width: 'auto', whiteSpace: 'nowrap' }}
              disabled={sending || !input.trim()}
            >
              {sending ? 'Thinking...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
