export interface ParsedTimestampRange {
  start: string;
  end: string;
  startSeconds: number;
  endSeconds: number;
}

export function parseTimestamp(timestamp: string): number {
  const parts = timestamp.split(':').map(p => parseInt(p, 10));
  
  if (parts.length === 2) {
    const [minutes, seconds] = parts;
    if (seconds < 0 || seconds >= 60) {
      throw new Error(`Invalid seconds value: ${seconds} (must be 0-59)`);
    }
    return minutes * 60 + seconds;
  } else if (parts.length === 3) {
    const [hours, minutes, seconds] = parts;
    if (minutes < 0 || minutes >= 60) {
      throw new Error(`Invalid minutes value: ${minutes} (must be 0-59)`);
    }
    if (seconds < 0 || seconds >= 60) {
      throw new Error(`Invalid seconds value: ${seconds} (must be 0-59)`);
    }
    return hours * 3600 + minutes * 60 + seconds;
  }
  
  throw new Error(`Invalid timestamp format: ${timestamp}`);
}

export function formatTimestamp(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

export function parseTimestampRanges(rangesString: string): ParsedTimestampRange[] {
  const ranges = rangesString.split(',').map(r => r.trim());
  const parsed: ParsedTimestampRange[] = [];
  
  for (const range of ranges) {
    const [start, end] = range.split('-').map(t => t.trim());
    
    if (!start || !end) {
      throw new Error(`Invalid range format: ${range}`);
    }
    
    try {
      const startSeconds = parseTimestamp(start);
      const endSeconds = parseTimestamp(end);
      
      if (endSeconds <= startSeconds) {
        throw new Error(`End time must be after start time: ${range}`);
      }
      
      parsed.push({
        start,
        end,
        startSeconds,
        endSeconds,
      });
    } catch (error) {
      throw new Error(`Failed to parse range "${range}": ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  return parsed;
}
