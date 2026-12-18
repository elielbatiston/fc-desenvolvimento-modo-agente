import { UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { GetMyPreferencesUseCase } from "@/usecase/user-preference/get-my-preferences.usecase";

export class GetPreferencesHandler {
  constructor(private readonly getPreferences: GetMyPreferencesUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();

    const output = await this.getPreferences.execute({ actorId: user.id });
    return { status: 200, body: output };
  }
}
