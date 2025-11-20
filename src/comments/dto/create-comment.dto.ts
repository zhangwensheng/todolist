import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({ description: '评论内容', example: '这个任务需要更多细节' })
  @IsNotEmpty()
  @IsString()
  content: string;
}

