import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Permit } from '../models/permit.model';
import { Worker } from '../models/worker.model';
import { GasReading } from '../models/gas-reading.model';
import { PermitStatus } from '../models/permit-status.model';

@Injectable({ providedIn: 'root' })
export class PermitApiService {
  private readonly baseUrl = 'http://localhost:8080/api';

  constructor(private readonly http: HttpClient) {}

  getPermits(): Observable<Permit[]> {
    return this.http.get<Permit[]>(`${this.baseUrl}/permits`);
  }

  getUnsafePermits(): Observable<Permit[]> {
    return this.http.get<Permit[]>(`${this.baseUrl}/permits/unsafe`);
  }

  getNearingExpiry(hours: number): Observable<Permit[]> {
    const params = new HttpParams().set('hours', hours);
    return this.http.get<Permit[]>(`${this.baseUrl}/permits/nearing-expiry`, { params });
  }

  createPermit(payload: Permit): Observable<Permit> {
    return this.http.post<Permit>(`${this.baseUrl}/permits`, payload);
  }

  updatePermit(id: number, payload: Permit): Observable<Permit> {
    return this.http.put<Permit>(`${this.baseUrl}/permits/${id}`, payload);
  }

  suspendPermit(id: number, reason: string): Observable<Permit> {
    const params = new HttpParams().set('reason', reason);
    return this.http.put<Permit>(`${this.baseUrl}/permits/${id}/suspend`, {}, { params });
  }

  resumePermit(id: number): Observable<Permit> {
    return this.http.put<Permit>(`${this.baseUrl}/permits/${id}/resume`, {});
  }

  getWorkers(): Observable<Worker[]> {
    return this.http.get<Worker[]>(`${this.baseUrl}/workers`);
  }

  getLatestReadings(permitId: number, limit = 20): Observable<GasReading[]> {
    const params = new HttpParams()
      .set('permitId', permitId)
      .set('limit', limit);
    return this.http.get<GasReading[]>(`${this.baseUrl}/readings/latest`, { params });
  }

  ingestReading(reading: unknown): Observable<GasReading> {
    return this.http.post<GasReading>(`${this.baseUrl}/readings`, reading);
  }

  getCurrentStatus(permitId: number): Observable<PermitStatus> {
    return this.http.get<PermitStatus>(`${this.baseUrl}/status/permit/${permitId}/current`);
  }
}
