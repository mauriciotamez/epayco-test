import { faker } from '@faker-js/faker';

export class TestDataFactory {
  static createCliente(overrides: Partial<any> = {}) {
    return {
      documento: faker.string
        .alphanumeric({ length: { min: 6, max: 15 } })
        .toUpperCase(),
      nombres: faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      telefono: '300' + faker.string.numeric(7),
      ...overrides,
    };
  }

  static createRecarga(overrides: Partial<any> = {}) {
    return {
      documento: faker.string
        .alphanumeric({ length: { min: 6, max: 15 } })
        .toUpperCase(),
      telefono: '300' + faker.string.numeric(7),
      valor: faker.number.int({ min: 1000, max: 1000000 }),
      ...overrides,
    };
  }

  static createCompra(overrides: Partial<any> = {}) {
    return {
      documento: faker.string
        .alphanumeric({ length: { min: 6, max: 15 } })
        .toUpperCase(),
      telefono: '300' + faker.string.numeric(7),
      valor: faker.number.int({ min: 1000, max: 1000000 }),
      descripcion: faker.commerce.productDescription(),
      ...overrides,
    };
  }

  static createConfirmacion(overrides: Partial<any> = {}) {
    return {
      idSesion: faker.string.uuid(),
      token: faker.string.numeric(6),
      ...overrides,
    };
  }

  static createConsultaSaldo(overrides: Partial<any> = {}) {
    return {
      documento: faker.string.alphanumeric(8).toUpperCase(),
      telefono: '300' + faker.string.numeric(7),
      ...overrides,
    };
  }

  // Create multiple test clients for bulk operations
  static createMultipleClientes(count: number, overrides: Partial<any> = {}) {
    return Array.from({ length: count }, () => this.createCliente(overrides));
  }

  // Create test data for edge cases
  static createEdgeCaseData() {
    return {
      // Minimum valid values
      minValidCliente: this.createCliente({
        documento: '123456',
        nombres: 'AB', // Minimum 2 characters as per validation
        telefono: '3001234', // Minimum 7 characters
      }),

      // Maximum valid values
      maxValidCliente: this.createCliente({
        documento: '123456789012345', // Maximum 15 characters
        nombres: 'A'.repeat(100), // Maximum 100 characters
        telefono: '300' + '1'.repeat(17), // Maximum 20 characters
      }),

      // Invalid document formats
      invalidDocuments: [
        '12345', // Too short
        '1234567890123456', // Too long
        '12345-67', // Contains dash
        '12345 67', // Contains space
        'ABC123', // Mixed case
      ],

      // Invalid phone formats
      invalidPhones: [
        '123456', // Too short
        '1234567890123456', // Too long
        'abc1234567', // Contains letters
        '123-456-789', // Wrong format
      ],

      // Invalid email formats
      invalidEmails: [
        'invalid-email',
        '@invalid.com',
        'invalid@',
        'invalid@.com',
        'invalid..email@test.com',
      ],
    };
  }
}
