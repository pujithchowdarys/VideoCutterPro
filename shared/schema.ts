import { z } from "zod";

// Timestamp range schema for video cutting
export const timestampRangeSchema = z.object({
  start: z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, "Invalid timestamp format (e.g., 2:00 or 2:00:30)"),
  end: z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, "Invalid timestamp format (e.g., 4:30 or 4:30:00)"),
});

export type TimestampRange = z.infer<typeof timestampRangeSchema>;

// Video processing request schema
export const videoProcessRequestSchema = z.object({
  filename: z.string(),
  ranges: z.string(), // e.g., "2:00-4:30, 7:30-8:30, 20:00-25:00"
});

export type VideoProcessRequest = z.infer<typeof videoProcessRequestSchema>;

// Processed clip information
export const processedClipSchema = z.object({
  id: z.string(),
  filename: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  duration: z.number(), // in seconds
  size: z.number(), // in bytes
  downloadUrl: z.string(),
});

export type ProcessedClip = z.infer<typeof processedClipSchema>;

// Video processing response schema
export const videoProcessResponseSchema = z.object({
  clips: z.array(processedClipSchema),
  originalFilename: z.string(),
});

export type VideoProcessResponse = z.infer<typeof videoProcessResponseSchema>;

// Upload response schema
export const uploadResponseSchema = z.object({
  filename: z.string(),
  size: z.number(),
  duration: z.number(),
  path: z.string(),
});

export type UploadResponse = z.infer<typeof uploadResponseSchema>;
