#!/usr/bin/env python3
"""Export small SGPE layers from data/DATA_National.gpkg to static GeoJSON.

Large layers (LCZ, espaces boisés, RPG, OCS GE, routes, ZNIEFF, Natura 2000)
are served from Géoplateforme / Géorisques WMS instead of this file.
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import shapely

ROOT = Path(__file__).resolve().parents[2]
GPKG = ROOT / "data" / "DATA_National.gpkg"
OUT = ROOT / "impact-climat" / "public" / "data" / "sgpe"


def looks_like_lambert(gdf: gpd.GeoDataFrame) -> bool:
    minx, miny, maxx, maxy = gdf.total_bounds
    return maxx > 1000 and miny > 1_000_000


def prepare(gdf: gpd.GeoDataFrame, simplify_m: float | None = None, simplify_deg: float | None = None) -> gpd.GeoDataFrame:
    gdf = gdf[gdf.geometry.notna() & ~gdf.geometry.is_empty].copy()
    epsg = gdf.crs.to_epsg() if gdf.crs is not None else None
    if epsg not in (2154, 4326) or (epsg is None and looks_like_lambert(gdf)):
        if looks_like_lambert(gdf):
            gdf = gdf.set_crs(2154, allow_override=True)
    if simplify_m and (gdf.crs is None or gdf.crs.to_epsg() != 4326):
        gdf["geometry"] = gdf.geometry.simplify(simplify_m, preserve_topology=True)
    gdf = gdf.to_crs(4326)
    gdf["geometry"] = shapely.force_2d(gdf.geometry)
    if simplify_deg:
        gdf["geometry"] = gdf.geometry.simplify(simplify_deg, preserve_topology=True)
    gdf["geometry"] = gdf.geometry.make_valid()
    try:
        gdf["geometry"] = gpd.GeoSeries(
            shapely.set_precision(np.asarray(gdf.geometry.values), 0.0001),
            index=gdf.index,
            crs=gdf.crs,
        )
    except Exception as exc:
        print(f"set_precision skipped: {exc}")
    gdf = gdf[gdf.geometry.notna() & ~gdf.geometry.is_empty]
    return gdf


def write(gdf: gpd.GeoDataFrame, name: str) -> None:
    path = OUT / name
    gdf.to_file(path, driver="GeoJSON")
    # MapLibre drops or mishandles a crs member. Keep RFC7946-ish output.
    payload = json.loads(path.read_text())
    payload.pop("crs", None)
    payload.pop("name", None)
    path.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False))
    mb = path.stat().st_size / 1e6
    print(f"{name}: {len(gdf)} features, {mb:.1f} MB")


def read_layer(layer: str, columns: list[str] | None = None) -> gpd.GeoDataFrame:
    kwargs = {"layer": layer}
    if columns:
        kwargs["columns"] = columns
    return gpd.read_file(GPKG, **kwargs)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(f"file:{GPKG}?mode=ro", uri=True)

    print("drias…")
    drias = read_layer(
        "nombre_de_jours__plus_de_30c__2050_nortx30d_yr",
        [
            "dept",
            "drias_france_2050_mediane_NORTX30D_yr",
            "drias_france_2050_mediane_ATX30D_yr",
            "drias_france_2050_mediane_NORTR_yr",
            "drias_france_2050_mediane_ATR_yr",
            "drias_france_2050_mediane_NORSWI04_yr",
            "drias_france_2050_mediane_ASWI04_yr",
            "drias_france_2050_mediane_NORIFM40_yr",
            "drias_france_2050_mediane_AIFM40_yr",
            "drias_france_2050_mediane_ARRx1d_yr",
        ],
    )
    drias = drias.rename(
        columns={
            "drias_france_2050_mediane_NORTX30D_yr": "tx30",
            "drias_france_2050_mediane_ATX30D_yr": "atx30",
            "drias_france_2050_mediane_NORTR_yr": "tr",
            "drias_france_2050_mediane_ATR_yr": "atr",
            "drias_france_2050_mediane_NORSWI04_yr": "swi",
            "drias_france_2050_mediane_ASWI04_yr": "aswi",
            "drias_france_2050_mediane_NORIFM40_yr": "ifm",
            "drias_france_2050_mediane_AIFM40_yr": "aifm",
            "drias_france_2050_mediane_ARRx1d_yr": "rrx",
        }
    )
    for col in ("tx30", "atx30", "tr", "atr", "swi", "aswi", "ifm", "aifm"):
        drias[col] = pd.to_numeric(drias[col], errors="coerce").round(1)
    drias["rrx"] = (pd.to_numeric(drias["rrx"], errors="coerce") * 100).round(1)
    write(prepare(drias), "drias-2050.geojson")

    print("neige…")
    neige = read_layer(
        "nombres_de_jours_avec_hauteur__neige__30_cm_au_dessus_de_1500m__2050",
        ["nom", "Enneigement 2050 en jours_q50", "Enneigement 2050 en jours_ecart"],
    ).rename(columns={"Enneigement 2050 en jours_q50": "neige", "Enneigement 2050 en jours_ecart": "neige_ecart"})
    write(prepare(neige, simplify_m=200), "neige-2050.geojson")

    print("communes…")
    communes = read_layer("communes", ["insee", "nom"])
    dpe = pd.read_sql_query(
        'SELECT code_insee AS insee, "dpe commune v4 — Feuil1_Proportion EFG" AS dpe '
        'FROM "proportion_par_commune_de_logement_dpe_e_f_ou_g"',
        con,
    )
    age = pd.read_sql_query(
        'SELECT code_insee AS insee, "Part des pers. âgées de 65 ans ou + 2021" AS part65 '
        'FROM "DATA_FRANCE — Vulnerable_65ans copie"',
        con,
    )
    tourisme = pd.read_sql_query(
        'SELECT insee, CASE WHEN "Communes stations classées tourisme_code_insee" IS NULL THEN 0 ELSE 1 END AS tourisme '
        "FROM communes_classees_tourisme",
        con,
    )
    otex = pd.read_sql_query(
        'SELECT insee, "data_agreste_categorized_Spécialisation de la production agricole en 2020 (17 postes)" AS otex_raw '
        "FROM Filiere_agricoles_principales_par_commune",
        con,
    )
    communes = communes.merge(dpe, on="insee", how="left").merge(age, on="insee", how="left").merge(tourisme, on="insee", how="left").merge(otex, on="insee", how="left")
    communes["dpe"] = (pd.to_numeric(communes["dpe"], errors="coerce") * 100).round(1)
    communes["part65"] = pd.to_numeric(communes["part65"], errors="coerce").round(1)
    communes["tourisme"] = communes["tourisme"].fillna(0).astype(int)
    raw = communes["otex_raw"].fillna("").astype(str)
    communes["otex"] = raw.str.slice(0, 4)
    communes["otex_lib"] = raw.str.replace(r"^\d+\s*-\s*", "", regex=True)
    communes.loc[communes["otex_lib"].isin(["", "None", "nan"]), "otex_lib"] = None
    communes = communes.drop(columns=["otex_raw"])
    write(prepare(communes, simplify_deg=0.004), "communes.geojson")

    print("epci…")
    epci = read_layer("taux_de_pauvret__interco", ["NOM", "data pauvreté par interco — Data_Taux de pauvrete"])
    epci = epci.rename(columns={"NOM": "nom", "data pauvreté par interco — Data_Taux de pauvrete": "pauvrete"})
    epci["pauvrete"] = pd.to_numeric(epci["pauvrete"], errors="coerce").round(1)
    write(prepare(epci, simplify_deg=0.005), "epci-pauvrete.geojson")

    print("bassins…")
    bassins = read_layer(
        "evolution_consommation_entre_2020_et_250__scnario_tendanciel",
        ["LbZoneHydr", "Carte I_Consommations 2020 (millions de m3)", "Carte I_Evolution Tendanciel 2050 (%)"],
    ).rename(
        columns={
            "LbZoneHydr": "nom",
            "Carte I_Consommations 2020 (millions de m3)": "conso",
            "Carte I_Evolution Tendanciel 2050 (%)": "evol",
        }
    )
    bassins["conso"] = pd.to_numeric(bassins["conso"], errors="coerce").round(1)
    bassins["evol"] = pd.to_numeric(bassins["evol"], errors="coerce").round(1)
    write(prepare(bassins, simplify_m=400), "bassins-eau.geojson")

    print("iris…")
    iris = read_layer(
        "taux_de_pauvret__iris",
        ["nom_commune", "nom_iris", "taux de pauvrete iris — IRIS_DEC_Taux de pauvrete"],
    ).rename(
        columns={
            "nom_commune": "commune",
            "nom_iris": "nom",
            "taux de pauvrete iris — IRIS_DEC_Taux de pauvrete": "pauvrete",
        }
    )
    iris["pauvrete"] = pd.to_numeric(iris["pauvrete"], errors="coerce").round(1)
    write(prepare(iris, simplify_m=250), "iris-pauvrete.geojson")

    print("points…")
    ehpad = read_layer("ehpad_anap", ["RaisonSociale"]).rename(columns={"RaisonSociale": "nom"})
    write(prepare(ehpad), "ehpad.geojson")
    hopitaux = read_layer("hopitaux_anap", ["RaisonSociale", "categ_lib"]).rename(columns={"RaisonSociale": "nom", "categ_lib": "categ"})
    write(prepare(hopitaux), "hopitaux.geojson")
    e1 = read_layer("DATA_FRANCE — etab_scolaire_premier_degre", ["appellation_officielle", "libelle_commune"])
    e1["degre"] = "1er degré"
    e2 = read_layer("DATA_FRANCE — etab_scolaire_second_degre", ["appellation_officielle", "libelle_commune"])
    e2["degre"] = "2nd degré"
    ecoles = pd.concat([e1, e2], ignore_index=True).rename(columns={"appellation_officielle": "nom", "libelle_commune": "commune"})
    write(prepare(ecoles), "ecoles.geojson")
    musees = read_layer("DATA_FRANCE — museesdefrance", ["nom_officiel_du_musee", "commune"]).rename(columns={"nom_officiel_du_musee": "nom"})
    write(prepare(musees), "musees.geojson")
    monuments = read_layer("DATA_FRANCE — Monumentsnationaux", ["name"]).rename(columns={"name": "nom"})
    write(prepare(monuments), "monuments.geojson")
    ports = read_layer("Port_Maritime_FRA", ["nomport"]).rename(columns={"nomport": "nom"})
    write(prepare(ports), "ports.geojson")
    debit = read_layer("evolution_debit_estival_vf", ["Code", "medianRel(%)"]).rename(columns={"Code": "code", "medianRel(%)": "debit"})
    debit["debit"] = pd.to_numeric(debit["debit"], errors="coerce").round(0)
    write(prepare(debit), "debit-estival.geojson")

    print("trait de cote…")
    trait = read_layer("DATA_FRANCE — n_evolution_trait_cote_fr_epsg2154_s", ["taux", "duree"])
    trait["taux"] = pd.to_numeric(trait["taux"], errors="coerce").round(2)
    trait.loc[trait["taux"] <= -100, "taux"] = None
    write(prepare(trait, simplify_m=40), "trait-cote.geojson")

    con.close()
    print("done")


if __name__ == "__main__":
    main()
