import crypto from "crypto";

export function sha256(buffer){ return crypto.createHash("sha256").update(buffer).digest("hex"); }

export function encryptBuffer(plainBuffer){
  const dataKey=crypto.randomBytes(32);
  const iv=crypto.randomBytes(12);
  const cipher=crypto.createCipheriv("aes-256-gcm",dataKey,iv);
  const ciphertext=Buffer.concat([cipher.update(plainBuffer),cipher.final()]);
  const authTag=cipher.getAuthTag();
  return {ciphertext,dataKey,iv:iv.toString("base64"),authTag:authTag.toString("base64"),algorithm:"AES-256-GCM",contentHash:sha256(plainBuffer)};
}

export function decryptBuffer(ciphertext,{dataKey,iv,authTag}){
  const decipher=crypto.createDecipheriv("aes-256-gcm",dataKey,Buffer.from(iv,"base64"));
  decipher.setAuthTag(Buffer.from(authTag,"base64"));
  return Buffer.concat([decipher.update(ciphertext),decipher.final()]);
}
