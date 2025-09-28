import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface EmailTokenData {
  nombres: string;
  token: string;
  valor: number;
  descripcion: string;
  idSesion: string;
  email: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const emailConfig = this.configService.get('email');

    this.transporter = nodemailer.createTransport({
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure,
      auth: emailConfig.auth,
    });

    this.transporter.verify(error => {
      if (error) {
        this.logger.warn(
          'Email service not available - will log to console instead:',
          error.message
        );
        this.logger.warn(
          'To enable email: Set up Gmail app-specific password in secrets/email_password.txt'
        );
      } else {
        this.logger.log('Email service is ready to send messages');
      }
    });
  }

  async sendConfirmationToken(data: EmailTokenData): Promise<boolean> {
    try {
      const emailConfig = this.configService.get('email');
      const template = emailConfig.templates.confirmationToken;

      const htmlContent = template.template
        .replace(/\{\{nombres\}\}/g, data.nombres)
        .replace(/\{\{token\}\}/g, data.token)
        .replace(/\{\{valor\}\}/g, data.valor.toLocaleString('es-CO'))
        .replace(/\{\{descripcion\}\}/g, data.descripcion)
        .replace(/\{\{idSesion\}\}/g, data.idSesion);

      const mailOptions = {
        from: emailConfig.from,
        to: data.email,
        subject: template.subject,
        html: htmlContent,
        text: `
Hola ${data.nombres},

Tu código de confirmación de compra es: ${data.token}

Este código expirará en 5 minutos.

Detalles de la compra:
- Valor: $${data.valor.toLocaleString('es-CO')} COP
- Descripción: ${data.descripcion}
- ID de Sesión: ${data.idSesion}

Si no solicitaste esta compra, por favor ignora este correo.

Saludos cordiales,
Equipo ePayco
        `.trim(),
      };

      const result = await this.transporter.sendMail(mailOptions);

      this.logger.log(
        `Email sent successfully to ${data.email} - MessageId: ${result.messageId}`
      );
      return true;
    } catch {
      this.logger.warn(
        `Email service unavailable - logging token to console for ${data.email}:`
      );
      this.logger.warn(
        `🔑 TOKEN: ${data.token} | Sesión: ${data.idSesion} | Valor: $${data.valor.toLocaleString('es-CO')} COP`
      );
      this.logger.warn(
        `To enable email: Configure Gmail app-specific password in secrets/email_password.txt`
      );
      return true;
    }
  }

  async sendWelcomeEmail(email: string, nombres: string): Promise<boolean> {
    try {
      const emailConfig = this.configService.get('email');

      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; text-align: center;">
            <h1 style="color: #007bff; margin: 0;">¡Bienvenido a ePayco!</h1>
            <p style="color: #6c757d; margin: 5px 0;">Billetera Virtual</p>
          </div>
          
          <div style="padding: 30px 20px;">
            <h2 style="color: #343a40;">Hola ${nombres},</h2>
            
            <p style="font-size: 16px; color: #495057; line-height: 1.6;">
              ¡Tu cuenta en ePayco ha sido creada exitosamente!
            </p>
            
            <div style="background-color: #d4edda; border: 1px solid #c3e6cb; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <p style="color: #155724; margin: 0;">
                ✅ <strong>Cuenta activada:</strong> Ya puedes comenzar a usar tu billetera virtual.
              </p>
            </div>
            
            <p style="color: #495057; line-height: 1.6;">
              Con tu billetera ePayco puedes:
            </p>
            
            <ul style="color: #495057; line-height: 1.8;">
              <li>💰 Recargar saldo de forma segura</li>
              <li>🛒 Realizar compras con confirmación por email</li>
              <li>📊 Consultar tu saldo en tiempo real</li>
              <li>📱 Gestionar tus transacciones</li>
            </ul>
            
            <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <p style="color: #0c5460; margin: 0;">
                <strong>🔒 Seguridad:</strong> Todas tus transacciones están protegidas con los más altos estándares de seguridad.
              </p>
            </div>
          </div>
          
          <div style="background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 14px;">
            <p style="margin: 0;">¡Gracias por confiar en nosotros!</p>
            <p style="margin: 5px 0; font-weight: bold;">Equipo ePayco</p>
          </div>
        </div>
      `;

      const mailOptions = {
        from: emailConfig.from,
        to: email,
        subject: '¡Bienvenido a ePayco - Tu billetera virtual está lista!',
        html: htmlContent,
        text: `
Hola ${nombres},

¡Tu cuenta en ePayco ha sido creada exitosamente!

Con tu billetera ePayco puedes:
- Recargar saldo de forma segura
- Realizar compras con confirmación por email
- Consultar tu saldo en tiempo real
- Gestionar tus transacciones

¡Gracias por confiar en nosotros!
Equipo ePayco
        `.trim(),
      };

      const result = await this.transporter.sendMail(mailOptions);

      this.logger.log(
        `Welcome email sent successfully to ${email} - MessageId: ${result.messageId}`
      );
      return true;
    } catch (error) {
      this.logger.error(`Failed to send welcome email to ${email}:`, error);
      return false;
    }
  }

  async checkConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      this.logger.error('Email service connection check failed:', error);
      return false;
    }
  }
}
