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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TeamsService } from './teams.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';

@ApiTags('团队')
@Controller('teams')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Post()
  @ApiOperation({ summary: '创建团队' })
  create(@Body() createTeamDto: CreateTeamDto, @Request() req) {
    return this.teamsService.create({
      ...createTeamDto,
      ownerId: req.user.userId,
    });
  }

  @Get()
  @ApiOperation({ summary: '获取用户的所有团队' })
  findAll(@Request() req) {
    return this.teamsService.findAll(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取团队详情' })
  findOne(@Param('id') id: string) {
    return this.teamsService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: '更新团队信息' })
  update(
    @Param('id') id: string,
    @Body() updateTeamDto: UpdateTeamDto,
    @Request() req,
  ) {
    return this.teamsService.update(id, updateTeamDto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除团队' })
  remove(@Param('id') id: string, @Request() req) {
    return this.teamsService.remove(id, req.user.userId);
  }

  @Post(':id/members/:userId')
  @ApiOperation({ summary: '添加团队成员' })
  addMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Request() req,
  ) {
    return this.teamsService.addMember(id, userId, req.user.userId);
  }

  @Delete(':id/members/:userId')
  @ApiOperation({ summary: '移除团队成员' })
  removeMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Request() req,
  ) {
    return this.teamsService.removeMember(id, userId, req.user.userId);
  }
}

