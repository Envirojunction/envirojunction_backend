import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateJobReportDto {
  @IsNotEmpty()
  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  details?: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;

  @IsOptional()
  @IsString()
  jobCompany?: string;

  @IsOptional()
  @IsString()
  jobLocation?: string;

  @IsOptional()
  @IsString()
  jobId?: string;
}
