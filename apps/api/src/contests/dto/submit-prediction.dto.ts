import { IsObject } from 'class-validator';

export class SubmitPredictionDto {
  @IsObject()
  payload!: Record<string, unknown>;
}
