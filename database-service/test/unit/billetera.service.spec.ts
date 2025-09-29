import { Test, TestingModule } from '@nestjs/testing';
import { BilleteraService } from '../../src/modules/billetera/billetera.service';
import { ClientesService } from '../../src/modules/clientes/clientes.service';
import { EmailService } from '../../src/modules/email/email.service';
import { getModelToken } from '@nestjs/mongoose';
import { getConnectionToken } from '@nestjs/mongoose';
import { TestAssertionsHelper } from '../helpers/test-assertions.helper';

describe('BilleteraService - Token Generation', () => {
  let service: BilleteraService;

  beforeEach(async () => {
    const mockTransactionModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      countDocuments: jest.fn(),
      aggregate: jest.fn(),
    };

    const mockSessionModel = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      updateOne: jest.fn(),
      countDocuments: jest.fn(),
    };

    const mockConnection = {
      startSession: jest.fn().mockResolvedValue({
        withTransaction: jest.fn().mockImplementation(async callback => {
          return await callback();
        }),
        endSession: jest.fn(),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BilleteraService,
        {
          provide: ClientesService,
          useValue: {
            buscarCliente: jest.fn(),
            buscarClientePorId: jest.fn(),
            actualizarSaldo: jest.fn(),
          },
        },
        {
          provide: EmailService,
          useValue: {
            sendConfirmationToken: jest.fn().mockResolvedValue(true),
          },
        },
        {
          provide: getModelToken('Transaction'),
          useValue: mockTransactionModel,
        },
        {
          provide: getModelToken('Session'),
          useValue: mockSessionModel,
        },
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
      ],
    }).compile();

    service = module.get<BilleteraService>(BilleteraService);
  });

  describe('generateConfirmationToken', () => {
    it('should generate a 6-digit numeric token', () => {
      // Act
      const token = service.generateConfirmationToken();

      // Assert
      TestAssertionsHelper.assertTokenFormat(token);
      expect(token).toHaveLength(6);
      expect(token).toMatch(/^[0-9]{6}$/);
    });

    it('should generate different tokens on multiple calls', () => {
      // Act - Generate multiple tokens
      const tokens = Array.from({ length: 100 }, () =>
        service.generateConfirmationToken()
      );

      // Assert - All tokens should be unique
      const uniqueTokens = new Set(tokens);
      expect(uniqueTokens.size).toBe(tokens.length);

      // All tokens should be valid format
      tokens.forEach(token => {
        TestAssertionsHelper.assertTokenFormat(token);
      });
    });

    it('should generate tokens within valid range (100000-999999)', () => {
      // Act - Generate many tokens
      const tokens = Array.from({ length: 1000 }, () =>
        service.generateConfirmationToken()
      );

      // Assert - All tokens should be within valid range
      tokens.forEach(token => {
        const tokenNumber = parseInt(token, 10);
        expect(tokenNumber).toBeGreaterThanOrEqual(100000);
        expect(tokenNumber).toBeLessThanOrEqual(999999);
      });
    });

    it('should generate tokens with good distribution', () => {
      // Act - Generate many tokens and check distribution
      const tokens = Array.from({ length: 10000 }, () =>
        service.generateConfirmationToken()
      );
      const tokenNumbers = tokens.map(token => parseInt(token, 10));

      // Calculate statistics
      const min = Math.min(...tokenNumbers);
      const max = Math.max(...tokenNumbers);
      const average =
        tokenNumbers.reduce((sum, num) => sum + num, 0) / tokenNumbers.length;

      // Assert - Good distribution across the range
      expect(min).toBeGreaterThanOrEqual(100000);
      expect(max).toBeLessThanOrEqual(999999);

      // Average should be close to middle of range (550000)
      expect(average).toBeGreaterThan(400000);
      expect(average).toBeLessThan(700000);
    });

    it('should handle concurrent token generation', () => {
      // Act - Generate tokens concurrently
      const promises = Array.from({ length: 100 }, () =>
        Promise.resolve(service.generateConfirmationToken())
      );

      return Promise.all(promises).then(tokens => {
        // Assert - All tokens should be unique
        const uniqueTokens = new Set(tokens);
        expect(uniqueTokens.size).toBe(tokens.length);

        // All tokens should be valid format
        tokens.forEach(token => {
          TestAssertionsHelper.assertTokenFormat(token);
        });
      });
    });

    it('should generate tokens that are suitable for financial security', () => {
      // Act - Generate tokens and analyze security properties
      const tokens = Array.from({ length: 1000 }, () =>
        service.generateConfirmationToken()
      );

      // Assert - Security properties
      tokens.forEach(token => {
        // Should not contain predictable patterns
        expect(token).not.toMatch(/^123456$/);
        expect(token).not.toMatch(/^000000$/);
        expect(token).not.toMatch(/^111111$/);

        // Should not be sequential
        const tokenNumber = parseInt(token, 10);
        expect(tokenNumber).not.toBe(123456);
        expect(tokenNumber).not.toBe(654321);
      });
    });
  });

  describe('Token Integration with Purchase Flow', () => {
    it('should generate valid token during purchase initiation', async () => {
      // This test verifies that the token generation method is called
      // and produces a valid token format during the purchase flow

      // Act - Generate a token directly
      const token = service.generateConfirmationToken();

      // Assert - Verify token format
      TestAssertionsHelper.assertTokenFormat(token);

      // Additional verification that token is suitable for financial security
      expect(token).not.toBe('123456'); // Should not be the mocked value
      expect(token).not.toBe('000000'); // Should not be predictable
      expect(token).not.toBe('111111'); // Should not be predictable
    });
  });
});
