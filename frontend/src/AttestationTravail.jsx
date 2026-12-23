import { useState } from "react";
import { jsPDF } from "jspdf";
import { CONNECTEO_LOGO_BASE64 } from "./logo.js";

const EMPLOYEUR = import.meta.env.VITE_NOM_ENTREPRISE ?? "CONNECTEO";
const GROUPE = import.meta.env.VITE_NOM_GROUPE ?? "AXIAN";
const RCS = import.meta.env.VITE_RCS ?? "2017B00760";
const NIF = import.meta.env.VITE_NIF ?? "6002768878";
const STAT = import.meta.env.VITE_STAT ?? "82202 11 2017 010795";
const LIEU = import.meta.env.VITE_LIEU ?? "Antananarivo";
const SIGNATAIRE = import.meta.env.VITE_SIGNATAIRE ?? "Victoire Aimée HERINIRINASON";
const FONCTION_SIGNATAIRE = import.meta.env.VITE_FONCTION_SIGNATAIRE ?? "Head of HR";

// --- Formats uniformes du PDF ----------------------------------------------
// Nom du collaborateur : Helvetica gras, taille 10
const GRAS = { police: "helvetica", style: "bold", taille: 10 };
// Fonctions : même police et même style que le nom, taille un peu plus petite (9)
const FONCTION = { ...GRAS, taille: 9 };
// Texte normal : même police, même style, même taille partout
// (ligne "fait partie du personnel", périodes, contrats, formule de clôture)
const NORMAL = { police: "helvetica", style: "normal", taille: 10.5 };

function appliquerFormat(pdf, format) {
  pdf.setFont(format.police, format.style);
  pdf.setFontSize(format.taille);
}

const styles = `
  :root {
    font-family: "Segoe UI", Arial, sans-serif;
    color: #182923;
    background: #f4f6f3;
    font-synthesis: none;
    text-rendering: optimizeLegibility;
  }
  * { box-sizing: border-box; }
  body { margin: 0; min-width: 320px; min-height: 100vh; }
  button, input, select { font: inherit; }
  .page { width: min(100% - 40px, 920px); margin: 64px auto 30px; }
  .panel {
    padding: 44px;
    background: #fff;
    border: 1px solid #e4eae5;
    border-radius: 18px;
    box-shadow: 0 16px 50px rgb(29 57 43 / 7%);
  }
  .eyebrow {
    margin: 0 0 12px;
    color: #39785a;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: .13em;
  }
  h1, h2 { font-family: "Segoe UI", Arial, sans-serif; }
  h1 { margin: 0; font-size: clamp(27px, 4vw, 37px); letter-spacing: -.04em; }
  .subtitle { max-width: 610px; margin: 12px 0 32px; color: #65736b; line-height: 1.65; }
  .search label, .options label { display: block; margin-bottom: 9px; font-size: 13px; font-weight: 700; }
  .search-row { display: flex; gap: 10px; }
  .search input {
    flex: 1;
    min-width: 0;
    height: 48px;
    padding: 0 14px;
    color: #182923;
    background: #fbfcfb;
    border: 1px solid #d9e1db;
    border-radius: 8px;
    outline: none;
  }
  .search input:focus, .options input:focus, .options select:focus {
    border-color: #39785a;
    box-shadow: 0 0 0 3px rgb(57 120 90 / 12%);
  }
  .search button, .pdf-button {
    min-height: 48px;
    padding: 0 19px;
    color: #fff;
    background: #286747;
    border: 0;
    border-radius: 8px;
    font-weight: 700;
    cursor: pointer;
  }
  .search button:hover, .pdf-button:hover { background: #1e5238; }
  button:disabled { cursor: wait; opacity: .7; }
  .message { margin: 18px 0 0; padding: 12px 14px; border-radius: 8px; font-size: 14px; }
  .error { color: #912e2e; background: #fff0f0; }
  .result { margin-top: 32px; padding-top: 26px; border-top: 1px solid #e8ede9; }
  .person { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .person h2 { margin: 0 0 5px; font-size: 20px; }
  .person p, .current-role { margin: 0; color: #65736b; font-size: 14px; }
  .count {
    flex: none;
    padding: 7px 10px;
    color: #286747;
    background: #edf5ef;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 700;
  }
  .current-role { margin-top: 20px; }
  .table-wrap { margin: 20px 0; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; text-align: left; }
  th, td { padding: 12px 10px; border-bottom: 1px solid #e8ede9; font-size: 13px; }
  th { color: #637169; background: #f7f9f7; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; }
  .options { display: grid; grid-template-columns: minmax(220px, 1fr); gap: 14px; margin: 20px 0; }
  .options input, .options select {
    width: 100%;
    height: 42px;
    padding: 0 12px;
    background: #fbfcfb;
    border: 1px solid #d9e1db;
    border-radius: 8px;
    outline: none;
  }
  footer { padding: 18px 8px; color: #7c8981; font-size: 12px; text-align: center; }
  @media (max-width: 600px) {
    .page { width: min(100% - 24px, 920px); margin-top: 20px; }
    .panel { padding: 27px 20px; }
    .search-row { flex-direction: column; }
    .search button { width: 100%; }
    .options { grid-template-columns: 1fr; }
  }
`;

function formaterDate(date) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function civiliteDepuisSexe(sexe) {
  const valeur = sexe?.trim().toUpperCase();
  if (valeur === "M") return "Monsieur";
  if (valeur === "F") return "Madame";
  return "";
}

// Texte centré et souligné
function texteSouligne(pdf, texte, x, y, options = {}) {
  pdf.text(texte, x, y, options);
  const largeur = pdf.getTextWidth(texte);
  const debut = options.align === "center" ? x - largeur / 2 : x;
  pdf.setLineWidth(options.epaisseur ?? 0.5);
  pdf.line(debut, y + (options.decalage ?? 1.4), debut + largeur, y + (options.decalage ?? 1.4));
}

// Ligne composée de segments [texte, gras?], centrée
// Le gras et le normal utilisent les formats uniformes GRAS / NORMAL
function ligneMixte(pdf, segments, centreX, y) {
  let total = 0;
  segments.forEach(([texte, gras]) => {
    appliquerFormat(pdf, gras ? { ...GRAS, taille: NORMAL.taille } : NORMAL);
    total += pdf.getTextWidth(texte);
  });
  let x = centreX - total / 2;
  segments.forEach(([texte, gras]) => {
    appliquerFormat(pdf, gras ? { ...GRAS, taille: NORMAL.taille } : NORMAL);
    pdf.text(texte, x, y);
    x += pdf.getTextWidth(texte);
  });
}

async function creerAttestation(collaborateur, options) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const marge = 20;
  const centre = 105;
  const droite = 190;

  const dateDuJour = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const annee = new Date().getFullYear();

  // Le logo fourni fait 243 × 53 px.
  const largeurLogo = 55;
  pdf.addImage(
    CONNECTEO_LOGO_BASE64,
    "PNG",
    marge,
    15,
    largeurLogo,
    (largeurLogo * 53) / 243,
  );

  // --- En-tête : identité de la société à droite ---
  // Le bloc est décalé vers la droite : son bord droit est aligné sur la fin
  // de la ligne de signature (Victoire Aimée HERINIRINASON), à x = droite.
  const lignesSociete = [
    `Société ${EMPLOYEUR}`,
    `RCS ${RCS} ; NIF : ${NIF}`,
    `STATISTIQUE : N°${STAT}`,
  ];
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  const largeurBloc = Math.max(...lignesSociete.map((ligne) => pdf.getTextWidth(ligne)));
  const xBloc = droite - largeurBloc;
  lignesSociete.forEach((ligne, i) => pdf.text(ligne, xBloc, 26 + i * 5));

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(`${LIEU}, le ${dateDuJour}`, xBloc, 49);

  // --- Référence ---
  const reference = options.reference?.trim() || `N°SO-____/${annee}/RH`;
  pdf.setFontSize(12);
  pdf.setFont("times", "bolditalic");
  texteSouligne(pdf, "N/Réf :", marge, 66);
  pdf.setFont("times", "normal");
  pdf.setFontSize(12);
  pdf.text(reference, marge + pdf.getTextWidth("N/Réf : ") + 1, 66);

  // --- Titre : Times New Roman gras, souligné, comme dans le modèle ---
  pdf.setFont("times", "bold");
  pdf.setFontSize(20);
  texteSouligne(pdf, "ATTESTATION D’EMPLOI", centre, 82, {
    align: "center",
    epaisseur: 0.6,
    decalage: 1.6,
  });

  // --- Introduction : même format que le texte normal ---
  appliquerFormat(pdf, NORMAL);
  const intro = pdf.splitTextToSize(
    `Je soussigné, le Département des Ressources Humaines de la Société ${EMPLOYEUR} faisant partie du Groupe ${GROUPE}, atteste que :`,
    160,
  );
  pdf.text(intro, centre, 98, { align: "center" });

  // --- Nom du collaborateur (format GRAS) ---
  appliquerFormat(pdf, GRAS);
  pdf.text(
    `${civiliteDepuisSexe(collaborateur.sexe)} ${collaborateur.nom_prenoms}`,
    centre,
    98 + intro.length * 5 + 10,
    { align: "center" },
  );

  // --- Contrat + matricule ---
  let y = 98 + intro.length * 5 + 20;
  ligneMixte(
    pdf,
    [
      ["fait partie du personnel de la Société ", false],
      [EMPLOYEUR, true],
      [" sous IM ", false],
      [collaborateur.matricule, true],
      [" en tant que :", false],
    ],
    centre,
    y,
  );

  // --- Fonctions empilées sur une seule page ---
  // Positions maximales (bas de page) : formule de clôture, signature, NB.
  const yClotureMax = 232;
  const ySignatureMax = 250;
  const piedMax = 284;

  // Positions réelles : elles remontent quand il y a peu de fonctions.
  let yCloture = yClotureMax;
  let ySignature = ySignatureMax;
  let pied = piedMax;

  const debutZoneFonctions = y + 10;
  const hauteurDispo = yClotureMax - 12 - debutZoneFonctions;
  const evolutions = collaborateur.evolutions;
  const n = evolutions.length;
  // Contenu toujours compact : les fonctions démarrent juste sous "fait partie…"
  // et la clôture, la signature et le NB remontent quel que soit le nombre de fonctions.
  const peuDeFonctions = true;

  if (n > 0 && hauteurDispo > 0) {
    // Chaque bloc contient la fonction, sa période et son statut de contrat.
    const hauteurBloc = Math.min(16, hauteurDispo / n);
    // Tailles fixes : on garde un écart minimum pour éviter tout chevauchement.
    const ecart = Math.min(5, Math.max(4.2, (hauteurBloc - 0.5) / 2.4));
    const hauteurContenu = hauteurBloc * n;
    const yFonctions = peuDeFonctions
      ? debutZoneFonctions
      : debutZoneFonctions + (hauteurDispo - hauteurContenu) / 2;

    evolutions.forEach((evolution, index) => {
      const yFonction = yFonctions + index * hauteurBloc;

      // Fonction : même police et même style que le nom, taille 9
      appliquerFormat(pdf, FONCTION);
      pdf.text(evolution.fonction, centre, yFonction, {
        align: "center",
        maxWidth: 170,
      });

      // Période : même format que la formule de clôture
      appliquerFormat(pdf, NORMAL);
      pdf.text(texteperiodeSafe(evolution), centre, yFonction + ecart, {
        align: "center",
        maxWidth: 170,
      });

      // Contrat : même format que la période
      if (evolution.statut) {
        appliquerFormat(pdf, NORMAL);
        pdf.text(`Sous contrat : ${evolution.statut}`, centre, yFonction + ecart * 2, {
          align: "center",
          maxWidth: 170,
        });
      }

      if (index < n - 1) {
        pdf.setDrawColor(220, 226, 221);
        pdf.setLineWidth(0.15);
        const espaceSousPeriode = 1.5;
        const yTrait =
          yFonction + ecart * (evolution.statut ? 2 : 1) + espaceSousPeriode;
        pdf.line(centre - 18, yTrait, centre + 18, yTrait);
      }
    });

    // 1 ou 2 fonctions : la clôture, la signature et le NB sont remontés
    // pour que la page reste compacte.
    if (peuDeFonctions) {
      const derniereEvolution = evolutions[n - 1];
      const yDernierePeriode =
        yFonctions + (n - 1) * hauteurBloc + ecart * (derniereEvolution.statut ? 2 : 1);
      yCloture = yDernierePeriode + 18;
      ySignature = yCloture + 22;
      pied = ySignature + 32;
    }
  }

  // --- Formule de clôture (format NORMAL) ---
  appliquerFormat(pdf, NORMAL);
  pdf.text(
    "En foi de quoi, la présente attestation lui est délivrée pour servir et valoir ce que de droit",
    centre,
    yCloture,
    { align: "center" },
  );

  // --- Signature ---
  y = ySignature;
  const centreSignature = (135 + droite) / 2;
  pdf.setDrawColor(60);
  pdf.setLineWidth(0.3);
  pdf.line(135, y, droite, y);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10.5);
  pdf.text(SIGNATAIRE, centreSignature, y + 7, { align: "center" });
  appliquerFormat(pdf, NORMAL);
  pdf.text(FONCTION_SIGNATAIRE, centreSignature, y + 13, { align: "center" });
  pdf.text(
    `Société ${EMPLOYEUR.charAt(0)}${EMPLOYEUR.slice(1).toLowerCase()}`,
    centreSignature,
    y + 19,
    { align: "center" },
  );

  // --- NB en bas à gauche ---
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  texteSouligne(pdf, "NB", marge, pied);
  pdf.text(": Dossier administratif", marge + pdf.getTextWidth("NB") + 1, pied);

  const nomFichier = collaborateur.matricule.replace(/[^a-zA-Z0-9_-]/g, "_");
  pdf.save(`attestation-${nomFichier}.pdf`);
}

// "Du X jusqu'au Y" ou "Depuis le X jusqu'à ce jour" (date_depart null)
function texteperiodeSafe(evolution) {
  const debut = formaterDate(evolution.date_debut_fonction);
  return evolution.date_depart
    ? `Du ${debut} jusqu'au ${formaterDate(evolution.date_depart)}`
    : `Depuis le ${debut} jusqu'à ce jour`;
}

export default function AttestationTravail() {
  const [matricule, setMatricule] = useState("");
  const [collaborateur, setCollaborateur] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);
  const [reference, setReference] = useState("");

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
      const reponse = await fetch(
        `/api/collaborateurs/${encodeURIComponent(cle)}`,
      );
      const resultat = await reponse.json();
      if (!reponse.ok) {
        throw new Error(resultat.detail || "La recherche a échoué.");
      }
      setCollaborateur(resultat);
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

  return (
    <>
      <style>{styles}</style>
      <main className="page">
        <section className="panel">
          <p className="eyebrow">RESSOURCES HUMAINES</p>
          <h1>Attestations collaborateurs</h1>
          <p className="subtitle">
            Recherchez un collaborateur par matricule et générez son attestation
            d’emploi avec l’historique de ses fonctions.
          </p>

          <form className="search" onSubmit={rechercher}>
            <label htmlFor="matricule">Matricule</label>
            <div className="search-row">
              <input
                id="matricule"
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

          {erreur && (
            <p className="message error" role="alert">
              {erreur}
            </p>
          )}

          {collaborateur && (
            <section className="result" aria-live="polite">
              <div className="person">
                <div>
                  <h2>{collaborateur.nom_prenoms}</h2>
                  <p>
                    Matricule <strong>{collaborateur.matricule}</strong>
                  </p>
                </div>
                <span className="count">
                  {collaborateur.evolutions.length} fonction
                  {collaborateur.evolutions.length === 1 ? "" : "s"}
                </span>
              </div>

              {collaborateur.fonction_actuelle && (
                <p className="current-role">
                  Fonction actuelle :{" "}
                  <strong>{collaborateur.fonction_actuelle}</strong>
                </p>
              )}

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Fonction</th>
                      <th>Statut du contrat</th>
                      <th>Début</th>
                      <th>Départ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collaborateur.evolutions.map((evolution, index) => (
                      <tr key={`${evolution.date_debut_fonction}-${index}`}>
                        <td>{evolution.fonction}</td>
                        <td>{evolution.statut || "Non renseigné"}</td>
                        <td>{formaterDate(evolution.date_debut_fonction)}</td>
                        <td>
                          {evolution.date_depart
                            ? formaterDate(evolution.date_depart)
                            : "Jusqu’à ce jour"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="options">
                <div>
                  <label htmlFor="reference">N° de référence</label>
                  <input
                    id="reference"
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    placeholder="N°SO-1678/2026/RH"
                  />
                </div>
              </div>
              {!civiliteDepuisSexe(collaborateur.sexe) && (
                <p className="message error" role="alert">
                  Le sexe du collaborateur n’est pas renseigné avec M ou F dans la base.
                  L’attestation ne peut pas être générée.
                </p>
              )}

              <button
                className="pdf-button"
                type="button"
                disabled={!civiliteDepuisSexe(collaborateur.sexe)}
                onClick={() =>
                  creerAttestation(collaborateur, { reference })
                }
              >
                Télécharger l’attestation PDF
              </button>
            </section>
          )}
        </section>
        <footer>
          Document généré à partir des données enregistrées dans la base.
        </footer>
      </main>
    </>
  );
}