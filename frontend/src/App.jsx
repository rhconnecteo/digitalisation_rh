import { lazy, Suspense, useEffect, useRef, useState } from "react";
import AvenantContrat from "./AvenantContrat.jsx";
import AvenantSalarial from "./AvenantSalarial.jsx";
import AttestationStage from "./AttestationStage.jsx";
import ContratTravail from "./ContratTravail.jsx";
import LettreFinPE from "./LettreFinPE.jsx";
import LettreFinPP from "./LettreFinPP.jsx";
import LettreNomination from "./LettreNomination.jsx";
import Mutation from "./Mutation.jsx";
import RenouvellementPE from "./RenouvellementPE.jsx";
import RenouvellementPP from "./RenouvellementPP.jsx";
import StudioIcon from "./StudioIcon.jsx";
import DocumentMotion from "./DocumentMotion.jsx";
import { CONNECTEO_LOGO_BASE64 } from "./logo.js";
import "./studio.css";

const AttestationTravail = lazy(() => import("./AttestationTravail.jsx"));
const CertificatTravail = lazy(() => import("./CertificatTravail.jsx"));
const ConfirmationPoste = lazy(() => import("./ConfirmationPoste.jsx"));
const PdfPreview = lazy(() => import("./PdfPreview.jsx"));
const PaiementMvola = lazy(() => import("./PaiementMvola.jsx"));

const groups = [
  { id: "attestations", label: "Attestations", tone: "mint", icon: "award" },
  { id: "contrats", label: "Contrats & avenants", tone: "blue", icon: "briefcase" },
  { id: "essai", label: "Période d’essai", tone: "amber", icon: "clock" },
  { id: "courriers", label: "Mouvements & courriers", tone: "rose", icon: "move" },
  { id: "paie", label: "Paie", tone: "mint", icon: "coin" },
];

const documents = [
  { id: "attestation-travail", label: "Attestation de travail", group: "attestations", icon: "certificate", description: "Attestation d’emploi et historique des fonctions.", Component: AttestationTravail, ready: true },
  { id: "attestation-stage", label: "Attestation de stage", group: "attestations", icon: "graduation", Component: AttestationStage, ready: true },
  { id: "certificat-travail", label: "Certificat de travail", group: "attestations", icon: "award", description: "Certificat avec périodes, classification et groupe professionnel.", Component: CertificatTravail, ready: true },
  { id: "confirmation-poste", label: "Confirmation au poste", group: "contrats", icon: "check", Component: ConfirmationPoste, ready: true },
  { id: "avenant-salarial", label: "Avenant salarial", group: "contrats", icon: "coin", Component: AvenantSalarial },
  { id: "avenant-contrat", label: "Avenant contrat", group: "contrats", icon: "file", Component: AvenantContrat },
  { id: "contrat-travail", label: "Contrat de travail", group: "contrats", icon: "briefcase", Component: ContratTravail },
  { id: "renouvellement-pp", label: "Renouvellement PP", group: "essai", icon: "refresh", Component: RenouvellementPP },
  { id: "renouvellement-pe", label: "Renouvellement PE", group: "essai", icon: "clock", Component: RenouvellementPE },
  { id: "lettre-fin-pe", label: "Lettre de fin PE", group: "essai", icon: "mail", Component: LettreFinPE },
  { id: "lettre-fin-pp", label: "Lettre de fin PP", group: "essai", icon: "flag", Component: LettreFinPP },
  { id: "mutation", label: "Mutation", group: "courriers", icon: "move", Component: Mutation },
  { id: "lettre-nomination", label: "Lettre de nomination", group: "courriers", icon: "star", Component: LettreNomination },
  { id: "paiement-mvola", label: "Paiement MVola", group: "paie", icon: "coin", Component: PaiementMvola, ready: true },
];

const groupOf = (doc) => groups.find((group) => group.id === doc.group);
const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim();
const matches = (doc, query) => normalize(`${doc.label} ${groupOf(doc).label}`).includes(normalize(query));
// Preserve saved favourites from the previous interface.
const favouriteKey = "rh-studio-favourites-v1";
const sidebarKey = "digi-rh-sidebar-collapsed-v1";

function readCollapsed() {
  try { return localStorage.getItem(sidebarKey) === "true"; }
  catch { return false; }
}

function readFavourites() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(favouriteKey) || "[]");
    return Array.isArray(saved) ? saved.filter((id) => documents.some((doc) => doc.id === id)) : [];
  } catch { return []; }
}

function Status({ ready }) {
  return ready ? null : <span className="doc-status is-pending">À venir</span>;
}

function DocCard({ doc, onOpen, favourite, onFavourite }) {
  const group = groupOf(doc);
  return (
    <article className={`doc-card tone-${group.tone}`}>
      <button className="doc-card__main" onClick={() => onOpen(doc.id)} type="button">
        <span className="doc-icon"><StudioIcon name={doc.icon} size={21}/></span>
        <span className="doc-card__copy"><span className="doc-card__title">{doc.label}</span><Status ready={doc.ready}/></span>
        <StudioIcon name="arrow" size={16}/>
      </button>
      <button type="button" className={`favourite-button${favourite ? " is-favourite" : ""}`} aria-label={`${favourite ? "Retirer des favoris :" : "Ajouter aux favoris :"} ${doc.label}`} aria-pressed={favourite} onClick={() => onFavourite(doc.id)} title={favourite ? "Retirer des favoris" : "Ajouter aux favoris"}><StudioIcon name="star" size={18}/></button>
    </article>
  );
}

function Home({ filter, setFilter, favourites, toggleFavourite, onOpen }) {
  const filtered = filter === "favourites"
    ? documents.filter((doc) => favourites.includes(doc.id))
    : filter === "all" ? documents : documents.filter((doc) => doc.group === filter);
  const card = (doc) => <DocCard key={doc.id} doc={doc} onOpen={onOpen} favourite={favourites.includes(doc.id)} onFavourite={toggleFavourite}/>;
  return (
    <div className="studio-home">
      <DocumentMotion/>
      <section className="home-section catalogue-section">
        <div className="section-heading"><h1>Documents RH</h1><span>{filtered.length} document{filtered.length !== 1 ? "s" : ""}</span></div>
        <div className="filter-tabs" aria-label="Filtrer les documents">
          {[{id:"all", label:"Tous"}, {id:"favourites", label:"Favoris"}, ...groups].map((group) => (
            <button key={group.id} type="button" aria-pressed={filter === group.id} className={filter === group.id ? "selected" : ""} onClick={() => setFilter(group.id)}>{group.id === "favourites" && <StudioIcon name="star" size={15}/>} {group.label}</button>
          ))}
        </div>
        {filtered.length ? <div className="catalogue-grid">{filtered.map((doc) => card(doc))}</div> : <div className="empty-state"><StudioIcon name="star" size={32}/><h3>Aucun favori</h3><p>Ajoutez un document avec l’étoile pour le retrouver ici.</p><button type="button" className="secondary-button" onClick={() => setFilter("all")}>Voir les documents</button></div>}
      </section>
    </div>
  );
}

export default function App() {
  const [activeId, setActiveId] = useState("home");
  const [filter, setFilter] = useState("all");
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [favourites, setFavourites] = useState(readFavourites);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState(null);
  const [railTooltip, setRailTooltip] = useState(null);
  const searchInput = useRef(null);
  const searchButton = useRef(null);
  const mobileSearchButton = useRef(null);
  const searchDialog = useRef(null);
  const active = documents.find((doc) => doc.id === activeId);
  const ActiveDocument = active?.Component;
  const results = documents.filter((doc) => matches(doc, query));

  useEffect(() => {
    try { localStorage.setItem(favouriteKey, JSON.stringify(favourites)); } catch { /* local storage can be disabled */ }
  }, [favourites]);

  useEffect(() => {
    try { localStorage.setItem(sidebarKey, String(collapsed)); } catch { /* local storage can be disabled */ }
  }, [collapsed]);

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !document.querySelector(".pdf-preview-dialog[open]")) {
        event.preventDefault();
        setQuery("");
        setSearchOpen(true);
      }
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const dialog = searchDialog.current;
    if (searchOpen && !dialog.open) {
      dialog.showModal();
      searchInput.current?.focus();
    } else if (!searchOpen && dialog.open) {
      dialog.close();
      const button = searchButton.current;
      if (button?.getClientRects().length && getComputedStyle(button).visibility !== "hidden") button.focus();
      else mobileSearchButton.current?.focus();
    }
  }, [searchOpen]);

  function choose(id) {
    setRailTooltip(null);
    setActiveId(id);
    if (id === "home") setFilter("all");
    setMobileOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function toggleFavourite(id) {
    setFavourites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function showRailTooltip(event, label) {
    if (!collapsed || !window.matchMedia("(min-width: 821px)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setRailTooltip({ label, top: rect.top + rect.height / 2, left: rect.right + 30 });
  }

  function tooltipEvents(label) {
    return {
      onPointerEnter: (event) => showRailTooltip(event, label),
      onPointerLeave: () => setRailTooltip(null),
      onFocus: (event) => showRailTooltip(event, label),
      onBlur: () => setRailTooltip(null),
    };
  }

  function toggleSidebar() {
    setRailTooltip(null);
    setCollapsed((value) => !value);
  }

  function openSearch() {
    setRailTooltip(null);
    setQuery("");
    setSearchOpen(true);
  }

  return (
    <div className={`studio-shell${collapsed ? " studio-shell--collapsed" : ""}`}>
      {mobileOpen && <button className="mobile-backdrop" type="button" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)}/>}
      <button className="collapse-button glass-toggle" type="button" aria-label={collapsed ? "Développer le menu" : "Réduire le menu"} title={collapsed ? "Développer le menu" : "Réduire le menu"} aria-expanded={!collapsed} aria-controls="digi-rh-navigation" onClick={toggleSidebar}><StudioIcon name="chevron" size={19}/></button>
      <aside className={`studio-sidebar${mobileOpen ? " studio-sidebar--open" : ""}`} aria-label="Menu principal">
        <div className="sidebar-heading">
          <button className="studio-brand" type="button" onClick={() => choose("home")} aria-label="Digi RH – accueil">
            <span className="brand-mark"><img src={`${import.meta.env.BASE_URL}favicon.svg?v=4`} alt="" width="46" height="46"/></span>
            <span className="brand-copy"><img className="brand-wordmark" src={`${import.meta.env.BASE_URL}digi-rh-wordmark.svg?v=4`} alt="Digi RH"/><img className="brand-logo" src={CONNECTEO_LOGO_BASE64} alt="Connecteo"/></span>
          </button>
          <button className="sidebar-close" type="button" aria-label="Fermer le menu latéral" onClick={() => setMobileOpen(false)}><StudioIcon name="close" size={21}/></button>
        </div>
        <button ref={searchButton} className="sidebar-search" type="button" aria-label="Rechercher un document" onClick={openSearch} {...tooltipEvents("Rechercher un document")}><StudioIcon name="search" size={19}/><span>Rechercher</span><kbd>Ctrl K</kbd></button>
        <nav id="digi-rh-navigation" className="studio-nav" aria-label="Documents RH" onScroll={() => setRailTooltip(null)}>
          <button className="nav-link nav-home" type="button" aria-label="Accueil" aria-current={activeId === "home" ? "page" : undefined} title={collapsed ? undefined : "Accueil"} {...tooltipEvents("Accueil")} onClick={() => choose("home")}><StudioIcon name="home" size={19}/><span>Accueil</span></button>
          {groups.map((group) => <div className={`nav-group tone-${group.tone}`} key={group.id}>
            <p className="nav-group__label">{group.label}</p>
            {documents.filter((doc) => doc.group === group.id).map((doc) => (
              <button key={doc.id} className="nav-link" type="button" aria-label={doc.label} aria-current={activeId === doc.id ? "page" : undefined} title={collapsed ? undefined : doc.label} {...tooltipEvents(doc.label)} onClick={() => choose(doc.id)}>
                <StudioIcon name={doc.icon} size={18}/><span>{doc.label}</span>
              </button>
            ))}
          </div>)}
        </nav>
      </aside>
      {railTooltip && collapsed && !mobileOpen && <div className="rail-tooltip" style={{top: railTooltip.top, left: railTooltip.left}} aria-hidden="true">{railTooltip.label}</div>}
      <main className="studio-workspace">
        <header className="studio-header">
          <div className="studio-breadcrumbs">
            <button className="mobile-toggle" type="button" aria-label="Ouvrir le menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><StudioIcon name="menu"/></button>
            {active ? <><button type="button" onClick={() => choose("home")}>Accueil</button><StudioIcon name="chevron" size={15}/><span>{groupOf(active).label}</span><StudioIcon name="chevron" size={15}/><strong>{active.label}</strong></> : <strong>Accueil</strong>}
          </div>
          <button ref={mobileSearchButton} className="global-search" onClick={openSearch} type="button" aria-label="Rechercher un document"><StudioIcon name="search" size={19}/><span>Rechercher un document</span><kbd>Ctrl K</kbd></button>
        </header>
        {active ? <div className="studio-document">
          {active.ready ? <Suspense fallback={<div className="document-loading" role="status">Chargement du document…</div>}><ActiveDocument onPreview={setPreview}/></Suspense> : <section className={`pending-page tone-${groupOf(active).tone}`}><span className="doc-icon"><StudioIcon name={active.icon} size={34}/></span><h1>{active.label}</h1><p>Ce module est en préparation.</p><button type="button" className="primary-button" onClick={() => choose("home")}>Retour à la bibliothèque <StudioIcon name="arrow" size={18}/></button></section>}
        </div> : <Home filter={filter} setFilter={setFilter} favourites={favourites} toggleFavourite={toggleFavourite} onOpen={choose}/>}
      </main>
      {preview && <Suspense fallback={<div className="pdf-loading-overlay" role="status">Ouverture de l’aperçu PDF…</div>}><PdfPreview preview={preview} onClose={() => setPreview(null)}/></Suspense>}
      <dialog className="command-dialog" ref={searchDialog} aria-labelledby="command-heading" onCancel={() => setSearchOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
        <section className="command-content">
          <h2 id="command-heading" className="sr-only">Rechercher un document</h2>
          <div className="command-input"><StudioIcon name="search" size={23}/><input ref={searchInput} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un document RH…" aria-label="Rechercher un document RH" onKeyDown={(event) => { if (event.key === "Enter" && results.length) { event.preventDefault(); choose(results[0].id); } }}/><button type="button" className="icon-button" aria-label="Fermer la recherche" onClick={() => setSearchOpen(false)}><StudioIcon name="close"/></button></div>
          <div className="command-results" aria-live="polite">{results.length ? results.map((doc) => <button className={`command-result tone-${groupOf(doc).tone}`} type="button" key={doc.id} onClick={() => choose(doc.id)}><span className="doc-icon"><StudioIcon name={doc.icon} size={20}/></span><span><strong>{doc.label}</strong><small>{groupOf(doc).label}</small></span><Status ready={doc.ready}/><StudioIcon name="arrow" size={16}/></button>) : <p className="command-empty">Aucun document ne correspond à votre recherche.</p>}</div>
          <div className="command-footer"><span>Entrée : ouvrir le premier résultat</span><span>Échap : fermer</span></div>
        </section>
      </dialog>
    </div>
  );
}
