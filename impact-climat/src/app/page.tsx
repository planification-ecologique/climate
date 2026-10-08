import { Button } from "@codegouvfr/react-dsfr/Button";
import { Card } from "@codegouvfr/react-dsfr/Card";
import { CallOut } from "@codegouvfr/react-dsfr/CallOut";
import Image from "next/image";
import { CROISEMENTS } from "@/lib/climate/sgpe";

const CROISEMENT_VISUAL: Record<string, { enjeu: string; effet: string; color: string; icon: string }> = {
  "chaleur-ages": { enjeu: "65 ans et plus", effet: "jours > 30 °C", color: "#d73027", icon: "fr-icon-user-heart-line" },
  "chaleur-ecoles": { enjeu: "Écoles", effet: "jours > 30 °C", color: "#d73027", icon: "fr-icon-building-line" },
  "chaleur-sante": { enjeu: "EHPAD et hôpitaux", effet: "jours > 30 °C", color: "#d73027", icon: "fr-icon-hospital-line" },
  "nuits-dpe": { enjeu: "Passoires thermiques", effet: "nuits tropicales", color: "#54278f", icon: "fr-icon-home-4-line" },
  "chaleur-pauvrete": { enjeu: "Pauvreté EPCI", effet: "jours > 30 °C", color: "#d73027", icon: "fr-icon-community-line" },
  "ilots-pauvrete": { enjeu: "Pauvreté IRIS", effet: "jours > 30 °C", color: "#b30000", icon: "fr-icon-community-line" },
  littoral: { enjeu: "Littoral et ports", effet: "submersion et érosion", color: "#2166ac", icon: "fr-icon-ship-2-line" },
  "agri-chaleur": { enjeu: "Agriculture", effet: "jours > 30 °C", color: "#2e7d32", icon: "fr-icon-plant-line" },
  "agri-sol": { enjeu: "Parcelles agricoles", effet: "sols secs", color: "#9a3412", icon: "fr-icon-seedling-line" },
  "neige-tourisme": { enjeu: "Communes touristiques", effet: "enneigement", color: "#2171b5", icon: "fr-icon-cloudy-2-line" },
  biodiversite: { enjeu: "ZNIEFF et Natura", effet: "jours > 30 °C", color: "#1b5e20", icon: "fr-icon-leaf-line" },
  "foret-feu": { enjeu: "Forêts", effet: "sensibilité au feu", color: "#c62828", icon: "fr-icon-alert-line" },
  patrimoine: { enjeu: "Musées et monuments", effet: "jours > 30 °C", color: "#6d28d9", icon: "fr-icon-ancient-gate-line" },
  "transport-feu": { enjeu: "Routes et rail", effet: "sensibilité au feu", color: "#c62828", icon: "fr-icon-road-map-line" },
  "transport-crue": { enjeu: "Routes et rail", effet: "zones inondables", color: "#2166ac", icon: "fr-icon-drop-line" },
  "transport-rga": { enjeu: "Routes et rail", effet: "retrait-gonflement", color: "#8c510a", icon: "fr-icon-road-map-line" },
  eau: { enjeu: "Bassins", effet: "eau et étiages", color: "#0369a1", icon: "fr-icon-drop-line" },
};

export default function HomePage() {
  return (
    <div className="fr-container fr-my-4w">
      {/* Hero Section */}
      <section className="fr-py-6w">
        <div className="fr-grid-row fr-grid-row--gutters fr-grid-row--middle">
          <div className="fr-col-12 fr-col-md-7">
            <h1 className="fr-h1">
              Adapter les territoires au climat de 2050
            </h1>
            <p className="fr-text--lead">
              La trajectoire de réchauffement de référence pour l&apos;adaptation (TRACC)
              retient, en France hexagonale, +2&nbsp;°C en 2030, +2,7&nbsp;°C en 2050
              et +4&nbsp;°C en 2100 par rapport à 1850. La carte croise les effets
              climatiques DRIAS à l&apos;horizon 2050 et les sensibilités du territoire.
            </p>
            <div className="fr-btns-group fr-btns-group--inline-lg fr-mt-4w">
              <Button
                linkProps={{
                  href: "/visualiser",
                }}
                iconId="fr-icon-earth-line"
              >
                Voir les effets en 2050
              </Button>
              <Button
                priority="secondary"
                linkProps={{
                  href: "/donnees",
                }}
                iconId="fr-icon-download-line"
              >
                Accéder aux données
              </Button>
            </div>
          </div>
          <div className="fr-col-12 fr-col-md-5">
            <Image
              src="/images/hero-tracc.svg"
              alt="France hexagonale colorée du nord au sud selon les jours à plus de 30 °C en 2050"
              width={640}
              height={360}
              priority
              style={{ width: "100%", height: "auto", borderRadius: "12px" }}
            />
          </div>
        </div>
      </section>

      {/* Alert/Callout */}
      <CallOut
        iconId="fr-icon-information-line"
        title="Centre de ressources national"
        className="fr-my-4w"
      >
        Le site{" "}
        <a href="https://www.adaptation-changement-climatique.gouv.fr/" target="_blank" rel="noreferrer">
          adaptation-changement-climatique.gouv.fr
        </a>{" "}
        décrit les impacts à anticiper : un habitant sur quatre est concerné par les inondations,
        l&apos;érosion fait disparaître l&apos;équivalent d&apos;un terrain de football tous les quatre à cinq jours,
        et les sols secs se généralisent. Les croisements ci-dessous servent à repérer où agir.
      </CallOut>

      <section className="fr-py-4w">
        <h2 className="fr-h2 fr-mb-2w">Trois horizons de la TRACC</h2>
        <p className="fr-text--lg fr-mb-4w">
          En France hexagonale le réchauffement est plus marqué que la moyenne mondiale.
          Le scénario mondial le plus proche de cette trajectoire est le RCP&nbsp;8.5.
        </p>
        <div className="fr-grid-row fr-grid-row--gutters">
          {[
            { year: "2030", value: "+2 °C", note: "France hexagonale, par rapport à 1850" },
            { year: "2050", value: "+2,7 °C", note: "Horizon des cartes DRIAS de cette application" },
            { year: "2100", value: "+4 °C", note: "Référence de long terme pour les normes et la planification" },
          ].map((item) => (
            <div key={item.year} className="fr-col-12 fr-col-md-4">
              <div className="fr-p-3w" style={{ background: "#f6f6f6", borderLeft: "4px solid #000091", borderRadius: "4px" }}>
                <p className="fr-text--sm" style={{ marginBottom: "4px" }}>{item.year}</p>
                <h3 className="fr-h3" style={{ color: "#000091", marginTop: 0 }}>{item.value}</h3>
                <p className="fr-text--sm" style={{ marginBottom: 0 }}>{item.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="fr-py-2w">
        <h2 className="fr-h2 fr-mb-1w">Croisements à regarder en premier</h2>
        <p className="fr-text--sm fr-mb-2w">
          Effet climatique croisé avec un enjeu. Le lien ouvre la carte déjà réglée.
        </p>
        <div className="fr-grid-row fr-grid-row--gutters">
          {CROISEMENTS.map((croisement) => {
            const visual = CROISEMENT_VISUAL[croisement.id];
            return (
              <div key={croisement.id} className="fr-col-6 fr-col-md-4 fr-col-lg-3">
                <a
                  className="croisement-tile"
                  href={`/visualiser?layers=${croisement.layers.join(",")}`}
                  title={croisement.summary}
                  aria-label={`${croisement.title}. ${croisement.summary}`}
                  style={{ ["--tile-accent" as string]: visual.color }}
                >
                  <span className="croisement-tile__mark" aria-hidden="true">
                    <span className={visual.icon} />
                  </span>
                  <span>
                    <span className="croisement-tile__enjeu">{visual.enjeu}</span>
                    <span className="croisement-tile__effet">
                      <span className="croisement-tile__cross">×</span> {visual.effet}
                    </span>
                  </span>
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* Three Spaces */}
      <section className="fr-py-4w">
        <h2 className="fr-h2 fr-mb-4w">Nos espaces thématiques</h2>
        <div className="fr-grid-row fr-grid-row--gutters">
          <div className="fr-col-12 fr-col-md-4">
            <Card
              title="Visualiser"
              desc="Carte des effets DRIAS à 2050 (chaleur, nuits tropicales, sols secs, feu, pluies, neige) croisés avec les sensibilités du territoire."
              enlargeLink
              linkProps={{
                href: "/visualiser",
              }}
              imageUrl="/images/card-decouverte.svg"
              imageAlt="Carte de France avec visualisation des températures"
              start={
                <ul className="fr-tags-group">
                  <li>
                    <span className="fr-tag fr-tag--sm">Carte interactive</span>
                  </li>
                  <li>
                    <span className="fr-tag fr-tag--sm">Visualisation</span>
                  </li>
                </ul>
              }
            />
          </div>
          <div className="fr-col-12 fr-col-md-4">
            <Card
              title="Données & Produits"
              desc="GeoJSON des couches SGPE (chaleur, logements, établissements, eau) et renvois vers la Géoplateforme pour les fichiers trop lourds."
              enlargeLink
              linkProps={{
                href: "/donnees",
              }}
              imageUrl="/images/card-donnees.svg"
              imageAlt="Téléchargement de données"
              start={
                <ul className="fr-tags-group">
                  <li>
                    <span className="fr-tag fr-tag--sm">Téléchargement</span>
                  </li>
                  <li>
                    <span className="fr-tag fr-tag--sm">API</span>
                  </li>
                </ul>
              }
            />
          </div>
          <div className="fr-col-12 fr-col-md-4">
            <Card
              title="Accompagnement"
              desc="Guides d&apos;utilisation, méthodologie scientifique, glossaire et bonnes pratiques pour interpréter et utiliser les projections climatiques."
              enlargeLink
              linkProps={{
                href: "/accompagnement",
              }}
              imageUrl="/images/card-accompagnement.svg"
              imageAlt="Documentation et guides"
              start={
                <ul className="fr-tags-group">
                  <li>
                    <span className="fr-tag fr-tag--sm">Documentation</span>
                  </li>
                  <li>
                    <span className="fr-tag fr-tag--sm">Formation</span>
                  </li>
                </ul>
              }
            />
          </div>
        </div>
      </section>

      {/* Climate Scenarios Overview */}
      <section className="fr-py-4w">
        <h2 className="fr-h2 fr-mb-3w">Scénarios mondiaux, en complément</h2>
        <p className="fr-text--lg fr-mb-4w">
          La carte propose aussi les anomalies CMIP6 de la Banque mondiale (température, précipitations).
          La TRACC française se rapproche du scénario sans politique climatique additionnelle.
        </p>
        
        <div className="fr-grid-row fr-grid-row--gutters">
          <div className="fr-col-12 fr-col-md-4">
            <div 
              className="fr-p-3w" 
              style={{ 
                background: "#f6f6f6",
                borderLeft: "4px solid #2166ac",
                borderRadius: "4px",
              }}
            >
              <h3 className="fr-h5" style={{ color: "#2166ac" }}>RCP 2.6</h3>
              <p className="fr-text--sm">
                Scénario d&apos;atténuation forte avec un réchauffement limité à +2°C 
                d&apos;ici 2100 par rapport à l&apos;ère préindustrielle.
              </p>
              <p className="fr-text--xs fr-mt-2w" style={{ color: "#666" }}>
                Réchauffement : +1.0°C à +2.4°C
              </p>
            </div>
          </div>
          <div className="fr-col-12 fr-col-md-4">
            <div 
              className="fr-p-3w" 
              style={{ 
                background: "#f6f6f6",
                borderLeft: "4px solid #fdae61",
                borderRadius: "4px",
              }}
            >
              <h3 className="fr-h5" style={{ color: "#e67e00" }}>RCP 4.5</h3>
              <p className="fr-text--sm">
                Scénario intermédiaire avec stabilisation des émissions 
                après 2050 grâce à des politiques climatiques modérées.
              </p>
              <p className="fr-text--xs fr-mt-2w" style={{ color: "#666" }}>
                Réchauffement : +1.7°C à +3.2°C
              </p>
            </div>
          </div>
          <div className="fr-col-12 fr-col-md-4">
            <div 
              className="fr-p-3w" 
              style={{ 
                background: "#f6f6f6",
                borderLeft: "4px solid #d73027",
                borderRadius: "4px",
              }}
            >
              <h3 className="fr-h5" style={{ color: "#d73027" }}>RCP 8.5</h3>
              <p className="fr-text--sm">
                Scénario sans politique climatique avec des émissions 
                continuant à augmenter jusqu&apos;à la fin du siècle.
              </p>
              <p className="fr-text--xs fr-mt-2w" style={{ color: "#666" }}>
                Réchauffement : +3.2°C à +5.4°C
              </p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
