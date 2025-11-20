import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateTeamDto {
  @ApiProperty({ description: '团队名称', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: '团队描述', required: false })
  @IsOptional()
  @IsString()
  description?: string;
}

