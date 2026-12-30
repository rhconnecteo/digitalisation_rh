import { useRef, useState } from "react";
import StudioIcon from "./StudioIcon.jsx";
import { createMvolaPdf, createMvolaWord, downloadMvolaTemplate, loadMvolaWorkbook, MVOLA_COLUMNS, readMvolaSheet } from "./mvola.js";
import "./mvola.css";

const PAGE_SIZE = 10;

export default function PaiementMvola({ onPreview }) {
  const inputRef = useRef(null);
  const [source, setSource] = useState(null);
  const [sheetId, setSheetId] = useState("");
  const [data, setData] = useState(null);
  const [fileName, setFileName] = useState("");
  const [reading, setReading] = useState(false);
  const [building, setBuilding] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [error, setError] = useState("");
  const [format, setFormat] = useState("pdf");
  const [page, setPage] = useState(1);
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function importFile(file) {
    if (!file || reading || building) return;
    setReading(true);
    setError("");
    setSource(null);
    setData(null);
    setSheetId("");
    setFileName("");
    setPage(1);
    setOnlyErrors(false);
    try {
      const next = await loadMvolaWorkbook(file);
      const id = String(next.sheets[0].id);
      setSource(next);
      setSheetId(id);
      setFileName(file.name);
      setData(readMvolaSheet(next.workbook, id));
    } catch (cause) {
      setError(cause.message || "Impossible de lire le fichier Excel.");
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function chooseSheet(id) {
    if (!source) return;
    setSheetId(id);
    setError("");
    setPage(1);
    setOnlyErrors(false);
    try { setData(readMvolaSheet(source.workbook, id)); }
    catch (cause) { setData(null); setError(cause.message); }
  }

  function clear() {
    setSource(null);
    setData(null);
    setSheetId("");
    setFileName("");
    setError("");
    setPage(1);
    setOnlyErrors(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function template() {
    if (templateLoading) return;
    setTemplateLoading(true);
    setError("");
    try { await downloadMvolaTemplate(); }
    catch (cause) { setError(cause.message || "Impossible de télécharger le modèle."); }
    finally { setTemplateLoading(false); }
  }

  async function generate() {
    if (!data?.rows.length || data.invalid || building) return;
    setBuilding(true);
    setError("");
    try {
      // Let the UI display the generation state before the document is assembled.
      await new Promise(resolve => window.setTimeout(resolve, 30));
      const preview = createMvolaPdf(data.rows);
      if (format === "word") preview.exportFile = await createMvolaWord(data.rows);
      onPreview(preview);
    } catch (cause) {
      setError(cause.message || "Impossible de préparer le publipostage.");
    } finally {
      setBuilding(false);
    }
  }

  const filtered = data?.rows.filter(row => !onlyErrors || row.errors.length) ?? [];
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);
  const busy = reading || building;

  return (
    <div className="page mvola-page">
      <section className="panel mvola-panel">
        <div className="form-heading mvola-heading">
          <span className="form-heading__icon"><StudioIcon name="coin" size={28}/></span>
          <div><h1>Paiement MVola</h1><p className="mvola-caption">Publipostage des demandes de paiement d’une partie du salaire.</p></div>
          <button className="secondary-button mvola-template" type="button" onClick={template} disabled={templateLoading || busy}><StudioIcon name="download" size={17}/>{templateLoading ? "Préparation…" : "Modèle Excel"}</button>
        </div>

        <input className="sr-only" ref={inputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="Importer un classeur Excel" onChange={e => importFile(e.target.files?.[0])} disabled={busy}/>
        <div className={`mvola-dropzone${dragging ? " mvola-dropzone--dragging" : ""}${source ? " mvola-dropzone--loaded" : ""}`}
          onDragOver={e => { e.preventDefault(); if (!busy) setDragging(true); }}
          onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
          onDrop={e => { e.preventDefault(); setDragging(false); importFile(e.dataTransfer.files?.[0]); }}>
          <span className="mvola-drop-icon"><StudioIcon name={source ? "check" : "upload"} size={27}/></span>
          <div className="mvola-drop-copy">
            <strong>{reading ? "Lecture du classeur…" : fileName || "Importer les données Excel"}</strong>
            <span>{source ? `${data?.rows.length ?? 0} ligne(s) dans la feuille sélectionnée` : "Glissez un fichier .xlsx ici ou choisissez-le sur votre ordinateur."}</span>
          </div>
          <button className="primary-button" type="button" onClick={() => inputRef.current?.click()} disabled={busy}><StudioIcon name="upload" size={17}/>{source ? "Remplacer" : "Choisir Excel"}</button>
          {source && <button className="icon-button mvola-clear" type="button" aria-label="Retirer le classeur" title="Retirer le classeur" onClick={clear} disabled={busy}><StudioIcon name="close" size={19}/></button>}
        </div>

        {!source && <div className="mvola-column-guide">
          <div className="mvola-guide-label">Ordre des colonnes</div>
          <div className="mvola-columns">{MVOLA_COLUMNS.map((column, index) => <div className="mvola-column" key={column.key}><span>{String.fromCharCode(65 + index)}</span><strong>{column.label}</strong>{column.optional && <small>Facultatif</small>}</div>)}</div>
          <p className="mvola-caption">Conservez le numéro MVola au format texte (zéro initial). Taux : 25 ou 25 %. Date : JJ/MM/AAAA.</p>
        </div>}

        {error && <p className="message error" role="alert">{error}</p>}
        {source && <div className="mvola-workbook">
          <div className="mvola-workbook-bar">
            <div className="mvola-sheet">
              <label htmlFor="mvola-sheet">Feuille Excel</label>
              <select id="mvola-sheet" value={sheetId} onChange={e => chooseSheet(e.target.value)} disabled={busy}>{source.sheets.map(sheet => <option key={sheet.id} value={sheet.id}>{sheet.name}</option>)}</select>
            </div>
            {data && <div className="mvola-stats" aria-live="polite">
              <span><strong>{data.rows.length}</strong> demande(s)</span>
              <span className="mvola-stat-valid"><strong>{data.rows.length - data.invalid}</strong> valide(s)</span>
              {data.invalid > 0 && <button type="button" className={`mvola-stat-error${onlyErrors ? " selected" : ""}`} aria-pressed={onlyErrors} onClick={() => { setOnlyErrors(v => !v); setPage(1); }}><strong>{data.invalid}</strong> à corriger</button>}
            </div>}
          </div>
          {data && <>
            {data.duplicates > 0 && <p className="mvola-warning" role="status">{data.duplicates} lignes concernent des matricules répétés. Chaque ligne donnera lieu à un document ; vérifiez le classeur avant de poursuivre.</p>}
            {data.invalid > 0 && <p className="mvola-warning" role="alert">Corrigez les lignes signalées dans Excel, puis réimportez le fichier. Aucune ligne n’est ignorée automatiquement.</p>}
            {data.rows.length ? <>
              <div className="mvola-table-wrap">
                <table className="mvola-table">
                  <thead><tr><th>Ligne</th>{MVOLA_COLUMNS.map(column => <th key={column.key}>{column.label}</th>)}{data.invalid > 0 && <th>Contrôle</th>}</tr></thead>
                  <tbody>{visible.map(row => <tr key={row.rowNumber} className={row.errors.length ? "mvola-row-error" : ""}>
                    <td className="mvola-row-number">{row.rowNumber}</td>
                    {MVOLA_COLUMNS.map(column => <td key={column.key} title={row[column.key] || undefined}>{column.key === "taux" && !row.errors.length ? `${row.taux} %` : row[column.key] || "—"}</td>)}
                    {data.invalid > 0 && <td className="mvola-validation">{row.errors.length ? row.errors.join(" ; ") : "Valide"}</td>}
                  </tr>)}</tbody>
                </table>
              </div>
              <div className="mvola-pagination">
                <span>{filtered.length ? `${start + 1}–${start + visible.length} sur ${filtered.length} ligne(s)` : "0 ligne"}{onlyErrors ? " · erreurs uniquement" : ""}</span>
                <div><button className="icon-button" type="button" aria-label="Lignes précédentes" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><StudioIcon name="chevron" className="reverse-icon" size={18}/></button><span>{currentPage} / {pages}</span><button className="icon-button" type="button" aria-label="Lignes suivantes" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><StudioIcon name="chevron" size={18}/></button></div>
              </div>
            </> : <p className="mvola-caption">Aucune demande à générer dans cette feuille. Ajoutez les données après les en-têtes.</p>}
            <div className="mvola-export">
              <div className="mvola-format" role="group" aria-label="Format du document">
                {["pdf", "word"].map(value => <button key={value} type="button" aria-pressed={format === value} className={format === value ? "selected" : ""} onClick={() => setFormat(value)} disabled={busy}><StudioIcon name="file" size={17}/>{value === "pdf" ? "PDF" : "Word (.docx)"}</button>)}
              </div>
              <div className="mvola-export-right">
                <span>{data.rows.length} demande(s) · une page par ligne</span>
                <button className="pdf-button mvola-generate" type="button" disabled={busy || !data.rows.length || !!data.invalid} onClick={generate}><StudioIcon name="eye" size={19}/>{building ? "Préparation…" : "Aperçu du publipostage"}</button>
              </div>
            </div>
            {format === "word" && <p className="mvola-caption mvola-word-note">L’aperçu montre le contenu au format PDF ; le fichier Word téléchargé reste modifiable.</p>}
          </>}
        </div>}
      </section>
    </div>
  );
}
