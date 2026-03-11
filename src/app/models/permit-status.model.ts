export interface PermitStatus {
  statusId: number;
  permitId: number;
  state: 'Active' | 'Suspended' | 'Expired';
  reason: string;
  ts: string;
}
