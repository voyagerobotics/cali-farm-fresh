# Project technical decisions

- Uptime monitoring retains its one-minute check cadence, but writes monitor state only on changes or a 15-minute heartbeat to preserve alert responsiveness while reducing repeated writes.
- A completed outage alert is identified by its `alert_sent_at` timestamp; per-recipient dedupe reads run only while delivery is pending to avoid repeated email-log scans.
- Public forms and browser analytics keep guest inserts only with validated fields, safe initial states, and caller-matched user IDs, preserving guest workflows while blocking forged ownership and admin state.
- Storefront settings expose only the default row, and global stock notifications are administrator-only, matching the application's public and admin read paths.