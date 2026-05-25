"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPasswordResetEmail = exports.sendVerificationEmail = exports.verifyEmailTransport = exports.checkEmailConfigOnStartup = exports.validateEmailConfig = exports.isEmailConfigured = void 0;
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
        throw new Error("El servicio de email no está disponible. Contacta al administrador.");
    }
};
exports.validateEmailConfig = validateEmailConfig;
/** Returns the first email from SMTP_USER (handles comma-separated misconfiguration). */
const getSmtpUser = () => (process.env.SMTP_USER ?? "").split(",")[0].trim();
/** Logs startup diagnostics — called once from server.ts. */
const checkEmailConfigOnStartup = () => {
    if (!process.env.SMTP_PASS) {
        console.warn("[SMTP] ⚠  SMTP_PASS no está definido.\n" +
            "         El envío de emails estará deshabilitado.\n" +
            "         En Railway: Settings → Variables → SMTP_PASS");
        return;
    }
    if (process.env.SMTP_PASS === SMTP_PASS_PLACEHOLDER) {
        console.warn("[SMTP] ⚠  SMTP_PASS contiene el valor de ejemplo.\n" +
            "         Reemplázalo con tu App Password real de Gmail.");
        return;
    }
    if (!process.env.SMTP_USER) {
        console.warn("[SMTP] ⚠  SMTP_USER no está definido.");
        return;
    }
    if (!process.env.SMTP_HOST) {
        console.warn("[SMTP] ⚠  SMTP_HOST no está definido.");
        return;
    }
    const rawUser = process.env.SMTP_USER;
    if (rawUser.includes(",")) {
        console.warn(`[SMTP] ⚠  SMTP_USER contiene múltiples valores: "${rawUser}"\n` +
            `         Solo se usará el primero para autenticación: "${getSmtpUser()}"\n` +
            `         Corrige SMTP_USER en Railway para que tenga un único email.`);
    }
    const port = Number(process.env.SMTP_PORT ?? 587);
    const secure = process.env.SMTP_SECURE === "true";
    console.info(`[SMTP] ℹ  host=${process.env.SMTP_HOST} port=${port} secure=${secure} ` +
        `user=${getSmtpUser()} family=4 (IPv4 forzado)`);
};
exports.checkEmailConfigOnStartup = checkEmailConfigOnStartup;
// ─── Transporter ───────────────────────────────────────────────────────────────
let _transporter = null;
/**
 * Returns (or creates) the nodemailer transporter.
 * - family: 4  →  fuerza IPv4; Railway no alcanza las IPs IPv6 de Gmail (ENETUNREACH)
 * - port 587 + secure false  →  STARTTLS (Gmail lo soporta; usar 465/true si se cambia en Railway)
 * - timeouts explícitos para no bloquear el proceso indefinidamente
 */
const getTransporter = () => {
    if (!_transporter) {
        const port = Number(process.env.SMTP_PORT ?? 587);
        const secure = process.env.SMTP_SECURE === "true";
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        _transporter = nodemailer_1.default.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure,
            family: 4, // IPv4 — evita ENETUNREACH en Railway que no alcanza IPv6 de Gmail
            auth: {
                user: getSmtpUser(),
                pass: process.env.SMTP_PASS,
            },
            connectionTimeout: 10000, // 10 s para establecer el socket
            greetingTimeout: 8000, // 8 s para recibir el banner SMTP
            socketTimeout: 15000, // 15 s de inactividad máxima
        });
    }
    return _transporter;
};
/**
 * Verifica la conexión SMTP al iniciar el servidor.
 * No lanza excepciones — solo logea el resultado para diagnóstico en Railway.
 * Llama a esto desde server.ts después de app.listen().
 */
const verifyEmailTransport = async () => {
    if (!(0, exports.isEmailConfigured)())
        return;
    // Reset para crear un transporter fresco con la config actual
    _transporter = null;
    try {
        await getTransporter().verify();
        const port = Number(process.env.SMTP_PORT ?? 587);
        const secure = process.env.SMTP_SECURE === "true";
        console.info(`[SMTP] ✅ Conexión SMTP verificada — port=${port} secure=${secure} user=${getSmtpUser()} IPv4`);
    }
    catch (err) {
        const e = err;
        _transporter = null; // no cachear un transporter roto
        console.error(`[SMTP] ❌ verify() falló\n` +
            `         code=${e.code ?? "?"} address=${e.address ?? "?"} port=${e.port ?? "?"}\n` +
            `         message: ${e.message ?? String(err)}\n` +
            `         → Verifica SMTP_HOST, SMTP_PORT (587), SMTP_SECURE (false), SMTP_USER y SMTP_PASS en Railway.\n` +
            `         → Si el error menciona IPv6 (2607:f8b0...), asegúrate de que family=4 esté compilado (npm run build).`);
    }
};
exports.verifyEmailTransport = verifyEmailTransport;
// ─── Email senders ─────────────────────────────────────────────────────────────
/**
 * Sends the 6-digit account-verification code to the given email address.
 * Llamado como fire-and-forget desde auth.service — los errores aquí no bloquean el registro.
 */
const sendVerificationEmail = async (to, code) => {
    (0, exports.validateEmailConfig)();
    const from = process.env.EMAIL_FROM ?? `"Cars Collections" <${getSmtpUser()}>`;
    try {
        await getTransporter().sendMail({
            from,
            to,
            subject: "Tu código de verificación — Cars Collections",
            html: buildVerificationEmailHtml(code),
            text: `Tu código de verificación es: ${code}\n\nExpira en 15 minutos.\nSi no solicitaste este código, ignora este mensaje.`,
        });
        console.info(`[SMTP] ✅ Email de verificación enviado a ${to}`);
    }
    catch (err) {
        const e = err;
        console.error(`[SMTP] ❌ Error al enviar verificación a ${to}\n` +
            `         code=${e.code ?? "?"} address=${e.address ?? "?"} port=${e.port ?? "?"}\n` +
            `         message: ${e.message ?? String(err)}`);
        _transporter = null; // reset para el próximo intento
        throw new Error("No se pudo enviar el email de verificación. Intenta más tarde.");
    }
};
exports.sendVerificationEmail = sendVerificationEmail;
/**
 * Sends the 6-digit password-reset code to the given email address.
 */
const sendPasswordResetEmail = async (to, code) => {
    (0, exports.validateEmailConfig)();
    const from = process.env.EMAIL_FROM ?? `"Cars Collections" <${getSmtpUser()}>`;
    try {
        await getTransporter().sendMail({
            from,
            to,
            subject: "Tu código para restablecer tu contraseña — Cars Collections",
            html: buildResetEmailHtml(code),
            text: `Tu código para restablecer la contraseña es: ${code}\n\nExpira en 15 minutos.\nSi no solicitaste este código, ignora este mensaje.`,
        });
        console.info(`[SMTP] ✅ Email de recuperación enviado a ${to}`);
    }
    catch (err) {
        const e = err;
        console.error(`[SMTP] ❌ Error al enviar recuperación a ${to}\n` +
            `         code=${e.code ?? "?"} address=${e.address ?? "?"} port=${e.port ?? "?"}\n` +
            `         message: ${e.message ?? String(err)}`);
        _transporter = null; // reset para el próximo intento
        throw new Error("No se pudo enviar el email. Revisa la configuración SMTP o intenta más tarde.");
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
                Para activar tu cuenta, ingresa el siguiente código de verificación en la app:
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
                Si no creaste esta cuenta, puedes ignorar este correo de forma segura.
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
                Ingresa el siguiente código en la app:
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
                Si no solicitaste este código, puedes ignorar este correo de forma segura.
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