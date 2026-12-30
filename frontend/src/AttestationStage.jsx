import { useState } from "react";
import StudioIcon from "./StudioIcon.jsx";
import { civiliteDepuisSexe } from "./civilite.js";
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

function creerPDF(personne, dateFin, reference, civilite) {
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
  y = texteMixte(pdf, [[civilite + " ", false], [personne.nom_prenoms, true]], y + 4, "center");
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

export default function AttestationStage({ onPreview }) {
  const [matricule, setMatricule] = useState("");
  const [personne, setPersonne] = useState(null);
  const [dateFin, setDateFin] = useState("");
  const [reference, setReference] = useState("");
  const [civilite, setCivilite] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  async function rechercher(event) {
    event.preventDefault();
    setPersonne(null);
    setDateFin("");
    setReference("");
    setCivilite("");
    setErreur("");
    const cle = matricule.trim();
    if (!cle) { setErreur("Saisissez un matricule."); return; }
    setChargement(true);
    try {
      const reponse = await fetch("/api/collaborateurs/" + encodeURIComponent(cle) + "/stage", { cache: "no-store" });
      const resultat = await reponse.json();
      if (!reponse.ok) throw new Error(resultat.detail || "Recherche impossible.");
      setPersonne(resultat);
      setCivilite(civiliteDepuisSexe(resultat.sexe));
    } catch (cause) {
      setErreur(cause instanceof TypeError ? "Impossible de joindre le backend." : cause.message);
    } finally {
      setChargement(false);
    }
  }

  const duree = calculerDuree(personne?.date_embauche, dateFin);
  const manquants = personne ? [
    [personne.nom_prenoms?.trim(), "nom et prénoms"],
    [dateUTC(personne.date_embauche), "date d’embauche"],
    [personne.rattachement?.trim(), "rattachement"],
    [personne.fonction?.trim(), "fonction"],
  ].filter(([valeur]) => !valeur).map(([, champ]) => champ) : [];
  const valide = personne && !manquants.length && duree && reference.trim() && civilite;

  function generer(event) {
    event.preventDefault();
    if (!valide) return;
    setErreur("");
    try {
      const pdf = creerPDF(personne, dateFin, reference, civilite);
      onPreview({
        bytes: pdf.output("arraybuffer"),
        filename: "attestation-stage-" + personne.matricule.replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf",
        title: "Attestation de stage",
      });
    } catch (cause) {
      setErreur(cause.message || "Génération du PDF impossible.");
    }
  }

  return (
    <div className="page">
      <section className="panel">
        <div className="form-heading">
          <span className="form-heading__icon"><StudioIcon name="graduation" size={28}/></span>
          <div><h1>Attestation de stage</h1></div>
        </div>
        <form className="search" onSubmit={rechercher}>
          <label htmlFor="stage-matricule"><StudioIcon name="user" size={16}/> Matricule</label>
          <div className="search-row">
            <input id="stage-matricule" value={matricule} placeholder="Ex. CN00275" required
              disabled={chargement} autoComplete="off"
              onChange={e => { setMatricule(e.target.value); setPersonne(null); setErreur(""); }} />
            <button type="submit" disabled={chargement}><StudioIcon name="search" size={18}/> {chargement ? "Recherche…" : "Rechercher"}</button>
          </div>
        </form>
        {erreur && <p className="message error" role="alert">{erreur}</p>}
        {personne && <section className="result" aria-live="polite">
          <div className="person">
            <span className="person-avatar"><StudioIcon name="user" size={25}/></span>
            <div><h2>{personne.nom_prenoms || "—"}</h2><p>Matricule <strong>{personne.matricule}</strong></p></div>
            {duree && <span className="count">{duree}</span>}
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date d’embauche</th><th>Rattachement</th><th>Fonction</th></tr></thead>
              <tbody><tr><td>{formatDate(personne.date_embauche)}</td><td>{personne.rattachement || "—"}</td><td>{personne.fonction || "—"}</td></tr></tbody>
            </table>
          </div>
          {!!manquants.length && <p className="message error" role="alert">Données manquantes dans la base : {manquants.join(", ")}.</p>}
          <form onSubmit={generer}>
            <div className="options">
              <div><label htmlFor="stage-civilite"><StudioIcon name="user" size={16}/> Civilité</label>
                <select id="stage-civilite" value={civilite} onChange={e => setCivilite(e.target.value)} required>
                  <option value="">Choisir la civilité</option><option value="Madame">Madame</option><option value="Monsieur">Monsieur</option>
                </select></div>
              <div><label htmlFor="stage-fin"><StudioIcon name="calendar" size={16}/> Date de fin de stage</label>
                <input id="stage-fin" type="date" min={personne.date_embauche || undefined} value={dateFin} required
                  onChange={e => { setDateFin(e.target.value); setErreur(""); }} /></div>
              <div><label htmlFor="stage-reference"><StudioIcon name="hash" size={16}/> N° de référence</label>
                <input id="stage-reference" value={reference} maxLength={70} required placeholder="N°SO-753/2026/RH"
                  onChange={e => { setReference(e.target.value); setErreur(""); }} /></div>
              <div><label><StudioIcon name="user" size={16}/> Signataire</label><p className="current-role"><strong>{SIGNATAIRE}</strong></p></div>
            </div>
            {dateFin && !duree && <p className="message error">La date de fin doit être égale ou postérieure à la date d’embauche.</p>}
            {duree && <p className="current-role">Durée du stage : <strong>{duree}</strong> · {formatDate(personne.date_embauche)} au {formatDate(dateFin)}</p>}
            <button className="pdf-button" type="submit" disabled={!valide}><StudioIcon name="eye" size={19}/> Aperçu de l’attestation PDF</button>
          </form>
        </section>}
      </section>
    </div>
  );
}
