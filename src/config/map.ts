// Map Configuration for Vizag Startup Map
// =========================================================================
// TILE / STYLE PROVIDERS
// -------------------------------------------------------------------------
// DEFAULT: OpenFreeMap "Positron" — free, no API key, quiet light vector style
//   that lets logo pins stand out clearly.
//
// HOW TO SWITCH:
//   Set NEXT_PUBLIC_MAP_STYLE_URL in your .env.local.
//   Examples:
//     MapTiler Basic Light:  https://api.maptiler.com/maps/basic-v2/style.json?key=YOUR_KEY
//     Protomaps PMTiles:     https://api.protomaps.com/styles/v4/light/en.json?key=YOUR_KEY
//     OpenFreeMap Bright:    https://tiles.openfreemap.org/styles/bright
//
// =========================================================================

export const OPENFREEMAP_POSITRON_URL = 'https://tiles.openfreemap.org/styles/positron';

// Resilient raster fallback style using OpenStreetMap tiles (100% free, no API key required)
export const RASTER_FALLBACK_STYLE = {
  version: 8 as const,
  name: 'OpenStreetMap Standard',
  sources: {
    'osm-raster': {
      type: 'raster' as const,
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [
    {
      id: 'osm-raster-layer',
      type: 'raster' as const,
      source: 'osm-raster',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

const envMapStyle = process.env.NEXT_PUBLIC_MAP_STYLE_URL;
const resolvedMapStyle =
  envMapStyle && !envMapStyle.includes('cartocdn.com') ? envMapStyle : OPENFREEMAP_POSITRON_URL;

export const MAP_CONFIG = {
  // Map style: Free OpenFreeMap Positron vector style (zero API key)
  style: resolvedMapStyle,
  styleUrl: resolvedMapStyle,

  // OSM attribution
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors',

  // Tile URL for raster tile fallback
  tileUrl:
    process.env.NEXT_PUBLIC_MAP_TILE_URL ||
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png',

  // Visakhapatnam Citywide Overview [lng, lat] — frames AMTZ (south-west) to Rushikonda/IIMV (north-east) with clean margins
  center: [83.2850, 17.7180] as [number, number],

  // Default zoom showing whole Visakhapatnam city clearly without clipping AMTZ or Rushikonda
  defaultZoom: 10.65,
  minZoom: 10.2,
  maxZoom: 19,

  // Zoom threshold below which we collapse pins into cluster tiles
  clusterZoomThreshold: 14.2,

  // Max individual logo tiles rendered in the viewport (performance cap)
  maxVisiblePins: 150,

  // Tighter bounding box [[minLng, minLat], [maxLng, maxLat]] so city cannot be dragged into empty sea
  bounds: [
    [83.0200, 17.5600],
    [83.4600, 17.9200],
  ] as [[number, number], [number, number]],

  // Coastal Tour stops [lng, lat] with display metadata
  coastalTourStops: [
    { lng: 83.2100, lat: 17.6820, name: 'Gajuwaka & Auto Nagar', area: 'Gajuwaka', color: '#3A0F34' },
    { lng: 83.3180, lat: 17.7120, name: 'RK Beach & Coastal Hub', area: 'Beach Road', color: '#3A0F34' },
    { lng: 83.3320, lat: 17.7420, name: 'MVP Colony Tech Hub', area: 'MVP Colony', color: '#3A0F34' },
    { lng: 83.3760, lat: 17.7820, name: 'Rushikonda IT SEZ', area: 'Rushikonda', color: '#3A0F34' },
    { lng: 83.3530, lat: 17.8050, name: 'Madhurawada IT Park', area: 'Madhurawada', color: '#3A0F34' },
  ] as Array<{ lng: number; lat: number; name: string; area: string; color: string }>,

  // Vizag landmark doodle positions [lng, lat, name]
  landmarks: [
    { lng: 83.3415, lat: 17.7490, name: 'Kailasagiri', icon: 'mountain' },
    { lng: 83.2983, lat: 17.6833, name: "Dolphin's Nose", icon: 'lighthouse' },
    { lng: 83.3235, lat: 17.7155, name: 'Submarine Museum', icon: 'anchor' },
    { lng: 83.2464, lat: 17.7681, name: 'Simhachalam Temple', icon: 'temple' },
    { lng: 83.1723, lat: 17.6180, name: 'Vizag Steel Plant', icon: 'factory' },
    { lng: 83.3760, lat: 17.7834, name: 'Rushikonda Beach', icon: 'wave' },
  ] as Array<{ lng: number; lat: number; name: string; icon: string }>,
};
