import { registerAs } from '@nestjs/config';
import { readFileSync } from 'fs';

export const emailConfig = registerAs('email', () => {
  let password: string;
  try {
    const passwordFile = process.env.EMAIL_PASSWORD_FILE;
    password = passwordFile
      ? readFileSync(passwordFile, 'utf8').trim()
      : process.env.EMAIL_PASSWORD || '';
  } catch {
    console.warn(
      'Could not read email password from secret file, using environment variable'
    );
    password = process.env.EMAIL_PASSWORD || '';
  }

  return {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER || '',
      pass: password,
    },
    from:
      process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@epayco.com',
    templates: {
      confirmationToken: {
        subject: 'ePayco - Código de Confirmación de Compra',
        template: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; text-align: center;">
              <h1 style="color: #007bff; margin: 0;">ePayco</h1>
              <p style="color: #6c757d; margin: 5px 0;">Billetera Virtual</p>
            </div>
            
            <div style="padding: 30px 20px;">
              <h2 style="color: #343a40;">Hola {{nombres}},</h2>
              
              <p style="font-size: 16px; color: #495057; line-height: 1.6;">
                Tu código de confirmación de compra es:
              </p>
              
              <div style="background-color: #e9ecef; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px;">
                <span style="font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 4px;">{{token}}</span>
              </div>
              
              <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 15px; margin: 20px 0;">
                <p style="color: #856404; margin: 0; font-weight: bold;">⏰ Este código expirará en 5 minutos</p>
              </div>
              
              <div style="margin: 20px 0;">
                <p style="color: #6c757d; margin: 5px 0;"><strong>Detalles de la compra:</strong></p>
                <p style="color: #6c757d; margin: 5px 0;">Valor: $\{{valor}} COP</p>
                <p style="color: #6c757d; margin: 5px 0;">Descripción: {{descripcion}}</p>
                <p style="color: #6c757d; margin: 5px 0;">ID de Sesión: {{idSesion}}</p>
              </div>
              
              <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; border-radius: 8px; padding: 15px; margin: 20px 0;">
                <p style="color: #0c5460; margin: 0;">
                  <strong>🔒 Seguridad:</strong> Si no solicitaste esta compra, por favor ignora este correo.
                </p>
              </div>
            </div>
            
            <div style="background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 14px;">
              <p style="margin: 0;">Saludos cordiales,</p>
              <p style="margin: 5px 0; font-weight: bold;">Equipo ePayco</p>
              <hr style="border: none; border-top: 1px solid #dee2e6; margin: 15px 0;">
              <p style="margin: 0; font-size: 12px;">
                Este es un correo automático, por favor no responder.
              </p>
            </div>
          </div>
        `,
      },
    },
  };
});
