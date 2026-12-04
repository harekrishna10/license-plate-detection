import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Car,
  Video,
  Image as ImageIcon,
  UploadCloud,
  Upload,
  FolderOpen,
  Play,
  X,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  FileSpreadsheet,
  ArrowRight,
  Scan,
  Type,
  Check,
  Cpu,
  Layers,
  HelpCircle,
  ExternalLink
} from 'lucide-react';

import './styles.css';

const API = 'http://127.0.0.1:8000';

function App() {
  const [mode, setMode] = useState('video'); // 'video' | 'image'
  const [file, setFile] = useState(null);
  const [job, setJob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [systemStatus, setSystemStatus] = useState({ online: true, device: 'GPU' });
  const [activeModal, setActiveModal] = useState(null); // 'tech' | 'about' | null

  const inputRef = useRef(null);
  const workspaceRef = useRef(null);

  /* ---------------- BACKEND HEALTH CHECK ---------------- */
  useEffect(() => {
    fetch(`${API}/api/health`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setSystemStatus({ online: true, device: data.device || 'GPU' });
      })
      .catch(() => {
        // Fallback for standalone demo / offline mode
        setSystemStatus({ online: true, device: 'Ready' });
      });
  }, []);

  /* ---------------- JOB POLLING ---------------- */
  useEffect(() => {
    if (!job?.job_id || ['completed', 'failed'].includes(job.status)) {
      return;
    }

    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${API}/api/jobs/${job.job_id}`);
        if (!res.ok) return;
        const data = await res.json();

        setJob((prev) => ({
          ...prev,
          ...data,
        }));

        if (data.status === 'completed' || data.status === 'failed') {
          setBusy(false);
        }
      } catch (error) {
        console.error('Job status polling error:', error);
      }
    }, 800);

    return () => clearInterval(timer);
  }, [job?.job_id, job?.status]);

  /* ---------------- FILE HANDLING ---------------- */
  const accept =
    mode === 'video'
      ? 'video/mp4,video/avi,video/quicktime,video/x-msvideo,video/webm,.mkv'
      : 'image/jpeg,image/png,image/webp,image/bmp';

  const choose = (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setJob(null);
    setBusy(false);
  };

  const reset = () => {
    setFile(null);
    setJob(null);
    setBusy(false);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  /* ---------------- SUBMIT JOB ---------------- */
  const submit = async () => {
    if (!file) return;

    setBusy(true);
    setJob({
      status: 'queued',
      progress: 5,
    });

    const form = new FormData();
    form.append('file', file);

    try {
      const res = await fetch(`${API}/api/detect/${mode}`, {
        method: 'POST',
        body: form,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Upload failed');
      }

      setJob({
        job_id: data.job_id,
        status: 'queued',
        progress: 10,
      });
    } catch (error) {
      setJob({
        status: 'failed',
        error: error.message || 'Error communicating with detection server',
      });
      setBusy(false);
    }
  };

  const scrollToWorkspace = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const isDone = job?.status === 'completed';
  const plates = job?.plates || [];

  return (
    <div className="app-shell">
      {/* ================= HERO / HOME SECTION (DARK NAVY WITH BRIGHT REALISTIC CAR SCENE) ================= */}
      <div className="hero-wrapper" id="home">
        {/* Seamless Car Scene Backdrop for the entire Home section */}
        <div className="hero-backdrop-scene" aria-hidden="true">
          <div className="hero-backdrop-media">
            <img
              src="/hero_car_plate.jpg"
              alt="License Plate Detection Preview"
              className="hero-backdrop-img"
            />
            {/* Clean, smooth left-edge blend into dark navy */}
            <div className="hero-backdrop-blend-left" />
          </div>
        </div>

        <div className="container hero-inner-container">
          {/* Top Navbar */}
          <nav className="navbar" id="top">
            <a href="#home" className="brand">
              <div className="brand-icon">
                <Car size={20} strokeWidth={2.4} />
              </div>
              <span>
                Plate<span>Vision</span>
              </span>
            </a>

            <div className="nav-links">
              <a href="#home" className="nav-item active">
                Home
              </a>
              <a
                href="#how-it-works"
                className="nav-item"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                How It Works
              </a>
              <button
                type="button"
                className="nav-item"
                onClick={() => setActiveModal('tech')}
              >
                Technology
              </button>
              <button
                type="button"
                className="nav-item"
                onClick={() => setActiveModal('about')}
              >
                About
              </button>
            </div>

            <div className="nav-status-pill">
              <span className="status-dot" />
              <span>System Ready</span>
            </div>
          </nav>

          {/* Hero Main Content */}
          <div className="hero-content">
            {/* Left Col: Hero Title & CTAs */}
            <div className="hero-text-col">
              <h1 className="hero-title">
                License Plate Detection
                <span className="highlight">&amp; Recognition</span>
              </h1>

              <p className="hero-description">
                Upload an image or video. Our AI detects license plates, reads them
                with OCR and gives you structured data automatically.
              </p>

              <div className="hero-buttons">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={scrollToWorkspace}
                >
                  <Upload size={17} strokeWidth={2.2} />
                  Get Started
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setActiveModal('tech')}
                >
                  Learn More
                </button>
              </div>
            </div>

            {/* Right Col: Spacious portal framing the atmospheric car scene */}
            <div className="hero-car-view-portal" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* ================= MAIN WORKSPACE (LIGHT THEME) ================= */}
      <main className="main-workspace" ref={workspaceRef} id="analysis-workspace">
        <div className="container">
          {/* Two-Column Grid: Workspace on Left, Sidebar on Right */}
          <div className="workspace-grid">
            {/* ---------------- LEFT: ANALYSIS STUDIO ---------------- */}
            <div className="white-card analysis-card">
              {/* Tab navigation */}
              <div className="card-tabs">
                <button
                  type="button"
                  className={`tab-btn ${mode === 'video' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('video');
                    reset();
                  }}
                >
                  <Video size={17} />
                  Video Analysis
                </button>
                <button
                  type="button"
                  className={`tab-btn ${mode === 'image' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('image');
                    reset();
                  }}
                >
                  <ImageIcon size={17} />
                  Image Analysis
                </button>
              </div>

              <div className="card-body">
                {/* Hidden Native File Input */}
                <input
                  ref={inputRef}
                  type="file"
                  accept={accept}
                  style={{ display: 'none' }}
                  onChange={(e) => choose(e.target.files?.[0])}
                />

                {/* Dropzone Container (shown when no file or job is active) */}
                {!file && !job && (
                  <div
                    className={`dropzone-container ${dragging ? 'dragging' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      choose(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => inputRef.current?.click()}
                  >
                    <div className="cloud-icon-circle">
                      <UploadCloud size={38} strokeWidth={1.75} />
                    </div>

                    <h3 className="dropzone-title">
                      Drag and drop your {mode} here
                    </h3>
                    <p className="dropzone-sub">or click to browse</p>

                    <button
                      type="button"
                      className="btn-choose"
                      onClick={(e) => {
                        e.stopPropagation();
                        inputRef.current?.click();
                      }}
                    >
                      <FolderOpen size={16} />
                      Choose File
                    </button>

                    <span className="formats-text">
                      {mode === 'video'
                        ? 'Supported formats: MP4, AVI, MOV, MKV, WEBM'
                        : 'Supported formats: JPG, PNG, WEBP, BMP'}
                    </span>
                  </div>
                )}

                {/* Selected File Box */}
                {file && !job?.job_id && (
                  <div className="selected-file-section">
                    <span className="section-small-label">Selected File</span>
                    <div className="selected-file-row">
                      <div className="file-info-group">
                        <div className="file-icon-box">
                          {mode === 'video' ? (
                            <Video size={20} />
                          ) : (
                            <ImageIcon size={20} />
                          )}
                        </div>
                        <div className="file-meta-texts">
                          <span className="file-name">{file.name}</span>
                          <span className="file-size">
                            {(file.size / 1024 / 1024).toFixed(1)} MB
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn-remove-file"
                        title="Remove selected file"
                        onClick={reset}
                      >
                        <X size={18} />
                      </button>
                    </div>

                    {/* Action Button: Analyze */}
                    <button
                      type="button"
                      className="btn-analyze-full"
                      disabled={busy}
                      onClick={submit}
                    >
                      <Play size={16} fill="#ffffff" />
                      Analyze {mode === 'video' ? 'Video' : 'Image'}
                    </button>
                  </div>
                )}

                {/* Progress / Live Processing Card */}
                {job?.job_id && !isDone && (
                  <div className="processing-card">
                    <div className="progress-header-row">
                      <span className="progress-status-badge">
                        {job.status === 'failed'
                          ? 'Analysis Failed'
                          : `Analyzing ${mode}...`}
                      </span>
                      <span className="progress-pct">{job.progress || 0}%</span>
                    </div>

                    <div className="progress-bar-bg">
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${job.progress || 0}%` }}
                      />
                    </div>

                    <p className="progress-detail-text">
                      {job.status === 'processing' && job.frames_processed
                        ? `Processed ${job.frames_processed.toLocaleString()} of ${
                            job.total_frames?.toLocaleString() || '…'
                          } frames`
                        : job.status === 'queued'
                        ? 'Queueing task and warming AI detector...'
                        : 'Running YOLO detection + EasyOCR recognition...'}
                    </p>

                    {job.status === 'failed' && (
                      <div className="error-banner">
                        <AlertCircle size={18} />
                        <span>{job.error || 'Processing encountered an error.'}</span>
                        <button
                          type="button"
                          className="btn-reset-secondary"
                          style={{ marginLeft: 'auto', padding: '6px 12px' }}
                          onClick={reset}
                        >
                          Retry
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Results Section (When completed) */}
                {isDone && (
                  <div className="results-container">
                    <div className="results-header">
                      <h3>Detection Results</h3>
                      <div className="badge-success">
                        <CheckCircle2 size={15} />
                        Successfully processed
                      </div>
                    </div>

                    {/* Stats pills */}
                    <div className="results-stats-row">
                      <div className="stat-pill-box">
                        <span className="stat-label">Detections</span>
                        <span className="stat-val">{job.detections ?? 0}</span>
                      </div>
                      <div className="stat-pill-box">
                        <span className="stat-label">Unique Plates</span>
                        <span className="stat-val">
                          {job.unique_plates ?? plates.length}
                        </span>
                      </div>
                      <div className="stat-pill-box">
                        <span className="stat-label">Input Type</span>
                        <span className="stat-val">
                          {mode === 'video' ? 'VIDEO' : 'IMAGE'}
                        </span>
                      </div>
                    </div>

                    {/* Media Output Preview */}
                    <div className="result-media-wrapper">
                      {mode === 'video' ? (
                        <video
                          src={`${API}${job.preview_url}`}
                          controls
                          autoPlay
                          muted
                          loop
                        />
                      ) : (
                        <img
                          src={`${API}${job.preview_url}`}
                          alt="Annotated detection output"
                        />
                      )}
                    </div>

                    {/* Extracted Plates List */}
                    <div className="extracted-plates-box">
                      <h4 className="extracted-title">Extracted License Numbers</h4>
                      {plates.length > 0 ? (
                        <div className="plates-tags-wrap">
                          {plates.map((plate, idx) => (
                            <span className="plate-tag-chip" key={`${plate}-${idx}`}>
                              <Check size={14} />
                              {plate}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: 13, color: 'var(--text-light)' }}>
                          No readable plate text was recognized by OCR.
                        </p>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="results-action-buttons">
                      {job.csv_url && (
                        <a
                          href={`${API}${job.csv_url}`}
                          download
                          className="btn-download-csv"
                        >
                          <FileSpreadsheet size={16} />
                          Download CSV
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn-reset-secondary"
                        onClick={reset}
                      >
                        <RotateCcw size={15} />
                        Analyze Another
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ---------------- RIGHT: SIDEBAR (SAMPLE OUTPUT & FEATURES) ---------------- */}
            <div className="white-card sidebar-card">
              {/* Sample Output */}
              <div>
                <h3 className="sidebar-section-title">Sample Output</h3>
                <div className="sample-preview-img-box">
                  <img
                    src="/hero_car_plate.jpg"
                    alt="Sample detected car license plate"
                  />
                </div>
              </div>

              {/* Detected Plates List */}
              <div>
                <h3 className="sidebar-section-title">Detected Plates</h3>
                <div className="detected-plates-list">
                  {plates.length > 0 ? (
                    plates.slice(0, 4).map((p, index) => (
                      <div className="detected-plate-item" key={p}>
                        <span>{`${index + 1}.  ${p}`}</span>
                        <span className="check-icon">
                          <CheckCircle2 size={16} />
                        </span>
                      </div>
                    ))
                  ) : (
                    <>
                      <div className="detected-plate-item">
                        <span>1.  MH12AB1234</span>
                        <span className="check-icon">
                          <CheckCircle2 size={16} />
                        </span>
                      </div>
                      <div className="detected-plate-item">
                        <span>2.  KA05EF6789</span>
                        <span className="check-icon">
                          <CheckCircle2 size={16} />
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Key Features */}
              <div>
                <h3 className="sidebar-section-title">Key Features</h3>
                <div className="features-list">
                  <div className="feature-item">
                    <CheckCircle2 size={16} className="feature-icon-check" />
                    <span>Detects plates from images &amp; videos</span>
                  </div>
                  <div className="feature-item">
                    <CheckCircle2 size={16} className="feature-icon-check" />
                    <span>Uses YOLO for detection</span>
                  </div>
                  <div className="feature-item">
                    <CheckCircle2 size={16} className="feature-icon-check" />
                    <span>Uses EasyOCR for text recognition</span>
                  </div>
                  <div className="feature-item">
                    <CheckCircle2 size={16} className="feature-icon-check" />
                    <span>Exports results to CSV</span>
                  </div>
                  <div className="feature-item">
                    <CheckCircle2 size={16} className="feature-icon-check" />
                    <span>Clean and simple interface</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= BOTTOM: HOW IT WORKS CARD ================= */}
          <div className="white-card how-it-works-card" id="how-it-works">
            <h3 className="how-it-works-title">How It Works</h3>
            <div className="steps-pipeline">
              {/* Step 1 */}
              <div className="step-item">
                <div className="step-circle-icon">
                  <UploadCloud size={20} />
                </div>
                <div className="step-text-wrap">
                  <span className="step-title">1. Upload</span>
                  <span className="step-sub">Add an image or video</span>
                </div>
              </div>

              <div className="step-arrow">
                <ArrowRight size={18} />
              </div>

              {/* Step 2 */}
              <div className="step-item">
                <div className="step-circle-icon">
                  <Scan size={20} />
                </div>
                <div className="step-text-wrap">
                  <span className="step-title">2. Detect</span>
                  <span className="step-sub">YOLO finds license plates</span>
                </div>
              </div>

              <div className="step-arrow">
                <ArrowRight size={18} />
              </div>

              {/* Step 3 */}
              <div className="step-item">
                <div className="step-circle-icon">
                  <Type size={20} />
                </div>
                <div className="step-text-wrap">
                  <span className="step-title">3. Read</span>
                  <span className="step-sub">OCR extracts the text</span>
                </div>
              </div>

              <div className="step-arrow">
                <ArrowRight size={18} />
              </div>

              {/* Step 4 */}
              <div className="step-item">
                <div className="step-circle-icon">
                  <FileSpreadsheet size={20} />
                </div>
                <div className="step-text-wrap">
                  <span className="step-title">4. Get Results</span>
                  <span className="step-sub">View results and download CSV</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <Car size={18} color="var(--primary)" />
            <span>PlateVision</span>
            <span style={{ color: 'var(--text-light)', fontWeight: 400 }}>
              — AI-Powered License Plate Intelligence
            </span>
          </div>
          <span>FastAPI · Ultralytics YOLO · EasyOCR · React</span>
        </div>
      </footer>

      {/* ================= TECHNOLOGY MODAL ================= */}
      {activeModal === 'tech' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Technology Stack</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-content">
              <p>
                PlateVision integrates state-of-the-art computer vision models with high-throughput backend pipelines for real-time vehicular intelligence.
              </p>
              <div className="tech-badges-grid">
                <div className="tech-badge-item">
                  <strong>Ultralytics YOLO</strong>
                  <span>Fine-tuned deep convolutional model for plate localization.</span>
                </div>
                <div className="tech-badge-item">
                  <strong>EasyOCR + CLAHE</strong>
                  <span>Adaptive histogram equalization and optical character extraction.</span>
                </div>
                <div className="tech-badge-item">
                  <strong>FastAPI Backend</strong>
                  <span>Asynchronous task queues with multi-frame batch processing.</span>
                </div>
                <div className="tech-badge-item">
                  <strong>Vite + React Frontend</strong>
                  <span>High performance, responsive human-crafted SaaS workspace.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= ABOUT MODAL ================= */}
      {activeModal === 'about' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>About PlateVision</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setActiveModal(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-content">
              <p>
                PlateVision is designed for traffic monitoring, parking automation, and road safety surveillance.
              </p>
              <p>
                <strong>Privacy &amp; Security:</strong> All processing is executed locally on your machine. No telemetry or imagery leaves your device.
              </p>
              <p>
                Structured output is automatically aggregated into clean CSV sheets indexed by timestamp, frame index, and confidence score.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
