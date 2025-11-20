import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskStatus } from './entities/task.entity';

@ApiTags('任务')
@Controller('tasks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({ summary: '创建任务' })
  create(@Body() createTaskDto: CreateTaskDto, @Request() req) {
    return this.tasksService.create({
      ...createTaskDto,
      creatorId: req.user.userId,
    });
  }

  @Get()
  @ApiOperation({ summary: '获取任务列表' })
  @ApiQuery({ name: 'status', required: false, enum: TaskStatus })
  @ApiQuery({ name: 'creatorId', required: false })
  @ApiQuery({ name: 'assigneeId', required: false })
  @ApiQuery({ name: 'watcherId', required: false })
  @ApiQuery({ name: 'teamId', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'sortField', required: false })
  @ApiQuery({ name: 'sortOrder', required: false })
  findAll(@Request() req, @Query() query: any) {
    const filters: any = {};
    if (query.status) filters.status = query.status;
    if (query.creatorId) filters.creatorId = query.creatorId;
    if (query.assigneeId) filters.assigneeId = query.assigneeId;
    if (query.watcherId) filters.watcherId = query.watcherId;
    if (query.teamId) filters.teamId = query.teamId;
    if (query.startDate) filters.startDate = new Date(query.startDate);
    if (query.endDate) filters.endDate = new Date(query.endDate);

    const sort: any = {};
    if (query.sortField) {
      sort.field = query.sortField;
      sort.order = query.sortOrder || 'ASC';
    }

    return this.tasksService.findAll(req.user.userId, filters, sort);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取任务详情' })
  findOne(@Param('id') id: string) {
    return this.tasksService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: '更新任务' })
  update(
    @Param('id') id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @Request() req,
  ) {
    return this.tasksService.update(id, updateTaskDto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除任务' })
  remove(@Param('id') id: string, @Request() req) {
    return this.tasksService.remove(id, req.user.userId);
  }

  @Post(':id/assignees/:userId')
  @ApiOperation({ summary: '添加执行人' })
  addAssignee(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.tasksService.addAssignee(id, userId);
  }

  @Delete(':id/assignees/:userId')
  @ApiOperation({ summary: '移除执行人' })
  removeAssignee(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.tasksService.removeAssignee(id, userId);
  }

  @Post(':id/watchers/:userId')
  @ApiOperation({ summary: '添加关注人' })
  addWatcher(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.tasksService.addWatcher(id, userId);
  }

  @Delete(':id/watchers/:userId')
  @ApiOperation({ summary: '移除关注人' })
  removeWatcher(
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.tasksService.removeWatcher(id, userId);
  }
}

