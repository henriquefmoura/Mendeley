const { Queue, Worker } = require('bullmq');
const config = require('../config');
const paperService = require('../services/paperService');

const QUEUE_NAME = 'process-paper';

let queue = null;
let worker = null;

function getQueue() {
  if (!queue) {
    queue = new Queue(QUEUE_NAME, {
      connection: { url: config.redisUrl },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });
  }
  return queue;
}

function startWorker() {
  worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      const { paperId, accessToken } = job.data;
      console.log(`Processing paper ${paperId}...`);
      const result = await paperService.processPaper(paperId, accessToken);
      console.log(`Paper ${paperId} processed successfully`);
      return result;
    },
    {
      connection: { url: config.redisUrl },
      concurrency: 2,
    }
  );

  worker.on('completed', (job) => {
    console.log(`Job ${job.id} completed for paper ${job.data.paperId}`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed for paper ${job?.data?.paperId}: ${err.message}`);
  });

  return worker;
}

async function addPaperJob(paperId, accessToken) {
  const q = getQueue();
  return q.add('process', { paperId, accessToken }, { jobId: `paper-${paperId}` });
}

async function closeQueue() {
  if (worker) await worker.close();
  if (queue) await queue.close();
}

module.exports = { getQueue, startWorker, addPaperJob, closeQueue };
