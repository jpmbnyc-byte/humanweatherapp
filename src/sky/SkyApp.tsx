import { useEffect, useRef } from "react";
import { applyAccountMembership, clearAccountMembership } from "@/lib/entitlement";
import { EntitlementProvider, useEntitlement } from "@/lib/EntitlementContext";
import { GeoProvider, useGeo } from "@/lib/GeoContext";
import { getPurchasePriceDisplay } from "@/lib/purchaseConfig";
import { dismissBootSplash } from "@/components/BootSplashFallback";
import { carryTenderNotes, carryTenderPages, forgetTenderPage, wipeTenderPages } from "./carryOver";
import { accountSheet, dropKey, fetchMe, sync, type Me } from "./account";
import { mountSky, type SkyApi, type SkyLetter } from "./engine.js";
import { latestEssay } from "./latestEssay";
import "./sky.css";

function Sky() {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<SkyApi | null>(null);
  const ent = useEntitlement();
  const { geo, status, refresh: locate } = useGeo();
  const live = useRef({ ent, locate });
  live.current = { ent, locate };

  const me = useRef<Me>({ on: false });

  useEffect(() => {
    if (!box.current) return;
    let gone = false;
    const reload = async () => {
      const next = await fetchMe();
      if (gone) return next;
      me.current = next;
      if (next.membership && (await applyAccountMembership(next.membership))) {
        await live.current.ent.refresh();
      }
      api.current?.refresh();
      return next;
    };
    const left = async () => {
      await clearAccountMembership();
      await live.current.ent.refresh();
      await reload();
    };
    const keepSafe = () => {
      const email = me.current.email;
      if (email && api.current) void sync(api.current, email);
    };
    const sky = mountSky(box.current, {
      here: true,
      member: () => {
        const e = live.current.ent;
        return {
          active: e.isMember,
          lifetime: e.isLifetimeMember,
          trialEnds:
            e.effective === "trial" && e.trialEnds
              ? e.trialEnds.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })
              : null,
          until: e.membershipExpiresLabel,
          signedIn: me.current.email,
          price: (getPurchasePriceDisplay() || "$60").replace(/\s*(\/|per )\s*year.*/i, ""),
        };
      },
      isOpen: () => live.current.ent.effective !== "lapsed",
      trialLine: () => live.current.ent.footline,
      checkout: () => live.current.ent.startPurchase(),
      redeem: (code) => live.current.ent.redeemPromo(code),
      there: (at: string) =>
        fetch(`/api/there?at=${at}`, { signal: AbortSignal.timeout(8000) })
          .then((r) => r.json())
          .then((r) => r.now),
      oldMarks: () => import("./oldMarks").then((m) => m.oldMarks()),
      bible: () => import("./bible").then((m) => m.openBible()),
      locate: () => void live.current.locate(),
      forget: forgetTenderPage,
      wipe: () => {
        wipeTenderPages();
        void import("./oldMarks").then((m) => m.forgetMementos()).catch(() => {});
        // Erasing this phone must not bring the letters back from the backup, or empty it.
        void dropKey();
      },
      onKeep: keepSafe,
      account: (sky) => accountSheet(sky, () => me.current, reload, left),
      canSignIn: () => me.current.on,
      memberExtra: () =>
        me.current.on ? "A locked backup of your letters, to open on another phone" : "",
      privacy: () =>
        me.current.email && me.current.backup
          ? "Nobody reads this. It is locked on this phone before it is backed up, and the app does not score it or interpret it."
          : "Nobody reads this. It stays in this browser, and the app does not score it or interpret it.",
    });
    api.current = sky;
    const put = (letters: SkyLetter[]) => sky.replace({ letters });
    const carried = carryTenderPages(sky.read, put) + carryTenderNotes(sky.read, put);
    if (carried)
      sky.say(
        `${carried === 1 ? "Your page" : "Your pages"} from the Tender ${carried === 1 ? "is" : "are"} in the Almanac now.`,
      );
    dismissBootSplash();
    void reload().then(keepSafe);
    void latestEssay().then((e) => {
      if (e && !gone) sky.setEssay(e);
    });
    return () => {
      gone = true;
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
