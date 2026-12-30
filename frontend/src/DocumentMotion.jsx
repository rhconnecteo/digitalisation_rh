import { useEffect, useState } from "react";
import StudioIcon from "./StudioIcon.jsx";
import "./document-motion.css";

const DURATION = 16000;
const phases = [
  "Les documents s’éparpillent",
  "Les dossiers se regroupent",
  "Signature illustrée",
  "Le courrier se plie",
  "Prêt à remettre",
];

function PaperScene() {
  return (
    <svg className="motion-scene" viewBox="0 0 650 238" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="digi-motion-paper" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#fffdf9"/><stop offset="1" stopColor="#eee7ea"/>
        </linearGradient>
        <linearGradient id="digi-motion-fold" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#c7adcc"/><stop offset=".15" stopColor="#f9edf3"/><stop offset="1" stopColor="#fff8f8"/>
        </linearGradient>
        <linearGradient id="digi-motion-envelope" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#f8dbd8"/><stop offset="1" stopColor="#ca9fba"/>
        </linearGradient>
        <linearGradient id="digi-motion-pen">
          <stop stopColor="#281b31"/><stop offset=".52" stopColor="#73506f"/><stop offset=".76" stopColor="#3e2745"/><stop offset="1" stopColor="#211a2d"/>
        </linearGradient>
        <radialGradient id="digi-motion-halo">
          <stop stopColor="#e4b6d8" stopOpacity=".22"/><stop offset="1" stopColor="#e4b6d8" stopOpacity="0"/>
        </radialGradient>
        <filter id="digi-motion-shadow" x="-65%" y="-65%" width="230%" height="247%">
          <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#211228" floodOpacity=".44"/>
        </filter>
        <filter id="digi-motion-small-shadow" x="-60%" y="-45%" width="220%" height="220%">
          <feDropShadow dx="2" dy="3" stdDeviation="2.6" floodColor="#211228" floodOpacity=".32"/>
        </filter>
        <g id="digi-motion-sheet">
          <path d="M-48-64H30L48-46V64H-48Z" fill="url(#digi-motion-paper)" stroke="#fff" strokeOpacity=".6"/>
          <path d="M30-64V-46H48" fill="#dfd0da" stroke="#d9c4d4" strokeWidth=".6"/>
          <rect x="-35" y="-49" width="22" height="14" rx="3" fill="#c598b7"/>
          <path d="M-30-42h12m-12 3h7" stroke="#fff" strokeWidth="1.2" strokeLinecap="round"/>
          <path d="M-35-23H22" stroke="#805b7d" strokeWidth="3.1" strokeLinecap="round"/>
          <path d="M-35-8H35M-35 1H29M-35 10H35M-35 19H18M-35 34H32M-35 43H27" stroke="#c9b9c6" strokeWidth="2.5" strokeLinecap="round"/>
        </g>
      </defs>
      {/* All shapes are illustrative; no actual document or employee data is used. */}
      <ellipse cx="343" cy="121" rx="277" ry="117" fill="url(#digi-motion-halo)"/>
      <ellipse cx="333" cy="201" rx="168" ry="18" fill="#28152c" opacity=".19"/>
      <g fill="none" stroke="#f4d4ea" strokeOpacity=".13" strokeWidth="1">
        <path d="M82 129C82 44 190 17 335 17S594 62 594 126 467 221 334 221 82 193 82 129Z" strokeDasharray="3 8"/>
        <path d="M129 125C129 69 220 39 337 39S548 77 548 126 452 201 337 201 129 178 129 125Z"/>
      </g>
      <g fill="#fff0f8">
        <path d="M104 51l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" opacity=".5"/>
        <path d="M555 42l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" opacity=".43"/>
        <circle cx="174" cy="185" r="2.2" opacity=".6"/><circle cx="519" cy="200" r="2" opacity=".5"/>
      </g>

      <g transform="translate(330 116)">
        {["a","b","c","d"].map((sheet) => (
          <g className={`motion-animated motion-sheet motion-sheet-${sheet}`} key={sheet}>
            <use href="#digi-motion-sheet" filter="url(#digi-motion-shadow)"/>
          </g>
        ))}
      </g>

      {/* Open envelope: rear layer and inner lining, below the moving paper. */}
      <g transform="translate(478 142)">
        <g className="motion-animated motion-envelope">
          <g filter="url(#digi-motion-shadow)">
            <g transform="translate(0 -39)">
              <g className="motion-animated motion-envelope-opening">
                <path d="M-77 0 0-64 77 0Z" fill="#c69cb8" stroke="#e0b6c8" strokeWidth="1.1" strokeLinejoin="round"/>
                <path d="M-66-1 0-53 66-1Z" fill="#8c587d" opacity=".74"/>
              </g>
            </g>
            <rect x="-77" y="-39" width="154" height="84" rx="5" fill="#bb8caa"/>
          </g>
        </g>
      </g>

      <g transform="translate(330 116)">
        <g className="motion-animated motion-main-paper">
          <g filter="url(#digi-motion-shadow)">
            <path d="M-58-80H40L58-62V0H-58Z" fill="url(#digi-motion-paper)" stroke="#f3e9ef" strokeWidth=".7"/>
            <path d="M40-80V-62H58" fill="#e1cedc" stroke="#d7bcd0" strokeWidth=".6"/>
            <rect x="-44" y="-66" width="27" height="18" rx="5" fill="#804c76"/>
            <path d="M-37-61h5c5 0 7 2 7 5s-2 5-7 5h-5z" fill="none" stroke="#fff3fc" strokeWidth="1.5"/>
            <text x="-10" y="-55" fontSize="9.4" fontWeight="700" fill="#53334d">Digi RH</text>
            <text x="0" y="-29" textAnchor="middle" fill="#704b69" fontSize="8.2" fontWeight="750" letterSpacing="1">DOCUMENT RH</text>
            <path d="M-42-14H43M-42-5H30" stroke="#c7b6c4" strokeWidth="2.8" strokeLinecap="round"/>
          </g>

          {/* Real fold around the horizontal crease. The back replaces the front. */}
          <g className="motion-animated motion-fold-bottom">
            <path d="M-58 0H58V80H-58Z" fill="url(#digi-motion-paper)" stroke="#f3e9ef" strokeWidth=".7"/>
            <g className="motion-animated motion-fold-front">
              <path d="M-42 5H42M-42 14H22" stroke="#c7b6c4" strokeWidth="2.8" strokeLinecap="round"/>
              <text x="-41" y="40" fill="#886b82" fontSize="7.8" fontWeight="600">Signature</text>
              <path d="M-42 62H43" fill="none" stroke="#c2a9bd" strokeWidth="1"/>
              <path className="motion-animated motion-signature" d="M-32 53C-18 29-24 59-14 47S-2 40-9 53-1 57 6 48 15 43 12 51 22 54 26 50 31 48 40 51" pathLength="100" fill="none" stroke="#603963" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </g>
            <path className="motion-animated motion-fold-back" d="M-58 0H58V80H-58Z" fill="url(#digi-motion-fold)" stroke="#dfc7d9" strokeWidth=".9"/>
          </g>
          <path className="motion-animated motion-crease" d="M-57 0H57" stroke="#9b7896" strokeOpacity=".55" strokeWidth=".7" fill="none"/>
        </g>

        <g className="motion-animated motion-pen">
          <g transform="rotate(38)" filter="url(#digi-motion-small-shadow)">
            <rect x="-4.9" y="-90" width="9.8" height="69" rx="4.7" fill="url(#digi-motion-pen)"/>
            <path d="M-4.6-27H4.6L3.2-12H-3.2Z" fill="#bd8ea6"/>
            <path d="M-3.2-12H3.2L0 0Z" fill="#f2ceb5"/>
            <path d="M0-5V0" stroke="#54364d" strokeWidth="1.2" strokeLinecap="round"/>
            <path d="M-4-72H4M-4-26H4" stroke="#efcdbd" strokeWidth="1.7"/>
            <path d="M3-84h4v24" fill="none" stroke="#ead1d2" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </g>
        </g>
      </g>

      {/* Envelope front hides the folded paper as it slides inside. */}
      <g transform="translate(478 142)">
        <g className="motion-animated motion-envelope">
          <path d="M-77-39 0 13 77-39V40Q77 45 72 45H-72Q-77 45-77 40Z" fill="url(#digi-motion-envelope)" stroke="#e9c9d6" strokeWidth="1.1" strokeLinejoin="round"/>
          <path d="M-75 42 0-2 75 42" fill="none" stroke="#ae819f" strokeWidth="1.1" opacity=".7"/>
          <g transform="translate(0 -39)">
            <path className="motion-animated motion-envelope-flap" d="M-77 0H77L0 48Z" fill="#edcbd1" stroke="#f8e8eb" strokeWidth="1.1" strokeLinejoin="round"/>
          </g>
          <g className="motion-animated motion-envelope-seal">
            <circle cy="5" r="14" fill="#77486f" stroke="#f9e3ee" strokeWidth="1.3"/>
            <path d="m-5 5 3.4 3.4L5 1" stroke="#fff9fc" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
          </g>
        </g>
      </g>
    </svg>
  );
}

export default function DocumentMotion() {
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event) => { if (event.matches) setPaused(true); };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return (
    <section className={`document-motion${paused ? " document-motion--paused" : ""}`} aria-label="Animation illustrative du cycle d’un document RH" style={{ "--motion-duration": `${DURATION}ms` }}>
      <div className="document-motion__copy">
        <p className="document-motion__eyebrow"><span aria-hidden="true"/> Digitalisation RH</p>
        <h2>Du papier<br className="motion-title-break"/> au numérique.</h2>
        <p className="document-motion__description">Préparez, vérifiez et exportez vos documents RH en quelques clics.</p>
        <div className="document-motion__controls">
          <button type="button" className="motion-control" aria-label={paused ? "Lire l’animation" : "Mettre en pause l’animation"} onClick={() => setPaused(value => !value)}>
            {paused ? <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.8 13 8l-9 5.2Z" fill="currentColor"/></svg> : <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/></svg>}
            {paused ? "Lire" : "Pause"}
          </button>
          <button type="button" className="motion-control motion-replay" aria-label="Relancer l’animation" title="Relancer l’animation" onClick={() => { setCycle(value => value + 1); setPaused(false); }}><StudioIcon name="refresh" size={15}/></button>
          <span className="motion-example">Animation illustrative</span>
        </div>
      </div>
      <div className="document-motion__visual" key={cycle}>
        <PaperScene/>
        <div className="document-motion__timeline" aria-hidden="true">
          <div className="motion-phase">
            {phases.map((phase, index) => <span key={phase} className={`motion-animated motion-phase-${index + 1}`}>{phase}</span>)}
          </div>
          <div className="motion-progress"><span className="motion-animated"/></div>
        </div>
      </div>
    </section>
  );
}
