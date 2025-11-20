import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Task, TaskStatus } from './entities/task.entity';
import { TaskHistoryService } from '../task-history/task-history.service';
import { UsersService } from '../users/users.service';
import { HistoryAction } from '../task-history/entities/task-history.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    private taskHistoryService: TaskHistoryService,
    private usersService: UsersService,
  ) {}

  async create(createTaskDto: {
    title: string;
    description?: string;
    dueDate?: Date;
    creatorId: string;
    teamId?: string;
    parentTaskId?: string;
    assigneeIds?: string[];
    watcherIds?: string[];
  }): Promise<Task> {
    const task = this.tasksRepository.create({
      title: createTaskDto.title,
      description: createTaskDto.description,
      dueDate: createTaskDto.dueDate,
      creatorId: createTaskDto.creatorId,
      teamId: createTaskDto.teamId,
      parentTaskId: createTaskDto.parentTaskId,
    });

    const savedTask = await this.tasksRepository.save(task);

    // 设置执行人和关注人
    if (createTaskDto.assigneeIds && createTaskDto.assigneeIds.length > 0) {
      await this.assignUsers(savedTask.id, createTaskDto.assigneeIds, 'assignees');
    }
    if (createTaskDto.watcherIds && createTaskDto.watcherIds.length > 0) {
      await this.assignUsers(savedTask.id, createTaskDto.watcherIds, 'watchers');
    }

    // 创建历史记录
    await this.taskHistoryService.create({
      taskId: savedTask.id,
      userId: createTaskDto.creatorId,
      action: HistoryAction.CREATED,
      description: '创建了任务',
    });

    return this.findOne(savedTask.id);
  }

  async findAll(
    userId: string,
    filters?: {
      status?: TaskStatus;
      creatorId?: string;
      assigneeId?: string;
      watcherId?: string;
      teamId?: string;
      startDate?: Date;
      endDate?: Date;
    },
    sort?: {
      field: 'createdAt' | 'dueDate' | 'creatorId' | 'id';
      order: 'ASC' | 'DESC';
    },
  ): Promise<Task[]> {
    const queryBuilder = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.creator', 'creator')
      .leftJoinAndSelect('task.assignees', 'assignees')
      .leftJoinAndSelect('task.watchers', 'watchers')
      .leftJoinAndSelect('task.team', 'team')
      .leftJoinAndSelect('task.subtasks', 'subtasks')
      .where(
        '(task.creatorId = :userId OR assignees.id = :userId OR watchers.id = :userId)',
        { userId },
      );

    if (filters) {
      if (filters.status) {
        queryBuilder.andWhere('task.status = :status', { status: filters.status });
      }
      if (filters.creatorId) {
        queryBuilder.andWhere('task.creatorId = :creatorId', {
          creatorId: filters.creatorId,
        });
      }
      if (filters.assigneeId) {
        queryBuilder.andWhere('assignees.id = :assigneeId', {
          assigneeId: filters.assigneeId,
        });
      }
      if (filters.watcherId) {
        queryBuilder.andWhere('watchers.id = :watcherId', {
          watcherId: filters.watcherId,
        });
      }
      if (filters.teamId) {
        queryBuilder.andWhere('task.teamId = :teamId', { teamId: filters.teamId });
      }
      if (filters.startDate) {
        queryBuilder.andWhere('task.createdAt >= :startDate', {
          startDate: filters.startDate,
        });
      }
      if (filters.endDate) {
        queryBuilder.andWhere('task.createdAt <= :endDate', {
          endDate: filters.endDate,
        });
      }
    }

    // 只显示主任务（非子任务）
    queryBuilder.andWhere('task.parentTaskId IS NULL');

    if (sort) {
      if (sort.field === 'creatorId') {
        queryBuilder.orderBy('creator.username', sort.order);
      } else {
        queryBuilder.orderBy(`task.${sort.field}`, sort.order);
      }
    } else {
      queryBuilder.orderBy('task.createdAt', 'DESC');
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: [
        'creator',
        'assignees',
        'watchers',
        'team',
        'subtasks',
        'subtasks.assignees',
        'subtasks.watchers',
        'history',
        'comments',
        'comments.user',
      ],
    });
    if (!task) {
      throw new NotFoundException('任务不存在');
    }
    return task;
  }

  async update(
    id: string,
    updateTaskDto: Partial<Task>,
    userId: string,
  ): Promise<Task> {
    const task = await this.findOne(id);
    const oldStatus = task.status;

    Object.assign(task, updateTaskDto);
    const updatedTask = await this.tasksRepository.save(task);

    // 创建历史记录
    if (updateTaskDto.status && updateTaskDto.status !== oldStatus) {
      await this.taskHistoryService.create({
        taskId: id,
        userId,
        action: HistoryAction.STATUS_CHANGED,
        description: `状态从 ${oldStatus} 变更为 ${updateTaskDto.status}`,
      });
    } else {
      await this.taskHistoryService.create({
        taskId: id,
        userId,
        action: HistoryAction.UPDATED,
        description: '更新了任务',
      });
    }

    // 如果任务完成，检查子任务
    if (updatedTask.status === TaskStatus.COMPLETED) {
      await this.checkAndCompleteParentTask(updatedTask.id);
    }

    return this.findOne(id);
  }

  async remove(id: string, userId: string): Promise<void> {
    const task = await this.findOne(id);
    if (task.creatorId !== userId) {
      throw new ForbiddenException('只有创建者可以删除任务');
    }
    await this.tasksRepository.remove(task);
  }

  async assignUsers(
    taskId: string,
    userIds: string[],
    type: 'assignees' | 'watchers',
  ): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id: taskId },
      relations: [type],
    });
    if (!task) {
      throw new NotFoundException('任务不存在');
    }

    const users = await Promise.all(
      userIds.map((id) => this.usersService.findOne(id)),
    );
    const validUsers = users.filter((u) => u !== null);

    if (type === 'assignees') {
      task.assignees = [...(task.assignees || []), ...validUsers];
    } else {
      task.watchers = [...(task.watchers || []), ...validUsers];
    }

    return this.tasksRepository.save(task);
  }

  async addAssignee(taskId: string, userId: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id: taskId },
      relations: ['assignees'],
    });
    if (!task) {
      throw new NotFoundException('任务不存在');
    }

    const user = await this.usersService.findOne(userId);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (!task.assignees) {
      task.assignees = [];
    }
    if (!task.assignees.find((u) => u.id === userId)) {
      task.assignees.push(user);
      await this.tasksRepository.save(task);

      await this.taskHistoryService.create({
        taskId,
        userId,
        action: HistoryAction.ASSIGNEE_ADDED,
        description: `添加了执行人: ${user.username}`,
      });
    }

    return this.findOne(taskId);
  }

  async addWatcher(taskId: string, userId: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id: taskId },
      relations: ['watchers'],
    });
    if (!task) {
      throw new NotFoundException('任务不存在');
    }

    const user = await this.usersService.findOne(userId);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (!task.watchers) {
      task.watchers = [];
    }
    if (!task.watchers.find((u) => u.id === userId)) {
      task.watchers.push(user);
      await this.tasksRepository.save(task);

      await this.taskHistoryService.create({
        taskId,
        userId,
        action: HistoryAction.WATCHER_ADDED,
        description: `添加了关注人: ${user.username}`,
      });
    }

    return this.findOne(taskId);
  }

  async removeAssignee(taskId: string, userId: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id: taskId },
      relations: ['assignees'],
    });
    if (!task) {
      throw new NotFoundException('任务不存在');
    }

    if (task.assignees) {
      task.assignees = task.assignees.filter((u) => u.id !== userId);
      await this.tasksRepository.save(task);

      const user = await this.usersService.findOne(userId);
      await this.taskHistoryService.create({
        taskId,
        userId,
        action: HistoryAction.ASSIGNEE_REMOVED,
        description: `移除了执行人: ${user?.username || userId}`,
      });
    }

    return this.findOne(taskId);
  }

  async removeWatcher(taskId: string, userId: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id: taskId },
      relations: ['watchers'],
    });
    if (!task) {
      throw new NotFoundException('任务不存在');
    }

    if (task.watchers) {
      task.watchers = task.watchers.filter((u) => u.id !== userId);
      await this.tasksRepository.save(task);

      const user = await this.usersService.findOne(userId);
      await this.taskHistoryService.create({
        taskId,
        userId,
        action: HistoryAction.WATCHER_REMOVED,
        description: `移除了关注人: ${user?.username || userId}`,
      });
    }

    return this.findOne(taskId);
  }

  private async checkAndCompleteParentTask(taskId: string): Promise<void> {
    const task = await this.findOne(taskId);
    if (task.parentTaskId) {
      const parentTask = await this.findOne(task.parentTaskId);
      // 检查所有子任务是否都已完成
      const allSubtasksCompleted = parentTask.subtasks.every(
        (subtask) => subtask.status === TaskStatus.COMPLETED,
      );
      if (allSubtasksCompleted && parentTask.status !== TaskStatus.COMPLETED) {
        await this.update(
          parentTask.id,
          { status: TaskStatus.COMPLETED },
          task.creatorId,
        );
      }
    }
  }
}

