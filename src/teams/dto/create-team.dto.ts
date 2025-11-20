import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateTeamDto {
  @ApiProperty({ description: '团队名称', example: '开发团队' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ description: '团队描述', example: '前端开发团队', required: false })
  @IsOptional()
  @IsString()
  description?: string;
}

