import client from 'prom-client';
client.collectDefaultMetrics();
export const httpRequests=new client.Counter({name:'http_requests_total',help:'HTTP requests',labelNames:['method','route','status']});
export const httpDuration=new client.Histogram({name:'http_request_duration_seconds',help:'HTTP request duration',labelNames:['method','route','status']});
export const uploadBytes=new client.Counter({name:'uploaded_bytes_total',help:'Uploaded bytes'});
export const metrics=client.register;
