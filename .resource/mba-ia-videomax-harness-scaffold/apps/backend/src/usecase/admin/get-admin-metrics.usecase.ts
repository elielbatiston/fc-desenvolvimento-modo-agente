import type { AdminQueries } from "@/domain/admin/admin.queries";
import { AdminAccessDeniedError } from "@/domain/user/errors";
import type { GetAdminMetricsInput, GetAdminMetricsOutput } from "./get-admin-metrics.dto";

export class GetAdminMetricsUseCase {
  constructor(private readonly queries: AdminQueries) {}

  async execute(input: GetAdminMetricsInput): Promise<GetAdminMetricsOutput> {
    if (!input.actorIsAdmin) throw new AdminAccessDeniedError();
    const metrics = await this.queries.getMetrics();
    return { totalUsers: metrics.totalUsers, totalVideos: metrics.totalVideos };
  }
}
