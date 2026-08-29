import { create } from "zustand";
import {
  ALL_ICEBERGS,
  FALLBACK_COLONIES,
  FALLBACK_FLOW_VECTORS,
  FALLBACK_PLUMES,
  MOCK_ROUTES,
  MOCK_VESSEL,
  generateFallbackFlowField,
  type CurrentVector,
  type FlowFieldData,
  type Iceberg,
  type PlumeItem,
  type RouteOption,
  type VesselState,
  type WildlifeColony,
} from "./mockData";

export type DataStatus = "LIVE" | "FALLBACK";

export interface DataSourceReality {
  status: DataStatus;
  lastLive: string | null;
  reason: string | null;
}

export interface Layers {
  seaIce: boolean;
  icebergs: boolean;
  predictions: boolean;
  riskZones: boolean;
  route: boolean;
  vessel: boolean;
  wildlife: boolean;
  freshwaterPlume: boolean;
}

export interface KeysDown {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

interface PolarisState {
  vessel: VesselState;
  icebergs: Iceberg[];
  selectedIcebergId: string | null;
  colonies: WildlifeColony[];
  selectedColonyId: string | null;
  plumes: PlumeItem[];
  flowVectors: CurrentVector[];
  flowField: FlowFieldData | null;
  routes: RouteOption[];
  lockedRouteId: RouteOption["id"];
  routeVersion: number;
  layers: Layers;
  keys: KeysDown;
  cameraOrbiting: boolean;
  cameraDistance: number;
  orbitYaw: number;
  orbitPitch: number;
  simTimeIso: string;
  dataReality: {
    nsidc: DataSourceReality;
    byu: DataSourceReality;
    era5: DataSourceReality;
    wildlife: DataSourceReality;
    oceanSalinity: DataSourceReality;
  };
  setVessel: (partial: Partial<VesselState>) => void;
  selectIceberg: (id: string | null) => void;
  selectColony: (id: string | null) => void;
  setColonies: (colonies: WildlifeColony[]) => void;
  setPlumes: (plumes: PlumeItem[]) => void;
  setFlowVectors: (vectors: CurrentVector[]) => void;
  setFlowField: (field: FlowFieldData) => void;
  toggleLayer: (key: keyof Layers) => void;
  setKey: (key: keyof KeysDown, down: boolean) => void;
  setCameraOrbiting: (v: boolean) => void;
  setOrbit: (yaw: number, pitch: number, distance?: number) => void;
  recalculateRoute: () => void;
  lockRoute: (id: RouteOption["id"]) => void;
  tickTime: () => void;
  autoMode: boolean;
  forecastDay: number;
  destination: { lat: number; lon: number };
  alerts: { tier: string; message: string; ts: string }[];
  detections: {
    name: string;
    confidence: number;
    distanceNm: number;
    lat: number;
    lon: number;
  }[];
  setIcebergs: (icebergs: Iceberg[]) => void;
  setRoutes: (routes: RouteOption[]) => void;
  setAutoMode: (v: boolean) => void;
  setForecastDay: (d: number) => void;
  setDestination: (d: { lat: number; lon: number }) => void;
  soundOn: boolean;
  setSoundOn: (v: boolean) => void;
  pushAlert: (tier: string, message: string) => void;
  pushDetection: (d: PolarisState["detections"][number]) => void;
  setDataReality: (dataReality: Partial<PolarisState["dataReality"]>) => void;
}

const fallback = (reason: string): DataSourceReality => ({
  status: "FALLBACK",
  lastLive: null,
  reason,
});

export const usePolarisStore = create<PolarisState>((set, get) => ({
  vessel: { ...MOCK_VESSEL },
  icebergs: ALL_ICEBERGS,
  selectedIcebergId: null,
  colonies: FALLBACK_COLONIES,
  selectedColonyId: null,
  plumes: FALLBACK_PLUMES,
  flowVectors: FALLBACK_FLOW_VECTORS,
  flowField: generateFallbackFlowField(3),
  routes: MOCK_ROUTES,
  lockedRouteId: "balanced",
  routeVersion: 0,
  layers: {
    seaIce: true,
    icebergs: true,
    predictions: true,
    riskZones: true,
    route: true,
    vessel: true,
    wildlife: true,
    freshwaterPlume: true,
  },
  keys: {
    w: false,
    a: false,
    s: false,
    d: false,
    up: false,
    down: false,
    left: false,
    right: false,
  },
  cameraOrbiting: false,
  cameraDistance: 38,
  orbitYaw: 0,
  orbitPitch: 0.42,
  simTimeIso: new Date().toISOString(),
  dataReality: {
    nsidc: fallback("Phase 1 mock ice grid; NSIDC fetcher not wired"),
    byu: fallback("Phase 1 mock icebergs; BYU scrape is Phase 2"),
    era5: fallback("Phase 1 unused; no CDS key"),
    wildlife: fallback("SCAR / SO-GLOBEC census baseline"),
    oceanSalinity: fallback("Copernicus Marine / WOA23 assimilation"),
  },
  setVessel: (partial) =>
    set((s) => ({ vessel: { ...s.vessel, ...partial } })),
  selectIceberg: (id) => set({ selectedIcebergId: id }),
  selectColony: (id) => set({ selectedColonyId: id }),
  setColonies: (colonies) => set({ colonies }),
  setPlumes: (plumes) => set({ plumes }),
  setFlowVectors: (flowVectors) => set({ flowVectors }),
  setFlowField: (flowField) => set({ flowField }),
  toggleLayer: (key) =>
    set((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } })),
  setKey: (key, down) => set((s) => ({ keys: { ...s.keys, [key]: down } })),
  setCameraOrbiting: (v) => set({ cameraOrbiting: v }),
  setOrbit: (yaw, pitch, distance) =>
    set((s) => ({
      orbitYaw: yaw,
      orbitPitch: pitch,
      cameraDistance: distance ?? s.cameraDistance,
    })),
  lockRoute: (id) => set({ lockedRouteId: id }),
  recalculateRoute: () => {
    const { routes, lockedRouteId, routeVersion } = get();
    const jitter = (n: number) => (Math.random() - 0.5) * n;
    const next = routes.map((r) => {
      if (r.id !== lockedRouteId) return r;
      return {
        ...r,
        distanceNm: +(r.distanceNm + jitter(8)).toFixed(1),
        etaHours: +(r.etaHours + jitter(1.2)).toFixed(1),
        fuelMt: +(r.fuelMt + jitter(1.4)).toFixed(1),
        points: r.points.map((p, i) =>
          i === 0 || i === r.points.length - 1
            ? p
            : { lat: p.lat + jitter(0.08), lon: p.lon + jitter(0.12) }
        ),
      };
    });
    set({
      routes: next,
      routeVersion: routeVersion + 1,
      alerts: [
        ...get().alerts.slice(-40),
        {
          tier: "INFO",
          message: "Iceberg trajectory updated, route recalculating",
          ts: new Date().toISOString(),
        },
      ],
    });
  },
  tickTime: () => set({ simTimeIso: new Date().toISOString() }),
  autoMode: false,
  forecastDay: 3,
  destination: { lat: -68.72, lon: -49.55 },
  alerts: [],
  detections: [],
  soundOn: false,
  setIcebergs: (icebergs) => set({ icebergs }),
  setRoutes: (routes) => set({ routes }),
  setAutoMode: (v) => set({ autoMode: v }),
  setSoundOn: (v) => set({ soundOn: v }),
  setForecastDay: (d) => set({ forecastDay: d }),
  setDestination: (d) => set({ destination: d }),
  pushAlert: (tier, message) =>
    set((s) => ({
      alerts: [...s.alerts.slice(-40), { tier, message, ts: new Date().toISOString() }],
    })),
  pushDetection: (d) =>
    set((s) => ({ detections: [...s.detections.slice(-30), d] })),
  setDataReality: (dataReality) =>
    set((s) => ({ dataReality: { ...s.dataReality, ...dataReality } })),
}));

export const selectLockedRoute = (s: PolarisState) =>
  s.routes.find((r) => r.id === s.lockedRouteId) ?? s.routes[0];
