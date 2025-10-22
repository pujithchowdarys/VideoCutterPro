import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import { promises as fs } from "fs";
import { randomUUID } from "crypto";
import { parseTimestampRanges } from "./utils/timestampParser";
import { getVideoDuration, processVideoClips } from "./utils/videoProcessor";
import type { VideoProcessRequest, UploadResponse, ProcessedClip } from "@shared/schema";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const OUTPUT_DIR = path.join(process.cwd(), "outputs");

const storage = multer.diskStorage({
  destination: async (_req, _file, cb) => {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${randomUUID()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      "video/mp4",
      "video/x-msvideo",
      "video/quicktime",
      "video/x-matroska",
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only MP4, AVI, MOV, and MKV are allowed."));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  app.post("/api/upload", upload.single("video"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No video file uploaded" });
      }

      const duration = await getVideoDuration(req.file.path);

      const response: UploadResponse = {
        filename: req.file.filename,
        size: req.file.size,
        duration,
        path: req.file.path,
      };

      res.json(response);
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Failed to upload video",
      });
    }
  });

  app.post("/api/process", async (req, res) => {
    try {
      const { filename, ranges } = req.body as VideoProcessRequest;

      if (!filename || !ranges) {
        return res.status(400).json({ message: "Missing filename or ranges" });
      }

      const inputPath = path.join(UPLOAD_DIR, filename);

      try {
        await fs.access(inputPath);
      } catch {
        return res.status(404).json({ message: "Video file not found" });
      }

      const parsedRanges = parseTimestampRanges(ranges);

      const sessionId = randomUUID();
      const sessionOutputDir = path.join(OUTPUT_DIR, sessionId);

      const processedClips = await processVideoClips(
        inputPath,
        parsedRanges,
        sessionOutputDir
      );

      const clips: ProcessedClip[] = processedClips.map((clip) => ({
        id: clip.id,
        filename: clip.filename,
        startTime: clip.startTime,
        endTime: clip.endTime,
        duration: clip.duration,
        size: clip.size,
        downloadUrl: `/api/download/${sessionId}/${encodeURIComponent(clip.filename)}`,
      }));

      res.json({ clips, originalFilename: filename });
    } catch (error) {
      console.error("Processing error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Failed to process video",
      });
    }
  });

  app.get("/api/download/:sessionId/:filename", async (req, res) => {
    try {
      const { sessionId, filename } = req.params;

      if (!sessionId || !filename) {
        return res.status(400).json({ message: "Missing sessionId or filename" });
      }

      const safePattern = /^[A-Za-z0-9._-]+$/;
      if (!safePattern.test(sessionId)) {
        return res.status(400).json({ message: "Invalid sessionId format" });
      }

      if (!safePattern.test(filename)) {
        return res.status(400).json({ message: "Invalid filename format" });
      }

      const filePath = path.join(OUTPUT_DIR, sessionId, filename);
      const resolvedPath = path.resolve(filePath);
      const resolvedOutputDir = path.resolve(OUTPUT_DIR);

      if (!resolvedPath.startsWith(resolvedOutputDir + path.sep) && resolvedPath !== resolvedOutputDir) {
        return res.status(403).json({ message: "Access denied" });
      }

      try {
        await fs.access(filePath);
      } catch {
        return res.status(404).json({ message: "File not found" });
      }

      res.download(filePath, filename, (err) => {
        if (err) {
          console.error("Download error:", err);
          if (!res.headersSent) {
            res.status(500).json({ message: "Failed to download file" });
          }
        }
      });
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Failed to download file",
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
