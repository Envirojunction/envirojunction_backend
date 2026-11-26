import { Controller, Get, Post, Delete, Body, Query, Param, NotFoundException, BadRequestException, UseGuards, Request } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { CreateJobsDto, GetJobsQueryDto } from './dto/create-jobs.dto';
import { CreateJobReportDto } from './dto/create-job-report.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';

@Controller('jobs')
export class JobsController {
  constructor(
    private readonly jobsService: JobsService,
    private readonly usersService: UsersService,
  ) {}

  private extractUserFromReq(req: any) {
    const authHeader = req.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        if (token && token.includes('.')) {
          const payload = JSON.parse(
            Buffer.from(token.split('.')[1], 'base64').toString('utf8'),
          );
          return {
            userId: payload.sub || payload.userId,
            email: payload.email,
          };
        }
      } catch (_) {}
    }
    return undefined;
  }

  @Get('reports')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getReports(@Query() query: any) {
    return await this.jobsService.getReports(query);
  }

  @Post('report')
  async reportJobDirect(
    @Body() createReportDto: CreateJobReportDto,
    @Request() req: any,
  ) {
    const jobId = createReportDto.jobId;
    if (!jobId) {
      throw new BadRequestException('jobId is required');
    }
    const user = this.extractUserFromReq(req);
    const ip = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress;
    return await this.jobsService.createReport(jobId, createReportDto, user, ip);
  }

  @Get()
  async getJobs(@Query() query: GetJobsQueryDto) {
    const page = parseInt(query.page?.toString() || '1', 10);
    const limit = parseInt(query.limit?.toString() || '10', 10);

    return await this.jobsService.findAll({
      ...query,
      page,
      limit,
    });
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANISATION, UserRole.ADMIN)
  async createJob(@Body() createJobDto: CreateJobsDto, @Request() req: any) {
    // If not specified, set the organisation to the poster's email / name
    if (!createJobDto.organisation) {
      createJobDto.organisation = req.user?.name || req.user?.email || 'Organisation';
    }
    return await this.jobsService.create(createJobDto);
  }

  @Get(':id')
  async getJobById(@Param('id') id: string) {
    const job = await this.jobsService.findById(id);
    if (!job) {
      throw new NotFoundException(`Job with ID ${id} not found`);
    }
    return job;
  }

  @Post(':id/save')
  @UseGuards(JwtAuthGuard)
  async saveJob(@Request() req: any, @Param('id') jobId: string) {
    return await this.usersService.saveJob(req.user.userId, jobId);
  }

  @Delete(':id/save')
  @UseGuards(JwtAuthGuard)
  async unsaveJob(@Request() req: any, @Param('id') jobId: string) {
    return await this.usersService.unsaveJob(req.user.userId, jobId);
  }

  @Post(':id/toggle-save')
  @UseGuards(JwtAuthGuard)
  async toggleSaveJob(@Request() req: any, @Param('id') jobId: string) {
    return await this.usersService.toggleSaveJob(req.user.userId, jobId);
  }

  @Get(':id/save-status')
  @UseGuards(JwtAuthGuard)
  async getSaveStatus(@Request() req: any, @Param('id') jobId: string) {
    return await this.usersService.getSavedJobStatus(req.user.userId, jobId);
  }

  @Post(':id/report')
  async reportJob(
    @Param('id') jobId: string,
    @Body() createReportDto: CreateJobReportDto,
    @Request() req: any,
  ) {
    const user = this.extractUserFromReq(req);
    const ip = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress;
    return await this.jobsService.createReport(jobId, createReportDto, user, ip);
  }

  @Get(':id/reports')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getReportsByJobId(@Param('id') jobId: string) {
    return await this.jobsService.getReportsByJobId(jobId);
  }
}
