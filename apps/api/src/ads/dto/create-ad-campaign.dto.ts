import { IsDateString, IsIn, IsInt, IsString, IsUrl, Length, MaxLength, Min } from 'class-validator';

export class CreateAdCampaignDto {
  @IsString()
  @Length(2, 120)
  sponsorName!: string;

  @IsString()
  @Length(3, 180)
  title!: string;

  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(1000)
  creativeUrl!: string;

  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(1000)
  targetUrl!: string;

  @IsIn(['HOME_BANNER', 'CONTEST_INLINE', 'CATEGORY_BANNER'])
  placement!: string;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsInt()
  @Min(0)
  cpmPaise!: number;

  @IsInt()
  @Min(0)
  cpcPaise!: number;
}
