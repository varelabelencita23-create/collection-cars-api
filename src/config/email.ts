import nodemailer from "nodemailer";

const SMTP_PASS_PLACEHOLDER = "TU_APP_PASSWORD_GMAIL_AQUI";

if (!process.env.SMTP_PASS || process.env.SMTP_PASS === SMTP_PASS_PLACEHOLDER) {
  console.warn(
    "[email] ⚠️  SMTP_PASS no está configurado o contiene el valor de ejemplo. " +
    "Los emails de recuperación de contraseña fallarán hasta que configures un " +
    "App Password de Gmail en las variables de entorno (SMTP_PASS)."
  );
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Sends the 6-digit password-reset code to the given email address.
 * The caller is responsible for generating and hashing the code before calling this.
 */
export const sendPasswordResetEmail = async (
  to: string,
  code: string
): Promise<void> => {
  if (!process.env.SMTP_PASS || process.env.SMTP_PASS === SMTP_PASS_PLACEHOLDER) {
    const err = new Error(
      "El servicio de email no está configurado. Contactá al administrador."
    );
    console.error("[email] ❌ SMTP_PASS ausente o con valor de ejemplo. Configurarlo en Railway → Variables.");
    throw err;
  }

  const from = process.env.EMAIL_FROM ?? `"Cars Collections" <noreply@carscollections.app>`;

  try {
    await transporter.sendMail({
      from,
      to,
      subject: "Tu código para restablecer tu contraseña",
      html: buildResetEmailHtml(code),
      text: `Tu código de verificación es: ${code}\n\nExpira en 15 minutos.\nSi no solicitaste este código, ignorá este mensaje.`,
    });
  } catch (err) {
    console.error("[email] ❌ Error al enviar email de recuperación a", to, ":", err);
    throw err;
  }
};

function buildResetEmailHtml(code: string): string {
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
