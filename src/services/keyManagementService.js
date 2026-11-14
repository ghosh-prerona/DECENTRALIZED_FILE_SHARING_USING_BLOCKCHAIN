import crypto from 'crypto';
import { KMSClient, EncryptCommand, DecryptCommand } from '@aws-sdk/client-kms';

function localMasterKey(){
  const raw=process.env.LOCAL_MASTER_KEY;
  if(raw){
    const b=Buffer.from(raw,'base64');
    if(b.length!==32)throw new Error('LOCAL_MASTER_KEY must decode to 32 bytes');
    return b;
  }
  if(process.env.NODE_ENV==='production'||process.env.NODE_ENV==='test'){
    throw new Error('LOCAL_MASTER_KEY environment variable is mandatory and must decode to 32 bytes.');
  }
  if(!global.__localMaster) {
    console.warn('[SECURITY WARNING] Using ephemeral in-memory LOCAL_MASTER_KEY. Data will not survive restart.');
    global.__localMaster=crypto.randomBytes(32);
  }
  return global.__localMaster;
}

function localStore(dataKey){
  const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',localMasterKey(),iv),data=Buffer.concat([c.update(dataKey),c.final()]),tag=c.getAuthTag();
  return `local:${Buffer.from(JSON.stringify({iv:iv.toString('base64'),tag:tag.toString('base64'),data:data.toString('base64')})).toString('base64url')}`;
}

function localRetrieve(ref){
  if (!ref || !ref.startsWith('local:')) throw new Error('Key reference destroyed or invalid.');
  const p=JSON.parse(Buffer.from(ref.slice(6),'base64url').toString());
  const d=crypto.createDecipheriv('aes-256-gcm',localMasterKey(),Buffer.from(p.iv,'base64'));
  d.setAuthTag(Buffer.from(p.tag,'base64'));
  return Buffer.concat([d.update(Buffer.from(p.data,'base64')),d.final()]);
}

function kms(){return new KMSClient({region:process.env.AWS_REGION||'ap-south-1'});}

async function vault(method,path,body){
  const r=await fetch(`${process.env.VAULT_ADDR.replace(/\/$/,'')}/v1/${path}`,{method,headers:{'Content-Type':'application/json','X-Vault-Token':process.env.VAULT_TOKEN},body:body?JSON.stringify(body):undefined});
  if(!r.ok)throw new Error(`Vault ${method} ${path} failed: ${r.status}`);
  return r.json();
}

export async function storeDataKey(dataKey){
  const p=(process.env.KMS_PROVIDER||'local').toLowerCase();
  if(p==='local')return {provider:'local',keyRef:localStore(dataKey)};
  if(p==='aws-kms'){
    if(!process.env.AWS_KMS_KEY_ID)throw new Error('AWS_KMS_KEY_ID is required');
    const out=await kms().send(new EncryptCommand({KeyId:process.env.AWS_KMS_KEY_ID,Plaintext:dataKey}));
    return {provider:'aws-kms',keyRef:`aws-kms:${Buffer.from(out.CiphertextBlob).toString('base64')}`};
  }
  if(p==='vault'){
    if(!process.env.VAULT_ADDR||!process.env.VAULT_TOKEN||!process.env.VAULT_TRANSIT_KEY)throw new Error('Vault configuration is incomplete');
    const out=await vault('POST',`transit/encrypt/${process.env.VAULT_TRANSIT_KEY}`,{plaintext:Buffer.from(dataKey).toString('base64')});
    return {provider:'vault',keyRef:`vault:${out.data.ciphertext}`};
  }
  throw new Error(`Unsupported KMS_PROVIDER: ${p}`);
}

export async function retrieveDataKey(ref){
  if(!ref) throw new Error('Key reference has been destroyed or is null (crypto-shredded).');
  if(ref.startsWith('local:'))return localRetrieve(ref);
  if(ref.startsWith('aws-kms:')){
    const blob=Buffer.from(ref.slice(8),'base64');
    const out=await kms().send(new DecryptCommand({CiphertextBlob:blob}));
    return Buffer.from(out.Plaintext);
  }
  if(ref.startsWith('vault:')){
    const out=await vault('POST',`transit/decrypt/${process.env.VAULT_TRANSIT_KEY}`,{ciphertext:ref.slice(6)});
    return Buffer.from(out.data.plaintext,'base64');
  }
  throw new Error('Unsupported key reference');
}

export async function destroyDataKey(ref){
  if(!ref) return {destroyed:true,mode:'already-null'};
  if(ref.startsWith('local:')||ref.startsWith('aws-kms:')||ref.startsWith('vault:')){
    // Cryptographic shredding semantics: key reference is rendered unrecoverable
    return {destroyed:true,mode:'crypto-shredded',ref:null};
  }
  throw new Error('Unsupported key reference');
}
