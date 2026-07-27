import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { motion, AnimatePresence, useInView } from "motion/react";

// ── Constants ────────────────────────────────────────────────────────────────

const PIPELINE_STAGES = [
  { id: 1, label: "Applied" },
  { id: 2, label: "AI Screen" },
  { id: 3, label: "Interview" },
  { id: 4, label: "Offer" },
];

const PIPELINE_CANDIDATES = [
  { name: "A. Reyes", stage: 2, score: 91 },
  { name: "J. Park", stage: 3, score: 87 },
  { name: "M. Obi", stage: 1, score: 74 },
  { name: "S. Lund", stage: 4, score: 95 },
];

const SCORECARD = [
  { label: "Communication", score: 88 },
  { label: "Technical Depth", score: 94 },
  { label: "Culture Fit", score: 79 },
  { label: "Problem Solving", score: 91 },
];

// ── LP_CSS ────────────────────────────────────────────────────────────────────

const LP_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&family=DM+Sans:wght@400;500&family=IBM+Plex+Mono:wght@400;500&family=Bebas+Neue&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .lp-root {
    background: #0D0D0D;
    color: #F2EDE4;
    font-family: 'DM Sans', sans-serif;
    min-height: 100vh;
    overflow-x: hidden;
  }

  .lp-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 48px;
    border-bottom: 1px solid #2A2A2A;
    background: #0D0D0D;
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .lp-logo {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: 22px;
    color: #F2EDE4;
    letter-spacing: -0.5px;
  }

  .lp-logo span { color: #E8401C; }

  .lp-nav-actions { display: flex; gap: 12px; align-items: center; }

  .lp-btn-ghost {
    background: transparent;
    border: 1px solid #2A2A2A;
    color: #F2EDE4;
    padding: 9px 20px;
    border-radius: 6px;
    font-family: 'DM Sans', sans-serif;
    font-size: 14px;
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;
  }
  .lp-btn-ghost:hover { border-color: #F2EDE4; }

  .lp-btn-primary {
    background: #E8401C;
    border: 1px solid #E8401C;
    color: #F2EDE4;
    padding: 9px 20px;
    border-radius: 6px;
    font-family: 'DM Sans', sans-serif;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: opacity 0.2s;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .lp-btn-primary:hover { opacity: 0.88; }

  .lp-btn-lime {
    background: #C5F135;
    border: 1px solid #C5F135;
    color: #0D0D0D;
    padding: 12px 28px;
    border-radius: 6px;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    transition: opacity 0.2s;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .lp-btn-lime:hover { opacity: 0.88; }

  /* HERO */
  .lp-hero {
    display: grid;
    grid-template-columns: 1fr 420px;
    gap: 64px;
    align-items: center;
    padding: 96px 48px 80px;
    max-width: 1200px;
    margin: 0 auto;
  }

  @media (max-width: 900px) {
    .lp-hero { grid-template-columns: 1fr; padding: 64px 24px; }
  }

  .lp-hero-eyebrow {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    letter-spacing: 2px;
    color: #E8401C;
    text-transform: uppercase;
    margin-bottom: 20px;
  }

  .lp-hero-h1 {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: clamp(42px, 5.5vw, 72px);
    line-height: 1.05;
    letter-spacing: -1.5px;
    color: #F2EDE4;
    margin-bottom: 24px;
  }

  .lp-hero-h1 em {
    font-style: normal;
    color: #C5F135;
  }

  .lp-hero-sub {
    font-size: 17px;
    line-height: 1.65;
    color: #8A8178;
    max-width: 480px;
    margin-bottom: 36px;
  }

  .lp-hero-actions { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }

  .lp-scorecard {
    background: #141414;
    border: 1px solid #2A2A2A;
    border-radius: 12px;
    padding: 28px;
  }

  .lp-scorecard-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  .lp-scorecard-name {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 600;
    font-size: 16px;
    color: #F2EDE4;
  }

  .lp-scorecard-badge {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    background: rgba(197,241,53,0.12);
    color: #C5F135;
    padding: 3px 8px;
    border-radius: 4px;
    letter-spacing: 1px;
  }

  .lp-scorecard-role {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    color: #8A8178;
    margin-bottom: 20px;
    letter-spacing: 0.5px;
  }

  .lp-score-overall {
    display: flex;
    align-items: baseline;
    gap: 6px;
    margin-bottom: 20px;
  }

  .lp-score-num {
    font-family: 'Bebas Neue', cursive;
    font-size: 64px;
    color: #F2EDE4;
    line-height: 1;
  }

  .lp-score-denom {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 16px;
    color: #8A8178;
  }

  .lp-score-label {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #8A8178;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    margin-bottom: 16px;
  }

  .lp-bar-row { margin-bottom: 12px; }

  .lp-bar-meta {
    display: flex;
    justify-content: space-between;
    margin-bottom: 5px;
  }

  .lp-bar-key {
    font-family: 'DM Sans', sans-serif;
    font-size: 12px;
    color: #8A8178;
  }

  .lp-bar-val {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    color: #F2EDE4;
  }

  .lp-bar-track {
    height: 4px;
    background: #2A2A2A;
    border-radius: 2px;
    overflow: hidden;
  }

  /* PIPELINE */
  .lp-pipeline-section {
    padding: 80px 48px;
    background: #141414;
    border-top: 1px solid #2A2A2A;
    border-bottom: 1px solid #2A2A2A;
  }

  .lp-section-inner { max-width: 1200px; margin: 0 auto; }

  .lp-section-label {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    letter-spacing: 2px;
    color: #8A8178;
    text-transform: uppercase;
    margin-bottom: 12px;
  }

  .lp-section-h2 {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: clamp(28px, 3vw, 42px);
    letter-spacing: -0.8px;
    color: #F2EDE4;
    margin-bottom: 48px;
  }

  .lp-pipeline-stages {
    display: flex;
    align-items: flex-start;
    gap: 0;
    position: relative;
    margin-bottom: 48px;
  }

  .lp-stage-col { flex: 1; position: relative; }

  .lp-stage-connector {
    position: absolute;
    top: 15px;
    left: 50%;
    right: -50%;
    height: 2px;
    background: #2A2A2A;
    z-index: 0;
  }

  .lp-stage-dot-wrap {
    display: flex;
    justify-content: center;
    margin-bottom: 12px;
    position: relative;
    z-index: 1;
  }

  .lp-stage-dot {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 2px solid #2A2A2A;
    background: #0D0D0D;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #8A8178;
    transition: border-color 0.3s, background 0.3s, color 0.3s;
  }

  .lp-stage-dot.active {
    border-color: #E8401C;
    background: #E8401C;
    color: #F2EDE4;
  }

  .lp-stage-dot.done {
    border-color: #C5F135;
    background: transparent;
    color: #C5F135;
  }

  .lp-stage-name {
    text-align: center;
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    color: #8A8178;
    letter-spacing: 1px;
    text-transform: uppercase;
  }

  .lp-stage-name.active { color: #E8401C; }
  .lp-stage-name.done { color: #C5F135; }

  .lp-candidate-rows { display: flex; flex-direction: column; gap: 10px; }

  .lp-candidate-row {
    display: grid;
    grid-template-columns: 140px 1fr auto;
    align-items: center;
    gap: 16px;
    background: #0D0D0D;
    border: 1px solid #2A2A2A;
    border-radius: 8px;
    padding: 12px 16px;
  }

  .lp-cand-name {
    font-family: 'DM Sans', sans-serif;
    font-size: 14px;
    color: #F2EDE4;
  }

  .lp-cand-progress { position: relative; height: 6px; background: #2A2A2A; border-radius: 3px; }

  .lp-cand-fill {
    height: 100%;
    border-radius: 3px;
    background: linear-gradient(90deg, #E8401C, #C5F135);
  }

  .lp-cand-score {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 12px;
    color: #C5F135;
    min-width: 36px;
    text-align: right;
  }

  /* STATS */
  .lp-stats-section {
    padding: 80px 48px;
    background: #0D0D0D;
  }

  .lp-stats-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2px;
    border: 1px solid #2A2A2A;
    border-radius: 10px;
    overflow: hidden;
    margin-top: 48px;
  }

  @media (max-width: 768px) { .lp-stats-grid { grid-template-columns: repeat(2, 1fr); } }

  .lp-stat-cell {
    background: #141414;
    padding: 36px 28px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .lp-stat-num {
    font-family: 'Bebas Neue', cursive;
    font-size: 56px;
    color: #F2EDE4;
    line-height: 1;
  }

  .lp-stat-num span { color: #E8401C; }

  .lp-stat-desc {
    font-size: 13px;
    color: #8A8178;
    line-height: 1.4;
  }

  /* CASE FILES */
  .lp-cases-section {
    padding: 80px 48px;
    background: #141414;
    border-top: 1px solid #2A2A2A;
    border-bottom: 1px solid #2A2A2A;
  }

  .lp-cases-grid {
    display: grid;
    grid-template-columns: 1fr 380px;
    gap: 24px;
    margin-top: 48px;
    align-items: start;
  }

  @media (max-width: 900px) { .lp-cases-grid { grid-template-columns: 1fr; } }

  .lp-cases-stack { display: flex; flex-direction: column; gap: 24px; }

  .lp-casefile {
    position: relative;
    background: #141414;
    border: 1px solid #2A2A2A;
    border-radius: 10px;
    overflow: hidden;
    padding: 28px;
  }

  .lp-casefile.primary {
    border-color: #E8401C;
    background: #0D0D0D;
  }

  .lp-casefile-tab {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: #2A2A2A;
  }

  .lp-casefile.primary .lp-casefile-tab { background: #E8401C; }

  .lp-casefile-ghost {
    font-family: 'Bebas Neue', cursive;
    font-size: 96px;
    color: rgba(242,237,228,0.04);
    line-height: 1;
    position: absolute;
    right: 16px;
    top: 12px;
    pointer-events: none;
    user-select: none;
  }

  .lp-casefile-label-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
  }

  .lp-casefile-case-id {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #8A8178;
    letter-spacing: 2px;
    text-transform: uppercase;
  }

  .lp-live-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #C5F135;
    display: inline-block;
    animation: lp-pulse 1.8s ease-in-out infinite;
  }

  @keyframes lp-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(0.85); }
  }

  .lp-live-tag {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #C5F135;
    letter-spacing: 1.5px;
    text-transform: uppercase;
  }

  .lp-casefile-divider { border: none; border-top: 1px solid #2A2A2A; margin: 14px 0; }

  .lp-casefile-title {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: 20px;
    color: #F2EDE4;
    margin-bottom: 8px;
    letter-spacing: -0.3px;
  }

  .lp-casefile.primary .lp-casefile-title { font-size: 26px; }

  .lp-casefile-desc {
    font-size: 14px;
    color: #8A8178;
    line-height: 1.6;
  }

  /* FAQ */
  .lp-faq-section { padding: 80px 48px; background: #0D0D0D; }

  .lp-faq-list { display: flex; flex-direction: column; gap: 0; margin-top: 48px; border: 1px solid #2A2A2A; border-radius: 10px; overflow: hidden; }

  .lp-faq-item { border-bottom: 1px solid #2A2A2A; }
  .lp-faq-item:last-child { border-bottom: none; }

  .lp-faq-trigger {
    width: 100%;
    background: #141414;
    border: none;
    padding: 22px 28px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    text-align: left;
    gap: 16px;
    transition: background 0.2s;
  }

  .lp-faq-trigger:hover { background: #1a1a1a; }

  .lp-faq-q {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 600;
    font-size: 16px;
    color: #F2EDE4;
  }

  .lp-faq-chevron {
    color: #8A8178;
    flex-shrink: 0;
    transition: transform 0.3s;
  }

  .lp-faq-chevron.open { transform: rotate(180deg); color: #E8401C; }

  .lp-faq-body {
    background: #141414;
    padding: 0 28px 22px;
    font-size: 14px;
    color: #8A8178;
    line-height: 1.7;
  }

  /* CTA */
  .lp-cta-section {
    padding: 96px 48px;
    background: #141414;
    border-top: 1px solid #2A2A2A;
    text-align: center;
  }

  .lp-cta-inner { max-width: 640px; margin: 0 auto; }

  .lp-cta-h2 {
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: clamp(32px, 4vw, 52px);
    letter-spacing: -1px;
    color: #F2EDE4;
    margin-bottom: 16px;
  }

  .lp-cta-h2 em { font-style: normal; color: #C5F135; }

  .lp-cta-sub { font-size: 16px; color: #8A8178; margin-bottom: 36px; line-height: 1.6; }

  .lp-cta-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }

  /* FOOTER */
  .lp-footer {
    padding: 28px 48px;
    border-top: 1px solid #2A2A2A;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
  }

  .lp-footer-copy {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    color: #8A8178;
    letter-spacing: 0.5px;
  }

  .lp-footer-links { display: flex; gap: 24px; }

  .lp-footer-links a {
    font-family: 'IBM Plex Mono', monospace;
    font-size: 11px;
    color: #8A8178;
    text-decoration: none;
    transition: color 0.2s;
  }

  .lp-footer-links a:hover { color: #F2EDE4; }

  /* ── MOBILE RESPONSIVE ─────────────────────────────── */
  @media (max-width: 640px) {

    /* NAV */
    .lp-nav { padding: 14px 20px; }
    .lp-logo { font-size: 18px; }
    .lp-btn-ghost { padding: 7px 12px; font-size: 13px; }
    .lp-btn-primary { padding: 7px 12px; font-size: 13px; }

    /* HERO */
    .lp-hero { padding: 48px 20px 40px; gap: 40px; }
    .lp-hero-h1 { font-size: 36px; letter-spacing: -1px; }
    .lp-hero-sub { font-size: 15px; }
    .lp-btn-lime { padding: 10px 20px; font-size: 14px; }
    .lp-hero-actions { flex-direction: column; align-items: flex-start; }

    /* SCORECARD — hide on very small screens, it overflows */
    .lp-scorecard { display: none; }

    /* PIPELINE */
    .lp-pipeline-section { padding: 48px 20px; }
    .lp-candidate-row { grid-template-columns: 100px 1fr auto; gap: 10px; padding: 10px 12px; }
    .lp-cand-name { font-size: 13px; }

    /* STATS */
    .lp-stats-section { padding: 48px 20px; }
    .lp-stats-grid { grid-template-columns: repeat(2, 1fr); }
    .lp-stat-cell { padding: 24px 18px; }
    .lp-stat-num { font-size: 42px; }

    /* CASES */
    .lp-cases-section { padding: 48px 20px; }
    .lp-cases-grid { grid-template-columns: 1fr; }
    .lp-casefile { padding: 20px; }
    .lp-casefile-ghost { font-size: 64px; }
    .lp-casefile.primary .lp-casefile-title { font-size: 20px; }

    /* FAQ */
    .lp-faq-section { padding: 48px 20px; }
    .lp-faq-trigger { padding: 16px 18px; }
    .lp-faq-q { font-size: 14px; }
    .lp-faq-body { padding: 0 18px 16px; }

    /* CTA */
    .lp-cta-section { padding: 60px 20px; }
    .lp-cta-h2 { font-size: 28px; }
    .lp-cta-sub { font-size: 14px; }
    .lp-cta-actions { flex-direction: column; align-items: center; }

    /* FOOTER */
    .lp-footer { padding: 20px; flex-direction: column; text-align: center; }

    /* SECTION HEADINGS */
    .lp-section-h2 { font-size: 24px; margin-bottom: 28px; }
  }

  @media (max-width: 900px) and (min-width: 641px) {
    .lp-nav { padding: 16px 28px; }
    .lp-pipeline-section { padding: 60px 28px; }
    .lp-stats-section { padding: 60px 28px; }
    .lp-cases-section { padding: 60px 28px; }
    .lp-faq-section { padding: 60px 28px; }
    .lp-cta-section { padding: 72px 28px; }
    .lp-footer { padding: 24px 28px; }
  }
`;

// ── ScoreBar ─────────────────────────────────────────────────────────────────

interface ScoreBarProps {
  label: string;
  score: number;
}

const ScoreBar: React.FC<ScoreBarProps> = ({ label, score }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <div className="lp-bar-row" ref={ref}>
      <div className="lp-bar-meta">
        <span className="lp-bar-key">{label}</span>
        <span className="lp-bar-val">{score}</span>
      </div>
      <div className="lp-bar-track">
        <motion.div
          className="lp-bar-fill"
          style={{
            height: "100%",
            borderRadius: "2px",
            background: score >= 90 ? "#C5F135" : "#E8401C",
            transformOrigin: "left",
          }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: inView ? score / 100 : 0 }}
          transition={{ duration: 0.9, ease: "easeOut", delay: 0.1 }}
        />
      </div>
    </div>
  );
};

// ── CaseFile ─────────────────────────────────────────────────────────────────

interface CaseFileProps {
  num: string;
  title: string;
  desc: string;
  primary?: boolean;
  liveIndicator?: boolean;
}

const CaseFile: React.FC<CaseFileProps> = ({ num, title, desc, primary = false, liveIndicator = false }) => (
  <div className={`lp-casefile${primary ? " primary" : ""}`}>
    <div className="lp-casefile-tab" />
    <div className="lp-casefile-ghost">{num}</div>
    <div className="lp-casefile-label-row">
      <span className="lp-casefile-case-id">CASE {num}</span>
      {liveIndicator && (
        <>
          <span className="lp-live-dot" />
          <span className="lp-live-tag">Live</span>
        </>
      )}
    </div>
    <hr className="lp-casefile-divider" />
    <div className="lp-casefile-title">{title}</div>
    <div className="lp-casefile-desc">{desc}</div>
  </div>
);

// ── FaqItem ───────────────────────────────────────────────────────────────────

interface FaqItemProps {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}

const FaqItem: React.FC<FaqItemProps> = ({ question, answer, isOpen, onToggle }) => (
  <div className="lp-faq-item">
    <button className="lp-faq-trigger" onClick={onToggle}>
      <span className="lp-faq-q">{question}</span>
      <ChevronDown size={18} className={`lp-faq-chevron${isOpen ? " open" : ""}`} />
    </button>
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          key="body"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: "easeInOut" }}
          style={{ overflow: "hidden" }}
        >
          <div className="lp-faq-body">{answer}</div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

// ── LandingPage ───────────────────────────────────────────────────────────────

interface LandingPageProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLoginClick, onRegisterClick }) => {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [pipelineStep, setPipelineStep] = useState<number>(0);

  useEffect(() => {
    const t = setTimeout(() => setPipelineStep(1), 1600);
    return () => clearTimeout(t);
  }, []);

  const stats = [
    { num: "4×", desc: "faster time-to-hire vs manual screening" },
    { num: "92%", desc: "candidate satisfaction with AI-led screens" },
    { num: "68%", desc: "reduction in recruiter admin overhead" },
    { num: "3K+", desc: "roles filled on BinaryHire this quarter" },
  ];

  const faqs = [
    {
      question: "How does the AI screening actually work?",
      answer:
        "BinaryHire runs a structured async interview using voice + text. The AI adapts follow-up questions in real time based on candidate responses, then produces a scored report across communication, technical depth, culture fit, and problem solving.",
    },
    {
      question: "Is candidate data stored securely?",
      answer:
        "All data is encrypted at rest and in transit. We are SOC 2 Type II compliant and GDPR-ready. Candidates can request deletion of their data at any time via the candidate portal.",
    },
    {
      question: "Can multiple recruiters collaborate on a role?",
      answer:
        "Yes. You can invite unlimited team members to a workspace, assign roles (admin, recruiter, hiring manager), and leave comments directly on candidate scorecards without extra per-seat fees.",
    },
  ];

  return (
    <div className="lp-root">
      <style>{LP_CSS}</style>

      {/* NAV */}
      <nav className="lp-nav">
        <div className="lp-logo">Binary<span>Hire</span></div>
        <div className="lp-nav-actions">
          <button className="lp-btn-ghost" onClick={onLoginClick}>Log in</button>
          <button className="lp-btn-primary" onClick={onRegisterClick}>
            Get started <ArrowRight size={14} />
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section>
        <div className="lp-hero">
          <div>
            <div className="lp-hero-eyebrow">AI-Powered Recruiting</div>
            <h1 className="lp-hero-h1">
              Hire faster.<br />
              Screen <em>smarter.</em><br />
              Bias less.
            </h1>
            <p className="lp-hero-sub">
              BinaryHire replaces hours of phone screens with structured AI interviews
              — scored, recorded, and ready for your team in minutes.
            </p>
            <div className="lp-hero-actions">
              <button className="lp-btn-lime" onClick={onRegisterClick}>
                Start hiring free <ArrowRight size={16} />
              </button>
              <button className="lp-btn-ghost" onClick={onLoginClick}>
                See a demo
              </button>
            </div>
          </div>

          {/* SCORECARD FLOAT */}
          <motion.div
            className="lp-scorecard"
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.3 }}
          >
            <div className="lp-scorecard-header">
              <span className="lp-scorecard-name">Sofia Lund</span>
              <span className="lp-scorecard-badge">SHORTLISTED</span>
            </div>
            <div className="lp-scorecard-role">Senior Frontend Engineer · Remote</div>
            <div className="lp-score-overall">
              <span className="lp-score-num">95</span>
              <span className="lp-score-denom">/100</span>
            </div>
            <div className="lp-score-label">Overall AI Score</div>
            {SCORECARD.map((s) => (
              <ScoreBar key={s.label} label={s.label} score={s.score} />
            ))}
          </motion.div>
        </div>
      </section>

      {/* PIPELINE TRACKER */}
      <section className="lp-pipeline-section">
        <div className="lp-section-inner">
          <div className="lp-section-label">Workflow</div>
          <h2 className="lp-section-h2">From apply to offer — fully tracked.</h2>

          <div className="lp-pipeline-stages">
            {PIPELINE_STAGES.map((stage, idx) => {
              const isDone = stage.id < pipelineStep;
              const isActive = stage.id === pipelineStep;
              const dotClass = `lp-stage-dot${isActive ? " active" : isDone ? " done" : ""}`;
              const nameClass = `lp-stage-name${isActive ? " active" : isDone ? " done" : ""}`;
              return (
                <React.Fragment key={stage.id}>
                  <div className="lp-stage-col">
                    {idx < PIPELINE_STAGES.length - 1 && <div className="lp-stage-connector" />}
                    <div className="lp-stage-dot-wrap">
                      <motion.div
                        className={dotClass}
                        animate={isActive ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                        transition={{ duration: 1.2, repeat: isActive ? Infinity : 0, ease: "easeInOut" }}
                      >
                        {isDone ? "✓" : stage.id}
                      </motion.div>
                    </div>
                    <div className={nameClass}>{stage.label}</div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          <div className="lp-candidate-rows">
            {PIPELINE_CANDIDATES.map((c) => (
              <div className="lp-candidate-row" key={c.name}>
                <span className="lp-cand-name">{c.name}</span>
                <div className="lp-cand-progress">
                  <div
                    className="lp-cand-fill"
                    style={{ width: `${(c.stage / PIPELINE_STAGES.length) * 100}%` }}
                  />
                </div>
                <span className="lp-cand-score">{c.score}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="lp-stats-section">
        <div className="lp-section-inner">
          <div className="lp-section-label">By the numbers</div>
          <h2 className="lp-section-h2">Results that speak for themselves.</h2>
          <div className="lp-stats-grid">
            {stats.map((s) => (
              <div className="lp-stat-cell" key={s.num}>
                <div className="lp-stat-num">
                  {s.num.replace(/[×%+K]/g, "")}
                  <span>{s.num.match(/[×%+K]/)?.[0] ?? ""}</span>
                </div>
                <div className="lp-stat-desc">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CASE FILE DOSSIERS */}
      <section className="lp-cases-section">
        <div className="lp-section-inner">
          <div className="lp-section-label">Use cases</div>
          <h2 className="lp-section-h2">Built for every hiring workflow.</h2>
          <div className="lp-cases-grid">
            <CaseFile
              num="01"
              primary
              liveIndicator
              title="High-volume tech recruiting"
              desc="Screen hundreds of engineers simultaneously. Each candidate gets the same structured AI interview — consistent, unbiased, and completed on their schedule. Your team only reviews the top scorers."
            />
            <div className="lp-cases-stack">
              <CaseFile
                num="02"
                title="Executive & niche search"
                desc="For senior roles, BinaryHire combines AI pre-screening with deep competency frameworks. Hiring managers get a concise dossier before the first human call."
              />
              <CaseFile
                num="03"
                liveIndicator
                title="Continuous talent pipelines"
                desc="Keep warm pipelines alive. Re-engage past applicants with fresh AI screens when new roles open — no manual outreach required."
              />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-faq-section">
        <div className="lp-section-inner">
          <div className="lp-section-label">FAQ</div>
          <h2 className="lp-section-h2">Common questions.</h2>
          <div className="lp-faq-list">
            {faqs.map((f, i) => (
              <FaqItem
                key={i}
                question={f.question}
                answer={f.answer}
                isOpen={activeFaq === i}
                onToggle={() => setActiveFaq(activeFaq === i ? null : i)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta-section">
        <div className="lp-cta-inner">
          <h2 className="lp-cta-h2">
            Ready to <em>transform</em> how you hire?
          </h2>
          <p className="lp-cta-sub">
            Join thousands of recruiters who have cut their time-to-hire in half.
            Free to start. No credit card required.
          </p>
          <div className="lp-cta-actions">
            <button className="lp-btn-lime" onClick={onRegisterClick}>
              Create free account <ArrowRight size={16} />
            </button>
            <button className="lp-btn-ghost" onClick={onLoginClick}>
              Log in
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lp-footer">
        <span className="lp-footer-copy">
          © {new Date().getFullYear()} BinaryHire. All rights reserved.
        </span>
        <div className="lp-footer-links">
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Security</a>
          <a href="#">Status</a>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
