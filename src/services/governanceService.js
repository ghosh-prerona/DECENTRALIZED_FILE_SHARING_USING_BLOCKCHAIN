/*
Concrete Safe proposal adapter.
Execution is never performed by the backend: Safe owners must satisfy the threshold.
Requires SAFE_ADDRESS, SAFE_SERVICE_URL, SAFE_CHAIN_ID and SAFE_PROPOSER_PRIVATE_KEY.
*/
import { ethers } from "ethers";
import { GovernanceAction } from "../models/index.js";

export function safeEnabled(){return Boolean(process.env.SAFE_ADDRESS&&process.env.SAFE_SERVICE_URL&&process.env.SAFE_PROPOSER_PRIVATE_KEY&&process.env.SAFE_CHAIN_ID);}

export async function createGovernanceProposal({action,target,value="0",data="0x",metadata={},userId=null}){
 const record=await GovernanceAction.create({actionType:action,target,data,value:String(value),status:"DRAFT",UserId:userId});
 if(!safeEnabled()) return {enabled:false,status:"NOT_CONFIGURED",id:record.id,transaction:{to:target,value:String(value),data,operation:0},metadata};
 try {
   // Safe API Kit handles service formatting; protocol-kit computes the Safe transaction hash.
   const [{ default: Safe }, { default: SafeApiKit }]=await Promise.all([import("@safe-global/protocol-kit"),import("@safe-global/api-kit")]);
   const provider=new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL);
   const signer=new ethers.Wallet(process.env.SAFE_PROPOSER_PRIVATE_KEY,provider);
   const protocolKit=await Safe.init({provider:process.env.BLOCKCHAIN_RPC_URL,signer:process.env.SAFE_PROPOSER_PRIVATE_KEY,safeAddress:process.env.SAFE_ADDRESS});
   const apiKit=new SafeApiKit({chainId:BigInt(process.env.SAFE_CHAIN_ID),txServiceUrl:process.env.SAFE_SERVICE_URL});
   const safeTransaction=await protocolKit.createTransaction({transactions:[{to:target,value:String(value),data,operation:0}]});
   const safeTxHash=await protocolKit.getTransactionHash(safeTransaction);
   const signature=await protocolKit.signHash(safeTxHash);
   await apiKit.proposeTransaction({safeAddress:process.env.SAFE_ADDRESS,safeTransactionData:safeTransaction.data,safeTxHash,senderAddress:await signer.getAddress(),senderSignature:signature.data});
   const url=`${process.env.SAFE_SERVICE_URL.replace(/\/$/,"")}/v1/multisig-transactions/${safeTxHash}/`;
   await record.update({status:"PROPOSED",safeTxHash,proposalUrl:url});
   return {enabled:true,status:"PROPOSED",id:record.id,safeTxHash,proposalUrl:url};
 } catch(error){await record.update({status:"FAILED",lastError:error.message});throw error;}
}
