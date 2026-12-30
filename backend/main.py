import os
import logging
from datetime import date, timedelta
from pathlib import Path as FilePath

import psycopg
from psycopg.conninfo import conninfo_to_dict, make_conninfo
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Path
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from psycopg.rows import dict_row


logger = logging.getLogger(__name__)

load_dotenv(dotenv_path=FilePath(__file__).with_name(".env"), override=False)

app = FastAPI(title="API Attestations collaborateurs", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "CORS_ORIGINS", "http://localhost:9002"
    ).split(","),
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


class EvolutionFonction(BaseModel):
    fonction: str
    statut: str | None
    date_debut_fonction: date | None
    date_depart: date | None


class Collaborateur(BaseModel):
    matricule: str
    nom_prenoms: str
    sexe: str | None
    fonction_actuelle: str | None
    evolutions: list[EvolutionFonction]


def fusionner_evolutions(
    evolutions: list[EvolutionFonction],
) -> list[EvolutionFonction]:
    fusionnees: list[EvolutionFonction] = []
    for evolution in evolutions:
        precedente = fusionnees[-1] if fusionnees else None
        memes_fonction_et_statut = (
            precedente is not None
            and evolution.statut is not None
            and precedente.statut is not None
            and precedente.fonction.strip().casefold()
            == evolution.fonction.strip().casefold()
            and precedente.statut.strip().casefold()
            == evolution.statut.strip().casefold()
        )
        periodes_continues = (
            precedente is not None
            and precedente.date_depart is not None
            and evolution.date_debut_fonction is not None
            and evolution.date_debut_fonction
            <= precedente.date_depart + timedelta(days=1)
        )

        if memes_fonction_et_statut and periodes_continues:
            date_depart = evolution.date_depart
            if (
                precedente.date_depart is not None
                and evolution.date_depart is not None
            ):
                date_depart = max(precedente.date_depart, evolution.date_depart)
            fusionnees[-1] = EvolutionFonction(
                fonction=precedente.fonction,
                statut=precedente.statut,
                date_debut_fonction=precedente.date_debut_fonction,
                date_depart=date_depart,
            )
        else:
            fusionnees.append(evolution)
    return fusionnees


def ouvrir_connexion() -> psycopg.Connection:
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        database_url = database_url.replace(
            "postgresql+psycopg://", "postgresql://", 1
        )
        db_host = os.getenv("DB_HOST")
        db_port = os.getenv("DB_PORT")
        if db_host or db_port:
            parametres = conninfo_to_dict(database_url)
            if db_host:
                parametres["host"] = db_host
            if db_port:
                parametres["port"] = db_port
            database_url = make_conninfo(**parametres)
        return psycopg.connect(database_url, row_factory=dict_row)

    return psycopg.connect(
        host=os.getenv("DB_HOST", os.getenv("PGHOST", "localhost")),
        port=os.getenv("DB_PORT", os.getenv("PGPORT", "5432")),
        dbname=os.getenv("PGDATABASE", "attestation"),
        user=os.getenv("PGUSER", "postgres"),
        password=os.getenv("PGPASSWORD", ""),
        row_factory=dict_row,
    )


@app.get("/api/collaborateurs/{matricule}", response_model=Collaborateur)
def rechercher_collaborateur(
    matricule: str = Path(min_length=1, max_length=50),
) -> Collaborateur:
    requete = """
        SELECT matricule, nom_prenoms, sexe, statut, fonction, date_depart, date_debut_fonction
        FROM public.collaborateur
        WHERE matricule = %s
        ORDER BY date_debut_fonction ASC NULLS FIRST, id ASC
    """

    try:
        with ouvrir_connexion() as connexion:
            with connexion.cursor() as curseur:
                curseur.execute(requete, (matricule.strip(),))
                lignes = curseur.fetchall()
    except psycopg.Error as erreur:
        logger.error(
            "Échec de la requête PostgreSQL (%s): %s",
            type(erreur).__name__,
            erreur,
        )
        raise HTTPException(
            status_code=503,
            detail="La base de données est indisponible ou inaccessible.",
        ) from erreur

    if not lignes:
        raise HTTPException(
            status_code=404,
            detail=f"Aucun collaborateur trouvé pour le matricule {matricule}.",
        )

    evolutions = [
        EvolutionFonction(
            fonction=ligne["fonction"] or "",
            statut=ligne["statut"],
            date_debut_fonction=ligne["date_debut_fonction"],
            date_depart=ligne["date_depart"],
        )
        for ligne in lignes
    ]
    evolutions = fusionner_evolutions(evolutions)
    evolution_active = next(
        (evolution for evolution in evolutions if evolution.date_depart is None),
        None,
    )

    return Collaborateur(
        matricule=lignes[0]["matricule"],
        nom_prenoms=next(
            (ligne["nom_prenoms"] for ligne in lignes if ligne["nom_prenoms"]),
            "",
        ),
        sexe=next((ligne["sexe"] for ligne in lignes if ligne["sexe"]), None),
        fonction_actuelle=evolution_active.fonction if evolution_active else None,
        evolutions=evolutions,
    )


class CollaborateurStage(BaseModel):
    matricule: str
    nom_prenoms: str
    sexe: str | None
    date_embauche: date | None
    rattachement: str | None
    fonction: str | None


@app.get("/api/collaborateurs/{matricule}/stage", response_model=CollaborateurStage)
def rechercher_collaborateur_stage(
    matricule: str = Path(min_length=1, max_length=50),
) -> CollaborateurStage:
    # Le rattachement et la fonction sont issus de la même ligne du collaborateur.
    requete = """
        SELECT matricule, nom_prenoms, sexe, date_embauche, rattachement, fonction
        FROM public.collaborateur
        WHERE matricule = %s
        ORDER BY date_debut_fonction DESC NULLS LAST, id DESC
        LIMIT 1
    """
    try:
        with ouvrir_connexion() as connexion:
            with connexion.cursor() as curseur:
                curseur.execute(requete, (matricule.strip().upper(),))
                ligne = curseur.fetchone()
    except psycopg.Error as erreur:
        logger.error("Échec de la recherche stage (%s)", type(erreur).__name__)
        raise HTTPException(
            status_code=503,
            detail="Impossible de récupérer les informations du stage dans la base.",
        ) from erreur

    if not ligne:
        raise HTTPException(status_code=404, detail="Aucun collaborateur trouvé.")
    return CollaborateurStage(**{**ligne, "nom_prenoms": ligne["nom_prenoms"] or ""})
