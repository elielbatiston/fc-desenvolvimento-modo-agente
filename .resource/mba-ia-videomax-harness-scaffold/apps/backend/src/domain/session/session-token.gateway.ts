export interface SessionTokenGateway {
  generate(): string;
  hash(token: string): string;
}
