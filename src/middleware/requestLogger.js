import crypto from 'crypto';
import { logger } from '../utils/logger.js';
export function requestLogger(req,res,next){
  const requestId=req.headers['x-request-id'] || crypto.randomUUID(); req.requestId=requestId;
  const started=Date.now(); res.setHeader('x-request-id',requestId);
  res.on('finish',()=>logger.info('HTTP request',{requestId,method:req.method,path:req.originalUrl,status:res.statusCode,durationMs:Date.now()-started,userId:req.user?.id||null}));
  next();
}
