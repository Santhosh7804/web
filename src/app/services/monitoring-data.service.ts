import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, combineLatest, interval, Observable, Subscription } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { GasReading } from '../models/gas-reading.model';
import { GasSensor } from '../models/gas-sensor.model';
import { Permit } from '../models/permit.model';
import { PermitStatus } from '../models/permit-status.model';
import { Worker } from '../models/worker.model';
import { PermitApiService } from './permit-api.service';

interface DashboardState {
  permits: Permit[];
  readings: GasReading[];
  workers: Worker[];
  sensors: GasSensor[];
  selectedPermit: Permit | null;
  latestReading: GasReading | null;
  trendReadings: GasReading[];
  lastUpdatedText: string;
}

const TREND_LIMIT = 360;

@Injectable({ providedIn: 'root' })
export class MonitoringDataService implements OnDestroy {
  private readonly permitsSubject = new BehaviorSubject<Permit[]>([]);
  private readonly readingsSubject = new BehaviorSubject<GasReading[]>([]);
  private readonly workersSubject = new BehaviorSubject<Worker[]>([]);
  private readonly sensorsSubject = new BehaviorSubject<GasSensor[]>([]);
  private readonly selectedPermitIdSubject = new BehaviorSubject<number>(0);
  private readonly subs: Subscription[] = [];

  readonly dashboardState$ = combineLatest([
    this.permitsSubject,
    this.readingsSubject,
    this.workersSubject,
    this.sensorsSubject,
    this.selectedPermitIdSubject
  ]).pipe(
    map(([permits, readings, workers, sensors, selectedPermitId]): DashboardState => {
      const selectedPermit = permits.find(p => p.permitId === selectedPermitId) ?? null;
      const trendReadings = selectedPermit
        ? readings
            .filter(r => r.permitId === selectedPermit.permitId)
            .sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime())
            .slice(-TREND_LIMIT)
        : [];
      const latestReading = trendReadings.length > 0 ? trendReadings[trendReadings.length - 1] : null;
      return {
        permits,
        readings,
        workers,
        sensors,
        selectedPermit,
        latestReading,
        trendReadings,
        lastUpdatedText: latestReading ? this.getRelativeTime(latestReading.ts) : 'No data'
      };
    })
  );

  constructor(private readonly api: PermitApiService) {
    // Poll permits every 10 seconds
    this.subs.push(
      interval(10000).pipe(startWith(0)).subscribe(() => this.fetchPermits())
    );
    // Poll workers every 30 seconds
    this.subs.push(
      interval(30000).pipe(startWith(0)).subscribe(() => this.fetchWorkers())
    );
    // Poll sensors every 60 seconds
    this.subs.push(
      interval(60000).pipe(startWith(0)).subscribe(() => this.fetchSensors())
    );
    // Re-fetch readings for selected permit every 30 seconds
    this.subs.push(
      interval(30000).pipe(startWith(0)).subscribe(() => {
        const id = this.selectedPermitIdSubject.getValue();
        if (id > 0) this.fetchReadingsForPermit(id);
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  setSelectedPermit(permitId: number): void {
    this.selectedPermitIdSubject.next(permitId);
    if (permitId > 0) this.fetchReadingsForPermit(permitId);
  }

  clearSelectedPermit(): void {
    this.selectedPermitIdSubject.next(0);
  }

  selectPermit(permitId: number): void {
    const current = this.selectedPermitIdSubject.getValue();
    const next = current === permitId ? 0 : permitId;
    this.selectedPermitIdSubject.next(next);
    if (next > 0) this.fetchReadingsForPermit(next);
  }

  fetchReadingsForPermit(permitId: number): void {
    this.api.getLatestReadings(permitId, TREND_LIMIT).subscribe({
      next: raw => {
        const mapped = raw.map(r => this.normalizeReading(r, permitId));
        const others = this.readingsSubject.value.filter(r => r.permitId !== permitId);
        this.readingsSubject.next([...others, ...mapped]);
      },
      error: err => console.error('[readings]', err)
    });
  }

  suspendPermit(permitId: number, reason: string): void {
    this.api.suspendPermit(permitId, reason).subscribe({
      next: () => this.fetchPermits(),
      error: err => console.error('[suspend]', err)
    });
  }

  resumePermit(permitId: number): void {
    this.api.resumePermit(permitId).subscribe({
      next: () => this.fetchPermits(),
      error: err => console.error('[resume]', err)
    });
  }

  getStatusHistory(permitId: number): Observable<PermitStatus[]> {
    return this.api.getStatusHistory(permitId);
  }

  private fetchPermits(): void {
    this.api.getPermits().subscribe({
      next: permits => this.permitsSubject.next(permits),
      error: err => console.error('[permits]', err)
    });
  }

  private fetchWorkers(): void {
    this.api.getWorkers().subscribe({
      next: workers => this.workersSubject.next(workers),
      error: err => console.error('[workers]', err)
    });
  }

  private fetchSensors(): void {
    this.api.getSensors().subscribe({
      next: sensors => this.sensorsSubject.next(sensors),
      error: err => console.error('[sensors]', err)
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private normalizeReading(r: any, fallbackPermitId: number): GasReading {
    return {
      readingId: r.readingId,
      permitId: r.permitId ?? r.permit?.permitId ?? fallbackPermitId,
      co: r.co ?? null,
      o2: r.o2 ?? null,
      h2s: r.h2s ?? null,
      ts: r.ts
    };
  }

  private getRelativeTime(isoTs: string): string {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoTs).getTime()) / 1000));
    if (diffSec < 60) return `${diffSec} seconds ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} minutes ago`;
    return `${Math.floor(diffMin / 60)} hours ago`;
  }
}


