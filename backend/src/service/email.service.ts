import { Resend } from "resend";
import { RESEND_API_KEY, RESEND_EMAIL_FROM } from "../config/env";
import type { EmailType } from "../constants";

const resend = new Resend(RESEND_API_KEY);

interface ISendEmail {
  to: string;
  type: EmailType;
  variables: Record<string, string | number>;
}

interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(value: string | number | undefined): string {
  const raw = String(value ?? "").trim();
  if (raw.startsWith("https://") || raw.startsWith("http://")) {
    return raw;
  }
  return "";
}

function emailLayout({
  title,
  bodyHtml,
  preheader,
}: {
  title: string;
  bodyHtml: string;
  preheader: string;
}): string {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#18181b;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f4f5;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="padding:24px 32px;border-bottom:1px solid #e4e4e7;">
                <span style="font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#18181b;">Collabrix</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;border-top:1px solid #e4e4e7;background-color:#fafafa;text-align:center;">
                <p style="margin:0;font-size:12px;color:#71717a;">&copy; ${year} Collabrix. All rights reserved.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function primaryButton(label: string, href: string): string {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-block;margin:0 12px 0 0;">
    <tr>
      <td align="center" bgcolor="#4f46e5" style="background-color:#4f46e5;border-radius:8px;">
        <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:8px;background-color:#4f46e5;border:1px solid #4f46e5;">${safeLabel}</a>
      </td>
    </tr>
  </table>`;
}

function secondaryButton(label: string, href: string): string {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-block;margin:0;">
    <tr>
      <td align="center" bgcolor="#ffffff" style="background-color:#ffffff;border-radius:8px;border:1px solid #d4d4d8;">
        <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;line-height:20px;color:#18181b;text-decoration:none;border-radius:8px;background-color:#ffffff;">${safeLabel}</a>
      </td>
    </tr>
  </table>`;
}

export function renderEmailTemplate(
  type: EmailType,
  variables: Record<string, string | number>,
): RenderedEmail {
  const username = String(variables.USERNAME ?? "there");
  const expiresIn = String(variables.EXPIRES_IN ?? "15 minutes");

  switch (type) {
    case "VERIFY": {
      const verificationUrl = safeUrl(variables.VERIFICATION_URL);
      const subject = "Verify your email address — Collabrix";
      const html = emailLayout({
        title: "Verify your email address",
        preheader: "Confirm your email address to activate your Collabrix account.",
        bodyHtml: `
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;line-height:28px;color:#18181b;">Verify your email address</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#3f3f46;">Hi ${escapeHtml(username)},</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#3f3f46;">Thanks for signing up for Collabrix! Please confirm your email address by clicking the button below so we can activate your account.</p>
          <div style="margin:0 0 24px;">
            ${primaryButton("Verify Email Address", verificationUrl)}
          </div>
          <p style="margin:0 0 12px;font-size:13px;line-height:20px;color:#71717a;">This verification link will expire in ${escapeHtml(expiresIn)}.</p>
          <p style="margin:0 0 6px;font-size:13px;line-height:20px;color:#71717a;">If the button above doesn&apos;t work, copy and paste this link into your browser:</p>
          <p style="margin:0 0 24px;font-size:13px;line-height:20px;word-break:break-all;">
            <a href="${escapeHtml(verificationUrl)}" style="color:#4f46e5;text-decoration:underline;">${escapeHtml(verificationUrl)}</a>
          </p>
          <hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0;" />
          <p style="margin:0;font-size:13px;line-height:20px;color:#71717a;">If you didn&apos;t create a Collabrix account, you can safely ignore this email.</p>
        `,
      });
      const text = [
        `Hi ${username},`,
        "",
        "Thanks for signing up for Collabrix! Please confirm your email address by visiting the link below:",
        verificationUrl,
        "",
        `This verification link will expire in ${expiresIn}.`,
        "",
        "If you didn't create a Collabrix account, you can safely ignore this email.",
      ].join("\n");
      return { subject, html, text };
    }

    case "RESET_PASSWORD": {
      const resetUrl = safeUrl(variables.RESET_URL);
      const subject = "Reset your password — Collabrix";
      const html = emailLayout({
        title: "Reset your password",
        preheader: "Choose a new password for your Collabrix account.",
        bodyHtml: `
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;line-height:28px;color:#18181b;">Reset your password</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#3f3f46;">Hi ${escapeHtml(username)},</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#3f3f46;">We received a request to reset your Collabrix password. Click the button below to choose a new password.</p>
          <div style="margin:0 0 24px;">
            ${primaryButton("Reset Password", resetUrl)}
          </div>
          <p style="margin:0 0 12px;font-size:13px;line-height:20px;color:#71717a;">This password reset link will expire in ${escapeHtml(expiresIn)}.</p>
          <p style="margin:0 0 6px;font-size:13px;line-height:20px;color:#71717a;">If the button above doesn&apos;t work, copy and paste this link into your browser:</p>
          <p style="margin:0 0 24px;font-size:13px;line-height:20px;word-break:break-all;">
            <a href="${escapeHtml(resetUrl)}" style="color:#4f46e5;text-decoration:underline;">${escapeHtml(resetUrl)}</a>
          </p>
          <hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0;" />
          <p style="margin:0;font-size:13px;line-height:20px;color:#71717a;">If you didn&apos;t request a password reset, you can safely ignore this email.</p>
        `,
      });
      const text = [
        `Hi ${username},`,
        "",
        "We received a request to reset your Collabrix password. Visit the link below to choose a new password:",
        resetUrl,
        "",
        `This password reset link will expire in ${expiresIn}.`,
        "",
        "If you didn't request a password reset, you can safely ignore this email.",
      ].join("\n");
      return { subject, html, text };
    }

    case "INVITATION": {
      const invitedBy = String(variables.INVITED_BY ?? "A teammate");
      const projectTitle = String(variables.PROJECT_TITLE ?? "a project");
      const invitationUrl = safeUrl(variables.INVITATION_URL);
      const acceptUrl = safeUrl(variables.ACCEPT_URL) || invitationUrl;
      const rejectUrl = safeUrl(variables.REJECT_URL) || invitationUrl;
      const subject = `You're invited to join ${projectTitle} on Collabrix`;
      const html = emailLayout({
        title: "You're invited to collaborate",
        preheader: `${invitedBy} has invited you to join ${projectTitle} on Collabrix.`,
        bodyHtml: `
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;line-height:28px;color:#18181b;">You&apos;re invited to collaborate</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#3f3f46;">Hi ${escapeHtml(username)},</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#3f3f46;"><strong style="color:#18181b;">${escapeHtml(invitedBy)}</strong> has invited you to join the project <strong style="color:#18181b;">${escapeHtml(projectTitle)}</strong> on Collabrix.</p>
          <div style="margin:0 0 24px;">
            ${primaryButton("Accept Invitation", acceptUrl)}
            ${secondaryButton("Decline", rejectUrl)}
          </div>
          <p style="margin:0 0 12px;font-size:13px;line-height:20px;color:#71717a;">This invitation will expire in ${escapeHtml(expiresIn)}.</p>
          <p style="margin:0 0 6px;font-size:13px;line-height:20px;color:#71717a;">You can also view this invitation directly:</p>
          <p style="margin:0 0 24px;font-size:13px;line-height:20px;word-break:break-all;">
            <a href="${escapeHtml(invitationUrl)}" style="color:#4f46e5;text-decoration:underline;">${escapeHtml(invitationUrl)}</a>
          </p>
          <hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0;" />
          <p style="margin:0;font-size:13px;line-height:20px;color:#71717a;">If you weren&apos;t expecting this invitation, you can safely ignore or decline it.</p>
        `,
      });
      const text = [
        `Hi ${username},`,
        "",
        `${invitedBy} has invited you to join the project "${projectTitle}" on Collabrix.`,
        "",
        `Accept invitation: ${acceptUrl}`,
        `Decline invitation: ${rejectUrl}`,
        `View invitation: ${invitationUrl}`,
        "",
        `This invitation will expire in ${expiresIn}.`,
        "",
        "If you weren't expecting this invitation, you can safely ignore or decline it.",
      ].join("\n");
      return { subject, html, text };
    }

    case "WELCOME": {
      const appUrl = safeUrl(variables.APP_URL);
      const subject = "Welcome to Collabrix";
      const html = emailLayout({
        title: "Welcome to Collabrix",
        preheader: "Your Collabrix workspace is ready.",
        bodyHtml: `
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;line-height:28px;color:#18181b;">Welcome to Collabrix</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#3f3f46;">Hi ${escapeHtml(username)},</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#3f3f46;">Your account is verified and ready to go.</p>
          ${appUrl ? `<div style="margin:0 0 24px;">${primaryButton("Open Collabrix", appUrl)}</div>` : ""}
        `,
      });
      const text = `Hi ${username},\n\nWelcome to Collabrix! Your account is verified and ready to go.${appUrl ? `\n\nOpen Collabrix: ${appUrl}` : ""}`;
      return { subject, html, text };
    }
  }
}

const sendEmail = async ({ to, type, variables }: ISendEmail) => {
  try {
    const { subject, html, text } = renderEmailTemplate(type, variables);

    const { data, error } = await resend.emails.send({
      from: RESEND_EMAIL_FROM,
      to: [to],
      subject,
      html,
      text,
    });

    if (error) {
      console.error("Resend email error:", error);
      throw new Error(error.message);
    }

    return {
      success: true,
      emailId: data?.id,
    };
  } catch (error: unknown) {
    console.error("Failed to send email:", error);
    throw error;
  }
};

export default sendEmail;
