import { CallOut } from "@codegouvfr/react-dsfr/CallOut";
import { Button } from "@codegouvfr/react-dsfr/Button";

export default function DonneesPage() {
  return (
    <div className="fr-container fr-my-4w">
      <nav role="navigation" className="fr-breadcrumb" aria-label="vous êtes ici :">
        <ol className="fr-breadcrumb__list">
          <li>
            <a className="fr-breadcrumb__link" href="/">Accueil</a>
          </li>
          <li>
            <a className="fr-breadcrumb__link" aria-current="page">Données & Produits</a>
          </li>
        </ol>
      </nav>

      <h1 className="fr-h1 fr-mt-4w">Données & Produits</h1>
      <p className="fr-text--lead fr-mb-4w">
        Les couches légères de l&apos;assemblage national SGPE sont servies en GeoJSON
        avec l&apos;application. Les couches lourdes (routes, voies ferrées, végétation,
        Natura 2000, RPG, forêts, occupation du sol) passent par la Géoplateforme,
        Géorisques ou le BRGM.
      </p>

      <CallOut
        iconId="fr-icon-information-line"
        title="Fichiers GeoJSON"
      >
        Déposés dans <code>impact-climat/public/data/sgpe</code>, donc disponibles
        en statique (hébergement Firebase inclus) sous <code>/data/sgpe/</code>.
      </CallOut>

      <ul className="fr-mt-3w">
        {[
          ["drias-2050.geojson", "Maille DRIAS 2050 : chaleur, nuits tropicales, sol sec, feu, pluies extrêmes"],
          ["neige-2050.geojson", "Enneigement au-dessus de 1 500 m"],
          ["communes.geojson", "Communes : DPE E/F/G, 65 ans et plus, OTEX, tourisme"],
          ["epci-pauvrete.geojson", "Taux de pauvreté des EPCI"],
          ["iris-pauvrete.geojson", "Taux de pauvreté à l'IRIS"],
          ["bassins-eau.geojson", "Consommation d'eau 2020 et évolution tendancielle 2050"],
          ["ehpad.geojson", "EHPAD"],
          ["hopitaux.geojson", "Hôpitaux"],
          ["ecoles.geojson", "Établissements scolaires"],
          ["musees.geojson", "Musées de France"],
          ["monuments.geojson", "Monuments nationaux"],
          ["ports.geojson", "Ports maritimes"],
          ["trait-cote.geojson", "Évolution du trait de côte"],
          ["debit-estival.geojson", "Évolution du débit estival"],
        ].map(([file, label]) => (
          <li key={file}>
            <a href={`/data/sgpe/${file}`}>{file}</a>
            {" — "}
            {label}
          </li>
        ))}
      </ul>

      <div className="fr-mt-4w">
        <Button
          linkProps={{
            href: "/visualiser",
          }}
          iconId="fr-icon-earth-line"
        >
          Explorer les données sur la carte
        </Button>
      </div>

      <section className="fr-mt-6w">
        <h2 className="fr-h2">Formats disponibles</h2>
        <div className="fr-grid-row fr-grid-row--gutters fr-mt-3w">
          <div className="fr-col-12 fr-col-md-4">
            <div className="fr-tile">
              <div className="fr-tile__body">
                <h3 className="fr-tile__title">NetCDF</h3>
                <p className="fr-tile__desc">
                  Format standard pour les données climatiques multidimensionnelles.
                  Idéal pour les analyses scientifiques.
                </p>
              </div>
            </div>
          </div>
          <div className="fr-col-12 fr-col-md-4">
            <div className="fr-tile">
              <div className="fr-tile__body">
                <h3 className="fr-tile__title">CSV</h3>
                <p className="fr-tile__desc">
                  Séries temporelles pour un point ou une région.
                  Compatible avec tous les tableurs.
                </p>
              </div>
            </div>
          </div>
          <div className="fr-col-12 fr-col-md-4">
            <div className="fr-tile">
              <div className="fr-tile__body">
                <h3 className="fr-tile__title">GeoTIFF</h3>
                <p className="fr-tile__desc">
                  Données géoréférencées pour intégration SIG.
                  Compatible avec QGIS, ArcGIS.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="fr-mt-6w">
        <h2 className="fr-h2">Couches trop lourdes pour un fichier</h2>
        <p>
          Dans <code>DATA_National.gpkg</code> (~25 Go), plusieurs tables dépassent
          la taille raisonnable d&apos;un fichier statique. Elles sont lues en WMS
          sur la Géoplateforme (<a href="https://cartes.gouv.fr/">cartes.gouv.fr</a>)
          ou chez le producteur :
        </p>
        <ul>
          <li>Îlots de chaleur / LCZ (~16 Go) et espaces boisés IGN (~12 Go) — végétation BD TOPO et BD Forêt</li>
          <li>RPG 2023 (~4 Go) et OCS GE (~2 Go) — flux IGN déjà branchés</li>
          <li>Enveloppes de crue, ZNIEFF, routes et voies ferrées — WMS Géorisques, INPN ou Géoplateforme</li>
          <li>Extraits PLU départementaux (zones d&apos;habitation et d&apos;activité, couverture incomplète) — non publiés, pas de couche nationale cohérente</li>
        </ul>
      </section>
    </div>
  );
}
