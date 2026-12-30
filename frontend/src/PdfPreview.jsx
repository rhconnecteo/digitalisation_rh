import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import StudioIcon from "./StudioIcon.jsx";

GlobalWorkerOptions.workerSrc = workerUrl;

function downloadPreview(preview) {
  const blob = preview.exportFile?.blob ?? new Blob([preview.bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = preview.exportFile?.filename ?? preview.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function PdfPage({ pdf, pageNumber, stageSize, zoom, onRendered, onError, stageRef }) {
  const canvasRef = useRef(null);
  const [page, setPage] = useState(null);
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    let active = true;
    pdf.getPage(pageNumber).then((next) => {
      if (active) setPage(next);
    }).catch((error) => {
      if (active) onError(error);
    });
    return () => { active = false; };
  }, [pdf, pageNumber, onError]);

  const base = page?.getViewport({ scale: 1 });
  const fit = base ? Math.min(
    Math.max(100, stageSize.width - 36) / base.width,
    Math.max(100, stageSize.height - 36) / base.height,
    2,
  ) : 1;
  const viewport = page?.getViewport({ scale: fit * zoom });
  const width = Math.ceil(viewport?.width || 0);
  const height = Math.ceil(viewport?.height || 0);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (stage && width) stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  }, [width, stageRef]);

  useEffect(() => {
    if (!page || !width || !height || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(12_000_000 / (width * height)));
    const nextViewport = page.getViewport({ scale: fit * zoom });
    canvas.width = Math.ceil(nextViewport.width * pixelRatio);
    canvas.height = Math.ceil(nextViewport.height * pixelRatio);
    const task = page.render({
      canvasContext: canvas.getContext("2d", { alpha: false }),
      viewport: nextViewport,
      transform: pixelRatio === 1 ? null : [pixelRatio, 0, 0, pixelRatio, 0, 0],
    });
    let active = true;
    task.promise.then(() => {
      if (active) {
        setRendered(true);
        onRendered(true);
      }
    }).catch((error) => {
      if (active && error?.name !== "RenderingCancelledException") onError(error);
    });
    return () => {
      active = false;
      task.cancel();
    };
  }, [page, fit, zoom, width, height, onRendered, onError]);

  if (!page) return <div className="pdf-stage-message" role="status">Chargement de la page…</div>;
  return (
    <div className="pdf-page-area" style={{ width: Math.max(stageSize.width, width + 36), height: Math.max(stageSize.height, height + 36) }}>
      <div className="pdf-paper" style={{ width, height }} aria-busy={!rendered}>
        <canvas ref={canvasRef} style={{ width, height }} role="img" aria-label={`Page ${pageNumber} du document PDF`}/>
        {!rendered && <div className="pdf-rendering" role="status">Affichage…</div>}
      </div>
    </div>
  );
}

function PdfFallback({ bytes }) {
  const frameRef = useRef(null);
  const linkRef = useRef(null);
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    frameRef.current.src = url;
    linkRef.current.href = url;
    return () => URL.revokeObjectURL(url);
  }, [bytes]);
  return <div className="pdf-fallback"><p>Le lecteur intégré n’a pas pu afficher ce PDF.</p><iframe ref={frameRef} title="Aperçu PDF du navigateur"/><a ref={linkRef} target="_blank" rel="noopener noreferrer">Ouvrir dans un nouvel onglet</a></div>;
}

export default function PdfPreview({ preview, onClose }) {
  const dialogRef = useRef(null);
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState(null);
  const [rendered, setRendered] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [dragging, setDragging] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const observer = new ResizeObserver(([entry]) => {
      setStageSize({ width: Math.floor(entry.contentRect.width), height: Math.floor(entry.contentRect.height) });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    // The worker receives a copy; the original ArrayBuffer stays intact for the download.
    const task = getDocument({ data: new Uint8Array(preview.bytes.slice(0)), isEvalSupported: false,
      useSystemFonts: false,
      standardFontDataUrl: new URL(`${import.meta.env.BASE_URL}pdf-fonts/`, window.location.origin).href });
    task.promise.then((document) => {
      if (active) setPdf(document);
    }).catch((cause) => {
      if (active) setError(cause);
    });
    return () => {
      active = false;
      task.destroy().catch(() => {});
    };
  }, [preview.bytes]);

  function changeZoom(next) {
    setZoom(Math.max(0.5, Math.min(4, Number(next.toFixed(2)))));
  }

  function goToPage(next) {
    if (!pdf) return;
    setPageNumber(Math.max(1, Math.min(pdf.numPages, next)));
    if (stageRef.current) stageRef.current.scrollTop = 0;
  }

  function beginDrag(event) {
    if (event.pointerType === "touch" || event.button !== 0 || !rendered) return;
    const stage = event.currentTarget;
    if (stage.scrollWidth <= stage.clientWidth && stage.scrollHeight <= stage.clientHeight) return;
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
    stage.setPointerCapture(event.pointerId);
    setDragging(true);
    event.preventDefault();
  }

  function moveDrag(event) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.currentTarget.scrollLeft = drag.left - (event.clientX - drag.x);
    event.currentTarget.scrollTop = drag.top - (event.clientY - drag.y);
  }

  function endDrag(event) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setDragging(false);
  }

  return (
    <dialog ref={dialogRef} className={`pdf-preview-dialog${expanded ? " pdf-preview-dialog--expanded" : ""}`} aria-labelledby="pdf-preview-heading" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="pdf-preview">
        <header className="pdf-preview-header">
          <div className="pdf-preview-title"><span className="pdf-title-icon"><StudioIcon name="file" size={23}/></span><div><h2 id="pdf-preview-heading">{preview.title}</h2><p>{preview.exportFile ? `Aperçu du contenu · ${preview.exportFile.filename}` : preview.filename}</p></div></div>
          <div className="pdf-preview-actions">
            <button type="button" className="pdf-tool pdf-expand" onClick={() => setExpanded((value) => !value)} aria-label={expanded ? "Réduire la fenêtre d’aperçu" : "Agrandir la fenêtre d’aperçu"} title={expanded ? "Réduire la fenêtre" : "Agrandir la fenêtre"}><StudioIcon name="fit" size={20}/></button>
            <button type="button" className="pdf-tool pdf-close" aria-label="Fermer l’aperçu PDF" title="Fermer l’aperçu PDF" onClick={onClose}><StudioIcon name="close" size={22}/></button>
          </div>
        </header>
        <div className="pdf-toolbar" aria-label="Commandes de l’aperçu">
          <div className="pdf-tool-group">
            <button type="button" className="pdf-tool" aria-label="Page précédente" disabled={!pdf || pageNumber <= 1 || !!error} onClick={() => goToPage(pageNumber - 1)}><StudioIcon name="chevron" className="reverse-icon" size={18}/></button>
            {pdf && pdf.numPages > 1 ? (
              <span className="pdf-page-count"><input className="pdf-page-jump" key={pageNumber} type="number" min={1} max={pdf.numPages} defaultValue={pageNumber} aria-label="Aller à la page" onBlur={event => {
                const next = Number(event.currentTarget.value);
                const target = Number.isInteger(next) && next > 0 ? Math.min(pdf.numPages, next) : pageNumber;
                event.currentTarget.value = String(target);
                goToPage(target);
              }} onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }}/> / {pdf.numPages}</span>
            ) : <span className="pdf-page-count" aria-live="polite">{pdf ? `${pageNumber} / ${pdf.numPages}` : "— / —"}</span>}
            <button type="button" className="pdf-tool" aria-label="Page suivante" disabled={!pdf || pageNumber >= pdf.numPages || !!error} onClick={() => goToPage(pageNumber + 1)}><StudioIcon name="chevron" size={18}/></button>
          </div>
          <div className="pdf-tool-group">
            <button type="button" className="pdf-tool" aria-label="Diminuer le zoom" disabled={!rendered || zoom <= 0.5 || !!error} onClick={() => changeZoom(zoom - 0.25)}><StudioIcon name="minus" size={18}/></button>
            <span className="pdf-zoom" aria-live="polite">{Math.round(zoom * 100)} %</span>
            <button type="button" className="pdf-tool" aria-label="Augmenter le zoom" disabled={!rendered || zoom >= 4 || !!error} onClick={() => changeZoom(zoom + 0.25)}><StudioIcon name="plus" size={18}/></button>
            <button type="button" className="pdf-fit" disabled={!rendered || !!error} onClick={() => { setZoom(1); if (stageRef.current) stageRef.current.scrollTop = 0; }}><StudioIcon name="fit" size={18}/><span>Ajuster</span></button>
          </div>
          <span className="pdf-pan-hint"><StudioIcon name="hand" size={17}/> Glissez pour déplacer la page</span>
        </div>
        <div ref={stageRef} className={`pdf-stage${dragging ? " is-dragging" : ""}${rendered && zoom > 1 ? " can-pan" : ""}`} tabIndex={0} aria-label="Aperçu du PDF, zone déplaçable" onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
          {error ? <PdfFallback bytes={preview.bytes}/>
          : pdf ? <PdfPage key={pageNumber} pdf={pdf} pageNumber={pageNumber} stageSize={stageSize} zoom={zoom} onRendered={setRendered} onError={setError} stageRef={stageRef}/>
          : <div className="pdf-stage-message" role="status">Préparation de l’aperçu PDF…</div>}
        </div>
        <footer className="pdf-preview-footer">
          <span>{dragging ? "Déplacement de la page" : "Vérifiez le document avant de l’extraire."}</span>
          <button className="secondary-button pdf-return" type="button" onClick={onClose}>Retour au formulaire</button>
          <button className="primary-button pdf-download" type="button" disabled={!rendered && !error} onClick={() => downloadPreview(preview)}><StudioIcon name="download" size={19}/> {preview.exportFile?.label ?? "Télécharger le PDF"}</button>
        </footer>
      </section>
    </dialog>
  );
}
