import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  EmailService,
  EmailTokenData,
} from '../../src/modules/email/email.service';
import * as nodemailer from 'nodemailer';

// Mock nodemailer
jest.mock('nodemailer');
const mockedNodemailer = nodemailer as jest.Mocked<typeof nodemailer>;

describe('EmailService', () => {
  let service: EmailService;
  let configService: ConfigService;
  let mockTransporter: any;

  beforeEach(async () => {
    mockTransporter = {
      verify: jest.fn().mockImplementation((callback) => {
        if (callback) {
          setImmediate(() => callback(null, true));
        }
        return Promise.resolve(true);
      }),
      sendMail: jest.fn(),
    };

    mockedNodemailer.createTransport.mockReturnValue(mockTransporter);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'email') {
                return {
                  host: 'smtp.gmail.com',
                  port: 587,
                  secure: false,
                  auth: {
                    user: 'test@example.com',
                    pass: 'test-password',
                  },
                  from: 'test@example.com',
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
              }
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<EmailService>(EmailService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    // Ensure all timers are cleared
    jest.clearAllTimers();
  });

  describe('sendConfirmationToken', () => {
    const testData: EmailTokenData = {
      nombres: 'Juan Carlos Pérez',
      token: '123456',
      valor: 25000,
      descripcion: 'Compra de prueba en tienda online',
      idSesion: 'uuid-session-id',
      email: 'juan.perez@test.com',
    };

    it('should send confirmation email successfully', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      const result = await service.sendConfirmationToken(testData);

      // Assert
      expect(result).toBe(true);
      expect(mockTransporter.sendMail).toHaveBeenCalledTimes(1);

      const sentMail = mockTransporter.sendMail.mock.calls[0][0];
      expect(sentMail.to).toBe(testData.email);
      expect(sentMail.from).toBe('test@example.com');
      expect(sentMail.subject).toBe(
        'ePayco - Código de Confirmación de Compra'
      );
    });

    it('should properly embed token in email content', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      // Check HTML content contains the token
      expect(sentMail.html).toContain(testData.token);
      expect(sentMail.html).toContain('123456');

      // Check text content contains the token
      expect(sentMail.text).toContain(testData.token);
      expect(sentMail.text).toContain('123456');
    });

    it('should properly embed all template variables', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      // Check HTML content contains all variables
      expect(sentMail.html).toContain(testData.nombres);
      expect(sentMail.html).toContain(testData.token);
      expect(sentMail.html).toContain('25.000'); // Formatted value
      expect(sentMail.html).toContain(testData.descripcion);
      expect(sentMail.html).toContain(testData.idSesion);

      // Check text content contains all variables
      expect(sentMail.text).toContain(testData.nombres);
      expect(sentMail.text).toContain(testData.token);
      expect(sentMail.text).toContain('25.000'); // Formatted value
      expect(sentMail.text).toContain(testData.descripcion);
      expect(sentMail.text).toContain(testData.idSesion);
    });

    it('should format currency values correctly', async () => {
      // Arrange
      const testDataWithLargeAmount: EmailTokenData = {
        ...testData,
        valor: 1500000,
      };
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testDataWithLargeAmount);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      // Check Colombian currency formatting
      expect(sentMail.html).toContain('1.500.000');
      expect(sentMail.text).toContain('1.500.000');
    });

    it('should handle email service failure gracefully', async () => {
      // Arrange
      mockTransporter.sendMail.mockRejectedValue(
        new Error('SMTP connection failed')
      );

      // Act
      const result = await service.sendConfirmationToken(testData);

      // Assert
      expect(result).toBe(true); // Should return true to not block transaction
    });

    it('should handle email service failure and log token to console', async () => {
      // Arrange
      const loggerSpy = jest
        .spyOn(service['logger'], 'warn')
        .mockImplementation();
      mockTransporter.sendMail.mockRejectedValue(
        new Error('SMTP connection failed')
      );

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Email service unavailable - logging token to console'
        )
      );
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining(`🔑 TOKEN: ${testData.token}`)
      );
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining(`Sesión: ${testData.idSesion}`)
      );
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          `Valor: $${testData.valor.toLocaleString('es-CO')} COP`
        )
      );

      loggerSpy.mockRestore();
    });

    it('should include proper email headers and structure', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      expect(sentMail.from).toBe('test@example.com');
      expect(sentMail.to).toBe(testData.email);
      expect(sentMail.subject).toBe(
        'ePayco - Código de Confirmación de Compra'
      );
      expect(sentMail.html).toBeDefined();
      expect(sentMail.text).toBeDefined();
    });

    it('should include security warning in email content', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      // Check HTML contains security warning
      expect(sentMail.html).toContain(
        'Si no solicitaste esta compra, por favor ignora este correo'
      );

      // Check text contains security warning
      expect(sentMail.text).toContain(
        'Si no solicitaste esta compra, por favor ignora este correo'
      );
    });

    it('should include expiration warning in email content', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      // Check HTML contains expiration warning
      expect(sentMail.html).toContain('Este código expirará en 5 minutos');

      // Check text contains expiration warning
      expect(sentMail.text).toContain('Este código expirará en 5 minutos');
    });
  });

  describe('sendWelcomeEmail', () => {
    const testEmail = 'nuevo.usuario@test.com';
    const testNombres = 'María González';

    it('should send welcome email successfully', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'welcome-message-id',
      });

      // Act
      const result = await service.sendWelcomeEmail(testEmail, testNombres);

      // Assert
      expect(result).toBe(true);
      expect(mockTransporter.sendMail).toHaveBeenCalledTimes(1);

      const sentMail = mockTransporter.sendMail.mock.calls[0][0];
      expect(sentMail.to).toBe(testEmail);
      expect(sentMail.from).toBe('test@example.com');
      expect(sentMail.subject).toBe(
        '¡Bienvenido a ePayco - Tu billetera virtual está lista!'
      );
    });

    it('should embed user name in welcome email', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'welcome-message-id',
      });

      // Act
      await service.sendWelcomeEmail(testEmail, testNombres);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      expect(sentMail.html).toContain(testNombres);
      expect(sentMail.text).toContain(testNombres);
    });

    it('should include welcome email features list', async () => {
      // Arrange
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'welcome-message-id',
      });

      // Act
      await service.sendWelcomeEmail(testEmail, testNombres);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      // Check HTML contains features
      expect(sentMail.html).toContain('Recargar saldo de forma segura');
      expect(sentMail.html).toContain(
        'Realizar compras con confirmación por email'
      );
      expect(sentMail.html).toContain('Consultar tu saldo en tiempo real');
      expect(sentMail.html).toContain('Gestionar tus transacciones');

      // Check text contains features
      expect(sentMail.text).toContain('Recargar saldo de forma segura');
      expect(sentMail.text).toContain(
        'Realizar compras con confirmación por email'
      );
      expect(sentMail.text).toContain('Consultar tu saldo en tiempo real');
      expect(sentMail.text).toContain('Gestionar tus transacciones');
    });

    it('should handle welcome email failure', async () => {
      // Arrange
      mockTransporter.sendMail.mockRejectedValue(
        new Error('SMTP connection failed')
      );

      // Act
      const result = await service.sendWelcomeEmail(testEmail, testNombres);

      // Assert
      expect(result).toBe(false); // Welcome email failure should return false
    });
  });

  describe('checkConnection', () => {
    it('should return true when connection is successful', async () => {
      // Arrange
      mockTransporter.verify.mockClear();
      mockTransporter.verify.mockResolvedValue(true);

      // Act
      const result = await service.checkConnection();

      // Assert
      expect(result).toBe(true);
      expect(mockTransporter.verify).toHaveBeenCalledTimes(1);
    });

    it('should return false when connection fails', async () => {
      // Arrange
      mockTransporter.verify.mockClear();
      mockTransporter.verify.mockRejectedValue(new Error('Connection failed'));

      // Act
      const result = await service.checkConnection();

      // Assert
      expect(result).toBe(false);
      expect(mockTransporter.verify).toHaveBeenCalledTimes(1);
    });
  });

  describe('Email Content Validation', () => {
    it('should validate confirmation email HTML structure', async () => {
      // Arrange
      const testData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 50000,
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];
      const htmlContent = sentMail.html;

      // Validate HTML structure
      expect(htmlContent).toContain(
        '<div style="font-family: Arial, sans-serif;'
      );
      expect(htmlContent).toContain(
        '<h1 style="color: #007bff; margin: 0;">ePayco</h1>'
      );
      expect(htmlContent).toContain(
        '<span style="font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 4px;">123456</span>'
      );
      expect(htmlContent).toContain(
        '<p style="color: #856404; margin: 0; font-weight: bold;">⏰ Este código expirará en 5 minutos</p>'
      );
    });

    it('should validate confirmation email text fallback', async () => {
      // Arrange
      const testData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 50000,
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testData);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];
      const textContent = sentMail.text;

      // Validate text structure
      expect(textContent).toContain('Hola Test User,');
      expect(textContent).toContain(
        'Tu código de confirmación de compra es: 123456'
      );
      expect(textContent).toContain('Este código expirará en 5 minutos.');
      expect(textContent).toContain('Valor: $50.000 COP');
      expect(textContent).toContain('Descripción: Test purchase');
      expect(textContent).toContain('ID de Sesión: test-session');
    });

    it('should handle special characters in email content', async () => {
      // Arrange
      const testDataWithSpecialChars: EmailTokenData = {
        nombres: "José María O'Connor",
        token: '123456',
        valor: 50000,
        descripcion: 'Compra con "caracteres especiales" & símbolos',
        idSesion: 'test-session',
        email: 'test@example.com',
      };
      mockTransporter.sendMail.mockResolvedValue({
        messageId: 'test-message-id',
      });

      // Act
      await service.sendConfirmationToken(testDataWithSpecialChars);

      // Assert
      const sentMail = mockTransporter.sendMail.mock.calls[0][0];

      expect(sentMail.html).toContain("José María O'Connor");
      expect(sentMail.html).toContain(
        'Compra con "caracteres especiales" & símbolos'
      );
      expect(sentMail.text).toContain("José María O'Connor");
      expect(sentMail.text).toContain(
        'Compra con "caracteres especiales" & símbolos'
      );
    });
  });
});
