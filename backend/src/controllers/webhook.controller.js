import crypto from "node:crypto";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { syncUser } from "../services/github/sync.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export function verifySignature(rawBody, header, secret) {
    if (!secret || !header) return false;
    const expected =
        "sha256=" +
        crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const a = Buffer.from(expected),
        b = Buffer.from(header);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const lastRun = new Map();

export const githubWebhook = asyncHandler(async (req, res) => {
    if (
        !verifySignature(
            req.body,
            req.get("x-hub-signature-256"),
            env.githubWebhookSecret,
        )
    )
        throw new ApiError(401, "Invalid signature");
    const event = req.get("x-github-event");
    const delivery = req.get("x-github-delivery");
    if (event === "ping") return res.json({ ok: true });
    const payload = JSON.parse(req.body.toString("utf8"));
    const login = payload.sender?.login?.toLowerCase();
    if (!login || payload.sender.type === "Bot")
        return res.json({ ignored: true });
    // Duplicate delivery guard (GitHub retries): remember recent delivery ids.
    if (delivery && lastRun.get(delivery)) return res.json({ duplicate: true });
    if (delivery) {
        lastRun.set(delivery, Date.now());
        if (lastRun.size > 500) lastRun.delete(lastRun.keys().next().value);
    }
    const user = await User.findOne({ githubUsername: login });
    if (!user) return res.json({ ignored: true });
    // Debounce: one real-time resync per user per minute. The normalised events are stored by the sync, deduplicated by event id.
    const key = `u:${user._id}`;
    if (Date.now() - (lastRun.get(key) || 0) > 60_000) {
        lastRun.set(key, Date.now());
        syncUser(user._id).catch(() => {});
    }
    res.status(202).json({ queued: true, event });
});
