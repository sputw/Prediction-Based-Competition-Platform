import { IsDefined } from 'class-validator';

export class VerifyResultDto {
  @IsDefined()
  result!: unknown;
}
