import { lazy, Suspense, useEffect, useRef, useState } from "react";
import AvenantContrat from "./AvenantContrat.jsx";
import AvenantSalarial from "./AvenantSalarial.jsx";
import AttestationStage from "./AttestationStage.jsx";
import ConfirmationPoste from "./ConfirmationPoste.jsx";
import ContratTravail from "./ContratTravail.jsx";
import LettreFinPE from "./LettreFinPE.jsx";
import LettreFinPP from "./LettreFinPP.jsx";
import LettreNomination from "./LettreNomination.jsx";
import Mutation from "./Mutation.jsx";
import RenouvellementPE from "./RenouvellementPE.jsx";
import RenouvellementPP from "./RenouvellementPP.jsx";
import StudioIcon from "./StudioIcon.jsx";
import { CONNECTEO_LOGO_BASE64 } from "./logo.js";
import "./studio.css";

const AttestationTravail = lazy(() => import("./AttestationTravail.jsx"));
const CertificatTravail = lazy(() => import("./CertificatTravail.jsx"));

const groups = [
  { id: "attestations", label: "Attestations", tone: "mint", icon: "award" },
  { id: "contrats", label: "Contrats & avenants", tone: "blue", icon: "briefcase" },
  { id: "essai", label: "Période d’essai", tone: "amber", icon: "clock" },
  { id: "courriers", label: "Mouvements & courriers", tone: "rose", icon: "move" },
];

const documents = [
  { id: "attestation-travail", label: "Attestation de travail", group: "attestations", icon: "certificate", description: "Attestation d’emploi et historique des fonctions.", Component: AttestationTravail, ready: true },
  { id: "attestation-stage", label: "Attestation de stage", group: "attestations", icon: "graduation", Component: AttestationStage },
  { id: "certificat-travail", label: "Certificat de travail", group: "attestations", icon: "award", description: "Certificat avec périodes, classification et groupe professionnel.", Component: CertificatTravail, ready: true },
  { id: "confirmation-poste", label: "Confirmation au poste", group: "contrats", icon: "check", Component: ConfirmationPoste },
  { id: "avenant-salarial", label: "Avenant salarial", group: "contrats", icon: "coin", Component: AvenantSalarial },
  { id: "avenant-contrat", label: "Avenant contrat", group: "contrats", icon: "file", Component: AvenantContrat },
  { id: "contrat-travail", label: "Contrat de travail", group: "contrats", icon: "briefcase", Component: ContratTravail },
  { id: "renouvellement-pp", label: "Renouvellement PP", group: "essai", icon: "refresh", Component: RenouvellementPP },
  { id: "renouvellement-pe", label: "Renouvellement PE", group: "essai", icon: "clock", Component: RenouvellementPE },
  { id: "lettre-fin-pe", label: "Lettre de fin PE", group: "essai", icon: "mail", Component: LettreFinPE },
  { id: "lettre-fin-pp", label: "Lettre de fin PP", group: "essai", icon: "flag", Component: LettreFinPP },
  { id: "mutation", label: "Mutation", group: "courriers", icon: "move", Component: Mutation },
  { id: "lettre-nomination", label: "Lettre de nomination", group: "courriers", icon: "star", Component: LettreNomination },
];

const groupOf = (doc) => groups.find((group) => group.id === doc.group);
const readyDocuments = documents.filter((doc) => doc.ready);
const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().trim();
const matches = (doc, query) => normalize(`${doc.label} ${groupOf(doc).label}`).includes(normalize(query));
const favouriteKey = "rh-studio-favourites-v1";

function readFavourites() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(favouriteKey) || "[]");
    return Array.isArray(saved) ? saved.filter((id) => documents.some((doc) => doc.id === id)) : [];
  } catch { return []; }
}

function Status({ ready }) {
  return <span className={`doc-status ${ready ? "is-ready" : "is-pending"}`}><span aria-hidden="true"/>{ready ? "Disponible" : "À venir"}</span>;
}

function DocCard({ doc, onOpen, favourite, onFavourite, featured = false }) {
  const group = groupOf(doc);
  return (
    <article className={`doc-card tone-${group.tone}${featured ? " doc-card--featured" : ""}`}>
      <button className="doc-card__main" onClick={() => onOpen(doc.id)} type="button">
        <span className="doc-card__head"><span className="doc-icon"><StudioIcon name={doc.icon} size={22}/></span><Status ready={doc.ready}/></span>
        <span className="doc-card__title">{doc.label}</span>
        {featured && <span className="doc-card__description">{doc.description || group.label}</span>}
        <span className="doc-card__action">{doc.ready ? "Ouvrir le document" : "Voir le module"} <StudioIcon name="arrow" size={16}/></span>
      </button>
      <button type="button" className={`favourite-button${favourite ? " is-favourite" : ""}`} aria-label={`${favourite ? "Retirer des favoris :" : "Ajouter aux favoris :"} ${doc.label}`} aria-pressed={favourite} onClick={() => onFavourite(doc.id)} title={favourite ? "Retirer des favoris" : "Ajouter aux favoris"}><StudioIcon name="star" size={18}/></button>
    </article>
  );
}

function Home({ filter, setFilter, favourites, toggleFavourite, onOpen, openSearch }) {
  const isAll = filter === "all";
  const filtered = filter === "favourites"
    ? documents.filter((doc) => favourites.includes(doc.id))
    : isAll ? documents : documents.filter((doc) => doc.group === filter);
  const card = (doc, featured = false) => <DocCard key={doc.id} doc={doc} onOpen={onOpen} favourite={favourites.includes(doc.id)} onFavourite={toggleFavourite} featured={featured}/>;
  return (
    <div className="studio-home">
      <section className="welcome">
        <div className="welcome__copy">
          <p className="welcome__kicker"><span/> Espace documentaire RH</p>
          <h1>Les documents RH,<br/><em>en toute simplicité.</em></h1>
          <p>Retrouvez vos modèles, recherchez un collaborateur et générez vos documents de travail.</p>
          <button className="welcome__button" type="button" onClick={openSearch}>Trouver un document <StudioIcon name="search" size={18}/></button>
        </div>
        <div className="welcome__art" aria-hidden="true">
          <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
          <div className="art-paper art-paper--back"><div/><div/><div/></div>
          <div className="art-paper art-paper--front"><div className="art-paper__icon"><StudioIcon name="certificate" size={28}/></div><b/><i/><i/><i/><span className="art-signature"/><span className="art-seal"><StudioIcon name="check" size={29}/></span></div>
          <div className="art-label"><StudioIcon name="file" size={17}/> PDF</div>
        </div>
      </section>
      <div className="overview-stats" aria-label="État du catalogue">
        <div><span className="stat-icon tone-mint"><StudioIcon name="layers"/></span><span><strong>{documents.length}</strong><small>Types de documents</small></span></div>
        <div><span className="stat-icon tone-blue"><StudioIcon name="check"/></span><span><strong>{readyDocuments.length}</strong><small>Générateurs disponibles</small></span></div>
        <div><span className="stat-icon tone-amber"><StudioIcon name="clock"/></span><span><strong>{documents.length - readyDocuments.length}</strong><small>Modules à venir</small></span></div>
      </div>
      {isAll && <section className="home-section"><div className="section-heading"><h2>Prêts à utiliser</h2><span>Génération PDF</span></div><div className="featured-grid">{readyDocuments.map((doc) => card(doc, true))}</div></section>}
      <section className="home-section catalogue-section">
        <div className="section-heading"><h2>Bibliothèque documentaire</h2><span>{filtered.length} document{filtered.length !== 1 ? "s" : ""}</span></div>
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
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [favourites, setFavourites] = useState(readFavourites);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInput = useRef(null);
  const searchButton = useRef(null);
  const searchDialog = useRef(null);
  const active = documents.find((doc) => doc.id === activeId);
  const ActiveDocument = active?.Component;
  const results = documents.filter((doc) => matches(doc, query));

  useEffect(() => {
    try { localStorage.setItem(favouriteKey, JSON.stringify(favourites)); } catch { /* local storage can be disabled */ }
  }, [favourites]);

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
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
      searchButton.current?.focus();
    }
  }, [searchOpen]);

  function choose(id) {
    setActiveId(id);
    if (id === "home") setFilter("all");
    setMobileOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function toggleFavourite(id) {
    setFavourites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function openSearch() {
    setQuery("");
    setSearchOpen(true);
  }

  return (
    <div className={`studio-shell${collapsed ? " studio-shell--collapsed" : ""}`}>
      {mobileOpen && <button className="mobile-backdrop" type="button" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)}/>}
      <aside className={`studio-sidebar${mobileOpen ? " studio-sidebar--open" : ""}`} aria-label="Menu principal">
        <button className="studio-brand" type="button" onClick={() => choose("home")} aria-label="RH Studio – accueil">
          <span className="brand-mark"><StudioIcon name="layers" size={24}/></span>
          <span className="brand-copy"><strong>RH Studio</strong><small>CONNECTEO</small></span>
        </button>
        <button className="collapse-button" type="button" aria-label={collapsed ? "Développer le menu" : "Réduire le menu"} title={collapsed ? "Développer le menu" : "Réduire le menu"} onClick={() => setCollapsed((value) => !value)}><StudioIcon name={collapsed ? "expand" : "collapse"} size={17}/></button>
        <nav className="studio-nav" aria-label="Documents RH">
          <button className="nav-link nav-home" type="button" aria-label="Accueil" aria-current={activeId === "home" ? "page" : undefined} title="Accueil" onClick={() => choose("home")}><StudioIcon name="home" size={19}/><span>Accueil</span></button>
          {groups.map((group) => <div className={`nav-group tone-${group.tone}`} key={group.id}>
            <p className="nav-group__label">{group.label}</p>
            {documents.filter((doc) => doc.group === group.id).map((doc) => (
              <button key={doc.id} className="nav-link" type="button" aria-label={doc.label} aria-current={activeId === doc.id ? "page" : undefined} title={doc.label} onClick={() => choose(doc.id)}>
                <StudioIcon name={doc.icon} size={18}/><span>{doc.label}</span>{doc.ready && <span className="nav-available" aria-hidden="true"/>}
              </button>
            ))}
          </div>)}
        </nav>
        <div className="studio-sidebar__footer"><img src={CONNECTEO_LOGO_BASE64} alt="Connecteo"/><span>Ressources humaines</span></div>
      </aside>
      <main className="studio-workspace">
        <header className="studio-header">
          <div className="studio-breadcrumbs">
            <button className="mobile-toggle" type="button" aria-label="Ouvrir le menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><StudioIcon name="menu"/></button>
            {active ? <><button type="button" onClick={() => choose("home")}>Accueil</button><StudioIcon name="chevron" size={15}/><span>{groupOf(active).label}</span><StudioIcon name="chevron" size={15}/><strong>{active.label}</strong></> : <strong>Accueil</strong>}
          </div>
          <button ref={searchButton} className="global-search" onClick={openSearch} type="button" aria-label="Rechercher un document"><StudioIcon name="search" size={19}/><span>Rechercher un document</span><kbd>Ctrl K</kbd></button>
        </header>
        {active ? <div className="studio-document">
          <div className="document-toolbar"><button className="back-button" type="button" onClick={() => choose("home")}><StudioIcon name="back" size={17}/> Bibliothèque documentaire</button><Status ready={active.ready}/></div>
          {active.ready ? <Suspense fallback={<div className="document-loading" role="status">Chargement du document…</div>}><ActiveDocument/></Suspense> : <section className={`pending-page tone-${groupOf(active).tone}`}><span className="doc-icon"><StudioIcon name={active.icon} size={34}/></span><h1>{active.label}</h1><p>Ce module n’est pas encore disponible pour la génération de documents.</p><button type="button" className="primary-button" onClick={() => choose("home")}>Retour à la bibliothèque <StudioIcon name="arrow" size={18}/></button></section>}
        </div> : <Home filter={filter} setFilter={setFilter} favourites={favourites} toggleFavourite={toggleFavourite} onOpen={choose} openSearch={openSearch}/>}
      </main>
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
