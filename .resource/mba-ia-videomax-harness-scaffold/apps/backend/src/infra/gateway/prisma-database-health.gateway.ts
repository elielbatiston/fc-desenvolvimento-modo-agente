import type { DatabaseHealthGateway } from "@/domain/health/database-health.gateway";

export type PrismaDatabaseHealthClient = {
  $queryRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
};

export class PrismaDatabaseHealthGateway implements DatabaseHealthGateway {
  constructor(private readonly prisma: PrismaDatabaseHealthClient) {}

  async check(): Promise<"ok" | "unreachable"> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return "ok";
    } catch (_error) {
      return "unreachable";
    }
  }
}
