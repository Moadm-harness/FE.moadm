// Shared by the /v1 client (api.ts) and the Safe Infra client (safeinfra.ts).
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details: { questionId: string; reason: string }[] = [],
  ) {
    super(message);
  }
}
