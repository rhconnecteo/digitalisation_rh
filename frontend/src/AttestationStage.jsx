import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { CONNECTEO_LOGO_BASE64 } from "./logo.js";
import { AXIAN_LOGO_BASE64 } from "./axianLogo.js";

const EMPLOYEUR = import.meta.env.VITE_NOM_ENTREPRISE ?? "CONNECTEO";
const GROUPE = import.meta.env.VITE_NOM_GROUPE ?? "AXIAN";
const LIEU = import.meta.env.VITE_LIEU ?? "Antananarivo";
const SIGNATAIRE = import.meta.env.VITE_SIGNATAIRE ?? "Victoire Aimée HERINIRINASON";
const FONCTION_SIGNATAIRE = import.meta.env.VITE_FONCTION_SIGNATAIRE ?? "Head of HR";
const NIF = import.meta.env.VITE_NIF ?? "6002768878";
const STAT = import.meta.env.VITE_STAT ?? "82202 11 2017 010795";

const styles = `
  .stage-page { width:min(100% - 40px, 1050px); margin:30px auto; color:#182923; }
  .stage-panel { background:white; padding:32px; border:1px solid #e4eae5; border-radius:18px; box-shadow:0 16px 50px rgb(29 57 43 / 7%); }
  .stage-page h2 { margin:0 0 10px; font-size:23px; }
  .stage-page p { line-height:1.55; }
  .stage-search { display:flex; gap:10px; align-items:end; }
  .stage-search > div { flex:1; }
  .stage-page label { display:block; font-size:13px; font-weight:700; margin-bottom:7px; }
  .stage-page input { width:100%; border:1px solid #d9e1db; border-radius:8px; padding:12px; color:inherit; background:#fbfcfb; font:inherit; min-width:0; }
  .stage-page button, .stage-download { display:inline-block; background:#286747; color:white; border:none; border-radius:8px; padding:13px 18px; font:inherit; font-weight:700; cursor:pointer; text-decoration:none; }
  .stage-page button:disabled { opacity:.5; cursor:not-allowed; }
  .stage-data { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin:24px 0; }
  .stage-data div { background:#f4f8f5; border:1px solid #e4eae5; padding:13px; border-radius:10px; overflow-wrap:anywhere; }
  .stage-data dt { color:#65736b; font-size:12px; margin-bottom:5px; }
  .stage-data dd { margin:0; font-weight:700; }
  .stage-options { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-bottom:16px; }
  .stage-duration { font-weight:600; color:#286747; }
  .stage-error { background:#fff0f0; color:#912e2e; padding:12px; border-radius:8px; }
  .stage-preview { margin-top:24px; }
  .stage-preview iframe { display:block; width:100%; height:680px; margin:15px 0; border:1px solid #d9e1db; border-radius:8px; background:white; }
  @media(max-width:640px) { .stage-page { width:calc(100% - 24px); } .stage-panel { padding:20px; } .stage-search { flex-direction:column; align-items:stretch; } .stage-data,.stage-options { grid-template-columns:1fr; } }
`;

function dateUTC(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

function formatDate(value) {
  const date = dateUTC(value);
  if (!date) return "—";
  const jour = date.getUTCDate() === 1 ? "01er" : String(date.getUTCDate()).padStart(2, "0");
  const mois = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" }).format(date);
  return jour + " " + mois + " " + date.getUTCFullYear();
}

function calculerDuree(debut, fin) {
  const start = dateUTC(debut);
  const end = dateUTC(fin);
  if (!start || !end || end < start) return "";
  // La date de fin est incluse : du 2 février au 1er mai = 3 mois.
  const limite = new Date(end);
  limite.setUTCDate(limite.getUTCDate() + 1);
  function ajouterMois(nombre) {
    const result = new Date(start);
    const jour = result.getUTCDate();
    result.setUTCDate(1);
    result.setUTCMonth(result.getUTCMonth() + nombre);
    const dernierJour = new Date(result);
    dernierJour.setUTCMonth(dernierJour.getUTCMonth() + 1, 0);
    result.setUTCDate(Math.min(jour, dernierJour.getUTCDate()));
    return result;
  }
  let mois = (limite.getUTCFullYear() - start.getUTCFullYear()) * 12 + limite.getUTCMonth() - start.getUTCMonth();
  if (ajouterMois(mois) > limite) mois--;
  const jours = Math.round((limite - ajouterMois(mois)) / 86400000);
  const morceaux = [];
  if (mois) morceaux.push(String(mois).padStart(2, "0") + " mois");
  if (jours) morceaux.push(String(jours).padStart(2, "0") + (jours === 1 ? " jour" : " jours"));
  return morceaux.join(" et ");
}

function civilite(sexe) {
  const valeur = sexe?.trim().toUpperCase();
  return valeur === "M" ? "Monsieur" : valeur === "F" ? "Madame" : "";
}

// Mise en page mixte : mesure chaque segment normal ou gras et coupe les lignes longues.
function texteMixte(pdf, segments, y, align = "left", taille = 11, maxWidth = 160) {
  const lignes = [[]];
  let largeur = 0;
  function font(gras) {
    pdf.setFont("helvetica", gras ? "bold" : "normal");
    pdf.setFontSize(taille);
  }
  for (const [texte, gras] of segments) {
    font(gras);
    for (let mot of String(texte).match(/\s+|\S+/g) || []) {
      if (!largeur && /^\s+$/.test(mot)) continue;
      let w = pdf.getTextWidth(mot);
      if (largeur && largeur + w > maxWidth && !/^\s+$/.test(mot)) {
        lignes.push([]);
        largeur = 0;
      }
      if (w > maxWidth) {
        // Réduire les mots exceptionnellement longs sans déborder de la page.
        const parties = pdf.splitTextToSize(mot, maxWidth);
        for (const [index, partie] of parties.entries()) {
          if (largeur && index === 0) { lignes.push([]); largeur = 0; }
          lignes.at(-1).push([partie, gras, pdf.getTextWidth(partie)]);
          largeur += pdf.getTextWidth(partie);
          if (index < parties.length - 1) { lignes.push([]); largeur = 0; }
        }
        continue;
      }
      lignes.at(-1).push([mot, gras, w]);
      largeur += w;
    }
  }
  for (const ligne of lignes) {
    while (ligne.length && /^\s+$/.test(ligne.at(-1)[0])) ligne.pop();
    const total = ligne.reduce((s, item) => s + item[2], 0);
    let x = align === "center" ? 105 - total / 2 : 25;
    for (const [texte, gras, w] of ligne) {
      font(gras);
      pdf.text(texte, x, y);
      x += w;
    }
    y += 6;
  }
  return y;
}

function creerPDF(personne, dateFin, reference) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const duree = calculerDuree(personne.date_embauche, dateFin);
  const dateJour = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Indian/Antananarivo",
  }).format(new Date());

  pdf.setFillColor(73, 190, 192);
  pdf.rect(0, 0, 210, 23, "F");
  pdf.addImage(CONNECTEO_LOGO_BASE64, "PNG", 76, 4, 58, 58 * 53 / 243);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(255);
  pdf.text("CHAQUE EXPÉRIENCE EST UNIQUE", 105, 20, { align: "center" });
  pdf.setTextColor(0);
  pdf.setFontSize(9);
  pdf.text([EMPLOYEUR + " MADAGASCAR", "SOCIÉTÉ DU GROUPE " + GROUPE,
    "IMMEUBLE TANA SHORE", "ZONE FUTURA ANDRANOMENA", "101 ANTANANARIVO"], 25, 33);
  pdf.text(LIEU + ", le " + dateJour, 185, 33, { align: "right" });

  pdf.setFont("times", "bold");
  pdf.setFontSize(20);
  const titre = "ATTESTATION DE STAGE";
  pdf.text(titre, 105, 68, { align: "center" });
  const largeurTitre = pdf.getTextWidth(titre);
  pdf.setLineWidth(.4);
  pdf.line(105 - largeurTitre / 2, 69.3, 105 + largeurTitre / 2, 69.3);

  texteMixte(pdf, [["N/Réf : ", true], [reference.trim(), false]], 91, "left", 10);
  let y = texteMixte(pdf, [["Je soussigné, le ", false], ["Département des Ressources Humaines", true],
    [" de la ", false], ["Société " + EMPLOYEUR, true], [" faisant partie du ", false],
    ["Groupe " + GROUPE, true], [", atteste que :", false]], 108);
  y = texteMixte(pdf, [[civilite(personne.sexe) + " ", false], [personne.nom_prenoms, true]], y + 4, "center");
  y = texteMixte(pdf, [["A suivi un stage de ", false], [duree, true], [" au niveau du département ", false],
    [personne.rattachement, true]], y + 5, "center");
  y = texteMixte(pdf, [["au sein de la ", false], ["Société " + EMPLOYEUR, true], [" allant du :", false]], y, "center");
  y = texteMixte(pdf, [[formatDate(personne.date_embauche) + " au " + formatDate(dateFin), true]], y + 5, "center");
  y = texteMixte(pdf, [["En qualité de ", false], [personne.fonction, true]], y + 5, "center");
  y = texteMixte(pdf, [["En foi de quoi, la présente attestation lui est délivrée pour servir et faire valoir ce que de droit.", false]], y + 5);

  const signatureY = Math.max(211, y + 9);
  if (signatureY > 232) throw new Error("Les informations sont trop longues pour une attestation sur une page.");
  pdf.setDrawColor(80);
  pdf.setLineWidth(.25);
  pdf.line(133, signatureY, 185, signatureY);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text(SIGNATAIRE, 159, signatureY + 6, { align: "center", maxWidth: 60 });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(FONCTION_SIGNATAIRE, 159, signatureY + 15, { align: "center" });
  pdf.text("Société " + EMPLOYEUR, 159, signatureY + 20, { align: "center" });

  pdf.setFontSize(8);
  pdf.text("NB : Dossier administratif", 25, 255);
  pdf.addImage(AXIAN_LOGO_BASE64, "PNG", 139, 259, 46, 46 * 65 / 442);
  pdf.setDrawColor(180, 222, 220);
  pdf.line(10, 270, 200, 270);
  pdf.setTextColor(115);
  pdf.setFontSize(7.5);
  pdf.text([EMPLOYEUR + " SARLU", "BÂTIMENT KUBE D 5ÈME ÉTAGE", "ZONE GALAXY ANDRAHARO 101 ANTANANARIVO", "MADAGASCAR"], 25, 275);
  pdf.text(["NIF : " + NIF, "STAT : " + STAT, "www.connecteo.mg"], 116, 275);
  return pdf;
}

export default function AttestationStage() {
  const [matricule, setMatricule] = useState("");
  const [personne, setPersonne] = useState(null);
  const [dateFin, setDateFin] = useState("");
  const [reference, setReference] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview.url); };
  }, [preview]);

  async function rechercher(event) {
    event.preventDefault();
    setPersonne(null);
    setDateFin("");
    setReference("");
    setPreview(null);
    setErreur("");
    const cle = matricule.trim();
    if (!cle) { setErreur("Saisissez un matricule."); return; }
    setChargement(true);
    try {
      const reponse = await fetch("/api/collaborateurs/" + encodeURIComponent(cle) + "/stage", { cache: "no-store" });
      const resultat = await reponse.json();
      if (!reponse.ok) throw new Error(resultat.detail || "Recherche impossible.");
      setPersonne(resultat);
    } catch (cause) {
      setErreur(cause instanceof TypeError ? "Impossible de joindre le backend." : cause.message);
    } finally {
      setChargement(false);
    }
  }

  const duree = calculerDuree(personne?.date_embauche, dateFin);
  const manquants = personne ? [
    [personne.nom_prenoms?.trim(), "nom et prénoms"], [civilite(personne.sexe), "sexe"],
    [dateUTC(personne.date_embauche), "date d’embauche"], [personne.rattachement?.trim(), "rattachement"],
    [personne.fonction?.trim(), "fonction"],
  ].filter(([valeur]) => !valeur).map(([, champ]) => champ) : [];
  const valide = personne && !manquants.length && duree && reference.trim();

  function generer(event) {
    event.preventDefault();
    if (!valide) return;
    setPreview(null);
    setErreur("");
    try {
      const pdf = creerPDF(personne, dateFin, reference);
      setPreview({
        url: URL.createObjectURL(pdf.output("blob")),
        nom: "attestation-stage-" + personne.matricule.replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf",
      });
    } catch (cause) {
      setErreur(cause.message || "Génération du PDF impossible.");
    }
  }

  return (
    <main className="stage-page">
      <style>{styles}</style>
      <section className="stage-panel">
        <h2>Attestation de stage</h2>
        <p>Recherchez le stagiaire par matricule, puis saisissez sa date de fin de stage.</p>
        <form className="stage-search" onSubmit={rechercher}>
          <div><label htmlFor="stage-matricule">Matricule</label>
            <input id="stage-matricule" value={matricule} placeholder="Ex. CN00275" required
              disabled={chargement} autoComplete="off"
              onChange={e => { setMatricule(e.target.value); setPersonne(null); setPreview(null); setErreur(""); }} />
          </div>
          <button type="submit" disabled={chargement}>{chargement ? "Recherche…" : "Rechercher"}</button>
        </form>
        {erreur && <p className="stage-error" role="alert">{erreur}</p>}
        {personne && <>
          <dl className="stage-data">
            <div><dt>Nom et prénoms</dt><dd>{personne.nom_prenoms || "—"}</dd></div>
            <div><dt>Matricule</dt><dd>{personne.matricule}</dd></div>
            <div><dt>Date d’embauche (début du stage)</dt><dd>{formatDate(personne.date_embauche)}</dd></div>
            <div><dt>Département (rattachement)</dt><dd>{personne.rattachement || "—"}</dd></div>
            <div><dt>Fonction</dt><dd>{personne.fonction || "—"}</dd></div>
            <div><dt>Signataire</dt><dd>{SIGNATAIRE}</dd></div>
          </dl>
          {!!manquants.length && <p className="stage-error" role="alert">Données manquantes dans la base : {manquants.join(", ")}. Corrigez-les avant de générer le document.</p>}
          <form onSubmit={generer}>
            <div className="stage-options">
              <div><label htmlFor="stage-fin">Date de fin de stage</label>
                <input id="stage-fin" type="date" min={personne.date_embauche || undefined}
                  value={dateFin} required onChange={e => { setDateFin(e.target.value); setPreview(null); setErreur(""); }} /></div>
              <div><label htmlFor="stage-reference">N° de référence</label>
                <input id="stage-reference" value={reference} maxLength={70} required placeholder="N°SO-753/2026/RH"
                  onChange={e => { setReference(e.target.value); setPreview(null); setErreur(""); }} /></div>
            </div>
            {dateFin && !duree && <p className="stage-error">La date de fin doit être égale ou postérieure à la date d’embauche.</p>}
            {duree && <p className="stage-duration">Durée du stage : {duree} · {formatDate(personne.date_embauche)} au {formatDate(dateFin)}</p>}
            <button type="submit" disabled={!valide}>Générer l’aperçu PDF</button>
          </form>
        </>}
        {preview && <section className="stage-preview">
          <h2>Aperçu de l’attestation</h2>
          <iframe title="Aperçu de l’attestation de stage" src={preview.url} />
          <a className="stage-download" href={preview.url} download={preview.nom}>Télécharger le PDF</a>
        </section>}
      </section>
    </main>
  );
}
