"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPasswordResetEmail = exports.sendVerificationEmail = exports.checkEmailConfigOnStartup = exports.validateEmailConfig = exports.isEmailConfigured = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
// ─── Configuration check ───────────────────────────────────────────────────────
const SMTP_PASS_PLACEHOLDER = "TU_APP_PASSWORD_GMAIL_AQUI";
/** Returns true only when all required SMTP variables are present and non-placeholder. */
const isEmailConfigured = () => {
    const pass = process.env.SMTP_PASS;
    return Boolean(pass && pass !== SMTP_PASS_PLACEHOLDER);
};
exports.isEmailConfigured = isEmailConfigured;
/**
 * Throws a user-facing error if the email service is not configured.
 * Call this before any operation that requires sending an email.
 */
const validateEmailConfig = () => {
    if (!(0, exports.isEmailConfigured)()) {
        throw new Error("El servicio de email no está disponible. Contactá al administrador.");
    }
};
exports.validateEmailConfig = validateEmailConfig;
/** Logs a startup warning when SMTP is not configured (non-fatal). */
const checkEmailConfigOnStartup = () => {
    if (!process.env.SMTP_PASS) {
        console.warn("[email] ⚠️  SMTP_PASS no está definido.\n" +
            "         El reset de contraseña estará deshabilitado hasta que lo configures.\n" +
            "         En Railway: Settings → Variables → SMTP_PASS");
        return;
    }
    if (process.env.SMTP_PASS === SMTP_PASS_PLACEHOLDER) {
        console.warn("[email] ⚠️  SMTP_PASS contiene el valor de ejemplo.\n" +
            "         Reemplazalo con tu App Password real de Gmail.");
        return;
    }
    if (!process.env.SMTP_USER) {
        console.warn("[email] ⚠️  SMTP_USER no está definido.");
        return;
    }
    if (!process.env.SMTP_HOST) {
        console.warn("[email] ⚠️  SMTP_HOST no está definido.");
        return;
    }
    console.info("[email] ✅ Servicio de email configurado correctamente.");
};
exports.checkEmailConfigOnStartup = checkEmailConfigOnStartup;
// ─── Lazy transporter ─────────────────────────────────────────────────────────
let _transporter = null;
/**
 * Returns (or creates) the nodemailer transporter.
 * Lazily initialized so the app can start even without valid SMTP credentials.
 */
const getTransporter = () => {
    if (!_transporter) {
        _transporter = nodemailer_1.default.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT ?? 587),
            secure: process.env.SMTP_SECURE === "true",
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    }
    return _transporter;
};
// ─── Email sender ──────────────────────────────────────────────────────────────
/**
 * Sends the 6-digit account-verification code to the given email address.
 * @throws If SMTP is not configured or if the send operation fails.
 */
const sendVerificationEmail = async (to, code) => {
    (0, exports.validateEmailConfig)();
    const from = process.env.EMAIL_FROM ?? `"Cars Collections" <noreply@carscollections.app>`;
    try {
        await getTransporter().sendMail({
            from,
            to,
            subject: "Tu código de verificación — Cars Collections",
            html: buildVerificationEmailHtml(code),
            text: `Tu código de verificación es: ${code}\n\nExpira en 15 minutos.\nSi no solicitaste este código, ignorá este mensaje.`,
        });
    }
    catch (err) {
        console.error("[email] ❌ Error al enviar email de verificación a", to, ":", err);
        throw new Error("No se pudo enviar el email de verificación. Intentá más tarde.");
    }
};
exports.sendVerificationEmail = sendVerificationEmail;
/**
 * Sends the 6-digit password-reset code to the given email address.
 * @throws If SMTP is not configured or if the send operation fails.
 */
const sendPasswordResetEmail = async (to, code) => {
    (0, exports.validateEmailConfig)();
    const from = process.env.EMAIL_FROM ?? `"Cars Collections" <noreply@carscollections.app>`;
    try {
        await getTransporter().sendMail({
            from,
            to,
            subject: "Tu código para restablecer tu contraseña",
            html: buildResetEmailHtml(code),
            text: `Tu código de verificación es: ${code}\n\nExpira en 15 minutos.\nSi no solicitaste este código, ignorá este mensaje.`,
        });
    }
    catch (err) {
        console.error("[email] ❌ Error al enviar email de recuperación a", to, ":", err);
        throw new Error("No se pudo enviar el email. Revisá la configuración SMTP o intentá más tarde.");
    }
};
exports.sendPasswordResetEmail = sendPasswordResetEmail;
// ─── HTML templates ────────────────────────────────────────────────────────────
function buildVerificationEmailHtml(code) {
    const digits = code.split("").join(" ");
    return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verificar cuenta</title>
</head>
<body style="margin:0;padding:0;background:#F0F4F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr>
      <td align="center">
        <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#124734;padding:28px 32px;text-align:center;">
              <p style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:0.5px;">🏎 Cars Collections</p>
              <p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.65);">Tu marketplace de Hot Wheels</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 40px 28px;">
              <p style="margin:0 0 6px;font-size:20px;font-weight:700;color:#1A2E25;">¡Bienvenido/a!</p>
              <p style="margin:0 0 28px;font-size:14px;color:#4A7060;line-height:1.6;">
                Para activar tu cuenta, ingresá el siguiente código de verificación en la app:
              </p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <div style="display:inline-block;background:#F0F4F2;border:2px dashed #C4D8CE;border-radius:14px;padding:18px 36px;">
                      <span style="font-size:38px;font-weight:800;color:#124734;letter-spacing:8px;font-variant-numeric:tabular-nums;">${digits}</span>
                    </div>
                  </td>
                </tr>
              </table>
              <p style="margin:24px 0 0;font-size:13px;color:#8AAAA0;text-align:center;">
                ⏱ Este código expira en <strong>15 minutos</strong>.
              </p>
            </td>
          </tr>
          <tr><td style="padding:0 40px;"><hr style="border:none;border-top:1px solid #E4EDE8;margin:0;" /></td></tr>
          <tr>
            <td style="padding:24px 40px 32px;">
              <p style="margin:0;font-size:12px;color:#8AAAA0;line-height:1.7;">
                Si no creaste esta cuenta, podés ignorar este correo de forma segura.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}
function buildResetEmailHtml(code) {
    const digits = code.split("").join(" ");
    return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Restablecer contraseña</title>
</head>
<body style="margin:0;padding:0;background:#F0F4F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr>
      <td align="center">
        <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#124734;padding:28px 32px;text-align:center;">
              <p style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:0.5px;">
                🏎 Cars Collections
              </p>
              <p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.65);">
                Tu marketplace de Hot Wheels
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 40px 28px;">
              <p style="margin:0 0 6px;font-size:20px;font-weight:700;color:#1A2E25;">
                Código de verificación
              </p>
              <p style="margin:0 0 28px;font-size:14px;color:#4A7060;line-height:1.6;">
                Recibimos una solicitud para restablecer la contraseña de tu cuenta.
                Ingresá el siguiente código en la app:
              </p>

              <!-- Code box -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <div style="display:inline-block;background:#F0F4F2;border:2px dashed #C4D8CE;border-radius:14px;padding:18px 36px;">
                      <span style="font-size:38px;font-weight:800;color:#124734;letter-spacing:8px;font-variant-numeric:tabular-nums;">
                        ${digits}
                      </span>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Expiry notice -->
              <p style="margin:24px 0 0;font-size:13px;color:#8AAAA0;text-align:center;">
                ⏱ Este código expira en <strong>15 minutos</strong>.
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 40px;">
              <hr style="border:none;border-top:1px solid #E4EDE8;margin:0;" />
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px 32px;">
              <p style="margin:0;font-size:12px;color:#8AAAA0;line-height:1.7;">
                Si no solicitaste este código, podés ignorar este correo de forma segura.
                Tu contraseña no cambiará a menos que ingreses el código en la app.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}
//# sourceMappingURL=email.js.map