import { useEffect, useRef } from "react";
import { EntitlementProvider, useEntitlement } from "@/lib/EntitlementContext";
import { GeoProvider, useGeo } from "@/lib/GeoContext";
import { getPurchasePriceDisplay } from "@/lib/purchaseConfig";
import { dismissBootSplash } from "@/components/BootSplashFallback";
import { carryTenderPages, forgetTenderPage, wipeTenderPages } from "./carryOver";
import { mountSky, type SkyApi } from "./engine.js";
import "./sky.css";

function Sky() {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<SkyApi | null>(null);
  const ent = useEntitlement();
  const { geo, status, refresh: locate } = useGeo();
  const live = useRef({ ent, locate });
  live.current = { ent, locate };

  useEffect(() => {
    if (!box.current) return;
    const sky = mountSky(box.current, {
      here: true,
      member: () => {
        const e = live.current.ent;
        return {
          active: e.isMember,
          lifetime: e.isLifetimeMember,
          until: e.membershipExpiresLabel,
          price: (getPurchasePriceDisplay() || "$60").replace(/\s*(\/|per )\s*year.*/i, ""),
        };
      },
      checkout: () => live.current.ent.startPurchase(),
      redeem: (code) => live.current.ent.redeemPromo(code),
      earlier: () => window.location.assign("/station"),
      locate: () => void live.current.locate(),
      forget: forgetTenderPage,
      wipe: wipeTenderPages,
    });
    api.current = sky;
    const carried = carryTenderPages(sky.read as never, (letters) => sky.replace({ letters }));
    if (carried)
      sky.say(
        `${carried === 1 ? "Your page" : "Your pages"} from the Tender ${carried === 1 ? "is" : "are"} in the Almanac now.`,
      );
    dismissBootSplash();
    return () => {
      sky.destroy();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (geo && status !== "loading") {
      // older versions stored a made-up name when the town could not be looked up
      const named = geo.city && !/meridian|location/i.test(geo.city);
      api.current?.setHere(named ? geo.city : "Here", geo.lat, geo.lon);
    }
  }, [geo, status]);

  // what the payment page and access links used to say in banners
  const {
    purchaseJustCompleted,
    purchaseVerifyError,
    promoMessage,
    dismissPurchaseSuccess,
    dismissPurchaseVerifyError,
    dismissPromoMessage,
  } = ent;
  useEffect(() => {
    const sky = api.current;
    if (!sky) return;
    if (purchaseJustCompleted) {
      sky.go("member");
      sky.say("Thank you. Your membership is open.");
      dismissPurchaseSuccess();
    } else if (purchaseVerifyError) {
      sky.go("member");
      sky.say(purchaseVerifyError);
      dismissPurchaseVerifyError();
    } else if (promoMessage) {
      sky.go("member");
      sky.say(promoMessage);
      dismissPromoMessage();
    }
  }, [
    purchaseJustCompleted,
    purchaseVerifyError,
    promoMessage,
    dismissPurchaseSuccess,
    dismissPurchaseVerifyError,
    dismissPromoMessage,
  ]);
  useEffect(() => api.current?.refresh(), [ent.effective, ent.loading]);

  return <div ref={box} />;
}

export default function SkyApp() {
  return (
    <EntitlementProvider>
      <GeoProvider>
        <Sky />
      </GeoProvider>
    </EntitlementProvider>
  );
}
