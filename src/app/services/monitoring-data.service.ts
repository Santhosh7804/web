import { Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest, interval, map, startWith } from 'rxjs';
import { GasReading } from '../models/gas-reading.model';
import { Permit } from '../models/permit.model';
import { PermitStatus } from '../models/permit-status.model';
import { Worker } from '../models/worker.model';

interface DashboardState {
  permits: Permit[];
  readings: GasReading[];
  selectedPermit: Permit | null;
  latestReading: GasReading | null;
  trendReadings: GasReading[];
  lastUpdatedText: string;
}

@Injectable({ providedIn: 'root' })
export class MonitoringDataService {
  private readonly workers: Worker[] = [
    { workerId: 1, name: 'Michael Williams', role: 'Technician', department: 'Refinery' },
    { workerId: 2, name: 'David Brown', role: 'Operator', department: 'Storage' },
    { workerId: 3, name: 'Sarah Johnson', role: 'Supervisor', department: 'Pump House' },
    { workerId: 4, name: 'James Smith', role: 'Inspector', department: 'Basement Utilities' }
  ];

  private readonly permitsSubject = new BehaviorSubject<Permit[]>([
    {
      permitId: 1001,
      description: 'Refinery line inspection and pressure validation',
      issuedDate: '2026-03-11T08:00:00',
      expiryDate: '2026-03-11T20:00:00',
      location: 'Refinery',
      worker: this.workers[0],
      state: 'Active'
    },
    {
      permitId: 1002,
      description: 'Storage tank safety valve replacement',
      issuedDate: '2026-03-11T08:30:00',
      expiryDate: '2026-03-11T16:00:00',
      location: 'Storage Tank',
      worker: this.workers[1],
      state: 'Suspended'
    },
    {
      permitId: 1003,
      description: 'Pump room cable termination and insulation testing',
      issuedDate: '2026-03-11T09:00:00',
      expiryDate: '2026-03-11T18:00:00',
      location: 'Pump Room',
      worker: this.workers[2],
      state: 'Active'
    },
    {
      permitId: 1004,
      description: 'Basement utility isolation and cleanup',
      issuedDate: '2026-03-11T09:15:00',
      expiryDate: '2026-03-11T17:30:00',
      location: 'Basement',
      worker: this.workers[3],
      state: 'Active'
    }
  ]);

  private readonly readingsSubject = new BehaviorSubject<GasReading[]>([]);
  private readonly statusHistorySubject = new BehaviorSubject<PermitStatus[]>([]);
  private readonly selectedPermitIdSubject = new BehaviorSubject<number>(0);

  readonly dashboardState$ = combineLatest([
    this.permitsSubject,
    this.readingsSubject,
    this.selectedPermitIdSubject
  ]).pipe(
    map(([permits, readings, selectedPermitId]): DashboardState => {
      const selectedPermit = permits.find((permit) => permit.permitId === selectedPermitId) ?? null;
      const trendReadings = selectedPermit
        ? readings
            .filter((reading) => reading.permitId === selectedPermit.permitId)
            .sort((left, right) => new Date(left.ts).getTime() - new Date(right.ts).getTime())
            .slice(-24)
        : [];
      const latestReading = trendReadings.length > 0 ? trendReadings[trendReadings.length - 1] : null;

      return {
        permits,
        readings,
        selectedPermit,
        latestReading,
        trendReadings,
        lastUpdatedText: latestReading ? this.getRelativeTime(latestReading.ts) : 'No data'
      };
    })
  );

  constructor() {
    this.seedReadings();

    interval(1000)
      .pipe(startWith(0))
      .subscribe(() => this.generateReadingTick());
  }

  selectPermit(permitId: number): void {
    const current = this.selectedPermitIdSubject.getValue();
    // toggle: clicking the same permit's Details again closes the panel
    this.selectedPermitIdSubject.next(current === permitId ? 0 : permitId);
  }

  suspendPermit(permitId: number, reason: string): void {
    this.updatePermitState(permitId, 'Suspended', reason);
  }

  resumePermit(permitId: number): void {
    this.updatePermitState(permitId, 'Active', 'Manual resume');
  }

  getStatusHistory(permitId: number): PermitStatus[] {
    return this.statusHistorySubject.value.filter((status) => status.permitId === permitId);
  }

  private seedReadings(): void {
    const now = Date.now();
    const initial: GasReading[] = [];

    for (const permit of this.permitsSubject.value) {
      for (let step = 24; step >= 1; step--) {
        const ts = new Date(now - step * 60000).toISOString();
        initial.push(this.createReading(permit.permitId, ts));
      }
    }

    this.readingsSubject.next(initial);
    this.statusHistorySubject.next(
      this.permitsSubject.value.map((permit, index) => ({
        statusId: index + 1,
        permitId: permit.permitId,
        state: permit.state,
        reason: 'Initial state',
        ts: new Date().toISOString()
      }))
    );
  }

  private generateReadingTick(): void {
    const nextReadings = [...this.readingsSubject.value];

    for (const permit of this.permitsSubject.value) {
      if (permit.state === 'Expired') {
        continue;
      }

      const reading = this.createReading(permit.permitId, new Date().toISOString());
      nextReadings.push(reading);

      if (this.isUnsafe(reading) && permit.state !== 'Suspended') {
        this.updatePermitState(permit.permitId, 'Suspended', 'Auto-suspended: unsafe gas threshold breached');
      }
    }

    this.readingsSubject.next(nextReadings.slice(-300));
  }

  private createReading(permitId: number, ts: string): GasReading {
    const chanceOfSpike = Math.random() < 0.14;
    const co = chanceOfSpike ? this.rand(55, 70) : this.rand(18, 42);
    const o2 = chanceOfSpike ? this.rand(17.2, 19.0) : this.rand(20.2, 21.0);
    const h2s = chanceOfSpike ? this.rand(11, 16) : this.rand(0, 5);

    return {
      readingId: this.readingsSubject.value.length + Math.floor(Math.random() * 1000) + 1,
      permitId,
      co: Number(co.toFixed(1)),
      o2: Number(o2.toFixed(1)),
      h2s: Number(h2s.toFixed(1)),
      ts
    };
  }

  private isUnsafe(reading: GasReading): boolean {
    return (reading.co ?? 0) > 50 || (reading.o2 ?? 21) < 19.5 || (reading.h2s ?? 0) > 10;
  }

  private updatePermitState(permitId: number, state: Permit['state'], reason: string): void {
    this.permitsSubject.next(
      this.permitsSubject.value.map((permit) =>
        permit.permitId === permitId ? { ...permit, state } : permit
      )
    );

    const statusHistory = [...this.statusHistorySubject.value];
    statusHistory.push({
      statusId: statusHistory.length + 1,
      permitId,
      state,
      reason,
      ts: new Date().toISOString()
    });
    this.statusHistorySubject.next(statusHistory);
  }

  private getRelativeTime(isoTs: string): string {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoTs).getTime()) / 1000));
    if (diffSec < 60) {
      return `${diffSec} seconds ago`;
    }
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) {
      return `${diffMin} minutes ago`;
    }
    const diffHrs = Math.floor(diffMin / 60);
    return `${diffHrs} hours ago`;
  }

  private rand(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }
}
