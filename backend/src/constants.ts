export const CATEGORIES = ["garbage", "road_damage", "streetlight", "water_leakage", "drainage", "other"] as const;
export const PRIORITIES = ["low", "medium", "high", "critical"] as const;
export const STATUSES = ["submitted", "in_review", "in_progress", "resolved", "rejected"] as const;
/** "not_configured" means no API key is set, so no analysis was attempted. */
export const AI_STATUSES = ["pending", "completed", "failed", "not_configured"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];
export type AiStatus = (typeof AI_STATUSES)[number];
