import {httpRequests,httpDuration} from '../services/metricsService.js';

function normalizeRoute(path) {
  if (!path) return 'unknown';
  // Replace UUIDs and numeric IDs with placeholders to prevent cardinality explosion
  return path
    .replace(/\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g, '/:id')
    .replace(/\/\d+/g, '/:id');
}

export function metricsMiddleware(req,res,next){
  const start=process.hrtime.bigint();
  res.on('finish',()=>{
    const rawRoute=req.route?.path ? (req.baseUrl + req.route.path) : req.path;
    const route=normalizeRoute(rawRoute);
    const labels={method:req.method,route,status:String(res.statusCode)};
    httpRequests.inc(labels);
    httpDuration.observe(labels,Number(process.hrtime.bigint()-start)/1e9);
  });
  next();
}
