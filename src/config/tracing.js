import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
let sdk;
export async function startTracing(){if((process.env.TRACING_ENABLED||'false')!=='true')return; sdk=new NodeSDK({traceExporter:new OTLPTraceExporter({url:process.env.OTEL_EXPORTER_OTLP_ENDPOINT}),instrumentations:[getNodeAutoInstrumentations()]});await sdk.start();}
export async function stopTracing(){if(sdk)await sdk.shutdown();}
