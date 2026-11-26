import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Job, JobDocument } from './schemas/jobs.schema';
import { JobReport, JobReportDocument, JobReportStatus } from './schemas/job-report.schema';
import { CreateJobsDto, GetJobsQueryDto } from './dto/create-jobs.dto';
import { CreateJobReportDto } from './dto/create-job-report.dto';

@Injectable()
export class JobsService {
  constructor(
    @InjectModel(Job.name) private jobModel: Model<JobDocument>,
    @InjectModel(JobReport.name) private jobReportModel: Model<JobReportDocument>,
  ) {}

  async create(createNewsDto: CreateJobsDto) {
    const newNews = await this.jobModel.create(createNewsDto);
    return newNews;
  }

  async createMany(newsArray: CreateJobsDto[]) {
    return await this.jobModel.insertMany(newsArray);
  }

  async findAll(query: GetJobsQueryDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter: any = {};

    if (query.category && query.category !== 'all') {
      filter.$or = [
        { category: { $regex: query.category, $options: 'i' } },
        { title: { $regex: query.category, $options: 'i' } },
        { description: { $regex: query.category, $options: 'i' } },
      ];
    }

    if (query.job_type && query.job_type !== 'all') {
      filter.job_type = { $regex: query.job_type, $options: 'i' };
    }

    if (query.location) {
      filter.location = { $regex: query.location, $options: 'i' };
    }

    if (query.organisation) {
      filter.organisation = { $regex: query.organisation, $options: 'i' };
    }

    if (query.search && query.search.trim()) {
      const searchRegex = { $regex: query.search.trim(), $options: 'i' };
      const searchConditions: any[] = [
        { title: searchRegex },
        { description: searchRegex },
        { organisation: searchRegex },
        { location: searchRegex },
        { responsibilities: searchRegex },
        { requirements: searchRegex },
        { job_type: searchRegex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    // Get total count
    const total = await this.jobModel.countDocuments(filter);

    // Get paginated results excluding heavy scraped HTML
    const data = await this.jobModel
      .find(filter)
      .select({ full_content_html: 0 })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
        hasNext: page < (Math.ceil(total / limit) || 1),
        hasPrev: page > 1,
      },
    };
  }

  async findById(id: string) {
    return await this.jobModel.findById(id);
  }

  async update(id: string, updateData: Partial<CreateJobsDto>) {
    return await this.jobModel.findByIdAndUpdate(id, updateData, { new: true });
  }

  async delete(id: string) {
    return await this.jobModel.findByIdAndDelete(id);
  }

  async deleteAll() {
    return await this.jobModel.deleteMany({});
  }

  async count() {
    return await this.jobModel.countDocuments();
  }

  async createReport(
    jobId: string,
    createReportDto: CreateJobReportDto,
    user?: { userId?: string; email?: string },
    ipAddress?: string,
  ) {
    let jobTitle = createReportDto.jobTitle;
    let jobCompany = createReportDto.jobCompany;
    let jobLocation = createReportDto.jobLocation;

    if (!jobTitle || !jobCompany) {
      try {
        const job = await this.jobModel.findById(jobId);
        if (job) {
          jobTitle = jobTitle || job.title;
          jobCompany = jobCompany || job.organisation;
          jobLocation = jobLocation || job.location;
        }
      } catch (_) {}
    }

    const report = await this.jobReportModel.create({
      jobId: String(jobId),
      jobTitle: jobTitle || undefined,
      jobCompany: jobCompany || undefined,
      jobLocation: jobLocation || undefined,
      reason: createReportDto.reason,
      details: createReportDto.details || '',
      reportedByUserId: user?.userId || null,
      reportedByUserEmail: user?.email || null,
      ipAddress: ipAddress || null,
      status: JobReportStatus.PENDING,
    });

    return {
      success: true,
      message: 'Report submitted successfully',
      reportId: report._id,
      report,
    };
  }

  async getReports(query?: { jobId?: string; status?: string; page?: number; limit?: number }) {
    const page = Number(query?.page) || 1;
    const limit = Number(query?.limit) || 20;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query?.jobId) {
      filter.jobId = String(query?.jobId);
    }
    if (query?.status) {
      filter.status = query.status;
    }

    const [reports, total] = await Promise.all([
      this.jobReportModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      this.jobReportModel.countDocuments(filter),
    ]);

    return {
      data: reports,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getReportsByJobId(jobId: string) {
    return await this.jobReportModel.find({ jobId: String(jobId) }).sort({ createdAt: -1 });
  }
}
