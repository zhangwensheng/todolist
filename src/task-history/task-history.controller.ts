import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TaskHistoryService } from './task-history.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('任务历史')
@Controller('tasks/:taskId/history')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TaskHistoryController {
  constructor(private readonly taskHistoryService: TaskHistoryService) {}

  @Get()
  @ApiOperation({ summary: '获取任务历史记录' })
  findByTask(@Param('taskId') taskId: string) {
    return this.taskHistoryService.findByTask(taskId);
  }
}

