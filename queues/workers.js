const { Worker } = require("bullmq");
const path = require("path");
const nodemailer = require("nodemailer");
const connection = require("./connection");
const Video = require("../models/Video");
const { getVideoDuration, generateThumbnail } = require("../middleware/upload");
const { bumpTrendingGeneration } = require("../services/trendingCacheService");

const clampDuration = (seconds) => {
  const n = Math.ceil(Number(seconds) || 1);
  return Math.min(300, Math.max(1, n));
};

const processVideoProbe = async (job) => {
  const { videoId, videoURL } = job.data;
  if (!videoId || !videoURL) {
    throw new Error("video-probe job missing videoId or videoURL");
  }
  const basename = path.basename(videoURL);
  const filePath = path.join(__dirname, "..", "uploads", basename);

  let durationSec = 60;
  try {
    const raw = await getVideoDuration(filePath);
    durationSec = clampDuration(raw);
  } catch (e) {
    console.error(`[video-probe] duration failed for ${videoId}:`, e.message);
  }

  let thumbnail = null;
  try {
    thumbnail = await generateThumbnail(filePath);
  } catch (e) {
    console.error(`[video-probe] thumbnail failed for ${videoId}:`, e.message);
  }

  await Video.findByIdAndUpdate(videoId, {
    duration: durationSec,
    ...(thumbnail ? { thumbnail } : {}),
  });

  await bumpTrendingGeneration();
  return { videoId, durationSec, thumbnail };
};

const processEmail = async (job) => {
  const { to, subject, text, html } = job.data;
  if (!to || !subject) {
    console.warn("[email] skip job — missing to/subject");
    return;
  }
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log("[email] (dry-run) would send:", { to, subject });
    return;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER,
    to,
    subject,
    text: text || undefined,
    html: html || undefined,
  });
};

let workers = [];

const createWorkers = () => {
  if (!process.env.REDIS_URL) {
    console.warn("REDIS_URL not set — workers idle (no queues)");
    return [];
  }

  const videoWorker = new Worker("video-probe", processVideoProbe, {
    connection,
    concurrency: 2,
  });
  videoWorker.on("failed", (job, err) => {
    console.error("[video-probe] job failed", job?.id, err.message);
  });

  const emailWorker = new Worker("email", processEmail, {
    connection,
    concurrency: 3,
  });
  emailWorker.on("failed", (job, err) => {
    console.error("[email] job failed", job?.id, err.message);
  });

  workers = [videoWorker, emailWorker];
  console.log("BullMQ workers started: video-probe, email");
  return workers;
};

const closeWorkers = async () => {
  await Promise.all(workers.map((w) => w.close()));
  workers = [];
};

module.exports = { createWorkers, closeWorkers };
