/**
 * ROKNE Messaging Templates
 * Centralised copy for all SMS and email communications.
 */

/* ─── Welcome Email ─────────────────────────────────────────────────────── */

export function welcomeEmailSubject(): string {
  return "Welcome to ROKNE! Let's get your vehicle protected.";
}

export function welcomeEmailHtml(params: {
  userName: string;
  dashboardLink: string;
}): string {
  const { userName, dashboardLink } = params;
  const displayName = userName || "there";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to ROKNE</title>
</head>
<body style="margin:0;padding:0;background:#F8FAFC;font-family:Inter,Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8FAFC;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding-bottom:28px;">
              <p style="margin:0;font-family:Montserrat,Helvetica,Arial,sans-serif;font-size:26px;font-weight:800;letter-spacing:0.12em;color:#0F172A;">ROKNE</p>
              <p style="margin:4px 0 0;font-size:13px;color:#64748B;">Vehicle Safety &amp; Privacy</p>
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:20px;padding:36px 32px;box-shadow:0 4px 24px rgba(0,0,0,0.06);">

              <!-- Greeting -->
              <p style="margin:0 0 10px;font-size:17px;font-weight:600;color:#0F172A;">Hi ${displayName}, we're thrilled to have you.</p>
              <p style="margin:0 0 28px;font-size:15px;color:#64748B;line-height:1.75;">
                ROKNE was built to give you total peace of mind on the road. Whether it's keeping your phone number private in a parking lot, or looking out for you during a drive, we've got your back.
              </p>

              <!-- Divider -->
              <hr style="border:none;border-top:1px solid #F1F5F9;margin:0 0 24px;" />

              <!-- Steps -->
              <p style="margin:0 0 16px;font-size:14px;font-weight:700;color:#0F172A;font-family:Montserrat,Helvetica,Arial,sans-serif;">Your next steps:</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:12px 0;border-bottom:1px solid #F1F5F9;">
                    <p style="margin:0;font-size:15px;color:#0F172A;">🚗 <strong>Add your car:</strong> <span style="color:#64748B;">Generate your secure QR tag in seconds.</span></p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;border-bottom:1px solid #F1F5F9;">
                    <p style="margin:0;font-size:15px;color:#0F172A;">📞 <strong>Set your contacts:</strong> <span style="color:#64748B;">Choose who gets notified if our sensors detect a crash.</span></p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;">
                    <p style="margin:0;font-size:15px;color:#0F172A;">🛡️ <strong>Drive safely:</strong> <span style="color:#64748B;">Leave the app in the background and let us handle the rest.</span></p>
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <div style="text-align:center;margin-top:32px;">
                <a href="${dashboardLink}"
                   style="display:inline-block;background:#4F46E5;color:#FFFFFF;font-family:Montserrat,Helvetica,Arial,sans-serif;font-weight:700;font-size:15px;letter-spacing:0.06em;padding:16px 44px;border-radius:50px;text-decoration:none;">
                  Go to Dashboard
                </a>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top:24px;">
              <p style="margin:0;font-size:12px;color:#94A3B8;">© 2025 ROKNE. All rights reserved.</p>
              <p style="margin:4px 0 0;font-size:12px;color:#CBD5E1;">
                <a href="${dashboardLink}/privacy" style="color:#94A3B8;text-decoration:none;">Privacy Policy</a>
                &nbsp;·&nbsp;
                <a href="${dashboardLink}/terms" style="color:#94A3B8;text-decoration:none;">Terms of Service</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function welcomeEmailText(params: {
  userName: string;
  dashboardLink: string;
}): string {
  const { userName, dashboardLink } = params;
  const displayName = userName || "there";
  return [
    `Hi ${displayName}, we're thrilled to have you.`,
    "",
    "ROKNE was built to give you total peace of mind on the road. Whether it's keeping your phone number private in a parking lot, or looking out for you during a drive, we've got your back.",
    "",
    "Your next steps:",
    "  🚗 Add your car: Generate your secure QR tag in seconds.",
    "  📞 Set your contacts: Choose who gets notified if our sensors detect a crash.",
    "  🛡️ Drive safely: Leave the app in the background and let us handle the rest.",
    "",
    `Go to Dashboard: ${dashboardLink}`,
    "",
    "© 2025 ROKNE · All rights reserved.",
  ].join("\n");
}

/* ─── Welcome SMS ────────────────────────────────────────────────────────── */

export function welcomeSmsBody(params: { dashboardLink: string }): string {
  return `Hi there! Welcome to ROKNE. 🛡️ Your account is active. Tap here to add your first vehicle and grab your secure QR tag: ${params.dashboardLink}`;
}

/* ─── Crash Alert SMS ────────────────────────────────────────────────────── */

export function crashAlertSmsBody(params: {
  userName: string;
  locationLink: string;
}): string {
  const name = params.userName || "A ROKNE user";
  return `ROKNE Safety Alert: ${name}'s device has detected a potential vehicle impact. View their exact location here: ${params.locationLink}. Please try to contact them.`;
}

/* ─── Bystander Ping SMS (to vehicle owner) ─────────────────────────────── */

export function bystanderPingSmsBody(params: {
  plateNumber: string;
  note: string;
  appLink: string;
}): string {
  return `ROKNE Notice: A bystander scanned your vehicle (${params.plateNumber}). They noted: '${params.note}'. Open the app to reply securely: ${params.appLink}`;
}

/* ─── Bystander Emergency SMS (to ICE contacts) ─────────────────────────── */

export function bystanderEmergencySmsBody(params: {
  userName: string;
  plateNumber: string;
}): string {
  const name = params.userName || "A ROKNE user";
  return `ROKNE Safety Alert: ${name}'s vehicle (${params.plateNumber}) has been flagged by a bystander as a potential emergency. Please check in with them immediately.`;
}

/* ─── Referral Congratulations SMS ──────────────────────────────────────── */

export function referralSmsCopy(params: {
  newFriendName: string;
}): string {
  const friend = params.newFriendName || "Someone";
  return `ROKNE: Your network just grew. ${friend} joined your safety circle. Check your dashboard for your updated Founder Status. 🛡️`;
}
