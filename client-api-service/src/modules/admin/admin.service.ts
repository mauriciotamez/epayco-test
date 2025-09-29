import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private readonly databaseService: DatabaseService) {}

  async getUsers(
    page: number,
    limit: number,
    search: string,
    authHeader?: string
  ) {
    try {
      this.logger.log(
        `Fetching users - page: ${page}, limit: ${limit}, search: ${search}`
      );

      const response = (await this.databaseService.getUsers(
        page,
        limit,
        search,
        authHeader
      )) as any;

      this.logger.log(
        `Users response received: ${response.exito ? 'success' : 'failed'}`
      );
      return response;
    } catch (error) {
      this.logger.error(
        `Get users request failed: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  async getTransactions(
    page: number,
    limit: number,
    tipo: string,
    documento: string,
    authHeader?: string
  ) {
    try {
      this.logger.log(
        `Fetching transactions - page: ${page}, limit: ${limit}, tipo: ${tipo}, documento: ${documento}`
      );

      const response = (await this.databaseService.getTransactions(
        page,
        limit,
        tipo,
        documento,
        authHeader
      )) as any;

      this.logger.log(
        `Transactions response received: ${response.exito ? 'success' : 'failed'}`
      );
      return response;
    } catch (error) {
      this.logger.error(
        `Get transactions request failed: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  async getStats(authHeader?: string) {
    try {
      this.logger.log('Fetching system stats');

      const response = (await this.databaseService.getStats(authHeader)) as any;

      this.logger.log(
        `Stats response received: ${response.exito ? 'success' : 'failed'}`
      );
      return response;
    } catch (error) {
      this.logger.error(
        `Get stats request failed: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  async deleteUser(userId: string, authHeader?: string) {
    try {
      this.logger.log(`Deleting user: ${userId}`);

      const response = (await this.databaseService.deleteUser(
        userId,
        authHeader
      )) as any;

      this.logger.log(
        `Delete user response received: ${response.exito ? 'success' : 'failed'}`
      );
      return response;
    } catch (error) {
      this.logger.error(
        `Delete user request failed: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }
}
