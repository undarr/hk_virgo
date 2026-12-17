import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import DistrictAtlas from './DistrictAtlas';
import { StreetArrival } from './Landmarks';
import engravings from './atlas/engravings.webp';
import { atlasFrame, overviewCentre, overviewZoom } from './atlas';
import { streetLayer, streetBounds } from './streetLayer';
import { Compass } from './Compass';
import { walkingRoute } from './walking.js';
import walkwaySource from './atlas/walkways.json?url';
import './atlas.css';
import { ORANGE_BOUNDARY, INITIAL_TASKS, fenceMetrics, taskPolygons, getCentroid } from './district.js';

// This renderer only receives location fixes. No location provider, task
// completion or entry callbacks are exposed to any of the atlas controls.
export default function ExplorationMap(props) {
  if (!props.inside) {
    return <OutsideMap {...props}/>;
  }
  // A change of gate must also clear any old street view / preview selection.
  return <Explorer key={String(props.stationsOpen)} {...props}/>;
}

function OutsideMap(props) {
  const [frame,setFrame] = useState(null);
  const mapRef = useRef(null);
  const overview = ()=>mapRef.current?.setView(getCentroid(ORANGE_BOUNDARY),15,{animate:false});
  return <>
    <StreetMap {...props} mapRef={mapRef} onFrame={setFrame}/>
    <Compass {...props} dot={frame?.place([props.coords.lat,props.coords.lon])}/>
    {!props.teaching && <button className="map-overview" onClick={overview}>全區</button>}
    {props.children(null,false,{})}
  </>;
}

function Explorer(props) {
  const {coords,taskcomplete,updating,active,onMapTouch,teaching} = props;
  const [showStreets,setShowStreets] = useState(!!props.initialRoute);
  const street = showStreets && !teaching;
  const [focus,setFocus] = useState(null);
  const mapRef = useRef(null);
  const [frame,setFrame] = useState(null);
  // On a cold connection the GPS and controls can be ready well before the
  // sprite. Never spend the one-shot arrival effect on an empty cut-out.
  const [printed,setPrinted]=useState(false);
  useEffect(()=>{
    let current=true;
    const image=new Image();
    const ready=()=>{if (current) setPrinted(true);};
    image.src=engravings;
    if (image.decode) image.decode().then(ready,ready);
    else if (image.complete) ready();
    else image.onload=image.onerror=ready;
    return ()=>{current=false;};
  },[]);
  const dot = frame?.place([coords.lat,coords.lon]);
  const unlocked=props.stationsOpen;
  const [goal,setGoal]=useState(props.initialRoute ?? null);
  const route=useMemo(()=>goal && !updating ? walkingRoute(coords,goal.id) : null,[coords,goal,updating]);
  const controls={
    walk:unlocked && !teaching ? station=>{
      select(null);
      setGoal({...station});
      setShowStreets(true);
    } : null,
    goal, route, walkwaySource, preview:focus,
    cancel(){ setGoal(null); },
  };
  const detail=!street && !!focus;
  const selectedEntry = props.entryFor(focus?.id ?? goal?.id);
  // Swapping renderers while standing still is not a new arrival.
  const [carried,setCarried] = useState(null);
  if (carried && active!==carried) setCarried(null);
  // A preview must not hide the entry button after walking to a different stop.
  if (focus && active && active!==carried) setFocus(null);
  const arriving = !!active && active!==carried;
  const streetStop=street && active && frame?.landmarks.find(s=>s.id===active);

  function select(station) {
    onMapTouch?.();
    setCarried(active);
    setFocus(station);
    if (station) setGoal(null);
  }
  function locate() {
    select(null);
    setShowStreets(true);
    mapRef.current?.setView([coords.lat,coords.lon],17,{animate:false}).fire('followuser');
  }
  function toggleMap() {
    if (street) {
      setFocus(null);
    } else setCarried(active);
    setShowStreets(!street);
    onMapTouch?.();
  }
  return <>
    <StreetMap {...props} inside goal={goal} route={route} target={street ? focus : null} mapRef={mapRef} arriving={arriving}
      atlas={!street} covered={detail || (!street && !unlocked)} onFrame={setFrame}/>
    {!street && frame && <DistrictAtlas dot={dot} stations={frame.landmarks}
      completed={taskcomplete} unlocked={unlocked} entryId={selectedEntry} active={active} arriving={arriving && printed}
      focus={focus} select={select} teaching={teaching}/>}
    {streetStop && <StreetArrival key={active} station={streetStop} dot={dot} arriving={arriving && printed} onPress={onMapTouch}/>}
    {!teaching && <button className="map-overview" onClick={()=>{select(null);mapRef.current?.fire('overview');}}>全區</button>}
    <Compass coords={coords} dot={dot} hidden={detail} teaching={teaching} updating={updating}/>
    {!teaching && <div className="atlas-tools">
      <button type="button" aria-label={street?'探索圖':'街道圖'} onClick={toggleMap}>
        <svg viewBox="0 0 32 32" aria-hidden="true" strokeWidth="2.1">
          {street ? <>
            <circle cx="16" cy="16" r="13"/>
            <path d="M23 8L19 19 8 24 13 13Z"/>
            <path d="M23 8L19 19 13 13Z" fill="currentColor"/>
          </> : <>
            <path d="M14 5H5Q2.5 5 2.5 7.5V26Q2.5 28.5 5 28.5H26Q28.5 28.5 28.5 26V17"/>
            <path d="M3 23L14 13M8 5L18 28M15 22L28 19M21 21L24 28" strokeWidth="1.7"/>
            <path fill="currentColor" stroke="none" fillRule="evenodd"
              d="M22.5 1a7.5 7.5 0 0 0-7.5 7.5c0 3.7 4.6 8.3 7.5 11.3C25.4 16.8 30 12.2 30 8.5A7.5 7.5 0 0 0 22.5 1Zm0 4.5a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z"/>
          </>}
        </svg>
      </button>
      <button type="button" aria-label="我的位置" disabled={updating} onClick={locate}>
        <svg viewBox="0 0 24 24" aria-hidden="true" strokeWidth="1.7">
          <circle cx="12" cy="12" r="7.8"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>
          <path d="M12 1V5M12 19V23M1 12H5M19 12H23"/>
        </svg>
      </button>
    </div>}
    {props.children(selectedEntry, !!focus, controls)}
  </>;
}

const demo = import.meta.env.MODE === 'demo';
function StreetMap({ coords, taskcomplete, stationsOpen, inside, active, updating, onMapTouch, target, mapRef, atlas, covered, onFrame, arriving, goal, route }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const orangePolyRef = useRef(null);
  const taskGroupRef = useRef(null); // Dedicated Leaflet LayerGroup for tasks

  const syncMapState = useEffectEvent((map) => {
    if (!map || !taskGroupRef.current) return;
    if (orangePolyRef.current) {
      orangePolyRef.current.setStyle({
        fillColor: (inside && !stationsOpen) ? '#ffbf32' : '#b94116',
        fillOpacity: (inside && stationsOpen) ? 0 : 0.16,
      });
    }

    taskGroupRef.current.clearLayers();

    // If outside orange area, do not draw tasks
    if (!inside) {
      return;
    }

    if (stationsOpen) {
      Object.entries(INITIAL_TASKS).forEach(([taskId, task]) => {
        const taskCoords = taskPolygons[taskId];
        const userInTask = active === task.id;
        const isComplete = taskcomplete[taskId];

        const [strokeColor,fillColor] = userInTask ? ['#bd5704','#ffe743']
          : isComplete ? ['#2e7d32','#81c784'] : ['#ff6600','#ffa500'];

        // A round stroke around the original footprint shows the extra reach.
        const scale=156543.034*Math.cos(taskCoords[0][0]*Math.PI/180)/(2**map.getZoom());
        L.polygon(taskCoords,{
          className: 'station-reach reach-'+taskId+(userInTask?' in-range':''),
          color:strokeColor, opacity:.18, fill:false, interactive:false,
          lineJoin:'round', smoothFactor:0, weight:2*fenceMetrics(taskCoords).buffer/scale,
        }).addTo(taskGroupRef.current);
        // Draw task polygon
        const poly = L.polygon(taskCoords, {
          className: 'station-zone zone-'+taskId+(userInTask?' street-arrival':''),
          smoothFactor: 0,
          color: strokeColor,
          weight: 3,
          fillColor: fillColor,
          fillOpacity: 0.32,
        });

        poly.on('click', () => {
          onMapTouch?.();
          const originalWeight = 3;
          poly.setStyle({ weight: 5 });
          setTimeout(() => { if (mapInstanceRef.current) poly.setStyle({ weight: originalWeight }); }, 420);
        });
        if (!userInTask) {
          poly.bindTooltip(task.label,{
            permanent: task.id===target?.id && !updating, direction:'top', className:'station-tooltip', opacity:1,
          });
        }
        taskGroupRef.current.addLayer(poly);
        poly.bringToFront(); // Ensure it renders above the orange boundary
      });
    }
  });

  const initial = useRef({inside});
  const manual = useRef(false);

  const align = useEffectEvent(map => {
    if (!inside || !coords) return;
    const point = [coords.lat,coords.lon];
    const {x,y}=map.latLngToContainerPoint(point);
    const size=map.getSize();
    const offscreen=x<size.x*.055 || x>size.x*.945 || y<size.y*.19 || y>size.y*.81;
    if (manual.current) {
      // A simulated walk can resume after inspecting a distant street.
      // Only a step outside the visible map resumes follow, never a toggle.
      if (!demo || !offscreen) return;
      manual.current=false;
    }
    // Limit the offset near the edge, then naturally recover the district
    // frame on the way back. Explicit pans and zooms remain untouched.
    if (map.getZoom()===map.getMinZoom()) {
      const delta=map.project(point).subtract(map.project(overviewCentre));
      const beyond=(d,span)=>Math.sign(d)*Math.max(0,Math.abs(d)-span);
      const pan=L.point(beyond(delta.x,size.x*.43),beyond(delta.y,size.y*.30));
      const centre=map.unproject(map.project(overviewCentre).add(pan));
      if (map.latLngToContainerPoint(centre).distanceTo(size.divideBy(2))>1)
        map.panTo(centre,{animate:false});
    } else if (offscreen) {
      map.panTo(point,{animate:false});
    }
  });

  useLayoutEffect(() => {
    const el=mapContainerRef.current;
    if (!el) return;
    const {inside:district}=initial.current;
    const map = L.map(el, {
      zoomControl:false, attributionControl:true, fadeAnimation:false,
      zoomAnimation:false, inertia:false, zoomSnap:district?0:1, minZoom:15, maxZoom:19,
      maxBounds:streetBounds, maxBoundsViscosity:1,
    });
    const overview=()=>{
      const zoom=overviewZoom(map.getSize().x);
      map.setMinZoom(zoom);
      map.setView(overviewCentre,zoom,{animate:false});
      manual.current=false;
    };
    if (district) overview();
    else map.setView(getCentroid(ORANGE_BOUNDARY),15);
    if (mapRef) {
      mapRef.current = map;
      map.on('dragstart zoomstart',()=>{manual.current=true;});
      map.on('followuser',()=>{manual.current=false;});
      map.on('overview',overview);
    }
    map.attributionControl.setPrefix(false);
    streetLayer(map);

    // 1. Base Orange Boundary
    const orangePoly = L.polygon(ORANGE_BOUNDARY, {
      className:'district-border', color: '#8f340c',
      weight: 2.5,
      fillColor: '#ffbf32',
      fillOpacity: 0,
    }).addTo(map);
    orangePolyRef.current = orangePoly;

    // 2. Task LayerGroup (Rendered above the base map)
    const taskGroup = L.layerGroup().addTo(map);
    taskGroupRef.current = taskGroup;

    mapInstanceRef.current = map;
    const refresh=()=>{
      if (!onFrame) return;
      const frame=atlasFrame(map);
      if (!frame) return;
      onFrame(frame);
    };
    map.on('move resize',refresh);
    refresh();
    const resize = new ResizeObserver(() => {
      const oldSize=map.getSize();
      const atOverview=district && map.getZoom()===map.getMinZoom() && !manual.current;
      map.invalidateSize({animate:false});
      if (!oldSize.equals(map.getSize()) && district) {
        if (atOverview) overview();
        else map.setMinZoom(overviewZoom(map.getSize().x));
        align(map);
        refresh();
      }
    });
    resize.observe(el);

    return () => {
      resize.disconnect();
      if (mapRef) mapRef.current=null;
      map.off('move resize',refresh);
      map.remove();
      taskGroupRef.current = null;
      mapInstanceRef.current = null;
    };
  }, [mapRef,onFrame]);

  // Never fit on a location update or a map switch. GPS fixes redraw the
  // route but preserve a pan or zoom the player made while walking.
  const framedGoal=useRef(null);
  useLayoutEffect(()=>{
    const map=mapInstanceRef.current;
    if (!goal) framedGoal.current=null;
    if (!map || !route?.points.length) return;
    const layer=L.layerGroup().addTo(map);
    const draw=(color,weight)=>L.polyline(route.points,{color,weight,interactive:false,
      className:'walking-path',smoothFactor:0,pane:'shadowPane'}).addTo(layer);
    draw('#fff6ce',8);
    draw('#075e68',4);
    const icon=L.divIcon({className:'walking-end',iconSize:[24,27],iconAnchor:[2,26],
      html:'<svg viewBox="0 0 24 27"><path d="M2 26V2H22L16 9L22 16H2" fill="#075e68" stroke="#fff6ce" stroke-width="2"/></svg>'});
    L.marker(route.points.at(-1),{icon,interactive:false,keyboard:false}).addTo(layer);
    if (framedGoal.current!==goal) {
      const size=map.getSize();
      map.fitBounds([[coords.lat,coords.lon],...route.points],{maxZoom:18,animate:false,
        paddingTopLeft:[size.x*.16,size.y*.24],paddingBottomRight:[size.x*.16,size.y*.25]});
      framedGoal.current=goal;
      manual.current=false;
    }
    return ()=>layer.remove();
  },[route,goal,coords]);

  // Only an explicit postcard selection fits a route. The ordinary switch
  // above never recreates the map or changes its centre or zoom.
  const showTarget=useEffectEvent((map,station)=>{
    const size=map.getSize();
    map.fitBounds([[coords.lat,coords.lon],station.centre],{maxZoom:17,animate:false,
      paddingTopLeft:[size.x*.15,size.y*.25],paddingBottomRight:[size.x*.15,size.y*.23]});
    manual.current=true;
  });
  useLayoutEffect(()=>{
    if (target && mapInstanceRef.current) showTarget(mapInstanceRef.current,target);
  },[target]);

  useLayoutEffect(() => {
    const map=mapInstanceRef.current;
    if (!map || !coords) return;
    align(map);
  }, [coords,inside]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const redraw = () => syncMapState(map);
    redraw();
    map.on('zoomend',redraw);
    return () => { map.off('zoomend',redraw); };
  }, [inside,active,taskcomplete,stationsOpen,updating,target]);

  return <div ref={mapContainerRef} className="map-frame" data-arriving={arriving}
    data-atlas={!!atlas} inert={!!covered} data-stale={!!updating} style={{ zIndex: 0 }} />;
}
