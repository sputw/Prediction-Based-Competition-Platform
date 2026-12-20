import { IsString, Length, Matches } from 'class-validator';

export class VerifyPhoneChangeDto {
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phone!: string;

  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  currentCode!: string;

  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  newCode!: string;
}
