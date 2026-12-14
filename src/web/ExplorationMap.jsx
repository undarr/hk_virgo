import { useEffect, useEffectEvent, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ORANGE_BOUNDARY, INITIAL_TASKS, withinFence, taskPolygons, locationStatus, getCentroid } from './district.js';

/**
 * OpenStreetMap Component with Tasks and Dynamic Shading
 */
export default function ExplorationMap({ coords, taskcomplete, onMapTouch }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const orangePolyRef = useRef(null);
  const taskGroupRef = useRef(null); // Dedicated Leaflet LayerGroup for tasks

  const syncMapState = useEffectEvent((map, currentCoords) => {
    if (!map || !currentCoords || !taskGroupRef.current) return;
    const userPt = [currentCoords.lat, currentCoords.lon];

    // 1. Move User GPS Dot
    if (markerRef.current) {
      markerRef.current.setLatLng(userPt);
    }

    // 2. Check if user is inside orange boundary
    const {inside:isInsideOrange,activeTask} = locationStatus(currentCoords,taskcomplete[9]);
    if (orangePolyRef.current) {
      orangePolyRef.current.setStyle({
        fillColor: (isInsideOrange && !taskcomplete[9]) ? '#ffeb3b' : '#c2185b',
        fillOpacity: (isInsideOrange && taskcomplete[9]) ? 0 : 0.35,
      });
    }

    // 3. Clear existing task layers before re-drawing
    taskGroupRef.current.clearLayers();

    // If outside orange area, do not draw tasks
    if (!isInsideOrange) {
      return;
    }

    // 4. Render all 8 tasks inside taskGroup
    if (taskcomplete[9]) {
      Object.entries(INITIAL_TASKS).forEach(([taskId, task]) => {
        const taskCoords = taskPolygons[taskId];
        const userInTask = activeTask?.id === task.id;
        const isComplete = taskcomplete[taskId];

        let strokeColor, fillColor, badgeClass, dotClass;

        if (isComplete) {
          strokeColor = '#2e7d32';
          fillColor = '#81c784';
          badgeClass = 'green-badge-inner';
          dotClass = 'green-badge-dot';
        } else if (userInTask) {
          strokeColor = '#f57f17';
          fillColor = '#ffeb3b';
          badgeClass = 'yellow-badge-inner';
          dotClass = 'yellow-badge-dot';
        } else {
          strokeColor = '#ff6600';
          fillColor = '#ffa500';
          badgeClass = null;
        }

        // Draw task polygon
        const poly = L.polygon(taskCoords, {
          color: strokeColor,
          weight: 3,
          fillColor: fillColor,
          fillOpacity: 0.6,
        });

        poly.on('click', () => {
          onMapTouch?.();
          const originalWeight = 3;
          poly.setStyle({ weight: 5 });
          setTimeout(() => { if (mapInstanceRef.current) poly.setStyle({ weight: originalWeight }); }, 420);
        });
        taskGroupRef.current.addLayer(poly);
        poly.bringToFront(); // Ensure it renders above the orange boundary

        // Centroid badge if user is inside this specific task
        if (userInTask) {
          const centroid = getCentroid(taskCoords);
          const badgeHtml = `
            <div class="task-badge-wrapper">
              <div class="${badgeClass}">
                <span class="${dotClass}"></span>
                <span>${task.label}</span>
              </div>
            </div>
          `;
          const badgeIcon = L.divIcon({
            className: 'task-yellow-badge',
            html: badgeHtml,
            iconSize: [0, 0],
          });

          const badgeMarker = L.marker(centroid, { icon: badgeIcon, keyboard: true });
          badgeMarker.on('click', () => {
            onMapTouch?.();
            const badgeEl = badgeMarker.getElement()?.querySelector('.task-badge-wrapper');
            if (!badgeEl) return;
            badgeEl.classList.remove('hkv-marker-touched');
            void badgeEl.offsetWidth;
            badgeEl.classList.add('hkv-marker-touched');
          });
          taskGroupRef.current.addLayer(badgeMarker);
        }
      });
    }
  });

  const initial = useRef(coords);

  // Map Initialization
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const userPt = [initial.current.lat, initial.current.lon];
    const isInsideOrange = withinFence(userPt, ORANGE_BOUNDARY);

    // Zoom level 15 ensures the ~1km orange zone fits on mobile screen
    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: true,
    }).setView(isInsideOrange ? userPt : getCentroid(ORANGE_BOUNDARY), 15);
    map.attributionControl.setPrefix(false);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      minZoom: 15,
      maxZoom: 19,
    }).addTo(map);

    // 1. Base Orange Boundary
    const orangePoly = L.polygon(ORANGE_BOUNDARY, {
      color: '#800020',
      weight: 3,
      fillColor: '#ffeb3b', //'#c2185b', //#ffa500
      fillOpacity: isInsideOrange ? 0 : 0.35,
    }).addTo(map);
    orangePolyRef.current = orangePoly;

    // 2. Task LayerGroup (Rendered above the base map)
    const taskGroup = L.layerGroup().addTo(map);
    taskGroupRef.current = taskGroup;

    // 3. User GPS Marker
    const gpsIcon = L.divIcon({
      className: 'live-gps-marker',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
    const marker = L.marker(userPt, { icon: gpsIcon }).addTo(map);
    markerRef.current = marker;
    mapInstanceRef.current = map;

    // Force Leaflet to recalculate container bounds after flex layout stabilizes
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(mapContainerRef.current);

    return () => {
      resize.disconnect();
      map.remove();
      taskGroupRef.current = null;
      mapInstanceRef.current = null;
    };
  }, []);

  // Update on GPS movement
  useEffect(() => {
    if (!mapInstanceRef.current || !coords) return;
    const point = [coords.lat, coords.lon];
    const map = mapInstanceRef.current;
    if (withinFence(point, ORANGE_BOUNDARY) && !map.getBounds().pad(-0.15).contains(point)) {
      map.panTo(point, { animate: false });
    }
    syncMapState(mapInstanceRef.current, coords);
  }, [coords]);

  return <div ref={mapContainerRef} className="map-frame" style={{ zIndex: 0 }} />;
}
