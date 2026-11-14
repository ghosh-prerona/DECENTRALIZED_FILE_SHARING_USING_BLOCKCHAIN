// Central integration facade.
export { recordBlockchainEvent, verifyBlockchainEvent } from "./blockchainService.js";
export { createGovernanceProposal } from "./governanceService.js";
export const cache={get:async()=>null,set:async()=>false,del:async()=>false};
export const kms={storeKey:async()=>{throw new Error("Use keyManagementService.js")},retrieveKey:async()=>{throw new Error("Use keyManagementService.js")},destroyKey:async()=>{throw new Error("Use keyManagementService.js")}};
export const payments={createCheckout:async()=>{throw new Error("Stripe integration not enabled")}};
