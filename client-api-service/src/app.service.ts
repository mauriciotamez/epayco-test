import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'ePayco Client API Service',
      version: '1.0.0',
      description: 'Client-facing API service for ePayco Virtual Wallet System',
    };
  }
}
