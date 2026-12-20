import { IsDateString, IsEnum, IsObject, IsString, Length, MaxLength } from 'class-validator';

const categories = [
  'CRICKET',
  'FOOTBALL',
  'OTHER_SPORTS',
  'TECHNOLOGY',
  'ENTERTAINMENT',
  'GENERAL_KNOWLEDGE',
  'CURRENT_AFFAIRS',
] as const;

export class CreateContestDto {
  @IsString()
  @Length(3, 120)
  slug!: string;

  @IsString()
  @Length(5, 180)
  title!: string;

  @IsString()
  @MaxLength(5000)
  description!: string;

  @IsEnum(categories)
  category!: (typeof categories)[number];

  @IsDateString()
  opensAt!: string;

  @IsDateString()
  locksAt!: string;

  @IsObject()
  scoringRule!: { type: 'EXACT_MATCH'; correctPoints: number; incorrectPoints: number };

  @IsString()
  @MaxLength(500)
  resultSource!: string;
}
