import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type JobReportDocument = HydratedDocument<JobReport>;

export enum JobReportStatus {
  PENDING = 'pending',
  REVIEWED = 'reviewed',
  RESOLVED = 'resolved',
  DISMISSED = 'dismissed',
}

@Schema({ collection: 'job_reports', timestamps: true })
export class JobReport {
  @Prop({ type: String, required: true, index: true })
  jobId: string;

  @Prop({ type: String, required: false })
  jobTitle?: string;

  @Prop({ type: String, required: false })
  jobCompany?: string;

  @Prop({ type: String, required: false })
  jobLocation?: string;

  @Prop({ type: String, required: true })
  reason: string; // 'scam', 'expired', 'offensive', 'incorrect', 'other'

  @Prop({ type: String, required: false, default: '' })
  details?: string;

  @Prop({ type: String, required: false, default: null })
  reportedByUserId?: string;

  @Prop({ type: String, required: false, default: null })
  reportedByUserEmail?: string;

  @Prop({ type: String, required: false, default: null })
  ipAddress?: string;

  @Prop({
    type: String,
    enum: JobReportStatus,
    default: JobReportStatus.PENDING,
    index: true,
  })
  status: JobReportStatus;

  @Prop({ type: String, required: false })
  adminNotes?: string;

  @Prop()
  createdAt?: Date;

  @Prop()
  updatedAt?: Date;
}

export const JobReportSchema = SchemaFactory.createForClass(JobReport);
