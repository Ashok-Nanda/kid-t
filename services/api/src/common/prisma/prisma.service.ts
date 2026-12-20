import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CryptoService } from '../crypto/crypto.service';
import { createInMemoryDemoStore } from './in-memory-demo.store';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private isDemoMemoryMode = false;

  async onModuleInit(): Promise<void> {
    if (process.env.DEMO_IN_MEMORY_DB === 'true') {
      const store = await createInMemoryDemoStore(new CryptoService());
      Object.assign(this, store);
      this.isDemoMemoryMode = true;
      console.log(
        '[PrismaService] Running in DEMO_IN_MEMORY_DB mode with synthetic seed data (local preview only).',
      );
      return;
    }

    if (process.env.SKIP_DB_CONNECT !== 'true') {
      await this.$connect();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.isDemoMemoryMode) {
      await this.$disconnect();
    }
  }
}
