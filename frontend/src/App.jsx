import { useState } from "react";
import AvenantContrat from "./AvenantContrat.jsx";
import AvenantSalarial from "./AvenantSalarial.jsx";
import AttestationStage from "./AttestationStage.jsx";
import AttestationTravail from "./AttestationTravail.jsx";
import CertificatTravail from "./CertificatTravail.jsx";
import ConfirmationPoste from "./ConfirmationPoste.jsx";
import ContratTravail from "./ContratTravail.jsx";
import LettreFinPE from "./LettreFinPE.jsx";
import LettreFinPP from "./LettreFinPP.jsx";
import LettreNomination from "./LettreNomination.jsx";
import Mutation from "./Mutation.jsx";
import RenouvellementPE from "./RenouvellementPE.jsx";
import RenouvellementPP from "./RenouvellementPP.jsx";

const documents = [
  { id: "attestation-travail", label: "Attestation du travail", group: "Attestations", icon: "certificate", Component: AttestationTravail },
  { id: "attestation-stage", label: "Attestation du stage", group: "Attestations", icon: "graduation", Component: AttestationStage },
  { id: "certificat-travail", label: "Certificat de travail", group: "Attestations", icon: "award", Component: CertificatTravail },
  { id: "confirmation-poste", label: "Confirmation au poste", group: "Contrats & avenants", icon: "check", Component: ConfirmationPoste },
  { id: "avenant-salarial", label: "Avenant salarial", group: "Contrats & avenants", icon: "coin", Component: AvenantSalarial },
  { id: "avenant-contrat", label: "Avenant contrat", group: "Contrats & avenants", icon: "file", Component: AvenantContrat },
  { id: "contrat-travail", label: "Contrat de travail", group: "Contrats & avenants", icon: "briefcase", Component: ContratTravail },
  { id: "renouvellement-pp", label: "Renouvellement PP", group: "Période d’essai", icon: "refresh", Component: RenouvellementPP },
  { id: "renouvellement-pe", label: "Renouvellement PE", group: "Période d’essai", icon: "clock", Component: RenouvellementPE },
  { id: "lettre-fin-pe", label: "Lettre de fin PE", group: "Période d’essai", icon: "mail", Component: LettreFinPE },
  { id: "lettre-fin-pp", label: "Lettre de fin PP", group: "Période d’essai", icon: "flag", Component: LettreFinPP },
  { id: "mutation", label: "Mutation", group: "Mouvements & courriers", icon: "move", Component: Mutation },
  { id: "lettre-nomination", label: "Lettre de nomination", group: "Mouvements & courriers", icon: "star", Component: LettreNomination },
];

const iconPaths = {
  graduation: <><path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 12v5c3.5 3 8.5 3 12 0v-5M22 9v7"/></>,
  award: <><circle cx="12" cy="9" r="5"/><path d="m9 13-2 8 5-3 5 3-2-8"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  flag: <><path d="M5 21V4m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0"/></>,
  star: <><path d="m12 2 3.1 6.3 7 .9-5 4.9 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-4.9 7-.9Z"/></>,
  certificate: <><path d="M7 3.75h7l4.25 4.5v8A2.75 2.75 0 0 1 15.5 19h-8A2.75 2.75 0 0 1 4.75 16.25v-9.75A2.75 2.75 0 0 1 7.5 3.75Z" /><path d="M14 4v5h4.5M8 12h7M8 15h5" /></>,
  check: <><path d="M12 3.5 19 6v5.25c0 4.35-2.95 7.3-7 9.25-4.05-1.95-7-4.9-7-9.25V6l7-2.5Z" /><path d="m8.75 11.75 2.1 2.1 4.4-4.45" /></>,
  coin: <><circle cx="12" cy="12" r="8.25" /><path d="M14.75 8.5c-.55-.65-1.4-1-2.55-1-1.4 0-2.3.7-2.3 1.75 0 2.75 5.2 1.2 5.2 4.35 0 1.2-1.05 2.05-2.75 2.05-1.2 0-2.2-.4-2.9-1.15M12 6v12" /></>,
  file: <><path d="M7 3.75h7l4.25 4.5v8A2.75 2.75 0 0 1 15.5 19h-8A2.75 2.75 0 0 1 4.75 16.25v-9.75A2.75 2.75 0 0 1 7.5 3.75Z" /><path d="M14 4v5h4.5M8 12h7M8 15h7" /></>,
  briefcase: <><rect x="3.75" y="7" width="16.5" height="12" rx="2" /><path d="M8.5 7V5.5A1.75 1.75 0 0 1 10.25 3.75h3.5A1.75 1.75 0 0 1 15.5 5.5V7M3.75 11.5h16.5M10 11.5v2h4v-2" /></>,
  refresh: <><path d="M19 8a7.5 7.5 0 0 0-13.25-2L4 8" /><path d="M4 4.5V8h3.5M5 16a7.5 7.5 0 0 0 13.25 2L20 16" /><path d="M20 19.5V16h-3.5" /></>,
  mail: <><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="m4.5 7 7.5 5.5L19.5 7" /></>,
  move: <><path d="M4 8h12.5a3.5 3.5 0 0 1 0 7H7" /><path d="m10 5-3 3 3 3M14 12l3 3-3 3" /></>,
  collapse: <><path d="m14.5 6-6 6 6 6" /><path d="M19 5v14" /></>,
  expand: <><path d="m9.5 6 6 6-6 6" /><path d="M5 5v14" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
};

const styles = `
  :root {
    font-family: "Segoe UI", Arial, sans-serif;
    color: #1a2b24;
    background: #f2f5f2;
    font-synthesis: none;
    text-rendering: optimizeLegibility;
  }
  * { box-sizing: border-box; }
  body { margin: 0; min-width: 320px; min-height: 100vh; }
  button { font: inherit; }
  .app-shell { min-height: 100vh; }
  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 20;
    display: flex;
    width: 286px;
    flex-direction: column;
    padding: 22px 15px 16px;
    overflow: hidden;
    color: #eaf4ed;
    background:
      radial-gradient(ellipse at 15% 0%, rgb(69 133 93 / 24%), transparent 42%),
      linear-gradient(180deg, #173c2b 0%, #102e22 100%);
    border-right: 1px solid rgb(255 255 255 / 8%);
    box-shadow: 12px 0 40px rgb(18 46 33 / 12%);
    transition: width 220ms ease, transform 220ms ease;
  }
  .sidebar--collapsed { width: 82px; padding-right: 11px; padding-left: 11px; }
  .sidebar__brand {
    display: flex;
    min-height: 52px;
    align-items: center;
    gap: 12px;
    padding: 0 8px 20px;
    border-bottom: 1px solid rgb(255 255 255 / 12%);
  }
  .sidebar__brand-mark {
    display: grid;
    width: 42px;
    height: 42px;
    flex: 0 0 42px;
    place-items: center;
    color: #16442e;
    background: linear-gradient(145deg, #c6f1d4, #83c99b);
    border-radius: 14px;
    box-shadow: 0 5px 16px rgb(0 0 0 / 18%);
    font: 800 19px/1 "Segoe UI", sans-serif;
    letter-spacing: -.06em;
  }
  .sidebar__brand-copy { min-width: 0; overflow: hidden; }
  .sidebar__brand-name {
    display: block;
    color: #fff;
    font-size: 17px;
    font-weight: 750;
    letter-spacing: .01em;
    white-space: nowrap;
  }
  .sidebar__brand-caption {
    display: block;
    margin-top: 3px;
    color: #a8c4b1;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: .14em;
    white-space: nowrap;
  }
  .sidebar__section-title {
    margin: 23px 10px 9px;
    color: #91b39e;
    font-size: 10px;
    font-weight: 750;
    letter-spacing: .14em;
    line-height: 1.4;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .sidebar__navigation { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 0 1px 12px; }
  .sidebar__navigation::-webkit-scrollbar { width: 4px; }
  .sidebar__navigation::-webkit-scrollbar-thumb { background: rgb(220 241 226 / 20%); border-radius: 4px; }
  .sidebar__group + .sidebar__group { margin-top: 7px; }
  .sidebar__link {
    position: relative;
    display: flex;
    width: 100%;
    min-height: 43px;
    align-items: center;
    gap: 12px;
    padding: 0 11px;
    color: #c0d5c7;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 11px;
    text-align: left;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
  }
  .sidebar__link:hover {
    color: #fff;
    background: rgb(255 255 255 / 7%);
  }
  .sidebar__link[aria-current="page"] {
    color: #fff;
    background: linear-gradient(100deg, rgb(129 204 151 / 23%), rgb(129 204 151 / 11%));
    border-color: rgb(169 224 184 / 22%);
    box-shadow: inset 3px 0 #8bd39f, 0 5px 16px rgb(0 0 0 / 8%);
  }
  .sidebar__link[aria-current="page"] .sidebar__icon {
    color: #a3e7b5;
  }
  .sidebar__icon { width: 19px; height: 19px; flex: 0 0 19px; }
  .sidebar__icon svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .sidebar__link-label {
    overflow: hidden;
    font-size: 13px;
    font-weight: 580;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sidebar__footer {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 14px 8px 2px;
    border-top: 1px solid rgb(255 255 255 / 12%);
  }
  .sidebar__avatar {
    display: grid;
    width: 36px;
    height: 36px;
    flex: 0 0 36px;
    place-items: center;
    color: #e7f8ec;
    background: rgb(255 255 255 / 11%);
    border: 1px solid rgb(255 255 255 / 14%);
    border-radius: 12px;
    font-size: 12px;
    font-weight: 750;
  }
  .sidebar__footer-copy { min-width: 0; overflow: hidden; }
  .sidebar__footer-name { display: block; color: #f3faf5; font-size: 12px; font-weight: 650; white-space: nowrap; }
  .sidebar__footer-role { display: block; margin-top: 3px; color: #a8c4b1; font-size: 10px; white-space: nowrap; }
  .sidebar__resize {
    position: absolute;
    top: 27px;
    right: 13px;
    z-index: 2;
    display: inline-flex;
    min-width: 38px;
    height: 36px;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 0 10px;
    color: #143d29;
    background: #d8f3df;
    border: 1px solid #b8e3c4;
    border-radius: 11px;
    box-shadow: 0 4px 12px rgb(0 0 0 / 18%);
    font-size: 11px;
    font-weight: 750;
    white-space: nowrap;
    cursor: pointer;
    transition: background 150ms ease, transform 150ms ease, box-shadow 150ms ease;
  }
  .sidebar__resize:hover {
    background: #effff2;
    box-shadow: 0 6px 16px rgb(0 0 0 / 24%);
    transform: translateY(-1px);
  }
  .sidebar__resize:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }
  .sidebar__resize svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .sidebar__resize-label { display: inline; }
  .sidebar--collapsed .sidebar__brand { justify-content: center; padding-right: 0; padding-left: 0; }
  .sidebar--collapsed .sidebar__resize {
    top: 76px;
    right: 21px;
    width: 40px;
    min-width: 40px;
    height: 40px;
    padding: 0;
    border-radius: 12px;
  }
  .sidebar--collapsed .sidebar__resize svg { width: 19px; height: 19px; }
  .sidebar--collapsed .sidebar__resize-label { display: none; }
  .sidebar--collapsed .sidebar__brand-copy,
  .sidebar--collapsed .sidebar__section-title,
  .sidebar--collapsed .sidebar__link-label,
  .sidebar--collapsed .sidebar__footer-copy { display: none; }
  .sidebar--collapsed .sidebar__link { justify-content: center; padding: 0; }
  .sidebar--collapsed .sidebar__footer { justify-content: center; padding-right: 0; padding-left: 0; }
  .workspace {
    min-width: 0;
    min-height: 100vh;
    margin-left: 286px;
    transition: margin-left 220ms ease;
  }
  .workspace--expanded { margin-left: 82px; }
  .workspace__topbar {
    display: flex;
    min-height: 76px;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 13px clamp(20px, 4vw, 48px);
    background: rgb(255 255 255 / 86%);
    border-bottom: 1px solid #e4ebe5;
    box-shadow: 0 4px 18px rgb(34 66 47 / 4%);
  }
  .workspace__heading { min-width: 0; }
  .workspace__eyebrow { margin: 0 0 4px; color: #64816e; font-size: 10px; font-weight: 750; letter-spacing: .14em; text-transform: uppercase; }
  .workspace__title { overflow: hidden; margin: 0; color: #1b3426; font-size: 18px; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
  .workspace__status {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 8px;
    padding: 8px 11px;
    color: #52705d;
    background: #f0f7f1;
    border: 1px solid #e0ede2;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 650;
  }
  .workspace__status-dot { width: 7px; height: 7px; background: #4cad6a; border-radius: 50%; box-shadow: 0 0 0 3px rgb(76 173 106 / 13%); }
  .workspace__content { min-width: 0; }
  .mobile-menu, .sidebar-backdrop { display: none; }
  .document-placeholder {
    width: min(100% - 40px, 920px);
    margin: 44px auto 30px;
    padding: 44px;
    background: #fff;
    border: 1px solid #e4eae5;
    border-radius: 18px;
    box-shadow: 0 16px 50px rgb(29 57 43 / 7%);
  }
  .document-placeholder h1 {
    margin: 0;
    color: #182923;
    font: 700 clamp(27px, 4vw, 37px)/1.2 "Segoe UI", Arial, sans-serif;
  }
  .document-placeholder p {
    margin: 12px 0 0;
    color: #65736b;
    font: 16px/1.6 "Segoe UI", Arial, sans-serif;
  }
  @media (max-width: 760px) {
    .sidebar { width: 286px; transform: translateX(-102%); }
    .sidebar--mobile-open { transform: translateX(0); }
    .sidebar--collapsed { width: 286px; }
    .sidebar--collapsed .sidebar__brand-copy,
    .sidebar--collapsed .sidebar__section-title,
    .sidebar--collapsed .sidebar__link-label,
    .sidebar--collapsed .sidebar__footer-copy { display: initial; }
    .sidebar--collapsed .sidebar__brand { justify-content: flex-start; padding-right: 8px; padding-left: 8px; }
    .sidebar--collapsed .sidebar__link { justify-content: flex-start; padding: 0 11px; }
    .sidebar--collapsed .sidebar__footer { justify-content: flex-start; padding-right: 8px; padding-left: 8px; }
    .sidebar__resize { display: none; }
    .workspace, .workspace--expanded { margin-left: 0; }
    .workspace__topbar { min-height: 68px; padding: 10px 16px; }
    .workspace__title { font-size: 16px; }
    .workspace__eyebrow { font-size: 9px; }
    .workspace__status { padding: 7px 9px; font-size: 10px; }
    .mobile-menu {
      display: grid;
      width: 40px;
      height: 40px;
      flex: 0 0 40px;
      place-items: center;
      color: #24553a;
      background: #f0f7f1;
      border: 1px solid #deebe1;
      border-radius: 11px;
      cursor: pointer;
    }
    .mobile-menu svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
    .workspace__topbar-main { display: flex; min-width: 0; flex: 1; align-items: center; gap: 11px; }
    .sidebar-backdrop {
      position: fixed;
      inset: 0;
      z-index: 19;
      display: block;
      background: rgb(7 22 14 / 48%);
      border: 0;
    }
    .document-placeholder { width: min(100% - 24px, 920px); margin-top: 20px; padding: 27px 20px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .sidebar, .workspace { transition: none; }
  }
`;

function Icône({ nom }) {
  return (
    <span className="sidebar__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24">{iconPaths[nom]}</svg>
    </span>
  );
}

export default function App() {
  const [activeId, setActiveId] = useState(documents[0].id);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeDocument =
    documents.find((document) => document.id === activeId) ?? documents[0];
  const ActiveDocument = activeDocument.Component;
  const groupes = [...new Set(documents.map((document) => document.group))];

  function choisirDocument(id) {
    setActiveId(id);
    setMobileOpen(false);
  }

  return (
    <div className="app-shell">
      <style>{styles}</style>
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Fermer le menu"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`sidebar${sidebarCollapsed ? " sidebar--collapsed" : ""}${mobileOpen ? " sidebar--mobile-open" : ""}`}
        aria-label="Menu principal"
      >
        <div className="sidebar__brand">
          <span className="sidebar__brand-mark" aria-hidden="true">C</span>
          <span className="sidebar__brand-copy">
            <span className="sidebar__brand-name">CONNECTEO</span>
            <span className="sidebar__brand-caption">ESPACE RH</span>
          </span>
        </div>

        <nav className="sidebar__navigation" aria-label="Documents RH">
          {groupes.map((groupe) => (
            <div className="sidebar__group" key={groupe}>
              <p className="sidebar__section-title">{groupe}</p>
              {documents
                .filter((document) => document.group === groupe)
                .map((document) => (
                  <button
                    key={document.id}
                    className="sidebar__link"
                    type="button"
                    title={sidebarCollapsed ? document.label : undefined}
                    aria-current={activeId === document.id ? "page" : undefined}
                    onClick={() => choisirDocument(document.id)}
                  >
                    <Icône nom={document.icon} />
                    <span className="sidebar__link-label">{document.label}</span>
                  </button>
                ))}
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <span className="sidebar__avatar" aria-hidden="true">RH</span>
          <span className="sidebar__footer-copy">
            <span className="sidebar__footer-name">Ressources humaines</span>
            <span className="sidebar__footer-role">Gestion documentaire</span>
          </span>
        </div>

        <button
          className="sidebar__resize"
          type="button"
          aria-label={sidebarCollapsed ? "Agrandir le menu" : "Réduire le menu"}
          title={sidebarCollapsed ? "Agrandir le menu" : "Réduire le menu"}
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
        >
          <svg viewBox="0 0 24 24">
            {sidebarCollapsed ? iconPaths.expand : iconPaths.collapse}
          </svg>
          <span className="sidebar__resize-label">
            {sidebarCollapsed ? "Agrandir" : "Réduire"}
          </span>
        </button>
      </aside>

      <main className={`workspace${sidebarCollapsed ? " workspace--expanded" : ""}`}>
        <header className="workspace__topbar">
          <div className="workspace__topbar-main">
            <button
              className="mobile-menu"
              type="button"
              aria-label="Ouvrir le menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <svg viewBox="0 0 24 24">{iconPaths.menu}</svg>
            </button>
            <div className="workspace__heading">
              <p className="workspace__eyebrow">Espace ressources humaines</p>
              <h1 className="workspace__title">{activeDocument.label}</h1>
            </div>
          </div>
          <span className="workspace__status">
            <span className="workspace__status-dot" />
            Portail RH
          </span>
        </header>
        <div className="workspace__content">
          <ActiveDocument />
        </div>
      </main>
    </div>
  );
}
