import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from './entities/team.entity';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private teamsRepository: Repository<Team>,
  ) {}

  async create(createTeamDto: {
    name: string;
    description?: string;
    ownerId: string;
  }): Promise<Team> {
    const team = this.teamsRepository.create(createTeamDto);
    return this.teamsRepository.save(team);
  }

  async findAll(userId: string): Promise<Team[]> {
    return this.teamsRepository.find({
      where: [
        { ownerId: userId },
        { members: { id: userId } },
      ],
      relations: ['owner', 'members'],
    });
  }

  async findOne(id: string): Promise<Team> {
    const team = await this.teamsRepository.findOne({
      where: { id },
      relations: ['owner', 'members', 'tasks'],
    });
    if (!team) {
      throw new NotFoundException('团队不存在');
    }
    return team;
  }

  async addMember(teamId: string, userId: string, currentUserId: string): Promise<Team> {
    const team = await this.findOne(teamId);
    if (team.ownerId !== currentUserId) {
      throw new ForbiddenException('只有团队所有者可以添加成员');
    }
    // 这里需要从User实体加载成员，简化处理
    return team;
  }

  async removeMember(teamId: string, userId: string, currentUserId: string): Promise<Team> {
    const team = await this.findOne(teamId);
    if (team.ownerId !== currentUserId) {
      throw new ForbiddenException('只有团队所有者可以移除成员');
    }
    return team;
  }

  async update(id: string, updateTeamDto: Partial<Team>, userId: string): Promise<Team> {
    const team = await this.findOne(id);
    if (team.ownerId !== userId) {
      throw new ForbiddenException('只有团队所有者可以更新团队信息');
    }
    Object.assign(team, updateTeamDto);
    return this.teamsRepository.save(team);
  }

  async remove(id: string, userId: string): Promise<void> {
    const team = await this.findOne(id);
    if (team.ownerId !== userId) {
      throw new ForbiddenException('只有团队所有者可以删除团队');
    }
    await this.teamsRepository.remove(team);
  }
}

