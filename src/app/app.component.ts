import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy } from '@angular/core';
import { GasPanelComponent } from './components/gas-panel.component';
import { GasTrendChartComponent } from './components/gas-trend-chart.component';
import { PermitListComponent } from './components/permit-list.component';
import { StatusBadgeComponent } from './components/status-badge.component';
import { GasReading } from './models/gas-reading.model';
import { GasSensor } from './models/gas-sensor.model';
import { Permit } from './models/permit.model';
import { PermitStatus } from './models/permit-status.model';
import { MonitoringDataService } from './services/monitoring-data.service';
import { PermitApiService } from './services/permit-api.service';

const TREND_WINDOW_MINUTES = 6 * 60;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, PermitListComponent, GasPanelComponent, GasTrendChartComponent, StatusBadgeComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnDestroy {
  readonly vm$ = this.monitoringDataService.dashboardState$;
  detailPermitId: number | null = null;
  detailStatusHistory: PermitStatus[] = [];
  detailSensors: GasSensor[] = [];
  isDetailsExpanded = false;
  isDetailsCollapsed = false;
  private scrollIdleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly monitoringDataService: MonitoringDataService,
    private readonly permitApiService: PermitApiService
  ) {}

  onPermitSelected(permitId: number): void {
    this.monitoringDataService.setSelectedPermit(permitId);
  }

  onDetailsSelected(permitId: number): void {
    this.monitoringDataService.clearSelectedPermit();
    this.detailPermitId = permitId;
    this.isDetailsCollapsed = false;
    this.isDetailsExpanded = false;
    this.detailStatusHistory = [];
    this.detailSensors = [];

    this.monitoringDataService.fetchReadingsForPermit(permitId);

    this.monitoringDataService.getStatusHistory(permitId).subscribe({
      next: history => {
        this.detailStatusHistory = history.sort(
          (a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime()
        );
      },
      error: err => console.error('[status-history]', err)
    });

    this.permitApiService.getSensors().subscribe({
      next: sensors => (this.detailSensors = sensors),
      error: err => console.error('[sensors]', err)
    });
  }

  closeDetails(): void {
    this.detailPermitId = null;
    this.isDetailsCollapsed = false;
    this.isDetailsExpanded = false;
    this.detailStatusHistory = [];
    this.detailSensors = [];
  }

  toggleDetailsCollapsed(): void {
    this.isDetailsCollapsed = !this.isDetailsCollapsed;
  }

  toggleDetailsExpanded(): void {
    this.isDetailsExpanded = !this.isDetailsExpanded;
  }

  getDetailPermit(permits: Permit[]): Permit | null {
    if (this.detailPermitId === null) {
      return null;
    }

    return permits.find((permit) => permit.permitId === this.detailPermitId) ?? null;
  }

  getDetailTrendReadings(readings: GasReading[], permitId: number): GasReading[] {
    return readings
      .filter((reading) => reading.permitId === permitId)
      .sort((left, right) => new Date(left.ts).getTime() - new Date(right.ts).getTime())
      .slice(-TREND_WINDOW_MINUTES);
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.markScrolling();
  }

  @HostListener('window:wheel')
  onWindowWheel(): void {
    this.markScrolling();
  }

  @HostListener('window:touchmove')
  onWindowTouchMove(): void {
    this.markScrolling();
  }

  @HostListener('document:keydown.escape')
  onEscapePressed(): void {
    if (this.detailPermitId !== null) {
      this.closeDetails();
    }
  }

  ngOnDestroy(): void {
    if (this.scrollIdleTimer) {
      clearTimeout(this.scrollIdleTimer);
      this.scrollIdleTimer = null;
    }

    document.body.classList.remove('scrolling');
  }

  private markScrolling(): void {
    document.body.classList.add('scrolling');

    if (this.scrollIdleTimer) {
      clearTimeout(this.scrollIdleTimer);
    }

    // Keep the effect visible long enough to notice during manual scrolling.
    this.scrollIdleTimer = setTimeout(() => {
      document.body.classList.remove('scrolling');
      this.scrollIdleTimer = null;
    }, 700);
  }
}
