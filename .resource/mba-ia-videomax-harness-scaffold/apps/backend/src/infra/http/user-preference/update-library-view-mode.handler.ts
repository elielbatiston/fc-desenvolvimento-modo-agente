import { z } from "zod";
import { InvalidInputError, UnauthenticatedError } from "@/domain/_shared/errors";
import { currentUser } from "@/infra/http/middleware/auth";
import type { HttpRequest, HttpResponse } from "@/infra/http/types";
import type { UpdateLibraryViewModeUseCase } from "@/usecase/user-preference/update-library-view-mode.usecase";

const updateLibraryViewModeSchema = z.object({
  libraryViewMode: z.string(),
});

export class UpdateLibraryViewModeHandler {
  constructor(private readonly updateLibraryViewMode: UpdateLibraryViewModeUseCase) {}

  async handle(req: HttpRequest): Promise<HttpResponse> {
    const user = currentUser(req);
    if (!user) throw new UnauthenticatedError();

    const body = updateLibraryViewModeSchema.safeParse(req.body);
    if (!body.success) {
      throw new InvalidInputError(JSON.stringify(req.body), "object with libraryViewMode");
    }

    const output = await this.updateLibraryViewMode.execute({
      actorId: user.id,
      libraryViewMode: body.data.libraryViewMode,
    });
    return { status: 200, body: output };
  }
}
