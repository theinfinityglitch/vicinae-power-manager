export type ProfileName = "power-saver" | "balanced" | "performance";

export interface PowerProfile {
    name: ProfileName;
    driver: string;
}

export interface PPDState {
    activeProfile: ProfileName;
    profiles: PowerProfile[];
    performanceDegraded: string; // empty string means not degraded
}