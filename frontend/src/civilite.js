// Suggested title from the database; the form may override it for this PDF.
export function civiliteDepuisSexe(sexe) {
  const valeur = String(sexe ?? "").trim().toUpperCase();
  return valeur === "M" ? "Monsieur" : valeur === "F" ? "Madame" : "";
}
