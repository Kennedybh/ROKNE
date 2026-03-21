import { db } from "@workspace/db";
import { systemLogsTable } from "@workspace/db/schema";
import type { Logger } from "pino";

export interface SimulatedMessage {
  type: "sms" | "call" | "email";
  to: string;
  message: string;
  meta?: Record<string, unknown>;
}

export const hasTwilioCreds = (): boolean =>
  !!(
    process.env["TWILIO_ACCOUNT_SID"] &&
    process.env["TWILIO_AUTH_TOKEN"] &&
    process.env["TWILIO_FROM_NUMBER"]
  );

export const hasSmtpCreds = (): boolean =>
  !!(
    process.env["SMTP_HOST"] &&
    process.env["SMTP_USER"] &&
    process.env["SMTP_PASS"]
  );

export const isDevModeActive = (): boolean =>
  !hasTwilioCreds() && process.env["ROKNE_DEV_MODE"] === "true";

async function logSimulated(msg: SimulatedMessage, log: Logger): Promise<void> {
  try {
    await db.insert(systemLogsTable).values({
      type: msg.type,
      to: msg.to,
      message: msg.message,
      meta: msg.meta ?? null,
    });
    log.info(
      { type: msg.type, to: msg.to },
      `[DEV MODE] Simulated ${msg.type}: ${msg.message}`
    );
  } catch (err) {
    log.error({ err }, "Failed to write system log");
  }
}

export async function sendSms(
  to: string,
  body: string,
  meta: Record<string, unknown>,
  log: Logger
): Promise<{ ok: boolean; simulated: boolean; log?: SimulatedMessage }> {
  if (hasTwilioCreds()) {
    const twilio = (await import("twilio")).default;
    const client = twilio(
      process.env["TWILIO_ACCOUNT_SID"]!,
      process.env["TWILIO_AUTH_TOKEN"]!
    );
    try {
      await client.messages.create({
        body,
        from: process.env["TWILIO_FROM_NUMBER"]!,
        to,
      });
      return { ok: true, simulated: false };
    } catch (err) {
      log.error({ err, to }, "Twilio SMS failed");
      return { ok: false, simulated: false };
    }
  }

  if (isDevModeActive()) {
    const msg: SimulatedMessage = { type: "sms", to, message: body, meta };
    await logSimulated(msg, log);
    return { ok: true, simulated: true, log: msg };
  }

  return { ok: false, simulated: false };
}

export async function initiateCall(
  to: string,
  meta: Record<string, unknown>,
  log: Logger
): Promise<{ ok: boolean; simulated: boolean; log?: SimulatedMessage }> {
  if (hasTwilioCreds()) {
    const twilio = (await import("twilio")).default;
    const client = twilio(
      process.env["TWILIO_ACCOUNT_SID"]!,
      process.env["TWILIO_AUTH_TOKEN"]!
    );
    try {
      await client.calls.create({
        url: "http://demo.twilio.com/docs/voice.xml",
        from: process.env["TWILIO_FROM_NUMBER"]!,
        to,
      });
      return { ok: true, simulated: false };
    } catch (err) {
      log.error({ err, to }, "Twilio call failed");
      return { ok: false, simulated: false };
    }
  }

  if (isDevModeActive()) {
    const msg: SimulatedMessage = {
      type: "call",
      to,
      message: `Outbound responsiveness call to ${to}`,
      meta,
    };
    await logSimulated(msg, log);
    return { ok: true, simulated: true, log: msg };
  }

  return { ok: false, simulated: false };
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  meta?: Record<string, unknown>;
}

export async function sendEmail(
  opts: EmailOptions,
  log: Logger
): Promise<{ ok: boolean; simulated: boolean; log?: SimulatedMessage }> {
  if (hasSmtpCreds()) {
    try {
      const nodemailer = (await import("nodemailer")).default;
      const transporter = nodemailer.createTransport({
        host: process.env["SMTP_HOST"]!,
        port: parseInt(process.env["SMTP_PORT"] ?? "587", 10),
        secure: process.env["SMTP_SECURE"] === "true",
        auth: {
          user: process.env["SMTP_USER"]!,
          pass: process.env["SMTP_PASS"]!,
        },
      });
      await transporter.sendMail({
        from: process.env["SMTP_FROM"] ?? `ROKNE <noreply@rokne.com>`,
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text ?? opts.subject,
      });
      return { ok: true, simulated: false };
    } catch (err) {
      log.error({ err, to: opts.to }, "SMTP email send failed");
      return { ok: false, simulated: false };
    }
  }

  if (isDevModeActive()) {
    const msg: SimulatedMessage = {
      type: "email",
      to: opts.to,
      message: `[${opts.subject}] ${opts.text ?? opts.html.replace(/<[^>]+>/g, " ").trim().slice(0, 200)}`,
      meta: opts.meta,
    };
    await logSimulated(msg, log);
    return { ok: true, simulated: true, log: msg };
  }

  return { ok: false, simulated: false };
}
