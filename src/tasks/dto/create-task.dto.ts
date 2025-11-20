import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsOptional, IsDateString, IsArray, IsUUID } from 'class-validator';

export class CreateTaskDto {
  @ApiProperty({ description: '任务标题', example: '完成项目文档' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiProperty({ description: '任务描述', example: '编写API文档和用户手册', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: '截止时间', example: '2024-12-31T23:59:59Z', required: false })
  @IsOptional()
  @IsDateString()
  dueDate?: Date;

  @ApiProperty({ description: '团队ID', required: false })
  @IsOptional()
  @IsUUID()
  teamId?: string;

  @ApiProperty({ description: '父任务ID（用于创建子任务）', required: false })
  @IsOptional()
  @IsUUID()
  parentTaskId?: string;

  @ApiProperty({ description: '执行人ID列表', type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  assigneeIds?: string[];

  @ApiProperty({ description: '关注人ID列表', type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  watcherIds?: string[];
}

