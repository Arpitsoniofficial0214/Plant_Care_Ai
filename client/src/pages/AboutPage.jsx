export default function AboutPage() {
  return (
    <main className="page-main">
      <div className="container">
        <div className="page-header text-center">
          <span className="hero-badge">🌿 AI For Sustainable Agriculture</span>
          <h1 className="page-title">About Plant Care AI</h1>
          <p className="page-subtitle">
            Empowering gardeners, farmers, and plant lovers with instant computer vision disease
            detection.
          </p>
        </div>

        <div className="about-grid">
          <div className="about-card">
            <div className="about-icon">🎯</div>
            <h2>Our Mission</h2>
            <p>
              To eliminate crop failure and plant disease loss by putting rapid, offline-capable AI
              diagnostics directly into the hands of growers everywhere.
            </p>
          </div>
          <div className="about-card">
            <div className="about-icon">🧠</div>
            <h2>JavaScript Vision Core</h2>
            <p>
              Built in Node.js with Sharp image preprocessing and color/texture leaf feature
              scoring across 16+ plant disease classes, delivering sub-second predictions.
            </p>
          </div>
          <div className="about-card">
            <div className="about-icon">🩺</div>
            <h2>Holistic Care Advice</h2>
            <p>
              Beyond detection, our expert Knowledge Engine generates actionable treatment plans
              covering chemical, organic, and cultural practices.
            </p>
          </div>
        </div>

        <div className="tech-section">
          <h2 className="section-title">Technology Stack</h2>
          <div className="tech-tags">
            <span className="tech-tag">MongoDB &amp; Mongoose</span>
            <span className="tech-tag">Express.js REST API</span>
            <span className="tech-tag">React 19 &amp; Vite</span>
            <span className="tech-tag">Node.js JavaScript</span>
            <span className="tech-tag">Sharp Image Processing</span>
            <span className="tech-tag">JWT &amp; Scrypt Auth</span>
          </div>
        </div>
      </div>
    </main>
  );
}
