import { useState } from "react";
import { jsPDF } from "jspdf";
import { CONNECTEO_LOGO_BASE64 } from "./logo.js";
import { AXIAN_LOGO_BASE64 } from "./axianLogo.js";

const EMPLOYEUR = import.meta.env.VITE_NOM_ENTREPRISE ?? "CONNECTEO";
const GROUPE = import.meta.env.VITE_NOM_GROUPE ?? "AXIAN";
const NIF = import.meta.env.VITE_NIF ?? "6002768878";
const STAT = import.meta.env.VITE_STAT ?? "82202 11 2017 010795";
const LIEU = import.meta.env.VITE_LIEU ?? "Antananarivo";
const SIGNATAIRE = import.meta.env.VITE_SIGNATAIRE ?? "Victoire Aimée HERINIRINASON";
const FONCTION_SIGNATAIRE = import.meta.env.VITE_FONCTION_SIGNATAIRE ?? "Head of HR";
const TELEPHONE = import.meta.env.VITE_TELEPHONE ?? "+261 34 10 110 10";
const EMAIL = import.meta.env.VITE_EMAIL ?? "mycontact@connecteo.mg";
const SITE = import.meta.env.VITE_SITE ?? "www.connecteo.mg";
const ADRESSE = [
  "CONNECTEO SARLU",
  "BATIMENT KUBE D 5EME ETAGE",
  "ZONE GALAXY ANDRAHARO 101 ANTANANARIVO",
  "MADAGASCAR",
];
const COULEUR_BANDEAU = [10, 186, 181];
const ESPACE_INSECABLE = "\u00A0";

const styles = `
  .certificat-page {
    width: min(100% - 40px, 960px);
    margin: 44px auto 30px;
    padding: 44px;
    color: #182923;
    background: #fff;
    border: 1px solid #e4eae5;
    border-radius: 18px;
    box-shadow: 0 16px 50px rgb(29 57 43 / 7%);
    font-family: "Segoe UI", Arial, sans-serif;
  }
  .certificat-page *, .certificat-page *::before, .certificat-page *::after { box-sizing: border-box; }
  .certificat-page .eyebrow { margin: 0 0 12px; color: #39785a; font-size: 12px; font-weight: 700; letter-spacing: .13em; }
  .certificat-page h1 { margin: 0; font-size: clamp(27px, 4vw, 37px); letter-spacing: -.04em; }
  .certificat-page .subtitle { max-width: 610px; margin: 12px 0 32px; color: #65736b; line-height: 1.65; }
  .certificat-search label, .certificat-options label { display: block; margin-bottom: 9px; font-size: 13px; font-weight: 700; }
  .certificat-search-row { display: flex; gap: 10px; }
  .certificat-page input, .certificat-page select {
    min-width: 0;
    height: 44px;
    padding: 0 12px;
    color: #182923;
    background: #fbfcfb;
    border: 1px solid #d9e1db;
    border-radius: 8px;
    outline: none;
    font: inherit;
  }
  .certificat-search-row input { flex: 1; height: 48px; }
  .certificat-page input:focus, .certificat-page select:focus { border-color: #39785a; box-shadow: 0 0 0 3px rgb(57 120 90 / 12%); }
  .certificat-search button, .certificat-pdf-button {
    min-height: 48px;
    padding: 0 19px;
    color: #fff;
    background: #286747;
    border: 0;
    border-radius: 8px;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .certificat-search button:hover, .certificat-pdf-button:hover { background: #1e5238; }
  .certificat-page button:disabled { cursor: not-allowed; opacity: .6; }
  .certificat-error { margin: 18px 0 0; padding: 12px 14px; color: #912e2e; background: #fff0f0; border-radius: 8px; font-size: 14px; }
  .certificat-result { margin-top: 32px; padding-top: 26px; border-top: 1px solid #e8ede9; }
  .certificat-person { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .certificat-person h2 { margin: 0 0 5px; font-size: 20px; }
  .certificat-person p { margin: 0; color: #65736b; font-size: 14px; }
  .certificat-history { margin-top: 24px; }
  .certificat-history h3 { margin: 0 0 10px; font-size: 15px; }
  .certificat-table-wrap { overflow-x: auto; }
  .certificat-history-table { width: 100%; border-collapse: collapse; text-align: left; }
  .certificat-history-table th, .certificat-history-table td { padding: 8px 8px; border-bottom: 1px solid #e8ede9; font-size: 13px; vertical-align: middle; }
  .certificat-history-table th { color: #637169; background: #f7f9f7; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; }
  .certificat-history-table input { width: 100%; min-width: 90px; height: 36px; }
  .certificat-link-button {
    margin-top: 10px;
    padding: 0;
    color: #286747;
    background: none;
    border: 0;
    font: inherit;
    font-size: 13px;
    font-weight: 700;
    text-decoration: underline;
    cursor: pointer;
  }
  .certificat-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 22px 0; }
  .certificat-options > div { min-width: 0; }
  .certificat-options input, .certificat-options select { width: 100%; }
  .certificat-note { margin: -8px 0 20px; color: #718078; font-size: 12px; line-height: 1.5; }
  .certificat-pdf-button { width: 100%; }
  .certificat-footer { padding: 18px 8px; color: #7c8981; font-size: 12px; text-align: center; }
  @media (max-width: 700px) {
    .certificat-page { width: min(100% - 24px, 960px); margin-top: 20px; padding: 27px 20px; }
    .certificat-search-row { flex-direction: column; }
    .certificat-search button { width: 100%; }
    .certificat-options { grid-template-columns: 1fr; }
  }
`;

function formaterDate(date) {
  if (!date) return "";
  const valeur = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(valeur.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(valeur);
}

function civiliteDepuisSexe(sexe) {
  const valeur = sexe?.trim().toUpperCase();
  if (valeur === "M") return "Monsieur";
  if (valeur === "F") return "Madame";
  return "";
}

// "Du X au Y". Si date_depart est vide, la période va jusqu'au dernier jour
// saisi dans la plateforme (ou "jusqu'à ce jour" si aucune date n'est saisie).
function textePeriode(evolution, dernierJour = "") {
  const debut = formaterDate(evolution.date_debut_fonction) || "date non renseignée";
  const fin = formaterDate(evolution.date_depart) || dernierJour;
  return fin ? `Du ${debut} au ${fin}` : `Depuis le ${debut} jusqu'à ce jour`;
}

// "Sous la classification : 8C Groupe professionnel : 3"
function texteDetailPoste(poste) {
  const classification = poste?.classification?.trim();
  const groupe = poste?.groupe?.trim();
  return [
    classification && `Sous la classification : ${classification}`,
    groupe && `Groupe professionnel : ${groupe}`,
  ]
    .filter(Boolean)
    .join(" ");
}

// --- Aides de mise en page ------------------------------------------------------
// Les espaces insécables (\u00A0) ne sont PAS des séparateurs : une date écrite
// avec des espaces insécables reste donc toujours sur une seule ligne.
const sansInsecable = (texte) => texte.replace(/\u00A0/g, " ");

// Découpe des segments [texte, gras?] en mots (la ponctuation reste collée au mot).
function construireMots(segments) {
  const mots = [];
  let courant = null;
  segments.forEach(([texte, gras]) => {
    texte.split(/([ \t\n]+)/).forEach((morceau) => {
      if (morceau === "") return;
      if (/^[ \t\n]+$/.test(morceau)) {
        if (courant) {
          mots.push(courant);
          courant = null;
        }
      } else {
        if (!courant) courant = [];
        courant.push([morceau, gras]);
      }
    });
  });
  if (courant) mots.push(courant);
  return mots;
}

// Paragraphe justifié (aligné à gauche et à droite), dernière ligne alignée à gauche.
// Retourne le nombre de lignes.
function paragrapheJustifie(pdf, segments, xGauche, yDepart, largeurMax, interligne) {
  pdf.setFont("helvetica", "normal");
  const largeurEspace = pdf.getTextWidth(" ");
  const largeurMot = (mot) =>
    mot.reduce((somme, [texte, gras]) => {
      pdf.setFont("helvetica", gras ? "bold" : "normal");
      return somme + pdf.getTextWidth(sansInsecable(texte));
    }, 0);

  const lignes = [];
  let ligne = [];
  let largeurMots = 0;
  construireMots(segments).forEach((mot) => {
    const l = largeurMot(mot);
    if (ligne.length && largeurMots + l + largeurEspace * ligne.length > largeurMax) {
      lignes.push({ mots: ligne, largeurMots });
      ligne = [mot];
      largeurMots = l;
    } else {
      ligne.push(mot);
      largeurMots += l;
    }
  });
  if (ligne.length) lignes.push({ mots: ligne, largeurMots });

  lignes.forEach((contenu, index) => {
    const derniere = index === lignes.length - 1;
    const espace =
      !derniere && contenu.mots.length > 1
        ? (largeurMax - contenu.largeurMots) / (contenu.mots.length - 1)
        : largeurEspace;
    let x = xGauche;
    const y = yDepart + index * interligne;
    contenu.mots.forEach((mot) => {
      mot.forEach(([texte, gras]) => {
        const propre = sansInsecable(texte);
        pdf.setFont("helvetica", gras ? "bold" : "normal");
        pdf.text(propre, x, y);
        x += pdf.getTextWidth(propre);
      });
      x += espace;
    });
  });
  return lignes.length;
}

// Une seule ligne centrée, dont la taille diminue si elle dépasse la largeur autorisée.
function ligneCentreeAjustee(pdf, segments, centreX, y, taille, largeurMax) {
  let t = taille;
  const mesurer = () =>
    segments.reduce((somme, [texte, gras]) => {
      pdf.setFont("helvetica", gras ? "bold" : "normal");
      pdf.setFontSize(t);
      return somme + pdf.getTextWidth(texte);
    }, 0);
  while (t > 5 && mesurer() > largeurMax) t -= 0.3;
  let x = centreX - mesurer() / 2;
  segments.forEach(([texte, gras]) => {
    pdf.setFont("helvetica", gras ? "bold" : "normal");
    pdf.setFontSize(t);
    pdf.text(texte, x, y);
    x += pdf.getTextWidth(texte);
  });
}

function creerCertificat(collaborateur, options) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const marge = 20;
  const gauche = 18;
  const centre = 105;
  const annee = new Date().getFullYear();

  const evolutions = collaborateur.evolutions ?? [];
  const n = evolutions.length;
  const debutEmploi = formaterDate(evolutions[0]?.date_debut_fonction);
  const dateDernierJour = formaterDate(options.dernierJour);
  // Fin d'emploi = "Date du dernier jour" saisie dans la plateforme
  const finEmploi = dateDernierJour || formaterDate(evolutions[n - 1]?.date_depart);
  const details = evolutions.map((_, index) => texteDetailPoste(options.postes?.[index]));
  const civilite = civiliteDepuisSexe(collaborateur.sexe);
  const pronom = civilite === "Monsieur" ? "il" : "elle";
  const reference = options.reference.trim() || `N°SO-____/${annee}/RH`;

  // --- Bandeau turquoise + logo CONNECTEO ---
  pdf.setFillColor(...COULEUR_BANDEAU);
  pdf.rect(4, 6, 202, 23, "F");
  const largeurLogo = 58;
  const hauteurLogo = (largeurLogo * 53) / 243;
  pdf.addImage(
    CONNECTEO_LOGO_BASE64,
    "PNG",
    centre - largeurLogo / 2,
    6 + (23 - hauteurLogo) / 2,
    largeurLogo,
    hauteurLogo,
  );

  // --- Titre ---
  pdf.setTextColor(30);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(22);
  pdf.text("CERTIFICAT DE TRAVAIL", centre, 50, { align: "center" });

  // --- Référence ---
  pdf.setFontSize(11.5);
  pdf.setFont("helvetica", "bolditalic");
  const libelleRef = "REF N°";
  pdf.text(libelleRef, marge, 63);
  const largeurRef = pdf.getTextWidth(libelleRef);
  pdf.setLineWidth(0.3);
  pdf.line(marge, 64.2, marge + largeurRef, 64.2);
  pdf.setFont("helvetica", "normal");
  pdf.text(`: ${reference}`, marge + largeurRef + 1.5, 63);

  // --- Introduction + paragraphe d'emploi (alignés à gauche, justifiés) ---
  const LARGEUR_TEXTE = 168; // de x = 18 mm à x = 186 mm
  const enInsecable = (texte) => texte.replace(/ /g, ESPACE_INSECABLE);

  pdf.setFontSize(11.5);
  const yIntroduction = 77;
  const lignesIntro = paragrapheJustifie(
    pdf,
    [
      ["Nous soussignés, ", false],
      [`Direction des Ressources Humaines Groupe ${GROUPE},`, true],
      [" certifions que :", false],
    ],
    gauche,
    yIntroduction,
    LARGEUR_TEXTE,
    6,
  );

  // Les dates sont écrites avec des espaces insécables : elles ne sont jamais
  // coupées en fin de ligne, et "du" / "au" restent collés à la date.
  const segments = [
    [`${civilite} `, false],
    [collaborateur.nom_prenoms, true],
    [" a fait partie du personnel ", false],
    [EMPLOYEUR, true],
    [" sous matricule ", false],
    [collaborateur.matricule, true],
    [` du${ESPACE_INSECABLE}`, false],
    [enInsecable(debutEmploi || "date non renseignée"), true],
  ];
  if (finEmploi) {
    segments.push([` au${ESPACE_INSECABLE}`, false], [enInsecable(finEmploi), true]);
  } else {
    segments.push([" jusqu'à ce jour", false]);
  }
  segments.push([`, ${pronom} a occupé ${n > 1 ? "les postes de" : "le poste de"} :`, false]);

  const yParagraphe = yIntroduction + (lignesIntro - 1) * 6 + 9;
  const lignesParagraphe = paragrapheJustifie(
    pdf,
    segments,
    gauche,
    yParagraphe,
    LARGEUR_TEXTE,
    6,
  );

  // --- Calcul de la mise en page pour tenir sur UNE page ---
  const basContenu = 252; // limite avant le pied de page
  const yFonctions = yParagraphe + (lignesParagraphe - 1) * 6 + 12;

  const lignesFoi = pdf.splitTextToSize(
    "En foi de quoi, le présent Certificat lui est délivré pour servir et faire valoir ce que de droit.",
    174,
  );
  const apres = (ecartSignature) =>
    21 + (lignesFoi.length - 1) * 5.8 + 11 + ecartSignature + 19;

  // Nombre d'intervalles requis par fonction, période, statut et détails du poste.
  const aStatut = (evolution) => Boolean(evolution.statut?.trim());
  const intervallesNormal = evolutions.map(
    (evolution, index) => 1 + Number(aStatut(evolution)) + Number(Boolean(details[index])),
  );
  const intervallesCompact = evolutions.map(
    (evolution, index) => Number(aStatut(evolution)) + Number(Boolean(details[index])),
  );
  const somme = (liste) => liste.reduce((total, valeur) => total + valeur, 0);

  // Choisit la présentation la plus aérée qui tient dans la hauteur disponible.
  //  1 : modèle aéré   2 : même modèle resserré
  //  3 : fonction et période sur une ligne   4 : tout sur une ligne
  function choisirPresentation(hauteur) {
    if (somme(intervallesNormal) * 5.6 + (n - 1) * 11.2 <= hauteur) return { mode: 1, q: 5.6 };
    const q2 = hauteur / (somme(intervallesNormal) + 1.7 * (n - 1));
    if (q2 >= 4.5) return { mode: 2, q: q2 };
    const q3 = hauteur / (somme(intervallesCompact) + 1.5 * (n - 1));
    if (q3 >= 3.6) return { mode: 3, q: Math.min(5.6, q3) };
    return { mode: 4, q: 0 };
  }

  let ecartSignature = 30;
  let derniereLigneMax = basContenu - apres(ecartSignature);
  let presentation = choisirPresentation(derniereLigneMax - yFonctions);
  if (presentation.mode > 1) {
    ecartSignature = 18;
    derniereLigneMax = basContenu - apres(ecartSignature);
    presentation = choisirPresentation(derniereLigneMax - yFonctions);
  }
  const hauteurDispo = derniereLigneMax - yFonctions;

  // --- Fonctions ---
  let yDerniere = yFonctions;
  if (n > 0) {
    const { mode, q } = presentation;
    if (mode === 1 || mode === 2) {
      const tailleNom = mode === 1 ? 11.5 : Math.min(11.5, q * 2.4);
      const taillePeriode = mode === 1 ? 11 : Math.min(11, q * 2.3);
      let y = yFonctions;
      evolutions.forEach((evolution, index) => {
        if (index > 0) {
          if (mode === 1) {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(11);
            pdf.text("Et", centre, y + q, { align: "center" });
            y += 2 * q;
          } else {
            y += 1.7 * q;
          }
        }
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(tailleNom);
        pdf.text(evolution.fonction, centre, y, { align: "center", maxWidth: 176 });
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(taillePeriode);
        pdf.text(textePeriode(evolution, finEmploi), centre, y + q, { align: "center" });
        let ligneSupplementaire = 2;
        if (aStatut(evolution)) {
          pdf.setFontSize(taillePeriode);
          pdf.text(`Sous contrat : ${evolution.statut}`, centre, y + ligneSupplementaire * q, {
            align: "center",
          });
          ligneSupplementaire += 1;
        }
        if (details[index]) {
          pdf.text(details[index], centre, y + ligneSupplementaire * q, {
            align: "center",
            maxWidth: 176,
          });
        }
        y += intervallesNormal[index] * q;
      });
      yDerniere = y;
    } else if (mode === 3) {
      const taille = Math.min(10.5, Math.max(6, q * 2.5));
      let y = yFonctions;
      evolutions.forEach((evolution, index) => {
        if (index > 0) y += 1.5 * q;
        ligneCentreeAjustee(
          pdf,
          [
            [evolution.fonction, true],
            [` : ${textePeriode(evolution, finEmploi)}`, false],
          ],
          centre,
          y,
          taille,
          176,
        );
        let ligneSupplementaire = 1;
        if (aStatut(evolution)) {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(taille * 0.95);
          pdf.text(`Sous contrat : ${evolution.statut}`, centre, y + ligneSupplementaire * q, {
            align: "center",
          });
          ligneSupplementaire += 1;
        }
        if (details[index]) {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(taille * 0.95);
          pdf.text(details[index], centre, y + ligneSupplementaire * q, {
            align: "center",
            maxWidth: 176,
          });
        }
        y += intervallesCompact[index] * q;
      });
      yDerniere = y;
    } else {
      // Très nombreuses fonctions : une seule ligne par fonction.
      const intervalle = n > 1 ? Math.min(6, hauteurDispo / (n - 1)) : 6;
      const taille = Math.min(10.5, Math.max(5, intervalle * 2.3));
      evolutions.forEach((evolution, index) => {
        const y = yFonctions + index * intervalle;
        const segmentsLigne = [
          [evolution.fonction, true],
          [` : ${textePeriode(evolution, finEmploi)}`, false],
        ];
        if (aStatut(evolution)) segmentsLigne.push([` - Sous contrat : ${evolution.statut}`, false]);
        if (details[index]) segmentsLigne.push([` - ${details[index]}`, false]);
        ligneCentreeAjustee(pdf, segmentsLigne, centre, y, taille, 178);
        yDerniere = y;
      });
    }
  }

  // --- Fin du certificat ---
  pdf.setTextColor(30);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11.5);
  let y = yDerniere + 11;
  pdf.text(`${pronom === "il" ? "Il" : "Elle"} nous quitte libre de tout engagement`, gauche, y);
  y += 10;
  pdf.text(lignesFoi, gauche, y, { lineHeightFactor: 1.2 });
  y += (lignesFoi.length - 1) * 5.8 + 11;

  pdf.setFont("helvetica", "italic");
  pdf.text(`${LIEU} le ${dateDernierJour}`, 182, y, { align: "right" });

  // --- Signature ---
  const ySignature = y + ecartSignature;
  const centreSignature = 149;
  pdf.setDrawColor(60);
  pdf.setLineWidth(0.3);
  pdf.line(115, ySignature, 183, ySignature);
  pdf.setFont("helvetica", "bolditalic");
  pdf.setFontSize(10.5);
  pdf.text(SIGNATAIRE, centreSignature, ySignature + 7, { align: "center" });
  pdf.setFont("helvetica", "italic");
  pdf.text(FONCTION_SIGNATAIRE, centreSignature, ySignature + 13, { align: "center" });
  pdf.text(
    `Société ${EMPLOYEUR.charAt(0)}${EMPLOYEUR.slice(1).toLowerCase()}`,
    centreSignature,
    ySignature + 19,
    { align: "center" },
  );

  // --- Pied de page ---
  pdf.setTextColor(95, 105, 115);
  pdf.addImage(AXIAN_LOGO_BASE64, "PNG", 124, 254, 48, 7.06);

  pdf.setDrawColor(120);
  pdf.setLineWidth(0.25);
  pdf.line(2, 262, 208, 262);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  ADRESSE.forEach((ligne, index) => pdf.text(ligne, 16, 268 + index * 4.4));
  [
    `NIF : ${NIF}`,
    `STAT : ${STAT}`,
    TELEPHONE,
    EMAIL,
    SITE,
  ].forEach((ligne, index) => pdf.text(ligne, 125, 269 + index * 4.3));
  pdf.setTextColor(0);

  const nomFichier = collaborateur.matricule.replace(/[^a-zA-Z0-9_-]/g, "_");
  pdf.save(`certificat-travail-${nomFichier}.pdf`);
}

export default function CertificatTravail() {
  const [matricule, setMatricule] = useState("");
  const [collaborateur, setCollaborateur] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);
  const [reference, setReference] = useState("");
  const [dernierJour, setDernierJour] = useState("");
  // Une ligne { classification, groupe } par fonction, dans l'ordre de l'historique
  const [postes, setPostes] = useState([]);

  function modifierPoste(index, champ, valeur) {
    setPostes((actuels) =>
      actuels.map((poste, position) =>
        position === index ? { ...poste, [champ]: valeur } : poste,
      ),
    );
  }

  function appliquerPremiereLigne() {
    setPostes((actuels) => actuels.map(() => ({ ...actuels[0] })));
  }

  async function rechercher(event) {
    event.preventDefault();
    const cle = matricule.trim();
    if (!cle) {
      setCollaborateur(null);
      setErreur("Saisissez un matricule pour lancer la recherche.");
      return;
    }

    setChargement(true);
    setErreur("");
    setCollaborateur(null);
    try {
      const reponse = await fetch(`/api/collaborateurs/${encodeURIComponent(cle)}`);
      const resultat = await reponse.json();
      if (!reponse.ok) {
        throw new Error(resultat.detail || "La recherche a échoué.");
      }

      const evolutions = resultat.evolutions ?? [];
      setCollaborateur(resultat);
      setPostes(
        evolutions.map((evolution) => ({
          classification: evolution.classification ?? "",
          groupe: evolution.groupe_professionnel ?? evolution.groupe ?? "",
        })),
      );
      // Pré-remplit le dernier jour avec la date de départ de la dernière fonction, si elle existe
      const dateFin = evolutions[evolutions.length - 1]?.date_depart;
      setDernierJour(dateFin ? String(dateFin).slice(0, 10) : "");
      if (!evolutions.length) {
        setErreur("Aucun mouvement de fonction n’est enregistré pour ce collaborateur.");
      }
    } catch (cause) {
      setErreur(
        cause instanceof TypeError
          ? "Impossible de joindre l’API. Vérifiez que le backend est démarré."
          : cause.message,
      );
    } finally {
      setChargement(false);
    }
  }

  const evolutions = collaborateur?.evolutions ?? [];
  const postesComplets =
    evolutions.length > 0 &&
    evolutions.every(
      (_, index) =>
        postes[index]?.classification?.trim() && postes[index]?.groupe?.trim(),
    );
  const peutGenerer = postesComplets && Boolean(dernierJour);

  return (
    <>
      <style>{styles}</style>
      <main className="certificat-page">
        <p className="eyebrow">RESSOURCES HUMAINES</p>
        <h1>Certificat de travail</h1>
        <p className="subtitle">
          Recherchez un collaborateur et générez son certificat de travail au format PDF.
        </p>

        <form className="certificat-search" onSubmit={rechercher}>
          <label htmlFor="certificat-matricule">Matricule</label>
          <div className="certificat-search-row">
            <input
              id="certificat-matricule"
              autoComplete="off"
              value={matricule}
              onChange={(event) => setMatricule(event.target.value)}
              placeholder="Ex. CN00275"
            />
            <button type="submit" disabled={chargement}>
              {chargement ? "Recherche…" : "Rechercher"}
            </button>
          </div>
        </form>

        {erreur && <p className="certificat-error" role="alert">{erreur}</p>}

        {collaborateur && (
          <section className="certificat-result" aria-live="polite">
            <div className="certificat-person">
              <div>
                <h2>{collaborateur.nom_prenoms}</h2>
                <p>Matricule <strong>{collaborateur.matricule}</strong></p>
              </div>
            </div>

            <section className="certificat-history" aria-label="Historique des fonctions">
              <h3>Historique complet des fonctions</h3>
              {evolutions.length ? (
                <>
                  <div className="certificat-table-wrap">
                    <table className="certificat-history-table">
                      <thead>
                        <tr>
                          <th>Fonction</th>
                          <th>Statut</th>
                          <th>Date de début</th>
                          <th>Date de fin</th>
                          <th>Classification</th>
                          <th>Groupe professionnel</th>
                        </tr>
                      </thead>
                      <tbody>
                        {evolutions.map((evolution, index) => (
                          <tr key={`${evolution.date_debut_fonction}-${index}`}>
                            <td>{evolution.fonction}</td>
                            <td>{evolution.statut || "Non renseigné"}</td>
                            <td>{formaterDate(evolution.date_debut_fonction) || "Non renseignée"}</td>
                            <td>{formaterDate(evolution.date_depart) || "Jusqu’à ce jour"}</td>
                            <td>
                              <input
                                aria-label={`Classification de ${evolution.fonction}`}
                                value={postes[index]?.classification ?? ""}
                                onChange={(event) =>
                                  modifierPoste(index, "classification", event.target.value)
                                }
                                placeholder="Ex. 8C"
                              />
                            </td>
                            <td>
                              <input
                                aria-label={`Groupe professionnel de ${evolution.fonction}`}
                                value={postes[index]?.groupe ?? ""}
                                onChange={(event) =>
                                  modifierPoste(index, "groupe", event.target.value)
                                }
                                placeholder="Ex. 3"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {evolutions.length > 1 && (
                    <button
                      className="certificat-link-button"
                      type="button"
                      onClick={appliquerPremiereLigne}
                    >
                      Appliquer la classification et le groupe de la 1re fonction à toutes
                    </button>
                  )}
                </>
              ) : (
                <p className="certificat-note">Aucun mouvement de fonction n’est enregistré.</p>
              )}
            </section>

            <div className="certificat-options">
              <div>
                <label htmlFor="certificat-reference">N° de référence</label>
                <input
                  id="certificat-reference"
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="N°SO-1678/2026/RH"
                />
              </div>
              <div>
                <label htmlFor="certificat-dernier-jour">Date du dernier jour</label>
                <input
                  id="certificat-dernier-jour"
                  type="date"
                  value={dernierJour}
                  onChange={(event) => setDernierJour(event.target.value)}
                />
              </div>
            </div>

            {!civiliteDepuisSexe(collaborateur.sexe) && (
              <p className="certificat-error" role="alert">
                Le sexe du collaborateur n’est pas renseigné avec M ou F dans la base.
                Le certificat ne peut pas être généré.
              </p>
            )}
            <p className="certificat-note">
              Le statut de contrat est lu depuis la base pour chaque fonction. Les périodes
              successives de même fonction et de même statut sont regroupées dans le certificat.
              Renseignez aussi la classification et le groupe professionnel ainsi que la date du
              dernier jour.
            </p>
            <button
              className="certificat-pdf-button"
              type="button"
              disabled={!peutGenerer || !civiliteDepuisSexe(collaborateur.sexe)}
              onClick={() =>
                creerCertificat(collaborateur, {
                  reference,
                  dernierJour,
                  postes,
                })
              }
            >
              Télécharger le certificat PDF
            </button>
          </section>
        )}
      </main>
      <footer className="certificat-footer">
        Document généré à partir des données enregistrées dans la base.
      </footer>
    </>
  );
}