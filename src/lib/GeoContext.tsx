import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  askedBefore,
  guessPlace,
  locateDevice,
  moved,
  permission,
  placeFromBefore,
  savedPlace,
  savePlace,
  type Found,
  type Located,
  type Place,
} from "./place";

export type GeoCoords = Place & { city: string };
type GeoStatus = "loading" | "ready" | "denied";

type GeoContextValue = {
  geo: GeoCoords | null;
  status: GeoStatus;
  /** Asks the device again, and says what went wrong if it could not. */
  refresh: () => Promise<Located>;
  choose: (place: Found) => void;
  setManualLocation: (lat: number, lon: number, city: string) => Promise<void>;
};

const GeoContext = createContext<GeoContextValue | null>(null);

export function GeoProvider({ children }: { children: React.ReactNode }) {
  const [place, setPlace] = useState<Place | null>(null);
  const [status, setStatus] = useState<GeoStatus>("loading");
  // the newest answer wins: a slow device never overrules a place somebody has since chosen
  const turn = useRef(0);
  const now = useRef<Place | null>(null);
  const checked = useRef(0);

  const put = useCallback((p: Place, s: GeoStatus = "ready") => {
    now.current = p;
    savePlace(p);
    setPlace(p);
    setStatus(s);
  }, []);
  const choose = useCallback(
    (p: Found) => {
      turn.current++;
      put({ ...p, kind: "chosen" });
    },
    [put],
  );
  const refresh = useCallback(async (): Promise<Located> => {
    const mine = ++turn.current;
    const r = await locateDevice();
    checked.current = Date.now();
    if (mine !== turn.current) return now.current ? { place: now.current } : r;
    if ("place" in r) put(r.place);
    return r;
  }, [put]);

  useEffect(() => {
    let gone = false;
    // someone who lets the app see where they are should not have to tell it when they travel
    const follow = async () => {
      if (now.current?.kind === "chosen" || (await permission()) !== "granted") return;
      const mine = turn.current;
      const r = await locateDevice();
      checked.current = Date.now();
      if (gone || mine !== turn.current || !("place" in r)) return;
      const was = now.current;
      if (!was || was.kind === "guess" || was.name === "Here" || moved(was, r.place)) put(r.place);
    };
    void (async () => {
      const kept = savedPlace();
      if (kept) {
        put(kept);
        return follow();
      }
      const mine = turn.current;
      const before = await placeFromBefore();
      if (gone || mine !== turn.current) return;
      if (before) {
        put(before);
        return follow();
      }
      const p = await permission();
      if (gone) return;
      if (p !== "denied" && (p === "granted" || !askedBefore()))
        void refresh().then((r) => {
          if (!gone && "why" in r && now.current?.kind === "guess") setStatus("denied");
        });
      // a sky to stand under in the meantime, marked as a guess
      const g = await guessPlace();
      if (!gone && !now.current) put(g, p === "denied" ? "denied" : "ready");
    })();
    const back = () => {
      if (document.visibilityState === "visible" && Date.now() - checked.current > 18e5) {
        checked.current = Date.now();
        void follow();
      }
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", back);
    };
  }, [put, refresh]);

  const value = useMemo(
    () => ({
      geo: place && { ...place, city: place.name },
      status,
      refresh,
      choose,
      setManualLocation: async (lat: number, lon: number, city: string) =>
        choose({ name: city, region: "", lat, lon, zone: place?.zone ?? "UTC" }),
    }),
    [place, status, refresh, choose],
  );

  return <GeoContext.Provider value={value}>{children}</GeoContext.Provider>;
}

export function useGeo(): GeoContextValue {
  const ctx = useContext(GeoContext);
  if (!ctx) throw new Error("useGeo requires GeoProvider");
  return ctx;
}
