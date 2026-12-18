export interface PasswordHasherGateway {
  hash(plaintext: string): Promise<string>;
  verify(input: { plaintext: string; hash: string }): Promise<boolean>;
}
