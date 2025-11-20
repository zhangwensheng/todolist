import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskHistory, HistoryAction } from './entities/task-history.entity';

@Injectable()
export class TaskHistoryService {
  constructor(
    @InjectRepository(TaskHistory)
    private taskHistoryRepository: Repository<TaskHistory>,
  ) {}

  async create(createHistoryDto: {
    taskId: string;
    userId: string;
    action: HistoryAction;
    description?: string;
  }): Promise<TaskHistory> {
    const history = this.taskHistoryRepository.create(createHistoryDto);
    return this.taskHistoryRepository.save(history);
  }

  async findByTask(taskId: string): Promise<TaskHistory[]> {
    return this.taskHistoryRepository.find({
      where: { taskId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }
}

