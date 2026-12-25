import { useState } from "react";
import { jsPDF } from "jspdf";
import StudioIcon from "./StudioIcon.jsx";
import { CONNECTEO_LOGO_BASE64 } from "./logo.js";
import { AXIAN_LOGO_BASE64 } from "./axianLogo.js";

const EMPLOYEUR = import.meta.env.VITE_NOM_ENTREPRISE ?? "CONNECTEO";
const GROUPE = import.meta.env.VITE_NOM_GROUPE ?? "AXIAN";
const LIEU = import.meta.env.VITE_LIEU ?? "Antananarivo";
const SIGNATAIRE = import.meta.env.VITE_SIGNATAIRE ?? "Victoire Aimée HERINIRINASON";
const FONCTION_SIGNATAIRE = import.meta.env.VITE_FONCTION_SIGNATAIRE ?? "Head of HR";
const NIF = import.meta.env.VITE_NIF ?? "6002768878";
const STAT = import.meta.env.VITE_STAT ?? "82202 11 2017 010795";
const TELEPHONE = import.meta.env.VITE_TELEPHONE ?? "+261 34 10 110 10";
const EMAIL = import.meta.env.VITE_EMAIL ?? "mycontact@connecteo.mg";
const SITE = import.meta.env.VITE_SITE ?? "www.connecteo.mg";

const ADRESSE_COURRIER = [
  "CONNECTEO MADAGASCAR",
  `SOCIÉTÉ DU GROUPE ${GROUPE}`,
  "IMMEUBLE TANA SHORE",
  "ZONE FUTURA ANDRANOMENA",
  "101 ANTANANARIVO",
];

const ADRESSE_PIED = [
  "CONNECTEO SARLU",
  "BATIMENT KUBE D 5EME ETAGE",
  "ZONE GALAXY ANDRAHARO 101 ANTANANARIVO",
  "MADAGASCAR",
];

function dateLocale() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function formaterDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const valeur = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(valeur.getTime()) || valeur.toISOString().slice(0, 10) !== date) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(valeur);
}

function civiliteDepuisSexe(sexe) {
  const valeur = String(sexe ?? "").trim().toUpperCase();
  return valeur === "M" ? "Monsieur" : valeur === "F" ? "Madame" : "";
}

function directionAvecArticle(direction) {
  if (/^(de la |du |des |de l['’])/i.test(direction)) return direction;
  if (/^le /i.test(direction)) return `du ${direction.slice(3)}`;
  if (/^les /i.test(direction)) return `des ${direction.slice(4)}`;
  if (/^(la |l['’])/i.test(direction)) return `de ${direction}`;
  if (/^(service|département|pôle)\b/i.test(direction)) return `du ${direction}`;
  return `de la ${direction}`;
}

function creerConfirmation(donnees) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const gauche = 20;
  const droite = 190;
  const centre = 105;

  pdf.setProperties({ title: "Confirmation au poste", subject: "Courrier RH", creator: "Digi RH" });

  // Bandeau et logos authentiques issus des ressources existantes de Digi RH.
  pdf.setFillColor(57, 155, 169);
  pdf.rect(3, 4, 204, 21, "F");
  const largeurLogo = 58;
  pdf.addImage(CONNECTEO_LOGO_BASE64, "PNG", centre - largeurLogo / 2, 5, largeurLogo, largeurLogo * 53 / 243);
  pdf.setTextColor(255);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text("CHAQUE EXPÉRIENCE EST UNIQUE", centre, 21.2, { align: "center" });

  pdf.setTextColor(35);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  ADRESSE_COURRIER.forEach((ligne, i) => pdf.text(ligne, gauche, 37 + i * 5));

  // Bloc destinataire : données remplies dans le formulaire, sans texte figé.
  const destinataire = 109;
  let y = 37;
  function ligneDestinataire(texte, gras = false) {
    pdf.setFont("helvetica", gras ? "bold" : "normal");
    const lignes = pdf.splitTextToSize(texte, droite - destinataire);
    for (const ligne of lignes) {
      pdf.text(ligne, destinataire, y);
      y += 5;
    }
  }
  ligneDestinataire(`${LIEU}, le ${formaterDate(donnees.dateCourrier)}`);
  ligneDestinataire(`${donnees.civilite} ${donnees.nom}`, true);
  ligneDestinataire(`IM: ${donnees.matricule}`);
  ligneDestinataire(donnees.poste);
  ligneDestinataire(donnees.direction);

  // Titre, référence et corps du courrier, selon la trame fournie.
  const yTitre = Math.max(88, y + 15);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  const titre = "CONFIRMATION AU POSTE";
  pdf.text(titre, centre, yTitre, { align: "center" });
  const largeurTitre = pdf.getTextWidth(titre);
  pdf.setDrawColor(35);
  pdf.setLineWidth(0.25);
  pdf.line(centre - largeurTitre / 2, yTitre + 1.15, centre + largeurTitre / 2, yTitre + 1.15);

  pdf.setFontSize(10);
  pdf.setFont("helvetica", "bold");
  const libelleRef = "N/Réf :";
  pdf.text(libelleRef, gauche, yTitre + 15);
  const largeurRef = pdf.getTextWidth(libelleRef);
  pdf.line(gauche, yTitre + 16, gauche + largeurRef, yTitre + 16);
  pdf.setFont("helvetica", "normal");
  const reference = pdf.splitTextToSize(donnees.reference, droite - gauche - largeurRef - 2);
  pdf.text(reference, gauche + largeurRef + 2, yTitre + 15, { lineHeightFactor: 1.4 });

  let yCorps = yTitre + 32 + (reference.length - 1) * 5;
  pdf.setFontSize(10.5);
  pdf.text(`${donnees.civilite},`, gauche + 12, yCorps);
  yCorps += 10;

  const direction = directionAvecArticle(donnees.direction);
  const texte = `Suite aux évaluations de votre supérieur hiérarchique, nous vous informons par la présente de votre confirmation au poste de ${donnees.poste} au sein ${direction} à partir du ${formaterDate(donnees.dateEffet)}.`;
  const lignes = pdf.splitTextToSize(texte, droite - gauche);
  for (const [index, ligne] of lignes.entries()) {
    pdf.text(ligne, gauche, yCorps + index * 5);
  }
  yCorps += lignes.length * 5 + 5;
  const conclusion = pdf.splitTextToSize("Nous vous souhaitons beaucoup de succès dans l’exécution de vos fonctions.", droite - gauche);
  pdf.text(conclusion, gauche, yCorps, { lineHeightFactor: 1.35 });
  yCorps += conclusion.length * 5;

  // La signature et le cachet réels ne sont jamais reproduits.
  const ySignature = Math.max(198, yCorps + 25);
  if (ySignature > 238) throw new Error("Le texte est trop long pour tenir sur une page. Raccourcissez les intitulés du poste ou de la direction.");
  const xSignature = 159;
  pdf.setDrawColor(55);
  pdf.line(128, ySignature, 193, ySignature);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text(SIGNATAIRE, xSignature, ySignature + 5, { align: "center", maxWidth: 65 });
  pdf.setFont("helvetica", "normal");
  pdf.text(FONCTION_SIGNATAIRE, xSignature, ySignature + 10, { align: "center", maxWidth: 65 });
  pdf.text(`Société ${EMPLOYEUR}`, xSignature, ySignature + 15, { align: "center", maxWidth: 65 });

  // Pied de page et coordonnées, identiques aux ressources du certificat.
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text("NB : Dossier administratif", gauche, 256);
  pdf.addImage(AXIAN_LOGO_BASE64, "PNG", 124, 255.5, 48, 7.06);
  pdf.setDrawColor(57, 155, 169);
  pdf.setLineWidth(0.3);
  pdf.line(4, 264, 206, 264);
  pdf.setTextColor(105);
  ADRESSE_PIED.forEach((ligne, i) => pdf.text(ligne, gauche, 270 + i * 4));
  [`NIF : ${NIF}`, `STAT : ${STAT}`, TELEPHONE, EMAIL, SITE].forEach((ligne, i) => {
    pdf.text(ligne, 125, 270 + i * 4);
  });

  const fichier = donnees.matricule.replace(/[^a-zA-Z0-9_-]/g, "_");
  return { bytes: pdf.output("arraybuffer"), filename: `confirmation-au-poste-${fichier}.pdf`, title: "Confirmation au poste" };
}

function Champ({ id, label, icon, children }) {
  return (
    <div className="confirmation-field">
      <label htmlFor={id}><StudioIcon name={icon} size={16}/> {label}</label>
      {children}
    </div>
  );
}

export default function ConfirmationPoste({ onPreview }) {
  const [donnees, setDonnees] = useState(() => ({
    matricule: "", civilite: "", nom: "", poste: "", direction: "",
    dateCourrier: dateLocale(), dateEffet: "", reference: "",
  }));
  const [matriculeCharge, setMatriculeCharge] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [generation, setGeneration] = useState(false);

  function modifier(champ, valeur) {
    setErreur("");
    setMessage("");
    if (champ === "matricule" && matriculeCharge && valeur.trim().toUpperCase() !== matriculeCharge) {
      // Évite de produire un document associant le matricule d'une personne au nom d'une autre.
      setMatriculeCharge("");
      setDonnees((actuelles) => ({ ...actuelles, matricule: valeur, civilite: "", nom: "", poste: "", direction: "", dateEffet: "", reference: "" }));
    } else {
      setDonnees((actuelles) => ({ ...actuelles, [champ]: valeur }));
    }
  }

  async function rechercher() {
    if (chargement) return;
    const matricule = donnees.matricule.trim().toUpperCase();
    if (!matricule) {
      setErreur("Saisissez un matricule pour rechercher le collaborateur.");
      return;
    }
    setChargement(true);
    setErreur("");
    setMessage("");
    try {
      const reponse = await fetch(`/api/collaborateurs/${encodeURIComponent(matricule)}`);
      const resultat = await reponse.json();
      if (!reponse.ok) throw new Error(resultat.detail || "La recherche a échoué.");
      if (!resultat?.matricule || !resultat?.nom_prenoms) throw new Error("Les informations du collaborateur sont incomplètes.");
      const cle = String(resultat.matricule).trim().toUpperCase();
      setDonnees((actuelles) => ({
        ...actuelles,
        matricule: cle,
        civilite: civiliteDepuisSexe(resultat.sexe),
        nom: resultat.nom_prenoms,
        poste: resultat.fonction_actuelle || "",
        direction: resultat.direction || "",
      }));
      setMatriculeCharge(cle);
      setMessage("Collaborateur retrouvé. Vérifiez les informations et complétez les champs manquants.");
    } catch (cause) {
      setErreur(`${cause instanceof TypeError ? "Impossible de joindre l’API." : cause.message} Vous pouvez renseigner le formulaire manuellement.`);
    } finally {
      setChargement(false);
    }
  }

  function generer(event) {
    event.preventDefault();
    if (chargement || generation) return;
    setErreur("");
    setMessage("");
    const valeurs = Object.fromEntries(Object.entries(donnees).map(([champ, valeur]) => [champ, String(valeur).trim()]));
    if (Object.values(valeurs).some((valeur) => !valeur)) {
      setErreur("Renseignez tous les champs du courrier.");
      return;
    }
    if (!formaterDate(valeurs.dateCourrier) || !formaterDate(valeurs.dateEffet)) {
      setErreur("Les deux dates doivent être valides.");
      return;
    }
    setGeneration(true);
    try {
      onPreview(creerConfirmation(valeurs));
    } catch (cause) {
      setErreur(cause.message || "Impossible de générer la confirmation au poste.");
    } finally {
      setGeneration(false);
    }
  }

  return (
    <div className="page">
      <section className="panel">
        <div className="form-heading">
          <span className="form-heading__icon"><StudioIcon name="check" size={28}/></span>
          <h1>Confirmation au poste</h1>
        </div>
        <form className="confirmation-form" onSubmit={generer}>
          <div className="search">
            <label htmlFor="confirmation-matricule"><StudioIcon name="user" size={16}/> Matricule</label>
            <div className="search-row">
              <input id="confirmation-matricule" value={donnees.matricule} autoComplete="off" maxLength={50} required disabled={chargement} placeholder="Ex. CN00275" onChange={(event) => modifier("matricule", event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); rechercher(); } }}/>
              <button type="button" onClick={rechercher} disabled={chargement}><StudioIcon name="search" size={18}/> {chargement ? "Recherche…" : "Rechercher"}</button>
            </div>
          </div>
          {erreur && <p className="message error" role="alert">{erreur}</p>}
          {message && <p className="confirmation-success" role="status"><StudioIcon name="check" size={16}/> {message}</p>}
          <fieldset className="confirmation-grid" disabled={chargement}>
            <Champ id="confirmation-civilite" label="Civilité" icon="user">
              <select id="confirmation-civilite" required value={donnees.civilite} onChange={(e) => modifier("civilite", e.target.value)}>
                <option value="">Sélectionner</option>
                <option value="Madame">Madame</option>
                <option value="Monsieur">Monsieur</option>
              </select>
            </Champ>
            <Champ id="confirmation-nom" label="Nom et prénoms" icon="user">
              <input id="confirmation-nom" required maxLength={120} value={donnees.nom} onChange={(e) => modifier("nom", e.target.value)} placeholder="Nom et prénoms"/>
            </Champ>
            <Champ id="confirmation-poste" label="Poste confirmé" icon="briefcase">
              <input id="confirmation-poste" required maxLength={120} value={donnees.poste} onChange={(e) => modifier("poste", e.target.value)} placeholder="Ex. CSA"/>
            </Champ>
            <Champ id="confirmation-direction" label="Direction" icon="layers">
              <input id="confirmation-direction" required maxLength={120} value={donnees.direction} onChange={(e) => modifier("direction", e.target.value)} placeholder="Ex. Direction des opérations"/>
            </Champ>
            <Champ id="confirmation-date-courrier" label="Date du courrier" icon="calendar">
              <input id="confirmation-date-courrier" type="date" required value={donnees.dateCourrier} onChange={(e) => modifier("dateCourrier", e.target.value)}/>
            </Champ>
            <Champ id="confirmation-date-effet" label="Date d’effet de la confirmation" icon="calendar">
              <input id="confirmation-date-effet" type="date" required value={donnees.dateEffet} onChange={(e) => modifier("dateEffet", e.target.value)}/>
            </Champ>
            <Champ id="confirmation-reference" label="N° de référence" icon="hash">
              <input id="confirmation-reference" required maxLength={60} value={donnees.reference} onChange={(e) => modifier("reference", e.target.value)} placeholder={`N° SO-…/${new Date().getFullYear()}/RH`}/>
            </Champ>
          </fieldset>
          <button className="pdf-button" type="submit" disabled={chargement || generation}><StudioIcon name="eye" size={19}/> {generation ? "Génération…" : "Aperçu de la confirmation PDF"}</button>
        </form>
      </section>
    </div>
  );
}
