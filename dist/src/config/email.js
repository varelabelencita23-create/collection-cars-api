"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPasswordResetEmail = exports.sendVerificationEmail = exports.verifyEmailTransport = exports.checkEmailConfigOnStartup = exports.validateEmailConfig = exports.isEmailVerificationRequired = exports.isEmailConfigured = void 0;
const resend_1 = require("resend");
// ─── Configuration check ───────────────────────────────────────────────────────
/** Returns true only when RESEND_API_KEY is present and is not the placeholder value. */
const isEmailConfigured = () => {
    const key = process.env.RESEND_API_KEY;
    return !!key && key !== "re_TU_API_KEY_AQUI" && key.length > 20;
};
exports.isEmailConfigured = isEmailConfigured;
// TEMP DEV MODE - EMAIL BYPASS
/**
 * Returns false when EMAIL_VERIFICATION_REQUIRED is explicitly set to "false".
 * In that case the registration flow skips OTP entirely and marks users as
 * verified immediately. Set to "true" (or leave unset) for production behavior.
 */
const isEmailVerificationRequired = () => process.env.EMAIL_VERIFICATION_REQUIRED !== "false";
exports.isEmailVerificationRequired = isEmailVerificationRequired;
/**
 * Throws a user-facing error if the email service is not configured.
 * Call this before any operation that requires sending an email.
 */
const validateEmailConfig = () => {
    if (!(0, exports.isEmailConfigured)()) {
        throw new Error("El servicio de email no está disponible. Contacta al administrador.");
    }
};
exports.validateEmailConfig = validateEmailConfig;
/** Logs startup diagnostics — called once from server.ts. */
const checkEmailConfigOnStartup = () => {
    if (!process.env.RESEND_API_KEY) {
        console.warn("[Resend] ⚠  RESEND_API_KEY no está definido.\n" +
            "          El envío de emails estará deshabilitado.\n" +
            "          En Railway: Settings → Variables → RESEND_API_KEY");
        return;
    }
    const from = process.env.EMAIL_FROM ?? "onboarding@resend.dev";
    console.info(`[Resend] ℹ  Configurado — from=${from}`);
};
exports.checkEmailConfigOnStartup = checkEmailConfigOnStartup;
/**
 * Verifica la config de Resend al iniciar el servidor.
 * Con Resend no hay conexión TCP que verificar; solo logeamos el estado.
 */
const verifyEmailTransport = async () => {
    if (!(0, exports.isEmailConfigured)())
        return;
    console.info("[Resend] ✅ API Key presente — emails habilitados.");
};
exports.verifyEmailTransport = verifyEmailTransport;
// ─── Resend client ─────────────────────────────────────────────────────────────
const getClient = () => new resend_1.Resend(process.env.RESEND_API_KEY);
const getFrom = () => process.env.EMAIL_FROM ?? "Cars Collections <onboarding@resend.dev>";
// ─── Email senders ─────────────────────────────────────────────────────────────
/**
 * Sends the 6-digit account-verification code to the given email address.
 */
const sendVerificationEmail = async (to, code) => {
    (0, exports.validateEmailConfig)();
    const { error } = await getClient().emails.send({
        from: getFrom(),
        to,
        subject: "Tu código de verificación — Cars Collections",
        html: buildVerificationEmailHtml(code),
        text: `Tu código de verificación es: ${code}\n\nExpira en 15 minutos.\nSi no solicitaste este código, ignorá este mensaje.`,
    });
    if (error) {
        console.error(`[Resend] ❌ Error al enviar verificación a ${to}:`, error);
        throw new Error("No se pudo enviar el email de verificación. Intentá más tarde.");
    }
    console.info(`[Resend] ✅ Email de verificación enviado a ${to}`);
};
exports.sendVerificationEmail = sendVerificationEmail;
/**
 * Sends the 6-digit password-reset code to the given email address.
 */
const sendPasswordResetEmail = async (to, code) => {
    (0, exports.validateEmailConfig)();
    const { error } = await getClient().emails.send({
        from: getFrom(),
        to,
        subject: "Tu código para restablecer tu contraseña — Cars Collections",
        html: buildResetEmailHtml(code),
        text: `Tu código para restablecer la contraseña es: ${code}\n\nExpira en 15 minutos.\nSi no solicitaste este código, ignorá este mensaje.`,
    });
    if (error) {
        console.error(`[Resend] ❌ Error al enviar recuperación a ${to}:`, error);
        throw new Error("No se pudo enviar el email. Intentá más tarde.");
    }
    console.info(`[Resend] ✅ Email de recuperación enviado a ${to}`);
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
          <tr>
            <td style="background:#124734;padding:28px 32px;text-align:center;">
              <p style="margin:0;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:0.5px;">🏎 Cars Collections</p>
              <p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.65);">Tu marketplace de Hot Wheels</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 40px 28px;">
              <p style="margin:0 0 6px;font-size:20px;font-weight:700;color:#1A2E25;">Código de verificación</p>
              <p style="margin:0 0 28px;font-size:14px;color:#4A7060;line-height:1.6;">
                Recibimos una solicitud para restablecer la contraseña de tu cuenta.
                Ingresá el siguiente código en la app:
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