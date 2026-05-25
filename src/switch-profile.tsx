import { useEffect, useState } from "react";
import {
    List,
    ActionPanel,
    Action,
    Icon,
    Color,
    showToast,
    Toast,
    closeMainWindow,
} from "@vicinae/api";
import type { PPDState, ProfileName } from "./types";
import { closeBus, getPPDState, setProfile } from "./ppd";

// ── Profile metadata ───────────────────────────────────────────────────────

const PROFILES: {
    name: ProfileName;
    title: string;
    subtitle: string;
    icon: string;
    color: Color;
}[] = [
        {
            name: "power-saver",
            title: "Power Saver",
            subtitle: "Reduced performance, maximum battery life",
            icon: "🔋",
            color: Color.Green,
        },
        {
            name: "balanced",
            title: "Balanced",
            subtitle: "Automatic performance and efficiency",
            icon: "⚖️",
            color: Color.Blue,
        },
        {
            name: "performance",
            title: "Performance",
            subtitle: "Maximum performance, higher power consumption",
            icon: "⚡",
            color: Color.Orange,
        },
    ];

// ── Component ──────────────────────────────────────────────────────────────

export default function SwitchProfile() {
    const [state, setState] = useState<PPDState | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        getPPDState()
            .then(setState)
            .catch(async (e) => {
                await showToast({
                    style: Toast.Style.Failure,
                    title: "power-profiles-daemon error",
                    message: e.message,
                });
            })
            .finally(() => setIsLoading(false));

        return () => closeBus();
    }, []);

    // Only show profiles that ppd reports as available
    const available = PROFILES.filter(
        (p) => !state || state.profiles.some((sp) => sp.name === p.name)
    );

    const handleSwitch = async (profile: ProfileName) => {
        if (state?.activeProfile === profile) {
            await closeMainWindow();
            return;
        }

        const toast = await showToast({ style: Toast.Style.Animated, title: "Switching…" });
        try {
            await setProfile(profile);
            const meta = PROFILES.find((p) => p.name === profile)!;
            toast.style = Toast.Style.Success;
            toast.title = `${meta.icon} ${meta.title}`;
            toast.message = "Power profile applied";
            await closeMainWindow();
        } catch (e: any) {
            toast.style = Toast.Style.Failure;
            toast.title = "Failed to switch profile";
            toast.message = e.message;
        }
    };

    return (
        <List
            isLoading={isLoading}
            navigationTitle="Switch Power Profile"
            searchBarPlaceholder="Search profiles…"
        >
            {available.map((profile) => {
                const isActive = state?.activeProfile === profile.name;
                const degraded = isActive && !!state?.performanceDegraded;

                return (
                    <List.Item
                        key={profile.name}
                        icon={{ source: profile.icon }}
                        title={profile.title}
                        subtitle={
                            degraded
                                ? `${profile.subtitle} · Degraded: ${state!.performanceDegraded}`
                                : profile.subtitle
                        }
                        accessories={[
                            isActive
                                ? { text: "Active", icon: { source: Icon.Circle, tintColor: profile.color } }
                                : {},
                        ]}
                        actions={
                            <ActionPanel>
                                <Action
                                    title={isActive ? "Already Active" : `Switch to ${profile.title}`}
                                    icon={{ source: profile.icon }}
                                    onAction={() => handleSwitch(profile.name)}
                                />
                            </ActionPanel>
                        }
                    />
                );
            })}
        </List>
    );
}