import { useEffect, useState } from "react";
import {
    Detail,
    ActionPanel,
    Action,
    Icon,
    Color,
    showToast,
    Toast,
} from "@vicinae/api";
import type { PPDState, ProfileName } from "./types";
import { closeBus, getPPDState, setProfile } from "./ppd";

const PROFILE_META: Record<ProfileName, { title: string; icon: string; color: Color }> = {
    "power-saver": { title: "Power Saver", icon: "🔋", color: Color.Green },
    "balanced": { title: "Balanced", icon: "⚖️", color: Color.Blue },
    "performance": { title: "Performance", icon: "⚡", color: Color.Orange },
};

function buildMarkdown(state: PPDState): string {
    const meta = PROFILE_META[state.activeProfile];
    const driver = state.profiles.find((p) => p.name === state.activeProfile)?.driver ?? "unknown";
    const degraded = state.performanceDegraded;

    const profileTable = state.profiles
        .map((p) => {
            const m = PROFILE_META[p.name as ProfileName];
            const active = p.name === state.activeProfile ? " ← active" : "";
            return `| ${m?.icon ?? ""} ${m?.title ?? p.name} | \`${p.driver}\` |${active}`;
        })
        .join("\n");

    return `
# ${meta.icon} ${meta.title}

**Current power profile** is set to **${meta.title}**.

${degraded ? `> ⚠️ Performance is degraded: \`${degraded}\`\n` : ""}

## Details

| Property | Value |
|---|---|
| Profile | \`${state.activeProfile}\` |
| Driver | \`${driver}\` |
| Degraded | ${degraded || "No"} |

## Available Profiles

| Profile | Driver |
|---|---|
${profileTable}
  `.trim();
}

export default function StatusView() {
    const [state, setState] = useState<PPDState | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const load = () => {
        setIsLoading(true);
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
    };

    useEffect(() => {
        load();
        return () => closeBus();
    }, []);

    const handleSwitch = async (profile: ProfileName) => {
        const meta = PROFILE_META[profile];
        const toast = await showToast({ style: Toast.Style.Animated, title: "Switching…" });
        try {
            await setProfile(profile);
            toast.style = Toast.Style.Success;
            toast.title = `${meta.icon} ${meta.title}`;
            toast.message = "Power profile applied";
            load(); // refresh detail view
        } catch (e: any) {
            toast.style = Toast.Style.Failure;
            toast.title = "Failed to switch";
            toast.message = e.message;
        }
    };

    const otherProfiles = (["power-saver", "balanced", "performance"] as ProfileName[]).filter(
        (p) => p !== state?.activeProfile &&
            state?.profiles.some((sp) => sp.name === p)
    );

    return (
        <Detail
            navigationTitle="Power Profile Status"
            markdown={state ? buildMarkdown(state) : "# Loading…\n\nFetching power profile status..."}
            actions={
                <ActionPanel>
                    {otherProfiles.map((profile) => {
                        const meta = PROFILE_META[profile];
                        return (
                            <Action
                                key={profile}
                                title={`Switch to ${meta.title}`}
                                icon={{ source: meta.icon }}
                                onAction={() => handleSwitch(profile)}
                            />
                        );
                    })}
                    <Action
                        title="Refresh"
                        icon={Icon.ArrowClockwise}
                        shortcut={{ modifiers: ["ctrl"], key: "r" }}
                        onAction={load}
                    />
                </ActionPanel>
            }
        />
    );
}