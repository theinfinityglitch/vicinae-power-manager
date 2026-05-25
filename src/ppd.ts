import DBus from "dbus-next";
import type { PPDState, ProfileName } from "./types";

const bus = DBus.systemBus();

const PPD_SERVICE = "net.hadess.PowerProfiles";
const PPD_PATH = "/net/hadess/PowerProfiles";
const PPD_IFACE = "net.hadess.PowerProfiles";
const PROPS_IFACE = "org.freedesktop.DBus.Properties";

export async function getPPDState(): Promise<PPDState> {
    const obj = await bus.getProxyObject(PPD_SERVICE, PPD_PATH);
    const props = obj.getInterface(PROPS_IFACE);
    const all = await props.GetAll(PPD_IFACE);

    const activeProfile = all.ActiveProfile?.value ?? "balanced";
    const performanceDegraded = all.PerformanceDegraded?.value ?? "";

    const rawProfiles: any[] = all.Profiles?.value ?? [];
    const profiles = rawProfiles.map((p: any) => ({
        name: p.Profile?.value ?? p["Profile"]?.value ?? "",
        driver: p.Driver?.value ?? p["Driver"]?.value ?? "",
    }));

    return { activeProfile, profiles, performanceDegraded };
}

export async function setProfile(profile: ProfileName) {
    const obj = await bus.getProxyObject(PPD_SERVICE, PPD_PATH);
    const props = obj.getInterface(PROPS_IFACE);
    await props.Set(PPD_IFACE, "ActiveProfile", new DBus.Variant("s", profile));
}

export function closeBus() {
    bus.disconnect();
}