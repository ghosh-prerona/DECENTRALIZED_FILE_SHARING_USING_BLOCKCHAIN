import dotenv from "dotenv"; dotenv.config();
import { sequelize } from "../config/database.js";
import "../models/index.js";
import { processBlockchainJobs } from "../services/blockchainQueueService.js";
const interval=Number(process.env.BLOCKCHAIN_WORKER_INTERVAL_MS||5000);
async function tick(){ try{ const r=await processBlockchainJobs(Number(process.env.BLOCKCHAIN_WORKER_BATCH_SIZE||10)); if(r.length) console.log("Blockchain worker:",r); }catch(e){console.error("Blockchain worker error:",e.message)} }
await sequelize.authenticate(); console.log("Blockchain worker started"); await tick(); setInterval(tick,interval);
