"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import Map, {
  NavigationControl,
  ScaleControl,
  Source,
  Layer,
  MapRef,
  MapLayerMouseEvent,
  Popup,
} from "react-map-gl/maplibre";
import { useClimateStore } from "@/stores/useClimateStore";
import { getAllLayers, getAllWMTSLayers, getAllXYZLayers, isWorldBankCMIP6Layer, parseCMIP6LayerId, buildWorldBankWMSUrl } from "@/lib/climate/layers";
import { geojsonColorExpression, SGPE_LAYERS } from "@/lib/climate/sgpe";
import { WMSLayerConfig, WMTSLayerConfig } from "@/types/climate";
import type { FeatureCollection } from "geojson";

// Positron-like basemap without an API key (CARTO raster tiles now watermark).
const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

// France GeoJSON boundaries from gregoiredavid/france-geojson
const FRANCE_ADMIN_GEOJSON = "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements.geojson";
const FRANCE_REGIONS_GEOJSON = "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/regions.geojson";
const FRANCE_COUNTRY_GEOJSON = "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/metropole.geojson";

interface ClimateMapProps {
  className?: string;
}

export function ClimateMap({ className }: ClimateMapProps) {
  const mapRef = useRef<MapRef>(null);
  const [popupInfo, setPopupInfo] = useState<{
    longitude: number;
    latitude: number;
    title?: string;
    rows?: { label: string; value: string }[];
  } | null>(null);
  const [geoData, setGeoData] = useState<Record<string, FeatureCollection>>({});
  const loadedGeoUrls = useRef<Set<string>>(new Set());
  const [mapLoaded, setMapLoaded] = useState(false);
  
  // GeoJSON boundaries state
  const [departmentsGeoJson, setDepartmentsGeoJson] = useState<FeatureCollection | null>(null);
  const [regionsGeoJson, setRegionsGeoJson] = useState<FeatureCollection | null>(null);
  const [countryGeoJson, setCountryGeoJson] = useState<FeatureCollection | null>(null);

  const {
    viewport,
    setViewport,
    activeLayers,
    layerOpacity,
    setSelectedLocation,
    percentile,
  } = useClimateStore();

  // Load France boundaries GeoJSON
  useEffect(() => {
    // Load departments
    fetch(FRANCE_ADMIN_GEOJSON)
      .then(res => res.json())
      .then(data => setDepartmentsGeoJson(data))
      .catch(err => console.error("Failed to load departments GeoJSON:", err));

    // Load regions
    fetch(FRANCE_REGIONS_GEOJSON)
      .then(res => res.json())
      .then(data => setRegionsGeoJson(data))
      .catch(err => console.error("Failed to load regions GeoJSON:", err));

    // Load country outline
    fetch(FRANCE_COUNTRY_GEOJSON)
      .then(res => res.json())
      .then(data => setCountryGeoJson(data))
      .catch(err => console.error("Failed to load country GeoJSON:", err));
  }, []);

  const allLayers = getAllLayers();
  const allWMTSLayers = getAllWMTSLayers();
  const allXYZLayers = getAllXYZLayers();

  const activeGeoLayers = SGPE_LAYERS.filter((layer) => activeLayers.includes(layer.id));

  useEffect(() => {
    const urls = Array.from(new Set(activeGeoLayers.map((layer) => layer.url)));
    for (const url of urls) {
      if (loadedGeoUrls.current.has(url)) continue;
      loadedGeoUrls.current.add(url);
      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`GeoJSON ${res.status} ${url}`);
          return res.json();
        })
        .then((data: FeatureCollection) => {
          setGeoData((prev) => ({ ...prev, [url]: data }));
        })
        .catch((err) => {
          loadedGeoUrls.current.delete(url);
          console.error(err);
        });
    }
  }, [activeLayers]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMapClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const { lngLat, features } = event;
      const hit = features?.find((feature) =>
        SGPE_LAYERS.some((layer) => feature.layer?.id === `geo-${layer.id}`)
      );
      const layerId = hit?.layer?.id?.replace(/^geo-/, "");
      const layer = layerId ? SGPE_LAYERS.find((item) => item.id === layerId) : undefined;

      setSelectedLocation({
        latitude: lngLat.lat,
        longitude: lngLat.lng,
        name: `${lngLat.lat.toFixed(4)}, ${lngLat.lng.toFixed(4)}`,
      });

      if (hit && layer) {
        const props = (hit.properties ?? {}) as Record<string, unknown>;
        const rows = (layer.popup ?? []).map((field) => ({
          label: field.label,
          value: props[field.key] == null || props[field.key] === "" ? "—" : String(props[field.key]),
        }));
        setPopupInfo({
          longitude: lngLat.lng,
          latitude: lngLat.lat,
          title: layer.name,
          rows,
        });
        return;
      }

      setPopupInfo({
        longitude: lngLat.lng,
        latitude: lngLat.lat,
        title: "Position",
        rows: [{ label: "Coordonnées", value: `${lngLat.lat.toFixed(4)}, ${lngLat.lng.toFixed(4)}` }],
      });
    },
    [setSelectedLocation]
  );

  const handleMoveEnd = useCallback(() => {
    if (mapRef.current) {
      const center = mapRef.current.getCenter();
      const zoom = mapRef.current.getZoom();
      setViewport({
        latitude: center.lat,
        longitude: center.lng,
        zoom,
      });
    }
  }, [setViewport]);

  const handleLoad = useCallback(() => {
    setMapLoaded(true);
    console.log("Map loaded successfully");
  }, []);

  // Check if a URL needs to go through the CORS proxy
  const needsCorsProxy = (layer: WMSLayerConfig): boolean => {
    // Force proxy if explicitly set
    if (layer.needsProxy) return true;
    // Auto-detect servers that need proxy
    return layer.url.includes('climatedata.worldbank.org');
  };

  // Generate WMS tile URL for a layer
  // Note: bbox placeholder must NOT be URL-encoded for MapLibre to substitute it
  const getWMSTileUrl = (layer: WMSLayerConfig): string => {
    // For World Bank CMIP6 layers, dynamically update URL with selected percentile
    let layerUrl = layer.url;
    if (isWorldBankCMIP6Layer(layer.id)) {
      const params = parseCMIP6LayerId(layer.id);
      if (params) {
        layerUrl = buildWorldBankWMSUrl(params.variable, params.ssp, params.period, percentile);
      }
    }
    
    const isWms13 = layer.version === "1.3.0";
    // Some WMS servers (like World Bank THREDDS) use EPSG:4326
    const useEpsg4326 = layer.crs === "EPSG:4326";
    const crs = useEpsg4326 ? "EPSG:4326" : "EPSG:3857";
    const bboxPlaceholder = useEpsg4326 ? "{bbox-epsg-4326}" : "{bbox-epsg-3857}";
    
    // Build params manually to avoid URL encoding the bbox placeholder
    const params: string[] = [];
    
    // Add API key first if specified
    if (layer.apiKey) {
      params.push(`apikey=${layer.apiKey}`);
    }
    
    params.push(
      "service=WMS",
      "request=GetMap",
      `version=${layer.version}`,
      `layers=${encodeURIComponent(layer.layers)}`,
      `format=${encodeURIComponent(layer.format || "image/png")}`,
      `transparent=${layer.transparent ?? true}`,
      "width=256",
      "height=256"
    );
    
    // WMS 1.3.0 uses CRS, older versions use SRS
    if (isWms13) {
      params.push(`crs=${crs}`);
    } else {
      params.push(`srs=${crs}`);
    }
    
    // Add styles parameter (required by some WMS servers like IGN, can be empty)
    params.push(`styles=${layer.styles ? encodeURIComponent(layer.styles) : ''}`);
    
    // Add color scale range for climate data visualization
    if (layer.colorScaleRange) {
      params.push(`colorscalerange=${layer.colorScaleRange[0]},${layer.colorScaleRange[1]}`);
      params.push("numcolorbands=256");
    }
    
    // Add time parameter for temporal data
    if (layer.time) {
      params.push(`time=${encodeURIComponent(layer.time)}`);
    }
    
    // Use CORS proxy for servers that don't support CORS
    if (needsCorsProxy(layer)) {
      // Check if this layer needs bbox reprojection (from 3857 to 4326)
      const needsReproject = useEpsg4326;
      
      // Build raw params for proxy
      const rawParams: string[] = [];
      if (layer.apiKey) rawParams.push(`apikey=${layer.apiKey}`);
      rawParams.push(
        "service=WMS",
        "request=GetMap",
        `version=${layer.version}`,
        `layers=${layer.layers}`,
        `format=${layer.format || "image/png"}`,
        `transparent=${layer.transparent ?? true}`,
        "width=256",
        "height=256"
      );
      
      // Add CRS/SRS parameter
      if (isWms13) {
        rawParams.push(`crs=${crs}`);
      } else {
        rawParams.push(`srs=${crs}`);
      }
      
      // Add styles parameter (required by some WMS servers, can be empty)
      rawParams.push(`styles=${layer.styles || ''}`);
      if (layer.colorScaleRange) {
        rawParams.push(`colorscalerange=${layer.colorScaleRange[0]},${layer.colorScaleRange[1]}`);
        rawParams.push("numcolorbands=256");
      }
      
      const baseUrlWithParams = `${layerUrl}?${rawParams.join("&")}`;
      const encodedBaseUrl = encodeURIComponent(baseUrlWithParams);
      // Always use EPSG:3857 bbox from MapLibre, proxy will reproject to 4326 if needed
      const proxyUrl = `/api/wms?baseUrl=${encodedBaseUrl}&bbox={bbox-epsg-3857}${needsReproject ? '&reproject=true' : ''}`;
      console.log(`WMS URL (proxied) for ${layer.id}:`, proxyUrl);
      return proxyUrl;
    }
    
    // For non-proxied URLs, add bbox directly
    params.push(`bbox=${bboxPlaceholder}`);
    const directUrl = `${layerUrl}?${params.join("&")}`;
    console.log(`WMS URL for ${layer.id}:`, directUrl);
    return directUrl;
  };

  // Generate WMTS tile URL for a layer
  // WMTS uses {z}/{x}/{y} tile coordinates (standard XYZ tile format)
  const getWMTSTileUrl = (layer: WMTSLayerConfig): string => {
    // WMTS KVP (Key-Value Pairs) format
    // MapLibre uses {z}, {x}, {y} placeholders for tile coordinates
    const url = `${layer.url}?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${encodeURIComponent(layer.layer)}&STYLE=${encodeURIComponent(layer.style)}&TILEMATRIXSET=${encodeURIComponent(layer.tileMatrixSet)}&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=${encodeURIComponent(layer.format)}`;
    console.log(`WMTS URL for ${layer.id}:`, url);
    return url;
  };

  return (
    <div 
      className={className} 
      style={{ 
        width: "100%", 
        height: "100%",
      }}
    >
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: viewport.longitude,
          latitude: viewport.latitude,
          zoom: viewport.zoom,
        }}
        style={{ width: "100%", height: "100%" }}
        mapStyle={MAP_STYLE}
        onClick={handleMapClick}
        onMoveEnd={handleMoveEnd}
        onLoad={handleLoad}
        interactiveLayerIds={activeGeoLayers.map((layer) => `geo-${layer.id}`)}
        minZoom={3}
        maxZoom={18}
        scrollZoom={true}
        boxZoom={true}
        dragRotate={true}
        dragPan={true}
        keyboard={true}
        doubleClickZoom={true}
        touchZoomRotate={true}
      >
        {/* Navigation controls */}
        <NavigationControl position="top-right" />
        <ScaleControl position="bottom-left" />

        {/* WMS Layers - only render active layers to avoid unnecessary tile fetches */}
        {mapLoaded && allLayers
          .filter((layer) => activeLayers.includes(layer.id))
          .map((layer) => {
            const opacity = layerOpacity[layer.id] ?? layer.opacity ?? 0.7;
            // For CMIP6 layers, include percentile in key to force re-render when it changes
            const isCMIP6 = isWorldBankCMIP6Layer(layer.id);
            const sourceKey = isCMIP6 ? `${layer.id}-${percentile}` : layer.id;

            return (
              <Source
                key={sourceKey}
                id={`wms-${sourceKey}`}
                type="raster"
                tiles={[getWMSTileUrl(layer)]}
                tileSize={256}
              >
                <Layer
                  id={`layer-${sourceKey}`}
                  type="raster"
                  paint={{
                    "raster-opacity": opacity,
                  }}
                />
              </Source>
            );
          })}

        {/* WMTS Layers - only render active layers to avoid unnecessary tile fetches */}
        {mapLoaded && allWMTSLayers
          .filter((layer) => activeLayers.includes(layer.id))
          .map((layer) => {
            const opacity = layerOpacity[layer.id] ?? layer.opacity ?? 0.7;

            return (
              <Source
                key={layer.id}
                id={`wmts-${layer.id}`}
                type="raster"
                tiles={[getWMTSTileUrl(layer)]}
                tileSize={256}
                minzoom={layer.minZoom ?? 0}
                maxzoom={layer.maxZoom ?? 22}
              >
                <Layer
                  id={`layer-${layer.id}`}
                  type="raster"
                  paint={{
                    "raster-opacity": opacity,
                  }}
                />
              </Source>
            );
          })}

        {/* XYZ Raster Tile Layers (self-hosted) */}
        {mapLoaded && allXYZLayers
          .filter((layer) => activeLayers.includes(layer.id))
          .map((layer) => {
            const opacity = layerOpacity[layer.id] ?? layer.opacity ?? 0.7;
            return (
              <Source
                key={layer.id}
                id={`xyz-${layer.id}`}
                type="raster"
                tiles={layer.tiles}
                tileSize={256}
                minzoom={layer.minZoom ?? 0}
                maxzoom={layer.maxZoom ?? 22}
              >
                <Layer
                  id={`layer-${layer.id}`}
                  type="raster"
                  paint={{
                    "raster-opacity": opacity,
                  }}
                />
              </Source>
            );
          })}

        {/* SGPE GeoJSON — one source per file, fills under points */}
        {mapLoaded &&
          Array.from(new Set(activeGeoLayers.map((layer) => layer.url))).map((url) => {
            const data = geoData[url];
            if (!data) return null;
            const layers = activeGeoLayers
              .filter((layer) => layer.url === url)
              .sort((a, b) => (a.render === b.render ? 0 : a.render === "fill" ? -1 : 1));
            return (
              <Source key={url} id={`geo-src-${url.replace(/[^a-z0-9]+/gi, "-")}`} type="geojson" data={data}>
                {layers.map((layer) => {
                  const opacity = layerOpacity[layer.id] ?? layer.opacity ?? 0.7;
                  const color = geojsonColorExpression(layer);
                  const filter = layer.filterEquals
                    ? (["==", ["get", layer.filterEquals.property], layer.filterEquals.value] as never)
                    : undefined;
                  if (layer.render === "circle") {
                    return (
                      <Layer
                        key={layer.id}
                        id={`geo-${layer.id}`}
                        type="circle"
                        {...(filter ? { filter } : {})}
                        minzoom={layer.minZoom ?? 0}
                        paint={{
                          "circle-color": (layer.stops ? color : layer.circleColor ?? "#6d28d9") as never,
                          "circle-opacity": opacity,
                          "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 2.5, 8, 4, 12, 7] as never,
                          "circle-stroke-width": 0.6,
                          "circle-stroke-color": "#ffffff",
                        }}
                      />
                    );
                  }
                  return (
                      <Layer
                      key={layer.id}
                      id={`geo-${layer.id}`}
                      type="fill"
                      {...(filter ? { filter } : {})}
                      minzoom={layer.minZoom ?? 0}
                      paint={{
                        "fill-color": color as never,
                        "fill-opacity": opacity,
                        ...(layer.outline ? { "fill-outline-color": "rgba(0,0,0,0.25)" } : {}),
                      }}
                    />
                  );
                })}
              </Source>
            );
          })}

        {/* Administrative boundaries - always rendered on top, visibility controlled via store */}
        
        {/* Departments boundaries (thin dark lines) */}
        {mapLoaded && departmentsGeoJson && (
          <Source id="admin-departments" type="geojson" data={departmentsGeoJson}>
            <Layer
              id="admin-departments-line"
              type="line"
              paint={{
                "line-color": "#000000",
                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  4, 0.3,
                  8, 0.8,
                  12, 1.2
                ],
                "line-opacity": activeLayers.includes('admin-departments') ? 0.5 : 0,
              }}
            />
          </Source>
        )}

        {/* Regions boundaries (medium dark lines) */}
        {mapLoaded && regionsGeoJson && (
          <Source id="admin-regions" type="geojson" data={regionsGeoJson}>
            <Layer
              id="admin-regions-line"
              type="line"
              paint={{
                "line-color": "#000000",
                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  4, 1,
                  8, 1.5,
                  12, 2
                ],
                "line-opacity": activeLayers.includes('admin-regions') ? 0.7 : 0,
              }}
            />
          </Source>
        )}

        {/* France country border (thick dark line - always on top) */}
        {mapLoaded && countryGeoJson && (
          <Source id="admin-country" type="geojson" data={countryGeoJson}>
            <Layer
              id="admin-country-line"
              type="line"
              paint={{
                "line-color": "#000000",
                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  4, 2,
                  8, 3,
                  12, 4
                ],
                "line-opacity": activeLayers.includes('admin-country') ? 1 : 0,
              }}
            />
          </Source>
        )}

        {/* Click popup */}
        {popupInfo && (
          <Popup
            longitude={popupInfo.longitude}
            latitude={popupInfo.latitude}
            anchor="bottom"
            onClose={() => setPopupInfo(null)}
            closeOnClick={false}
          >
            <div style={{ padding: "8px", maxWidth: "240px" }}>
              <p style={{ fontWeight: 600, marginBottom: "4px" }}>{popupInfo.title}</p>
              {popupInfo.rows?.map((row) => (
                <p key={row.label} style={{ fontSize: "12px", color: "#333", margin: "2px 0" }}>
                  <span style={{ color: "#666" }}>{row.label} : </span>
                  {row.value}
                </p>
              ))}
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}
