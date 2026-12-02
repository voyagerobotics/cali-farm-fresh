import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ALERT_RECIPIENTS = [
  "voyagerobotics@gmail.com",
  "nirajtakalkhede@gmail.com",
  "shradhatakalkhede15@gmail.com",
];

const DOWNTIME_ALERT_THRESHOLD_SECONDS = 60;
const STATE_HEARTBEAT_INTERVAL_MS = 15 * 60 * 1000;
const EMAIL_FROM = "Uptime Monitor <orders@zomical.com>";

type EmailKind = "uptime_test" | "uptime_down_alert" | "uptime_recovery_alert" | "uptime_outage_recovery_alert";

const logMonitor = (message: string, details: Record<string, unknown> = {}) => {
  console.log(`[uptime-monitor] ${message}`, JSON.stringify(details));
};

async function logEmail(supabase: any, data: {
  recipient_email: string;
  subject: string;
  email_type: EmailKind;
  status: "sent" | "failed" | "skipped";
  resend_id?: string;
  error_message?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await supabase.from("email_logs").insert(data);
  } catch (e) {
    logMonitor("email log write failed", { error: e instanceof Error ? e.message : String(e), email_type: data.email_type, recipient: data.recipient_email });
  }
}

async function alreadySent(supabase: any, incidentId: string, emailType: EmailKind, recipient: string) {
  const { data, error } = await supabase
    .from("email_logs")
    .select("id")
    .eq("recipient_email", recipient)
    .eq("email_type", emailType)
    .eq("status", "sent")
    .contains("metadata", { incident_id: incidentId })
    .limit(1);

  if (error) {
    logMonitor("email dedupe lookup failed", { incidentId, emailType, recipient, error: error.message });
    return false;
  }

  return Array.isArray(data) && data.length > 0;
}

async function sendUptimeEmail(supabase: any, resend: Resend, params: {
  incidentId?: string;
  emailType: EmailKind;
  subject: string;
  html: string;
  metadata?: Record<string, unknown>;
}) {
  const results: Array<{ recipient: string; sent: boolean; skipped?: boolean; error?: string }> = [];

  for (const recipient of ALERT_RECIPIENTS) {
    const shouldSkip = params.incidentId
      ? await alreadySent(supabase, params.incidentId, params.emailType, recipient)
      : false;

    if (shouldSkip) {
      logMonitor("email skipped because recipient already has sent log", { recipient, emailType: params.emailType, incidentId: params.incidentId });
      results.push({ recipient, sent: true, skipped: true });
      continue;
    }

    try {
      logMonitor("sending uptime email", { recipient, emailType: params.emailType, incidentId: params.incidentId });
      const { data, error } = await resend.emails.send({
        from: EMAIL_FROM,
        to: [recipient],
        subject: params.subject,
        html: params.html,
      });

      if (error) throw new Error(JSON.stringify(error));

      await logEmail(supabase, {
        recipient_email: recipient,
        subject: params.subject,
        email_type: params.emailType,
        status: "sent",
        resend_id: data?.id || undefined,
        metadata: { ...params.metadata, incident_id: params.incidentId },
      });
      logMonitor("uptime email sent", { recipient, emailType: params.emailType, resendId: data?.id, incidentId: params.incidentId });
      results.push({ recipient, sent: true });
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      await logEmail(supabase, {
        recipient_email: recipient,
        subject: params.subject,
        email_type: params.emailType,
        status: "failed",
        error_message: errorMessage,
        metadata: { ...params.metadata, incident_id: params.incidentId },
      });
      logMonitor("uptime email failed", { recipient, emailType: params.emailType, error: errorMessage, incidentId: params.incidentId });
      results.push({ recipient, sent: false, error: errorMessage });
    }
  }

  return {
    allSent: results.every((result) => result.sent),
    sentCount: results.filter((result) => result.sent && !result.skipped).length,
    skippedCount: results.filter((result) => result.skipped).length,
    failedCount: results.filter((result) => !result.sent).length,
    results,
  };
}

const fmtIST = (d: Date) =>
  d.toLocaleString("en-IN", { dateStyle: "full", timeStyle: "long", timeZone: "Asia/Kolkata" });

const fmtDuration = (sec: number) => {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m ${s}s`;
};

function heartbeatDue(lastCheckedAt: string | null | undefined, now: Date) {
  const lastCheckedMs = lastCheckedAt ? Date.parse(lastCheckedAt) : Number.NaN;
  return !Number.isFinite(lastCheckedMs) || now.getTime() - lastCheckedMs >= STATE_HEARTBEAT_INTERVAL_MS;
}

async function checkUrl(url: string): Promise<{ ok: boolean; status: number | null; error: string | null }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    logMonitor("checking website", { url });
    const res = await fetch(url, { method: "GET", redirect: "follow", signal: controller.signal });
    if (res.status < 200 || res.status >= 400) {
      logMonitor("website returned error status", { url, status: res.status });
      return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("text/html")) {
      return { ok: true, status: res.status, error: null };
    }

    const html = await res.text();
    const moduleSrcs = [...html.matchAll(/<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*>/gi)]
      .map((match) => match[1]);

    if (moduleSrcs.some((src) => src.startsWith("/src/") || src.includes("/src/"))) {
      logMonitor("website failed health check", { url, status: res.status, reason: "source files served" });
      return { ok: false, status: res.status, error: "Broken deployment: page is loading source files instead of built app files" };
    }

    for (const src of moduleSrcs.slice(0, 3)) {
      const assetUrl = new URL(src, res.url).toString();
      const assetRes = await fetch(assetUrl, { method: "GET", redirect: "follow", signal: controller.signal });
      const assetType = assetRes.headers.get("content-type") ?? "";
      if (!assetRes.ok || !/(javascript|ecmascript|application\/x-javascript)/i.test(assetType)) {
        logMonitor("website failed asset health check", { url, assetUrl, status: assetRes.status, contentType: assetType });
        return {
          ok: false,
          status: assetRes.status,
          error: `Broken app asset: ${assetUrl} returned ${assetRes.status} ${assetType || "unknown content type"}`,
        };
      }
    }

    logMonitor("website check passed", { url, status: res.status, moduleCount: moduleSrcs.length });
    return { ok: true, status: res.status, error: null };
  } catch (e) {
    logMonitor("website check failed", { url, error: e instanceof Error ? e.message : String(e) });
    return { ok: false, status: null, error: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(timeout);
  }
}

function testEmailHtml(url: string) {
  return `<!DOCTYPE html><html><body style="font-family:-apple-system,sans-serif;background:#f0f9ff;padding:24px;margin:0">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,.1)">
    <div style="background:linear-gradient(135deg,#0ea5e9,#0284c7);color:#fff;padding:24px;text-align:center">
      <h1 style="margin:0;font-size:22px">✅ Uptime Monitor Delivery Test</h1>
    </div>
    <div style="padding:24px;color:#111">
      <p>Hello,</p>
      <p>This is a test email from the uptime monitor for <strong><a href="${url}">${url}</a></strong>.</p>
      <p>You are receiving this because this email address is configured to receive downtime and recovery alerts for the website.</p>
      <p>If you can see this message, your email address is correctly set up and future <strong>"website down"</strong> and <strong>"website recovered"</strong> alerts will be delivered to this inbox.</p>
      <p style="color:#6b7280;font-size:13px;margin-top:24px">No action is needed. The monitor checks the website every few minutes and will email you only when an issue is detected or resolved.</p>
    </div>
  </div></body></html>`;
}

function downEmailHtml(url: string, startedAt: Date, statusCode: number | null, error: string | null, durationSec: number) {
  return `<!DOCTYPE html><html><body style="font-family:-apple-system,sans-serif;background:#fef2f2;padding:24px;margin:0">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,.1)">
    <div style="background:linear-gradient(135deg,#dc2626,#991b1b);color:#fff;padding:24px;text-align:center">
      <h1 style="margin:0;font-size:22px">🚨 Website Down</h1>
    </div>
    <div style="padding:24px;color:#111">
      <p><strong>Website URL:</strong> <a href="${url}">${url}</a></p>
      <p><strong>Time of outage:</strong> ${fmtIST(startedAt)}</p>
      <p><strong>Status / Error:</strong> ${statusCode ? `HTTP ${statusCode}` : "Unreachable"}${error ? ` — ${error}` : ""}</p>
      <p><strong>Downtime so far:</strong> ${fmtDuration(durationSec)}</p>
      <p style="color:#6b7280;font-size:13px;margin-top:24px">Monitor will continue checking and notify on recovery.</p>
    </div>
  </div></body></html>`;
}

function recoveryEmailHtml(url: string, startedAt: Date, endedAt: Date, durationSec: number) {
  return `<!DOCTYPE html><html><body style="font-family:-apple-system,sans-serif;background:#f0fdf4;padding:24px;margin:0">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,.1)">
    <div style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;padding:24px;text-align:center">
      <h1 style="margin:0;font-size:22px">✅ Website Recovered</h1>
    </div>
    <div style="padding:24px;color:#111">
      <p><strong>Website URL:</strong> <a href="${url}">${url}</a></p>
      <p><strong>Outage started:</strong> ${fmtIST(startedAt)}</p>
      <p><strong>Recovered at:</strong> ${fmtIST(endedAt)}</p>
      <p><strong>Total downtime:</strong> ${fmtDuration(durationSec)}</p>
    </div>
  </div></body></html>`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const urlPath = new URL(req.url).pathname;
  if (urlPath.endsWith("/test") || urlPath.endsWith("/test/")) {
    try {
      const resend = new Resend(Deno.env.get("RESEND_API_KEY")!);
      const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const { data: state } = await supabase.from("uptime_monitor_state").select("url").eq("id", 1).maybeSingle();
      const monitoredUrl = state?.url as string | undefined ?? "https://zomical.com";
      const result = await sendUptimeEmail(supabase, resend, {
        emailType: "uptime_test",
        subject: `✅ Uptime Monitor — delivery test for ${monitoredUrl}`,
        html: testEmailHtml(monitoredUrl),
        metadata: { url: monitoredUrl, trigger: "manual_test" },
      });
      return new Response(JSON.stringify({ success: result.allSent, message: "Test email sent", result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e) {
      console.error("uptime-monitor test error:", e);
      return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const resend = new Resend(Deno.env.get("RESEND_API_KEY")!);

    const { data: state } = await supabase
      .from("uptime_monitor_state")
      .select("url,is_down,down_since,current_incident_id,last_status_code,last_error,last_checked_at")
      .eq("id", 1)
      .maybeSingle();

    if (!state) return new Response(JSON.stringify({ error: "No monitor state" }), { status: 500, headers: corsHeaders });

    const url = state.url as string;
    const result = await checkUrl(url);
    const now = new Date();
    logMonitor("monitor check result", { url, ok: result.ok, status: result.status, error: result.error, wasDown: state.is_down, currentIncidentId: state.current_incident_id });

    if (!result.ok) {
      // DOWN
      let incidentId = state.current_incident_id as string | null;
      let downSince = state.down_since ? new Date(state.down_since) : now;

      if (!state.is_down) {
        // Just went down — open incident
        downSince = now;
        const { data: inc } = await supabase
          .from("uptime_incidents")
          .insert({
            url,
            started_at: now.toISOString(),
            status_code: result.status,
            error_message: result.error,
          })
          .select("id")
          .single();
        incidentId = inc?.id ?? null;
        logMonitor("downtime incident opened", { url, incidentId, status: result.status, error: result.error, startedAt: now.toISOString() });
      }

      const durationSec = Math.floor((now.getTime() - downSince.getTime()) / 1000);

      // Send alert if >= threshold and not yet sent
      let alertJustSent = false;
      if (incidentId && durationSec >= DOWNTIME_ALERT_THRESHOLD_SECONDS) {
        const { data: inc } = await supabase
          .from("uptime_incidents")
          .select("alert_sent_at")
          .eq("id", incidentId)
          .single();

        if (inc && !inc.alert_sent_at) {
          const emailResult = await sendUptimeEmail(supabase, resend, {
            incidentId,
            emailType: "uptime_down_alert",
            subject: `🚨 ${url} is DOWN (${result.status ? `HTTP ${result.status}` : "Unreachable"})`,
            html: downEmailHtml(url, downSince, result.status, result.error, durationSec),
            metadata: { url, duration_seconds: durationSec, status_code: result.status, error: result.error },
          });

          if (emailResult.allSent) {
            await supabase.from("uptime_incidents").update({ alert_sent_at: now.toISOString() }).eq("id", incidentId);
            alertJustSent = true;
            logMonitor("downtime alert delivered to all recipients", { incidentId, url, durationSec, emailResult });
          } else {
            logMonitor("downtime alert delivery incomplete; will retry next check", { incidentId, url, durationSec, emailResult });
          }
        } else if (inc?.alert_sent_at) {
          logMonitor("downtime alert already delivered to all recipients", { incidentId, url, durationSec });
        }
      }

      const stateFieldsChanged = !state.is_down
        || state.current_incident_id !== incidentId
        || !state.down_since
        || new Date(state.down_since).getTime() !== downSince.getTime()
        || state.last_status_code !== result.status
        || state.last_error !== result.error;

      if (stateFieldsChanged || heartbeatDue(state.last_checked_at, now)) {
        await supabase.from("uptime_monitor_state").update({
          is_down: true,
          down_since: downSince.toISOString(),
          current_incident_id: incidentId,
          last_status_code: result.status,
          last_error: result.error,
          last_checked_at: now.toISOString(),
          updated_at: now.toISOString(),
        }).eq("id", 1);
      }

      return new Response(JSON.stringify({ status: "down", durationSec, alertJustSent }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else {
      // UP
      let shouldClearIncident = true;
      if (state.is_down && state.current_incident_id) {
        const downSince = state.down_since ? new Date(state.down_since) : now;
        const durationSec = Math.floor((now.getTime() - downSince.getTime()) / 1000);
        logMonitor("website recovered; evaluating recovery notification", { incidentId: state.current_incident_id, url, durationSec });

        const { data: inc } = await supabase
          .from("uptime_incidents")
          .update({
            ended_at: now.toISOString(),
            duration_seconds: durationSec,
          })
          .eq("id", state.current_incident_id)
          .select("alert_sent_at, recovery_sent_at, status_code, error_message")
          .single();

        // Catch-up: if outage met threshold but alert was never sent (brief flap
        // between two cron ticks), send a combined outage+recovery email now.
        if (inc && !inc.alert_sent_at && durationSec >= DOWNTIME_ALERT_THRESHOLD_SECONDS) {
          const emailResult = await sendUptimeEmail(supabase, resend, {
            incidentId: state.current_incident_id,
            emailType: "uptime_outage_recovery_alert",
            subject: `⚠️ ${url} had an outage (${fmtDuration(durationSec)}) — now recovered`,
            html: downEmailHtml(url, downSince, inc.status_code, inc.error_message, durationSec)
              + recoveryEmailHtml(url, downSince, now, durationSec),
            metadata: { url, duration_seconds: durationSec, status_code: inc.status_code, error: inc.error_message },
          });

          if (emailResult.allSent) {
            await supabase.from("uptime_incidents")
              .update({ alert_sent_at: now.toISOString(), recovery_sent_at: now.toISOString() })
              .eq("id", state.current_incident_id);
            logMonitor("catch-up outage and recovery email delivered to all recipients", { incidentId: state.current_incident_id, url, durationSec, emailResult });
          } else {
            shouldClearIncident = false;
            logMonitor("catch-up outage and recovery email delivery incomplete", { incidentId: state.current_incident_id, url, durationSec, emailResult });
          }
        } else if (inc?.alert_sent_at && !inc.recovery_sent_at) {
          const emailResult = await sendUptimeEmail(supabase, resend, {
            incidentId: state.current_incident_id,
            emailType: "uptime_recovery_alert",
            subject: `✅ ${url} is back UP (downtime ${fmtDuration(durationSec)})`,
            html: recoveryEmailHtml(url, downSince, now, durationSec),
            metadata: { url, duration_seconds: durationSec },
          });

          if (emailResult.allSent) {
            await supabase.from("uptime_incidents")
              .update({ recovery_sent_at: now.toISOString() })
              .eq("id", state.current_incident_id);
            logMonitor("recovery email delivered to all recipients", { incidentId: state.current_incident_id, url, durationSec, emailResult });
          } else {
            shouldClearIncident = false;
            logMonitor("recovery email delivery incomplete; will retry next up check", { incidentId: state.current_incident_id, url, durationSec, emailResult });
          }
        }
      }

      const nextIsDown = !shouldClearIncident;
      const stateFieldsChanged = state.is_down !== nextIsDown
        || (shouldClearIncident && (state.down_since !== null || state.current_incident_id !== null))
        || state.last_status_code !== result.status
        || state.last_error !== null;

      if (stateFieldsChanged || heartbeatDue(state.last_checked_at, now)) {
        await supabase.from("uptime_monitor_state").update({
          is_down: nextIsDown,
          down_since: shouldClearIncident ? null : state.down_since,
          current_incident_id: shouldClearIncident ? null : state.current_incident_id,
          last_status_code: result.status,
          last_error: null,
          last_checked_at: now.toISOString(),
          updated_at: now.toISOString(),
        }).eq("id", 1);
      }

      return new Response(JSON.stringify({ status: "up", code: result.status }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch (e) {
    console.error("uptime-monitor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
