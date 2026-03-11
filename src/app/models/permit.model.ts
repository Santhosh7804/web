import { Worker } from './worker.model';

export type PermitState = 'Active' | 'Suspended' | 'Expired';

export interface Permit {
  permitId: number;
  description: string;
  issuedDate: string;
  expiryDate: string;
  location: string;
  worker: Worker;
  state: PermitState;
}
