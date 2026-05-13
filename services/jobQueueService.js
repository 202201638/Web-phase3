const { Queue } = require("bullmq");
const connection = require("../queues/connection");

let videoProbeQueue;
let emailQueue;

const getVideoProbeQueue = () => {
  if (!process.env.REDIS_URL) return null;
  if (!videoProbeQueue) {
    videoProbeQueue = new Queue("video-probe", { connection });
  }
  return videoProbeQueue;
};

const getEmailQueue = () => {
  if (!process.env.REDIS_URL) return null;
  if (!emailQueue) {
    emailQueue = new Queue("email", { connection });
  }
  return emailQueue;
};

const enqueueVideoProbe = async (payload) => {
  const q = getVideoProbeQueue();
  if (!q) return;
  await q.add(
    "probe",
    payload,
    {
      removeOnComplete: 100,
      removeOnFail: 50,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    }
  );
};

/**
 * Queue outbound email (worker sends via nodemailer when SMTP is configured).
 */
const enqueueEmail = async (payload) => {
  const q = getEmailQueue();
  if (!q) return;
  await q.add(
    "send",
    payload,
    {
      removeOnComplete: 50,
      removeOnFail: 20,
      attempts: 3,
      backoff: { type: "fixed", delay: 5000 },
    }
  );
};

module.exports = {
  enqueueVideoProbe,
  enqueueEmail,
  getVideoProbeQueue,
  getEmailQueue,
};
