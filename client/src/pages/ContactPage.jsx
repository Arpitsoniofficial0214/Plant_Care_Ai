import { useState } from 'react';
import { api } from '../api/client';
import { useFlash } from '../context/FlashContext';

export default function ContactPage() {
  const { addFlash } = useFlash();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: 'General Inquiry',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await api.submitContact(form);
      addFlash(
        data.message ||
          'Thank you for reaching out! Your message has been sent successfully. Our team will get back to you shortly.',
        'success'
      );
      setForm({ name: '', email: '', subject: 'General Inquiry', message: '' });
    } catch (err) {
      addFlash(err.message || 'Failed to submit message. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-main">
      <div className="container">
        <div className="page-header text-center">
          <h1 className="page-title">📬 Contact Us</h1>
          <p className="page-subtitle">
            Have questions, feedback, or need help with a plant diagnosis? Send us a message!
          </p>
        </div>

        <div className="contact-grid">
          <div className="contact-card">
            <form onSubmit={handleSubmit} className="contact-form">
              <div className="form-group">
                <label htmlFor="name">Your Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="form-input"
                  placeholder="John Doe"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Your Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="form-input"
                  placeholder="john@example.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="subject">Subject / Inquiry Topic</label>
                <select
                  id="subject"
                  name="subject"
                  className="form-input"
                  value={form.subject}
                  onChange={handleChange}
                  required
                >
                  <option value="General Inquiry">General Inquiry</option>
                  <option value="Plant Care Advice">Plant Care Advice</option>
                  <option value="Model Accuracy Feedback">Model Accuracy Feedback</option>
                  <option value="Technical Support">Technical Support</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="message">Message</label>
                <textarea
                  id="message"
                  name="message"
                  className="form-input"
                  rows="5"
                  placeholder="Describe your question or feedback..."
                  value={form.message}
                  onChange={handleChange}
                  required
                />
              </div>

              <button type="submit" className="btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>

          <div className="contact-info-card">
            <h2>Get in Touch</h2>
            <p>
              Our team of agronomy and AI engineers is available to help with model feedback and
              custom crop integration.
            </p>

            <div className="contact-item">
              <span className="item-icon">📍</span>
              <div>
                <strong>Location</strong>
                <p>Local AI Plant Lab &amp; Systems</p>
              </div>
            </div>
            <div className="contact-item">
              <span className="item-icon">✉️</span>
              <div>
                <strong>Email</strong>
                <p>support@plantcare.ai</p>
              </div>
            </div>
            <div className="contact-item">
              <span className="item-icon">⚡</span>
              <div>
                <strong>Response Time</strong>
                <p>Within 24 Hours</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
