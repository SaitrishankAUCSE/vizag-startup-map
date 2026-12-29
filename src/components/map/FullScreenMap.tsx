'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Map as MapLibreMap, Marker, NavigationControl, AttributionControl, setWorkerUrl } from 'maplibre-gl';
import { Crosshair, RotateCcw, Plus, Minus, Compass } from 'lucide-react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Listing, EventItem } from '@/types';
import { MAP_CONFIG, RASTER_FALLBACK_STYLE } from '@/config/map';
import { FEATURES } from '@/config/features';
import { getOriginalLogoUrl, extractCleanDomain } from '@/lib/logos';

if (typeof window !== 'undefined') {
  setWorkerUrl('/maplibre-gl-worker.mjs');
}

interface FullScreenMapProps {
  listings: Listing[];
  events?: EventItem[];
  showEvents?: boolean;
  selectedSlug: string | null;
  onSelectListing: (listing: Listing) => void;
  onSelectEvent?: (event: EventItem) => void;
  onDeselectListing: () => void;
  coastalTourActive?: boolean;
  coastalStopIndex?: number;
}

// Deterministic color variant for fallback initials
function getPinVariant(name?: string | null): { bg: string; text: string } {
  const safeName = name || 'Vizag';
  const charCode = safeName.charCodeAt(0) + (safeName.charCodeAt(1) || 0);
  const variants = [
    { bg: '#EAAA00', text: '#3A0F34' }, // marigold / aubergine
    { bg: '#3A0F34', text: '#DDE3E8' }, // aubergine / silver
  ];
  return variants[charCode % 2];
}

// Get initials (2 chars max)
function getInitials(name?: string | null): string {
  if (!name) return 'VS';
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w ? w.charAt(0).toUpperCase() : ''))
    .join('');
}

// Extract clean hostname for favicon lookup
function getDomainFromUrl(urlStr?: string | null): string | null {
  if (!urlStr) return null;
  try {
    const formatted = urlStr.startsWith('http') ? urlStr : `https://${urlStr}`;
    const domain = new URL(formatted).hostname.replace(/^www\./, '');
    if (domain && !domain.includes('example.com') && domain.includes('.')) {
      return domain;
    }
  } catch {}
  return null;
}

// Build a logo tile DOM element matching Hyderabad Startup Map (hyderabadstartupsmap.lol)
function buildPinEl(listing: Listing, selected: boolean): HTMLDivElement {
  const featured = listing.is_featured;
  const size = featured ? 54 : 44;
  const radius = featured ? 14 : 12;

  const variant = getPinVariant(listing.name);
  const initials = getInitials(listing.name);
  const domain = extractCleanDomain(listing.website);
  const logoSrc = getOriginalLogoUrl(listing);

  // Outer wrapper: passed to MapLibre Marker (MapLibre sets translate(x, y) on this)
  const wrapper = document.createElement('div');
  wrapper.className = 'vsm-marker-root';
  wrapper.style.cssText = `
    width: ${size}px;
    height: ${size}px;
    z-index: ${selected ? 999 : featured ? 20 : 10};
  `;
  wrapper.setAttribute('data-listing-id', listing.id);

  // Inner container: provides relative positioning context for tooltips & badges
  const container = document.createElement('div');
  container.className = 'vsm-pin-container';

  // Tile: handles hover scale via pure CSS (.vsm-marker-root:hover .vsm-pin-tile)
  const tile = document.createElement('div');
  tile.className = 'vsm-pin-tile';
  tile.style.cssText = `
    border-radius: ${radius}px;
    border: ${featured ? '2.5px solid #EAAA00' : selected ? '2.5px solid #3A0F34' : '1px solid rgba(0,0,0,0.12)'};
    box-shadow: ${featured
      ? '0 0 0 3px rgba(234,170,0,0.35), 0 4px 14px rgba(0,0,0,0.22)'
      : selected
      ? '0 0 0 3px rgba(58,15,52,0.25), 0 4px 16px rgba(0,0,0,0.25)'
      : '0 2px 8px rgba(0,0,0,0.15)'};
  `;

  const showFallback = () => {
    if (!tile.querySelector('.vsm-fallback-initials')) {
      const fallback = document.createElement('div');
      fallback.className = 'vsm-fallback-initials';
      fallback.textContent = initials;
      fallback.style.cssText = `
        font-family: var(--font-bricolage), "Bricolage Grotesque", -apple-system, sans-serif;
        font-weight: 800;
        font-size: ${featured ? '18px' : '13px'};
        color: ${variant.text};
        background: ${variant.bg};
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
      `;
      tile.appendChild(fallback);
    }
  };

  // Always show colored initials immediately so pins never appear blank white while loading
  showFallback();

  if (logoSrc) {
    const img = document.createElement('img');
    img.src = logoSrc;
    img.alt = listing.name;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:5px;opacity:0;transition:opacity 180ms ease;';

    img.onload = () => {
      // Reject Google's generic 16x16 fallback globe or empty images
      if (img.naturalWidth <= 16 && img.naturalHeight <= 16) {
        img.remove();
        return;
      }
      img.style.background = '#ffffff';
      img.style.opacity = '1';
    };

    img.onerror = () => {
      img.remove();
      // If primary logo failed, try unavatar before keeping initials
      if (domain && !img.src.includes('unavatar.io')) {
        const retryImg = document.createElement('img');
        retryImg.src = `https://unavatar.io/${domain}?fallback=false`;
        retryImg.alt = listing.name;
        retryImg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:5px;opacity:0;transition:opacity 180ms ease;';
        retryImg.onload = () => {
          if (retryImg.naturalWidth <= 16 && retryImg.naturalHeight <= 16) {
            retryImg.remove();
            return;
          }
          retryImg.style.background = '#ffffff';
          retryImg.style.opacity = '1';
        };
        retryImg.onerror = () => {
          retryImg.remove();
        };
        tile.appendChild(retryImg);
      }
    };
    tile.appendChild(img);
  }

  container.appendChild(tile);

  // Type icon badge for non-startup categories
  if (listing.type && listing.type !== 'startup') {
    const typeBadge = document.createElement('div');
    typeBadge.style.cssText = `
      position: absolute;
      top: -3px;
      right: -3px;
      width: 15px;
      height: 15px;
      border-radius: 4px;
      background: #3A0F34;
      color: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 8px;
      font-weight: bold;
      border: 1px solid #FFFFFF;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
      pointer-events: none;
    `;
    const icons: Record<string, string> = {
      investor: '◆',
      incubator: '●',
      campus: '■',
      coworking: '▲',
    };
    typeBadge.textContent = icons[listing.type] || '•';
    container.appendChild(typeBadge);
  }

  // Tooltip with startup name on hover (pure CSS opacity transition)
  const tooltip = document.createElement('div');
  tooltip.className = 'vsm-pin-tooltip';
  tooltip.textContent = listing.name;
  container.appendChild(tooltip);

  wrapper.appendChild(container);
  return wrapper;
}

// Build a distinct calendar-shaped pin for Vizag Events
function buildEventPinEl(event: EventItem): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'vsm-marker-root';
  wrapper.style.cssText = 'width: 40px; height: 44px; z-index: 22; cursor: pointer;';

  const dt = new Date(event.start_at);
  const dayNum = isNaN(dt.getTime()) ? 'EV' : String(dt.getDate());
  const monthShort = isNaN(dt.getTime())
    ? 'EVENT'
    : dt.toLocaleDateString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).toUpperCase();

  wrapper.innerHTML = `
    <div class="vsm-pin-container" style="display:flex;flex-direction:column;align-items:center;">
      <div style="width:38px;height:40px;border-radius:10px;overflow:hidden;border:2px solid #3A0F34;background:#DDE3E8;box-shadow:0 4px 12px rgba(58,15,52,0.28);display:flex;flex-direction:column;">
        <div style="background:#3A0F34;color:#EAAA00;font-size:8px;font-weight:800;text-align:center;padding:2px 0;letter-spacing:0.08em;">
          ${monthShort}
        </div>
        <div style="flex:1;background:#EAAA00;color:#3A0F34;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center;">
          ${dayNum}
        </div>
      </div>
      <div class="vsm-pin-tooltip">${event.title}</div>
    </div>
  `;
  return wrapper;
}

// Build cluster tile element (matches Hyderabad Startup Map green rounded squares)
function buildClusterEl(count: number): HTMLDivElement {
  const size = count > 20 ? 46 : count > 10 ? 42 : 38;

  // Outer wrapper container passed to MapLibre Marker
  const wrapper = document.createElement('div');
  wrapper.className = 'vsm-marker-root';
  wrapper.style.cssText = `
    width: ${size}px;
    height: ${size}px;
    display: flex;
    align-items: center;
    justify-content: center;
  `;

  // Inner badge element that performs the hover scale animation safely via pure CSS
  const badge = document.createElement('div');
  badge.className = 'vsm-cluster-badge';
  badge.style.fontSize = count > 99 ? '12px' : '14px';
  badge.textContent = count > 99 ? '99+' : String(count);

  wrapper.appendChild(badge);
  return wrapper;
}

// Build subtle landmark doodle
function buildLandmarkEl(name: string, icon: string): HTMLDivElement {
  const el = document.createElement('div');
  el.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
    opacity: 0.75;
  `;

  const iconMap: Record<string, string> = {
    mountain: '⛰️',
    lighthouse: '🏮',
    anchor: '⚓',
    temple: '🛕',
    factory: '🏭',
    wave: '🌊',
  };

  el.innerHTML = `
    <div style="font-size: 14px; line-height: 1; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.25));">
      ${iconMap[icon] || '📍'}
    </div>
    <div style="
      font-family: var(--font-dmsans), 'DM Sans', -apple-system, sans-serif;
      font-size: 9px;
      font-weight: 700;
      color: #18181B;
      background: rgba(255,255,255,0.9);
      border: 1px solid rgba(0,0,0,0.15);
      padding: 1px 5px;
      border-radius: 4px;
      margin-top: 2px;
      white-space: nowrap;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    ">
      ${name}
    </div>
  `;
  return el;
}

// Simple in-browser spatial clustering
interface PointCluster {
  type: 'cluster';
  count: number;
  listings: Listing[];
  lat: number;
  lng: number;
}
interface SinglePin {
  type: 'pin';
  listing: Listing;
}
type PinOrCluster = PointCluster | SinglePin;

function clusterListings(listings: Listing[], zoom: number): PinOrCluster[] {
  const radiusDeg = zoom < 11 ? 0.04 : zoom < 12 ? 0.025 : zoom < 13 ? 0.015 : zoom < 14.5 ? 0.009 : -1;

  if (radiusDeg <= 0) {
    return listings.map((l) => ({ type: 'pin', listing: l }));
  }

  const visited = new Set<string>();
  const result: PinOrCluster[] = [];

  for (const l of listings) {
    if (visited.has(l.id)) continue;

    const neighbors = listings.filter(
      (m) =>
        !visited.has(m.id) &&
        Math.abs(m.lat - l.lat) < radiusDeg &&
        Math.abs(m.lng - l.lng) < radiusDeg
    );

    if (neighbors.length <= 1) {
      visited.add(l.id);
      result.push({ type: 'pin', listing: l });
    } else {
      for (const n of neighbors) visited.add(n.id);
      // Select the medoid (the real startup closest to the geometric center)
      // This ensures the cluster pin ALWAYS sits on an exact real-world startup location on solid land!
      const avgLat = neighbors.reduce((s, n) => s + n.lat, 0) / neighbors.length;
      const avgLng = neighbors.reduce((s, n) => s + n.lng, 0) / neighbors.length;
      let bestListing = neighbors[0];
      let minDistance = Infinity;
      for (const n of neighbors) {
        const dist = (n.lat - avgLat) ** 2 + (n.lng - avgLng) ** 2;
        if (dist < minDistance) {
          minDistance = dist;
          bestListing = n;
        }
      }
      result.push({
        type: 'cluster',
        count: neighbors.length,
        listings: neighbors,
        lat: bestListing.lat,
        lng: bestListing.lng,
      });
    }
  }

  return result;
}

export const FullScreenMap: React.FC<FullScreenMapProps> = ({
  listings,
  events = [],
  showEvents = false,
  selectedSlug,
  onSelectListing,
  onSelectEvent,
  onDeselectListing,
  coastalTourActive,
  coastalStopIndex = 0,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const eventMarkersRef = useRef<Marker[]>([]);
  const landmarkMarkersRef = useRef<Marker[]>([]);
  const userMarkerRef = useRef<Marker | null>(null);
  const fallbackAppliedRef = useRef(false);
  const [locating, setLocating] = useState(false);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
  }, []);

  const renderPins = useCallback(
    (map: MapLibreMap, listingsToRender: Listing[]) => {
      clearMarkers();
      const zoom = map.getZoom();
      const clusters = clusterListings(listingsToRender, zoom);

      // Spread out pins sharing identical/near-identical coordinates so they don't stack invisibly
      const seenCoords = new Map<string, number>();

      for (const item of clusters) {
        if (item.type === 'cluster') {
          const el = buildClusterEl(item.count);
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            map.flyTo({ center: [item.lng, item.lat], zoom: Math.min(zoom + 2, 16), duration: 600 });
          });
          const marker = new Marker({ element: el, anchor: 'center' })
            .setLngLat([item.lng, item.lat])
            .addTo(map);
          markersRef.current.push(marker);
        } else {
          const l = item.listing;
          const selected = l.slug === selectedSlug;
          const el = buildPinEl(l, selected);
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            onSelectListing(l);
          });
          const coordKey = `${l.lat.toFixed(4)},${l.lng.toFixed(4)}`;
          const stackIdx = seenCoords.get(coordKey) || 0;
          seenCoords.set(coordKey, stackIdx + 1);
          const angle = stackIdx * 2.39996; // golden angle
          const r = stackIdx === 0 ? 0 : Math.min(24 + stackIdx * 6, 54);
          const offset: [number, number] = [Math.round(Math.cos(angle) * r), Math.round(Math.sin(angle) * r)];
          const marker = new Marker({ element: el, anchor: 'center', offset })
            .setLngLat([l.lng, l.lat])
            .addTo(map);
          markersRef.current.push(marker);
        }
      }
    },
    [selectedSlug, onSelectListing, clearMarkers]
  );

  const updateLandmarkVisibility = useCallback((map: MapLibreMap) => {
    const zoom = map.getZoom();
    const visible = zoom >= 11 && zoom <= 14;
    landmarkMarkersRef.current.forEach((m) => {
      const el = m.getElement();
      if (el) {
        el.style.display = visible ? 'flex' : 'none';
      }
    });
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Use key-free OpenFreeMap Positron vector style (with OSM raster fallback)
    const map = new MapLibreMap({
      container: containerRef.current,
      style: MAP_CONFIG.style,
      center: MAP_CONFIG.center,
      zoom: MAP_CONFIG.defaultZoom,
      minZoom: MAP_CONFIG.minZoom,
      maxZoom: MAP_CONFIG.maxZoom,
      maxBounds: MAP_CONFIG.bounds,
      attributionControl: false,
      fadeDuration: 150,
      pitchWithRotate: true,
      dragRotate: true,
      touchZoomRotate: true,
      maxPitch: 45,
    });

    // Smooth Google Maps-like wheel zoom
    map.scrollZoom.setWheelZoomRate(1 / 450);
    map.scrollZoom.setZoomRate(1 / 100);

    mapRef.current = map;

    // Attribution (bottom-right: compact (i) button)
    map.addControl(
      new AttributionControl({ compact: true, customAttribution: MAP_CONFIG.attribution }),
      'bottom-right'
    );

    // Place user's blue GPS dot if permission is granted, while preserving whole-city overview on first load
    map.once('load', () => {
      // Collapse MapLibre compact attribution by default so it doesn't cross over mobile bottom-left pills
      const attribEl = containerRef.current?.querySelector('.maplibregl-ctrl-attrib');
      if (attribEl) {
        attribEl.classList.remove('maplibregl-compact-show');
      }
      if (typeof navigator === 'undefined' || !navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { longitude, latitude } = pos.coords;
          if (!userMarkerRef.current) {
            const el = document.createElement('div');
            el.style.cssText = 'position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;';
            el.innerHTML = `
              <span style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(59,130,246,0.28);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
              <span style="width:14px;height:14px;border-radius:9999px;background:#2563EB;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(37,99,235,0.55);"></span>
            `;
            userMarkerRef.current = new Marker({ element: el, anchor: 'center' })
              .setLngLat([longitude, latitude])
              .addTo(map);
          } else {
            userMarkerRef.current.setLngLat([longitude, latitude]);
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });

    const applyRasterFallback = () => {
      if (fallbackAppliedRef.current) return;
      fallbackAppliedRef.current = true;
      try {
        map.setStyle(RASTER_FALLBACK_STYLE);
      } catch (err) {
        console.warn('Map fallback style error:', err);
      }
    };

    let tileErrorCount = 0;
    map.on('error', (e) => {
      const errObj = e?.error as { status?: number; message?: string } | undefined;
      const status = errObj?.status;
      const msg = errObj?.message || '';
      if (process.env.NODE_ENV === 'development') {
        console.warn('MapLibre notice:', msg || e);
      }
      // If style JSON fails or vector tiles consistently return 404/403/5xx, switch to raster fallback
      if (status === 404 || status === 403 || (status && status >= 500) || msg.includes('style')) {
        tileErrorCount += 1;
        if (tileErrorCount >= 2 || msg.includes('style')) {
          applyRasterFallback();
        }
      }
    });

    // Safety net: if map style has not loaded after 6 seconds, switch to reliable raster tiles
    const styleLoadTimeout = setTimeout(() => {
      if (!map.isStyleLoaded() && !fallbackAppliedRef.current) {
        applyRasterFallback();
      }
    }, 6000);

    let landmarksInitialized = false;
    const handleLoaded = () => {
      clearTimeout(styleLoadTimeout);
      // Add Landmark Doodles once
      if (!landmarksInitialized && FEATURES.landmarkDoodles && MAP_CONFIG.landmarks) {
        landmarksInitialized = true;
        MAP_CONFIG.landmarks.forEach((lm) => {
          const el = buildLandmarkEl(lm.name, lm.icon);
          const marker = new Marker({ element: el, anchor: 'bottom' })
            .setLngLat([lm.lng, lm.lat])
            .addTo(map);
          landmarkMarkersRef.current.push(marker);
        });
        updateLandmarkVisibility(map);
      }

      renderPins(map, listings);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('vsm:map-ready'));
      }
    };

    if (map.isStyleLoaded() || map.loaded()) {
      handleLoaded();
    } else {
      map.on('load', handleLoaded);
    }
    map.on('style.load', handleLoaded);

    // Re-cluster on zoom change and update landmarks
    map.on('zoomend', () => {
      renderPins(map, listings);
      if (FEATURES.landmarkDoodles) {
        updateLandmarkVisibility(map);
      }
    });

    // Click on empty map → deselect
    map.on('click', () => {
      onDeselectListing();
    });

    return () => {
      clearTimeout(styleLoadTimeout);
      clearMarkers();
      eventMarkersRef.current.forEach((m) => m.remove());
      eventMarkersRef.current = [];
      landmarkMarkersRef.current.forEach((m) => m.remove());
      landmarkMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-render pins when listings or selected slug changes
  useEffect(() => {
    if (mapRef.current && (mapRef.current.isStyleLoaded() || mapRef.current.loaded())) {
      renderPins(mapRef.current, listings);
    }
  }, [listings, selectedSlug, renderPins]);

  // Render or clear calendar-shaped Event pins when Show Events is toggled
  useEffect(() => {
    eventMarkersRef.current.forEach((m) => m.remove());
    eventMarkersRef.current = [];

    const map = mapRef.current;
    if (!map || !showEvents || !events.length) return;

    events.forEach((ev) => {
      if (!ev.lat || !ev.lng) return;
      const el = buildEventPinEl(ev);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectEvent?.(ev);
      });
      const marker = new Marker({ element: el, anchor: 'center' })
        .setLngLat([ev.lng, ev.lat])
        .addTo(map);
      eventMarkersRef.current.push(marker);
    });
  }, [showEvents, events, onSelectEvent]);

  // Fly to selected listing
  useEffect(() => {
    if (!selectedSlug || !mapRef.current) return;
    const listing = listings.find((l) => l.slug === selectedSlug);
    if (!listing) return;
    mapRef.current.flyTo({
      center: [listing.lng, listing.lat],
      zoom: Math.max(mapRef.current.getZoom(), 14),
      offset: [160, 0], // offset for detail card on desktop
      duration: 600,
    });
  }, [selectedSlug, listings]);

  // Coastal Tour camera animation
  useEffect(() => {
    if (!coastalTourActive || !mapRef.current) return;
    const stop = MAP_CONFIG.coastalTourStops[coastalStopIndex];
    if (!stop) return;
    mapRef.current.flyTo({
      center: [stop.lng, stop.lat],
      zoom: 13.5,
      pitch: 20,
      bearing: 15,
      duration: 1500,
    });
  }, [coastalTourActive, coastalStopIndex]);

  const handleLocateMe = useCallback(() => {
    const map = mapRef.current;
    if (!map || typeof navigator === 'undefined' || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { longitude, latitude } = pos.coords;
        if (userMarkerRef.current) {
          userMarkerRef.current.setLngLat([longitude, latitude]);
        } else {
          const el = document.createElement('div');
          el.style.cssText = 'position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;';
          el.innerHTML = `
            <span style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(59,130,246,0.28);animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
            <span style="width:14px;height:14px;border-radius:9999px;background:#2563EB;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(37,99,235,0.55);"></span>
          `;
          userMarkerRef.current = new Marker({ element: el, anchor: 'center' })
            .setLngLat([longitude, latitude])
            .addTo(map);
        }
        map.flyTo({
          center: [longitude, latitude],
          zoom: 16,
          speed: 1.4,
          curve: 1.2,
          essential: true,
        });
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  const handleResetView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: MAP_CONFIG.center,
      zoom: MAP_CONFIG.defaultZoom,
      pitch: 0,
      bearing: 0,
      speed: 1.3,
      curve: 1.2,
      essential: true,
    });
  }, []);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn({ duration: 250 });
  }, []);

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut({ duration: 250 });
  }, []);

  const handleResetNorth = useCallback(() => {
    mapRef.current?.easeTo({ bearing: 0, pitch: 0, duration: 300 });
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full bg-[#EAE6DF]">
      <div
        ref={containerRef}
        className="w-full h-full"
        role="application"
        aria-label="Vizag Startup Map"
      />
      {/* Unified, collision-free vertical map control bar */}
      <div className="absolute bottom-[74px] sm:bottom-[72px] right-3 sm:right-4 z-[1100] flex flex-col bg-white/95 backdrop-blur-md border border-[#3A0F34]/18 rounded-xl shadow-[0_6px_24px_rgba(58,15,52,0.14)] overflow-hidden">
        <button
          type="button"
          onClick={handleResetView}
          title="Reset to whole Visakhapatnam view"
          aria-label="Reset to whole Visakhapatnam view"
          className="w-9 h-9 flex items-center justify-center text-[#3A0F34] hover:bg-[#3A0F34]/8 transition-colors cursor-pointer border-b border-[#3A0F34]/12"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          title="Zoom to my exact location"
          aria-label="Zoom to my exact location"
          className="w-9 h-9 flex items-center justify-center text-[#3A0F34] hover:bg-[#3A0F34]/8 transition-colors cursor-pointer border-b border-[#3A0F34]/12 disabled:opacity-60"
        >
          <Crosshair className={`w-4 h-4 ${locating ? 'animate-spin text-blue-600' : ''}`} />
        </button>
        <button
          type="button"
          onClick={handleZoomIn}
          title="Zoom in"
          aria-label="Zoom in"
          className="w-9 h-9 flex items-center justify-center text-[#3A0F34] hover:bg-[#3A0F34]/8 transition-colors cursor-pointer border-b border-[#3A0F34]/12"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          title="Zoom out"
          aria-label="Zoom out"
          className="w-9 h-9 flex items-center justify-center text-[#3A0F34] hover:bg-[#3A0F34]/8 transition-colors cursor-pointer border-b border-[#3A0F34]/12"
        >
          <Minus className="w-4 h-4 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={handleResetNorth}
          title="Reset bearing to north"
          aria-label="Reset bearing to north"
          className="w-9 h-9 flex items-center justify-center text-[#3A0F34] hover:bg-[#3A0F34]/8 transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
