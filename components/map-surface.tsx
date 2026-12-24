"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { Minus, Plus, LocateFixed, Box, Navigation } from "lucide-react";
import type { Point } from "@/data/projects";
import { projector, type Camera, type Span, cityZoom, origin } from "@/lib/camera";
import { addDetail, baseStyle, corridorSource } from "@/lib/map-style";

type Props = {
  focus?: Point;
  level?: number;
  routes?: Parameters<typeof corridorSource>[0];
  onPick?: (p: Point) => void;
  /** Like onPick, for maps that can also be explored: keeps the 3D and compass controls. */
  onPress?: (p: Point) => void;
  /** Degrees of longitude and latitude to fit when no level is given. */
  span?: Span;
  /** Starting tilt. Defaults to 48 degrees, or overhead when picking a point. */
  tilt?: number;
  /** Change this to fly back to `focus` after the reader has moved the map. */
  trip?: number;
  children: (project: (p: Point) => Point, camera: Camera) => React.ReactNode;
};
export function MapSurface({
  focus = origin,
  level,
  onPick,
  onPress,
  span,
  tilt,
  trip = 0,
  children,
  routes,
}: Props) {
  const press = onPick ?? onPress;
  const pitch = tilt ?? (onPick ? 0 : 48);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const drag = useRef<{ x: number; y: number; camera: Camera } | null>(null);
  const initial = useRef({ focus, level, span, pitch });
  const [camera, setCamera] = useState<Camera>({
    center: focus,
    pitch,
    zoom: level ?? 10,
    width: 0,
    height: 0,
  });
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [detailError, showDetailError] = useState(false);
  const [home, setHome] = useState(true);
  const [fx, fy] = focus;
  const { project, unproject, imageStyle } = projector(camera);
  useEffect(() => {
    const el = container.current!;
    const { focus, level, span, pitch } = initial.current;
    let disposed = false;
    const size = () => ({ width: el.clientWidth, height: el.clientHeight });
    const defaultZoom = () => level ?? cityZoom(el.clientWidth, el.clientHeight, span);
    const observer = new ResizeObserver(() => {
      if (map.current) map.current.resize();
      else setCamera((c) => ({ ...c, ...size(), zoom: c.width ? c.zoom : defaultZoom() }));
    });
    observer.observe(el);
    async function setup() {
      try {
        if (!document.createElement("canvas").getContext("webgl2")) {
          setFlat(true);
          return;
        }
        const { Map } = await import("maplibre-gl");
        if (disposed) return;
        const m = new Map({
          container: el,
          style: baseStyle,
          center: focus,
          zoom: defaultZoom(),
          pitch,
          attributionControl: false,
          dragRotate: false,
          touchPitch: false,
          keyboard: false,
          maxBounds: [
            [66.71, 24.727],
            [67.41, 25.165],
          ],
          maxZoom: 17,
          minZoom: 8,
          fadeDuration: 0,
        });
        map.current = m;
        m.touchZoomRotate.disableRotation();
        let detail = false;
        const sync = () => {
          if (disposed) return;
          setCamera({
            ...size(),
            center: m.getCenter().toArray(),
            zoom: m.getZoom(),
            pitch: m.getPitch(),
          });
          loadDetail();
        };
        const loadDetail = () => {
          if (disposed || detail || m.getZoom() < 13 || !m.isStyleLoaded()) return;
          detail = true;
          addDetail(m);
        };
        // A move can end before the base style is ready, so check again once the map settles.
        m.on("idle", loadDetail);
        m.on("move", sync);
        m.on("resize", sync);
        m.on("dragstart", () => setHome(false));
        m.on("pitchend", () => {
          if (m.getLayer("buildings")) {
            for (const layer of ["buildings", "detail-blocks", "ribbons"])
              if (m.getLayer(layer))
                m.setLayoutProperty(layer, "visibility", m.getPitch() === 0 ? "none" : "visible");
          }
        });
        m.on("zoomstart", (e) => {
          if (e.originalEvent) setHome(false);
        });
        m.once("load", () => {
          sync();
          setReady(true);
        });
        m.on("error", (e) => {
          if (!("sourceId" in e)) return;
          if (e.sourceId === "osm" || e.sourceId === "satellite") showDetailError(true);
          if (e.sourceId === "overview") {
            setFlat(true);
            setReady(false);
          }
        });
        sync();
      } catch {
        if (!disposed) setFlat(true);
      }
    }
    setup();
    return () => {
      disposed = true;
      observer.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (!ready || !routes) return;
    const source = map.current?.getSource<import("maplibre-gl").GeoJSONSource>("corridors");
    source?.setData(corridorSource(routes));
  }, [ready, routes]);
  const move = useCallback(
    (center: Point, zoom: number, pitch: number) => {
      if (map.current && !flat) {
        map.current.easeTo({
          center,
          zoom,
          pitch,
          duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 460,
        });
      } else setCamera((c) => ({ ...c, center, zoom: Math.min(16, Math.max(8, zoom)), pitch }));
    },
    [flat],
  );
  const { width, height } = camera;
  const target = level ?? cityZoom(width, height, span);
  useEffect(() => {
    if (!width || !home) return;
    const frame = requestAnimationFrame(() => move([fx, fy], target, initial.current.pitch));
    return () => cancelAnimationFrame(frame);
    // `ready` is here because the view can change while MapLibre is still loading.
  }, [fx, fy, target, width, home, move, trip, ready]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setHome(true));
    return () => cancelAnimationFrame(frame);
  }, [fx, fy, level, trip]);
  function reset() {
    setHome(true);
    move(focus, target, initial.current.pitch);
  }
  function zoom(by: number) {
    setHome(false);
    move(camera.center, camera.zoom + by, camera.pitch);
  }
  const picking = !!onPick;
  return (
    <>
      <div
        className={"surface" + (picking ? " picking" : "")}
        ref={container}
        style={{ opacity: ready && !flat ? 1 : 0 }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, camera };
          if (flat) e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !flat || !e.buttons) return;
          setHome(false);
          const [lng, lat] = projector(d.camera).unproject(
            width / 2 + d.x - e.clientX,
            height / 2 + d.y - e.clientY,
          );
          setCamera((c) => ({
            ...c,
            center: [Math.min(67.36, Math.max(66.77, lng)), Math.min(25.12, Math.max(24.75, lat))],
          }));
        }}
        onPointerCancel={() => (drag.current = null)}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!press || !d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
          const box = e.currentTarget.getBoundingClientRect();
          const p =
            map.current && !flat
              ? map.current.unproject([e.clientX - box.left, e.clientY - box.top]).toArray()
              : unproject(e.clientX - box.left, e.clientY - box.top);
          press(p);
        }}
      />
      {!width && <div className="skeleton absolute inset-0" />}
      {!!width && (!ready || flat) && <div className="static-map" style={imageStyle} />}
      {!!width && children(project, camera)}
      <div className="map-controls">
        <div>
          <button onClick={() => zoom(1)} type="button" aria-label="Zoom in">
            <Plus />
          </button>
          <button onClick={() => zoom(-1)} type="button" aria-label="Zoom out">
            <Minus />
          </button>
        </div>
        <button onClick={reset} type="button" aria-label="Recenter map" title="Recenter">
          <LocateFixed />
        </button>
        {!picking && (
          <button
            type="button"
            aria-pressed={camera.pitch > 0}
            title="Toggle 3D buildings and perspective"
            aria-label="Toggle 3D view"
            onClick={() => {
              setHome(false);
              move(camera.center, camera.zoom, camera.pitch ? 0 : 48);
            }}
          >
            <Box />
            3D
          </button>
        )}
      </div>
      {!picking && (
        <div className="compass">
          <span>N</span>
          <Navigation size={18} fill="white" />
        </div>
      )}
      {detailError && camera.zoom >= 13 && <span className="offline">Local map only</span>}
      <details className="credits">
        <summary aria-label="Map credits">i</summary>
        <span>
          <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
            OpenFreeMap
          </a>{" "}
          · <a href="https://openmaptiles.org/">OpenMapTiles</a> ·{" "}
          <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
          {process.env.NEXT_PUBLIC_MAPBOX_TOKEN && " · © Mapbox"}
        </span>
      </details>
    </>
  );
}
