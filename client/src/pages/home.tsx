import { useState, useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Upload, 
  Scissors, 
  Download, 
  CheckCircle, 
  AlertCircle,
  Loader2,
  Play,
  X,
  FileVideo
} from "lucide-react";
import type { ProcessedClip, UploadResponse } from "@shared/schema";

export default function Home() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileInfo, setUploadedFileInfo] = useState<UploadResponse | null>(null);
  const [timestamps, setTimestamps] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [processedClips, setProcessedClips] = useState<ProcessedClip[]>([]);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [currentClipProcessing, setCurrentClipProcessing] = useState<number>(0);
  const [totalClipsToProcess, setTotalClipsToProcess] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("video", file);
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Upload failed");
      }
      return response.json() as Promise<UploadResponse>;
    },
    onSuccess: (data) => {
      setUploadedFileInfo(data);
      toast({
        title: "Upload successful",
        description: `${data.filename} uploaded (${formatFileSize(data.size)})`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
      setUploadedFile(null);
    },
  });

  const processMutation = useMutation({
    mutationFn: async (data: { filename: string; ranges: string }): Promise<{ clips: ProcessedClip[] }> => {
      const rangeCount = data.ranges.split(",").length;
      
      const progressInterval = setInterval(() => {
        setProcessingProgress((prev) => {
          const next = prev + 2;
          return next >= 95 ? 95 : next;
        });
      }, 300);

      try {
        const response = await apiRequest("POST", "/api/process", data);
        const result = await response.json() as { clips: ProcessedClip[] };
        clearInterval(progressInterval);
        return result;
      } catch (error) {
        clearInterval(progressInterval);
        throw error;
      }
    },
    onSuccess: (data: { clips: ProcessedClip[] }) => {
      setProcessedClips(data.clips);
      setProcessingProgress(100);
      toast({
        title: "Processing complete!",
        description: `${data.clips.length} clips ready to download`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Processing failed",
        description: error.message,
        variant: "destructive",
      });
      setProcessingProgress(0);
      setCurrentClipProcessing(0);
      setTotalClipsToProcess(0);
    },
  });

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    const videoFile = files.find(file => file.type.startsWith("video/"));
    
    if (videoFile) {
      handleFileSelect(videoFile);
    } else {
      toast({
        title: "Invalid file type",
        description: "Please upload a video file (MP4, AVI, MOV, MKV)",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFileSelect = (file: File) => {
    setUploadedFile(file);
    setProcessedClips([]);
    setTimestamps("");
    uploadMutation.mutate(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    setUploadedFileInfo(null);
    setTimestamps("");
    setProcessedClips([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validateTimestamps = (input: string): boolean => {
    if (!input.trim()) return false;
    const ranges = input.split(",").map(r => r.trim());
    const timestampRegex = /^\d{1,2}:\d{2}(:\d{2})?-\d{1,2}:\d{2}(:\d{2})?$/;
    
    return ranges.every(range => {
      if (!timestampRegex.test(range)) return false;
      
      const [start, end] = range.split("-");
      const validateTime = (time: string): boolean => {
        const parts = time.split(":").map(p => parseInt(p, 10));
        if (parts.length === 2) {
          const [minutes, seconds] = parts;
          return seconds >= 0 && seconds < 60;
        } else if (parts.length === 3) {
          const [hours, minutes, seconds] = parts;
          return minutes >= 0 && minutes < 60 && seconds >= 0 && seconds < 60;
        }
        return false;
      };
      
      return validateTime(start) && validateTime(end);
    });
  };

  const handleProcess = () => {
    if (!uploadedFileInfo || !timestamps.trim()) {
      toast({
        title: "Missing information",
        description: "Please upload a video and enter timestamp ranges",
        variant: "destructive",
      });
      return;
    }

    if (!validateTimestamps(timestamps)) {
      toast({
        title: "Invalid timestamp format",
        description: 'Use format: "2:00-4:30, 7:30-8:30"',
        variant: "destructive",
      });
      return;
    }

    const rangeCount = timestamps.split(",").length;
    setTotalClipsToProcess(rangeCount);
    setCurrentClipProcessing(1);
    setProcessingProgress(0);

    processMutation.mutate({
      filename: uploadedFileInfo.filename,
      ranges: timestamps,
    });
  };

  const handleDownload = async (clip: ProcessedClip) => {
    try {
      const response = await fetch(clip.downloadUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = clip.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Could not download the clip",
        variant: "destructive",
      });
    }
  };

  const isProcessing = processMutation.isPending;
  const isUploading = uploadMutation.isPending;
  const hasUploadedFile = uploadedFile && uploadedFileInfo;
  const isTimestampValid = validateTimestamps(timestamps);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-slate-900">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 border-b border-border/40 bg-background/80 backdrop-blur-sm z-50">
        <div className="max-w-6xl mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Scissors className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-semibold">Video Cutter</h1>
          </div>
          {hasUploadedFile && (
            <Button
              onClick={handleRemoveFile}
              variant="outline"
              size="sm"
              data-testid="button-new-cut"
            >
              New Cut
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          {!hasUploadedFile && (
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Extract Multiple Clips from Your Videos
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                Upload your video, specify timestamp ranges, and download individual clips. Perfect for creating highlights, trailers, or extracting specific segments.
              </p>
            </div>
          )}

          {/* Upload Zone */}
          {!hasUploadedFile ? (
            <div className="max-w-2xl mx-auto">
              <div
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
                  min-h-64 rounded-xl border-2 border-dashed transition-all duration-200
                  flex flex-col items-center justify-center gap-4 p-8
                  ${isDragging 
                    ? "border-primary bg-primary/5" 
                    : "border-border hover:border-primary/50 hover:bg-primary/5"
                  }
                  ${isUploading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                `}
                onClick={!isUploading ? handleBrowseClick : undefined}
                data-testid="dropzone-upload"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                  disabled={isUploading}
                  data-testid="input-file"
                />
                
                {isUploading ? (
                  <>
                    <Loader2 className="w-16 h-16 text-primary animate-spin" />
                    <p className="text-lg font-medium">Uploading video...</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-16 h-16 text-muted-foreground" />
                    <div className="text-center">
                      <p className="text-lg font-medium mb-2">
                        Drag and drop your video here
                      </p>
                      <p className="text-sm text-muted-foreground mb-4">
                        or click to browse
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Supports MP4, AVI, MOV, MKV • Max 2GB
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Uploaded File Info */}
              <Card className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <FileVideo className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-medium mb-1 truncate" data-testid="text-filename">
                          {uploadedFile.name}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span data-testid="text-filesize">{formatFileSize(uploadedFileInfo.size)}</span>
                          <span>•</span>
                          <span data-testid="text-duration">{formatDuration(uploadedFileInfo.duration)}</span>
                        </div>
                      </div>
                      <Button
                        onClick={handleRemoveFile}
                        variant="ghost"
                        size="icon"
                        data-testid="button-remove-file"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Timestamp Input */}
              <Card className="p-6">
                <label className="block mb-2 text-sm font-medium">
                  Timestamp Ranges
                </label>
                <Textarea
                  value={timestamps}
                  onChange={(e) => setTimestamps(e.target.value)}
                  placeholder="2:00-4:30, 7:30-8:30, 20:00-25:00, 35:00-45:30"
                  className="font-mono text-sm min-h-24 resize-none"
                  disabled={isProcessing}
                  data-testid="input-timestamps"
                />
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Format: MM:SS-MM:SS or HH:MM:SS-HH:MM:SS, separated by commas
                  </p>
                  {timestamps && (
                    <div className="flex items-center gap-2">
                      {isTimestampValid ? (
                        <>
                          <CheckCircle className="w-4 h-4 text-chart-2" />
                          <span className="text-xs text-chart-2 font-medium">Valid format</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 text-destructive" />
                          <span className="text-xs text-destructive font-medium">Invalid format</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <Button
                  onClick={handleProcess}
                  disabled={!isTimestampValid || isProcessing}
                  className="w-full mt-4"
                  size="lg"
                  data-testid="button-process"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Scissors className="w-4 h-4 mr-2" />
                      Cut Video
                    </>
                  )}
                </Button>
              </Card>

              {/* Processing Progress */}
              {isProcessing && (
                <Card className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        Processing clip {currentClipProcessing} of {totalClipsToProcess}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {Math.round(processingProgress)}%
                      </span>
                    </div>
                    <Progress value={processingProgress} className="h-2" data-testid="progress-processing" />
                  </div>
                </Card>
              )}

              {/* Processed Clips */}
              {processedClips.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-semibold">
                      Processed Clips ({processedClips.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {processedClips.map((clip, index) => (
                      <Card key={clip.id} className="p-4 space-y-4">
                        <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Play className="w-12 h-12 text-muted-foreground" />
                          </div>
                          <Badge 
                            className="absolute top-2 right-2 font-mono text-xs"
                            data-testid={`badge-timestamp-${index}`}
                          >
                            {clip.startTime} - {clip.endTime}
                          </Badge>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Duration</span>
                            <span className="font-medium font-mono" data-testid={`text-clip-duration-${index}`}>
                              {formatDuration(clip.duration)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Size</span>
                            <span className="font-medium" data-testid={`text-clip-size-${index}`}>
                              {formatFileSize(clip.size)}
                            </span>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleDownload(clip)}
                          className="w-full"
                          data-testid={`button-download-${index}`}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download Clip
                        </Button>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 border-t border-border/40">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-muted-foreground">
          Supported formats: MP4, AVI, MOV, MKV
        </div>
      </footer>
    </div>
  );
}
