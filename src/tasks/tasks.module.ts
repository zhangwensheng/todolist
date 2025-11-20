import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { Task } from './entities/task.entity';
import { UsersModule } from '../users/users.module';
import { TaskHistoryModule } from '../task-history/task-history.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task]),
    UsersModule,
    TaskHistoryModule,
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}

