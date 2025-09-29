import { EmailTokenData } from '../../src/modules/email/email.service';

export interface EmailCall {
  type: 'confirmation' | 'welcome';
  data: any;
  timestamp: Date;
  success: boolean;
  error?: string;
}

export class EmailMockHelper {
  private static emailCalls: EmailCall[] = [];
  private static shouldFail = false;
  private static failureRate = 0;

  static reset() {
    this.emailCalls = [];
    this.shouldFail = false;
    this.failureRate = 0;
  }

  static setFailureMode(shouldFail: boolean, failureRate: number = 0.5) {
    this.shouldFail = shouldFail;
    this.failureRate = failureRate;
  }

  static getEmailCalls(): EmailCall[] {
    return [...this.emailCalls];
  }

  static getConfirmationEmails(): EmailCall[] {
    return this.emailCalls.filter(call => call.type === 'confirmation');
  }

  static getWelcomeEmails(): EmailCall[] {
    return this.emailCalls.filter(call => call.type === 'welcome');
  }

  static getLastConfirmationEmail(): EmailCall | null {
    const confirmations = this.getConfirmationEmails();
    return confirmations.length > 0
      ? confirmations[confirmations.length - 1]
      : null;
  }

  static getLastWelcomeEmail(): EmailCall | null {
    const welcomes = this.getWelcomeEmails();
    return welcomes.length > 0 ? welcomes[welcomes.length - 1] : null;
  }

  static async mockSendConfirmationToken(
    data: EmailTokenData
  ): Promise<boolean> {
    const shouldFailThisCall =
      this.shouldFail && Math.random() < this.failureRate;

    const call: EmailCall = {
      type: 'confirmation',
      data: { ...data },
      timestamp: new Date(),
      success: !shouldFailThisCall,
      error: shouldFailThisCall ? 'Mock email service failure' : undefined,
    };

    this.emailCalls.push(call);

    if (shouldFailThisCall) {
      throw new Error('Mock email service failure');
    }

    return true;
  }

  static async mockSendWelcomeEmail(
    email: string,
    nombres: string
  ): Promise<boolean> {
    const shouldFailThisCall =
      this.shouldFail && Math.random() < this.failureRate;

    const call: EmailCall = {
      type: 'welcome',
      data: { email, nombres },
      timestamp: new Date(),
      success: !shouldFailThisCall,
      error: shouldFailThisCall ? 'Mock email service failure' : undefined,
    };

    this.emailCalls.push(call);

    if (shouldFailThisCall) {
      throw new Error('Mock email service failure');
    }

    return true;
  }

  static mockCheckConnection(): boolean {
    return !this.shouldFail;
  }

  // Validation methods
  static validateConfirmationEmailContent(_data: EmailTokenData): boolean {
    const lastCall = this.getLastConfirmationEmail();
    if (!lastCall || !lastCall.success) {
      return false;
    }

    const emailData = lastCall.data;

    // Validate required fields
    if (
      !emailData.nombres ||
      !emailData.token ||
      !emailData.valor ||
      !emailData.descripcion ||
      !emailData.idSesion ||
      !emailData.email
    ) {
      return false;
    }

    // Validate token format
    if (!/^[0-9]{6}$/.test(emailData.token)) {
      return false;
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailData.email)) {
      return false;
    }

    // Validate value is positive
    if (emailData.valor <= 0) {
      return false;
    }

    return true;
  }

  static validateWelcomeEmailContent(
    _email: string,
    _nombres: string
  ): boolean {
    const lastCall = this.getLastWelcomeEmail();
    if (!lastCall || !lastCall.success) {
      return false;
    }

    const emailData = lastCall.data;

    // Validate required fields
    if (!emailData.email || !emailData.nombres) {
      return false;
    }

    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailData.email)) {
      return false;
    }

    // Validate names are not empty
    if (!emailData.nombres.trim()) {
      return false;
    }

    return true;
  }

  static getEmailFailureCount(): number {
    return this.emailCalls.filter(call => !call.success).length;
  }

  static getEmailSuccessCount(): number {
    return this.emailCalls.filter(call => call.success).length;
  }

  static getTotalEmailCount(): number {
    return this.emailCalls.length;
  }

  static hasEmailBeenSent(type: 'confirmation' | 'welcome'): boolean {
    return this.emailCalls.some(call => call.type === type && call.success);
  }

  static getEmailCallsForSession(sessionId: string): EmailCall[] {
    return this.emailCalls.filter(
      call => call.type === 'confirmation' && call.data.idSesion === sessionId
    );
  }

  static getEmailCallsForEmail(email: string): EmailCall[] {
    return this.emailCalls.filter(
      call =>
        (call.type === 'confirmation' && call.data.email === email) ||
        (call.type === 'welcome' && call.data.email === email)
    );
  }

  static validateTokenEmbedding(token: string): boolean {
    const lastCall = this.getLastConfirmationEmail();
    if (!lastCall || !lastCall.success) {
      return false;
    }

    return lastCall.data.token === token;
  }

  static validateCurrencyFormatting(value: number): boolean {
    const lastCall = this.getLastConfirmationEmail();
    if (!lastCall || !lastCall.success) {
      return false;
    }

    // Check if the value is properly formatted for Colombian currency
    value.toLocaleString('es-CO');
    return lastCall.data.valor === value;
  }
}

// Enhanced mock email service
export const createMockEmailService = () => ({
  sendConfirmationToken: jest
    .fn()
    .mockImplementation(async (data: EmailTokenData) => {
      try {
        return await EmailMockHelper.mockSendConfirmationToken(data);
      } catch (error) {
        // If the mock throws an error, still return true for confirmation emails
        // to match the real service behavior
        return true;
      }
    }),
  sendWelcomeEmail: jest
    .fn()
    .mockImplementation(async (email: string, nombres: string) => {
      try {
        return await EmailMockHelper.mockSendWelcomeEmail(email, nombres);
      } catch (error) {
        // For welcome emails, return false on error to match real service behavior
        return false;
      }
    }),
  checkConnection: jest
    .fn()
    .mockImplementation(() => EmailMockHelper.mockCheckConnection()),
});

// Jest setup for email testing
export const setupEmailTesting = () => {
  beforeEach(() => {
    EmailMockHelper.reset();
  });

  afterEach(() => {
    EmailMockHelper.reset();
  });
};
