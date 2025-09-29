import { EmailMockHelper } from '../helpers/email-mock.helper';
import { EmailTokenData } from '../../src/modules/email/email.service';

describe('EmailMockHelper', () => {
  beforeEach(() => {
    EmailMockHelper.reset();
  });

  afterEach(() => {
    EmailMockHelper.reset();
  });

  describe('Basic Email Mocking', () => {
    it('should send confirmation email successfully', async () => {
      // Arrange
      const emailData: EmailTokenData = {
        nombres: 'Juan Carlos Pérez',
        token: '123456',
        valor: 25000,
        descripcion: 'Compra de prueba',
        idSesion: 'test-session',
        email: 'juan.perez@test.com',
      };

      // Act
      const result = await EmailMockHelper.mockSendConfirmationToken(emailData);

      // Assert
      expect(result).toBe(true);

      const emailCalls = EmailMockHelper.getConfirmationEmails();
      expect(emailCalls).toHaveLength(1);
      expect(emailCalls[0].success).toBe(true);
      expect(emailCalls[0].data).toEqual(emailData);
    });

    it('should send welcome email successfully', async () => {
      // Arrange
      const email = 'nuevo.usuario@test.com';
      const nombres = 'María González';

      // Act
      const result = await EmailMockHelper.mockSendWelcomeEmail(email, nombres);

      // Assert
      expect(result).toBe(true);

      const emailCalls = EmailMockHelper.getWelcomeEmails();
      expect(emailCalls).toHaveLength(1);
      expect(emailCalls[0].success).toBe(true);
      expect(emailCalls[0].data.email).toBe(email);
      expect(emailCalls[0].data.nombres).toBe(nombres);
    });

    it('should check connection successfully', async () => {
      // Act
      const result = await EmailMockHelper.mockCheckConnection();

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('Email Failure Handling', () => {
    it('should handle confirmation email failure', async () => {
      // Arrange
      EmailMockHelper.setFailureMode(true, 1.0); // 100% failure rate

      const emailData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 25000,
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };

      // Act & Assert
      await expect(
        EmailMockHelper.mockSendConfirmationToken(emailData)
      ).rejects.toThrow('Mock email service failure');

      const emailCalls = EmailMockHelper.getConfirmationEmails();
      expect(emailCalls).toHaveLength(1);
      expect(emailCalls[0].success).toBe(false);
      expect(emailCalls[0].error).toBe('Mock email service failure');
    });

    it('should handle welcome email failure', async () => {
      // Arrange
      EmailMockHelper.setFailureMode(true, 1.0); // 100% failure rate

      const email = 'test@example.com';
      const nombres = 'Test User';

      // Act & Assert
      await expect(
        EmailMockHelper.mockSendWelcomeEmail(email, nombres)
      ).rejects.toThrow('Mock email service failure');

      const emailCalls = EmailMockHelper.getWelcomeEmails();
      expect(emailCalls).toHaveLength(1);
      expect(emailCalls[0].success).toBe(false);
      expect(emailCalls[0].error).toBe('Mock email service failure');
    });

    it('should handle connection check failure', async () => {
      // Arrange
      EmailMockHelper.setFailureMode(true, 1.0); // 100% failure rate

      // Act
      const result = await EmailMockHelper.mockCheckConnection();

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('Intermittent Failures', () => {
    it('should handle intermittent email failures', async () => {
      // Arrange
      EmailMockHelper.setFailureMode(true, 0.5); // 50% failure rate

      const emailData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 25000,
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };

      // Act - Send multiple emails
      const emailCount = 20;
      const results = [];
      for (let i = 0; i < emailCount; i++) {
        try {
          const result =
            await EmailMockHelper.mockSendConfirmationToken(emailData);
          results.push(result);
        } catch {
          results.push(false);
        }
      }

      // Assert - Verify some emails succeeded and some failed
      const emailCalls = EmailMockHelper.getConfirmationEmails();
      expect(emailCalls).toHaveLength(emailCount);

      const successCount = EmailMockHelper.getEmailSuccessCount();
      const failureCount = EmailMockHelper.getEmailFailureCount();

      expect(successCount + failureCount).toBe(emailCount);
      expect(successCount).toBeGreaterThan(0);
      expect(failureCount).toBeGreaterThan(0);
    });
  });

  describe('Email Content Validation', () => {
    it('should validate confirmation email content', () => {
      // Arrange
      const emailData: EmailTokenData = {
        nombres: 'Juan Carlos Pérez',
        token: '123456',
        valor: 25000,
        descripcion: 'Compra de prueba',
        idSesion: 'test-session',
        email: 'juan.perez@test.com',
      };

      // Act
      EmailMockHelper.mockSendConfirmationToken(emailData);

      // Assert
      const isValid =
        EmailMockHelper.validateConfirmationEmailContent(emailData);
      expect(isValid).toBe(true);
    });

    it('should validate welcome email content', () => {
      // Arrange
      const email = 'nuevo.usuario@test.com';
      const nombres = 'María González';

      // Act
      EmailMockHelper.mockSendWelcomeEmail(email, nombres);

      // Assert
      const isValid = EmailMockHelper.validateWelcomeEmailContent(
        email,
        nombres
      );
      expect(isValid).toBe(true);
    });

    it('should validate token embedding', () => {
      // Arrange
      const emailData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 25000,
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };

      // Act
      EmailMockHelper.mockSendConfirmationToken(emailData);

      // Assert
      const isValid = EmailMockHelper.validateTokenEmbedding(emailData.token);
      expect(isValid).toBe(true);
    });

    it('should validate currency formatting', () => {
      // Arrange
      const emailData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 1500000, // Large amount
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };

      // Act
      EmailMockHelper.mockSendConfirmationToken(emailData);

      // Assert
      const isValid = EmailMockHelper.validateCurrencyFormatting(
        emailData.valor
      );
      expect(isValid).toBe(true);
    });

    it('should reject invalid confirmation email content', () => {
      // Arrange
      const invalidData = {
        nombres: '', // Empty name
        token: '123', // Invalid token format
        valor: -1000, // Negative value
        descripcion: '',
        idSesion: '',
        email: 'invalid-email', // Invalid email format
      };

      // Act
      EmailMockHelper.mockSendConfirmationToken(invalidData);

      // Assert
      const isValid =
        EmailMockHelper.validateConfirmationEmailContent(invalidData);
      expect(isValid).toBe(false);
    });

    it('should reject invalid welcome email content', () => {
      // Arrange
      const invalidEmail = 'invalid-email';
      const invalidNombres = '';

      // Act
      EmailMockHelper.mockSendWelcomeEmail(invalidEmail, invalidNombres);

      // Assert
      const isValid = EmailMockHelper.validateWelcomeEmailContent(
        invalidEmail,
        invalidNombres
      );
      expect(isValid).toBe(false);
    });
  });

  describe('Email Service Metrics', () => {
    it('should track email service metrics', async () => {
      // Arrange
      const emailData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 25000,
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };

      // Act
      await EmailMockHelper.mockSendConfirmationToken(emailData);
      await EmailMockHelper.mockSendWelcomeEmail(
        'test@example.com',
        'Test User'
      );

      // Assert
      expect(EmailMockHelper.getTotalEmailCount()).toBe(2);
      expect(EmailMockHelper.getEmailSuccessCount()).toBe(2);
      expect(EmailMockHelper.getEmailFailureCount()).toBe(0);
      expect(EmailMockHelper.hasEmailBeenSent('confirmation')).toBe(true);
      expect(EmailMockHelper.hasEmailBeenSent('welcome')).toBe(true);
    });

    it('should track email calls by session', async () => {
      // Arrange
      const sessionId = 'test-session-123';
      const emailData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 25000,
        descripcion: 'Test purchase',
        idSesion: sessionId,
        email: 'test@example.com',
      };

      // Act
      await EmailMockHelper.mockSendConfirmationToken(emailData);

      // Assert
      const sessionEmails = EmailMockHelper.getEmailCallsForSession(sessionId);
      expect(sessionEmails).toHaveLength(1);
      expect(sessionEmails[0].type).toBe('confirmation');
      expect(sessionEmails[0].data.idSesion).toBe(sessionId);
    });

    it('should track email calls by email address', async () => {
      // Arrange
      const email = 'test@example.com';
      const nombres = 'Test User';

      // Act
      await EmailMockHelper.mockSendWelcomeEmail(email, nombres);

      // Assert
      const emailCalls = EmailMockHelper.getEmailCallsForEmail(email);
      expect(emailCalls).toHaveLength(1);
      expect(emailCalls[0].type).toBe('welcome');
      expect(emailCalls[0].data.email).toBe(email);
    });
  });

  describe('Email Service Error Handling', () => {
    it('should handle malformed email data gracefully', async () => {
      // Arrange
      const malformedData = {
        nombres: '', // Empty name
        token: '123', // Invalid token format
        valor: -1000, // Negative value
        descripcion: '',
        idSesion: '',
        email: 'invalid-email', // Invalid email format
      };

      // Act
      const result =
        await EmailMockHelper.mockSendConfirmationToken(malformedData);

      // Assert - Should still attempt to send email
      expect(result).toBe(true);

      const emailCalls = EmailMockHelper.getConfirmationEmails();
      expect(emailCalls).toHaveLength(1);
    });

    it('should handle special characters in email content', async () => {
      // Arrange
      const emailDataWithSpecialChars: EmailTokenData = {
        nombres: "José María O'Connor",
        token: '123456',
        valor: 50000,
        descripcion: 'Compra con "caracteres especiales" & símbolos',
        idSesion: 'test-session',
        email: 'test@example.com',
      };

      // Act
      const result = await EmailMockHelper.mockSendConfirmationToken(
        emailDataWithSpecialChars
      );

      // Assert
      expect(result).toBe(true);

      const emailCalls = EmailMockHelper.getConfirmationEmails();
      expect(emailCalls).toHaveLength(1);
      expect(emailCalls[0].data).toEqual(emailDataWithSpecialChars);
    });
  });

  describe('Email Service State Management', () => {
    it('should reset email service state', () => {
      // Arrange
      const emailData: EmailTokenData = {
        nombres: 'Test User',
        token: '123456',
        valor: 25000,
        descripcion: 'Test purchase',
        idSesion: 'test-session',
        email: 'test@example.com',
      };

      // Act
      EmailMockHelper.mockSendConfirmationToken(emailData);
      expect(EmailMockHelper.getTotalEmailCount()).toBe(1);

      EmailMockHelper.reset();

      // Assert
      expect(EmailMockHelper.getTotalEmailCount()).toBe(0);
      expect(EmailMockHelper.getEmailSuccessCount()).toBe(0);
      expect(EmailMockHelper.getEmailFailureCount()).toBe(0);
    });

    it('should set failure mode correctly', () => {
      // Arrange
      EmailMockHelper.setFailureMode(true, 0.8); // 80% failure rate

      // Act
      const result = EmailMockHelper.mockCheckConnection();

      // Assert
      expect(result).toBe(false);
    });

    it('should disable failure mode correctly', () => {
      // Arrange
      EmailMockHelper.setFailureMode(false, 0.5); // Disable failure mode

      // Act
      const result = EmailMockHelper.mockCheckConnection();

      // Assert
      expect(result).toBe(true);
    });
  });
});
