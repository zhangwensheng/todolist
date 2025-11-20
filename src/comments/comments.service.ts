import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './entities/comment.entity';
import { TaskHistoryService } from '../task-history/task-history.service';
import { HistoryAction } from '../task-history/entities/task-history.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private commentsRepository: Repository<Comment>,
    private taskHistoryService: TaskHistoryService,
  ) {}

  async create(createCommentDto: {
    content: string;
    taskId: string;
    userId: string;
  }): Promise<Comment> {
    const comment = this.commentsRepository.create(createCommentDto);
    const savedComment = await this.commentsRepository.save(comment);

    // 创建历史记录
    await this.taskHistoryService.create({
      taskId: createCommentDto.taskId,
      userId: createCommentDto.userId,
      action: HistoryAction.COMMENT_ADDED,
      description: `添加了评论: ${createCommentDto.content.substring(0, 50)}`,
    });

    return this.findOne(savedComment.id);
  }

  async findByTask(taskId: string): Promise<Comment[]> {
    return this.commentsRepository.find({
      where: { taskId },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Comment> {
    const comment = await this.commentsRepository.findOne({
      where: { id },
      relations: ['user', 'task'],
    });
    if (!comment) {
      throw new Error('评论不存在');
    }
    return comment;
  }

  async update(id: string, updateCommentDto: Partial<Comment>): Promise<Comment> {
    await this.commentsRepository.update(id, updateCommentDto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.commentsRepository.delete(id);
  }
}

