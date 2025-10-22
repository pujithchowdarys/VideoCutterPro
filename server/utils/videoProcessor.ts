import ffmpeg from 'fluent-ffmpeg';
import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import type { ParsedTimestampRange } from './timestampParser';
import { formatTimestamp } from './timestampParser';

export interface ProcessedClipInfo {
  id: string;
  filename: string;
  startTime: string;
  endTime: string;
  duration: number;
  size: number;
  path: string;
}

export async function getVideoDuration(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(err);
        return;
      }
      const duration = metadata.format.duration || 0;
      resolve(duration);
    });
  });
}

export async function cutVideo(
  inputPath: string,
  outputPath: string,
  startSeconds: number,
  durationSeconds: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .setStartTime(startSeconds)
      .setDuration(durationSeconds)
      .output(outputPath)
      .outputOptions([
        '-c:v copy',
        '-c:a copy',
      ])
      .on('end', () => resolve())
      .on('error', (err) => reject(err))
      .run();
  });
}

export async function processVideoClips(
  inputPath: string,
  ranges: ParsedTimestampRange[],
  outputDir: string
): Promise<ProcessedClipInfo[]> {
  await fs.mkdir(outputDir, { recursive: true });
  
  const clips: ProcessedClipInfo[] = [];
  const originalFilename = path.basename(inputPath, path.extname(inputPath));
  const ext = path.extname(inputPath);
  
  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i];
    const clipId = randomUUID();
    const duration = range.endSeconds - range.startSeconds;
    const filename = `${originalFilename}_clip${i + 1}_${range.start.replace(/:/g, '-')}-${range.end.replace(/:/g, '-')}${ext}`;
    const outputPath = path.join(outputDir, filename);
    
    await cutVideo(inputPath, outputPath, range.startSeconds, duration);
    
    const stats = await fs.stat(outputPath);
    
    clips.push({
      id: clipId,
      filename,
      startTime: range.start,
      endTime: range.end,
      duration,
      size: stats.size,
      path: outputPath,
    });
  }
  
  return clips;
}

export async function cleanupFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    console.error(`Failed to cleanup file ${filePath}:`, error);
  }
}

export async function cleanupDirectory(dirPath: string): Promise<void> {
  try {
    const files = await fs.readdir(dirPath);
    await Promise.all(files.map(file => fs.unlink(path.join(dirPath, file))));
    await fs.rmdir(dirPath);
  } catch (error) {
    console.error(`Failed to cleanup directory ${dirPath}:`, error);
  }
}
