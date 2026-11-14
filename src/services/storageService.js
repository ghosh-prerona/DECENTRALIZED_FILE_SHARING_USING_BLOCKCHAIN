import fs from "fs/promises"; import path from "path"; import crypto from "crypto";
const dir=path.resolve(process.env.UPLOAD_DIR||"uploads");
const ensure=()=>fs.mkdir(dir,{recursive:true});
const provider=()=>String(process.env.STORAGE_PROVIDER||"local").toLowerCase();
const safeName=n=>String(n).replace(/[^a-zA-Z0-9._-]/g,"_").slice(-80);

async function localPut(buffer,originalName){ await ensure(); const key=`${Date.now()}-${crypto.randomUUID()}-${safeName(originalName)}.enc`; await fs.writeFile(path.join(dir,key),buffer); return {storageKey:key,storedName:key,cid:null,storageProvider:"local"}; }
const localPath=key=>path.join(dir,path.basename(key));
async function localGet(key){ return fs.readFile(localPath(key)); }
async function localDelete(key){ try{await fs.unlink(localPath(key));}catch(e){if(e.code!=="ENOENT")throw e;} }

async function s3Client(){ const mod=await import("@aws-sdk/client-s3"); return {mod,client:new mod.S3Client({endpoint:process.env.STORAGE_ENDPOINT||undefined,region:process.env.STORAGE_REGION||"us-east-1",forcePathStyle:true,credentials:{accessKeyId:process.env.STORAGE_ACCESS_KEY||"",secretAccessKey:process.env.STORAGE_SECRET_KEY||""}})}; }
async function s3Put(buffer,originalName){ const {mod,client}=await s3Client(); const key=`files/${crypto.randomUUID()}-${safeName(originalName)}.enc`; await client.send(new mod.PutObjectCommand({Bucket:process.env.STORAGE_BUCKET,Key:key,Body:buffer,ContentType:"application/octet-stream"})); return {storageKey:key,storedName:key,cid:null,storageProvider:"s3"}; }
async function s3Get(key){ const {mod,client}=await s3Client(); const out=await client.send(new mod.GetObjectCommand({Bucket:process.env.STORAGE_BUCKET,Key:key})); const chunks=[]; for await(const c of out.Body)chunks.push(c); return Buffer.concat(chunks); }
async function s3Delete(key){ const {mod,client}=await s3Client(); await client.send(new mod.DeleteObjectCommand({Bucket:process.env.STORAGE_BUCKET,Key:key})); }

async function ipfsClient(){ const {create}=await import("ipfs-http-client"); return create({url:process.env.IPFS_API_URL||"http://127.0.0.1:5001/api/v0"}); }
async function ipfsPut(buffer){ const client=await ipfsClient(); const added=await client.add(buffer,{pin:true}); return {storageKey:added.cid.toString(),storedName:added.cid.toString(),cid:added.cid.toString(),storageProvider:"ipfs"}; }
async function ipfsGet(key){ const client=await ipfsClient(); const chunks=[]; for await(const c of client.cat(key))chunks.push(c); return Buffer.concat(chunks); }
async function ipfsDelete(key){ const client=await ipfsClient(); try{await client.pin.rm(key);}catch{} }

export async function saveEncryptedFile(buffer,originalName){ const p=provider(); if(p==="local")return localPut(buffer,originalName); if(p==="s3"||p==="storj"||p==="filebase")return s3Put(buffer,originalName); if(p==="ipfs")return ipfsPut(buffer); throw new Error(`Unsupported STORAGE_PROVIDER: ${p}`); }
export async function getEncryptedFile(storageKey,storageProvider){ const p=(storageProvider||provider()).toLowerCase(); if(p==="local")return localGet(storageKey); if(["s3","storj","filebase"].includes(p))return s3Get(storageKey); if(p==="ipfs")return ipfsGet(storageKey); throw new Error(`Unsupported storage provider: ${p}`); }
export async function deleteEncryptedFile(storageKey,storageProvider){ const p=(storageProvider||provider()).toLowerCase(); if(p==="local")return localDelete(storageKey); if(["s3","storj","filebase"].includes(p))return s3Delete(storageKey); if(p==="ipfs")return ipfsDelete(storageKey); throw new Error(`Unsupported storage provider: ${p}`); }
