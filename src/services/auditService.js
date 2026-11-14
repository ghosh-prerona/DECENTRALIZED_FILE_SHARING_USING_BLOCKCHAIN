import { AuditLog } from "../models/index.js";
import { enqueueBlockchainEvent } from "./blockchainQueueService.js";
export async function logAudit({userId=null,fileId=null,action,details={},blockchainPayload=null}) {
 const audit=await AuditLog.create({userId,fileId,action,details});
 if(blockchainPayload) await enqueueBlockchainEvent(blockchainPayload,audit);
 return audit;
}
