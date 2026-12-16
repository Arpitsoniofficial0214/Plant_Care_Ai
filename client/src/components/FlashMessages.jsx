import { useFlash } from '../context/FlashContext';

export default function FlashMessages() {
  const { messages, removeFlash } = useFlash();

  if (messages.length === 0) return null;

  return (
    <div className="flash-container">
      {messages.map((msg) => (
        <div key={msg.id} className={`flash flash-${msg.category}`}>
          <span>{msg.text}</span>
          <button
            type="button"
            className="flash-close"
            onClick={() => removeFlash(msg.id)}
            aria-label="Close notification"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
