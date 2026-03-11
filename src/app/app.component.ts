import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { GasPanelComponent } from './components/gas-panel.component';
import { PermitListComponent } from './components/permit-list.component';
import { MonitoringDataService } from './services/monitoring-data.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, PermitListComponent, GasPanelComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  readonly vm$ = this.monitoringDataService.dashboardState$;

  constructor(private readonly monitoringDataService: MonitoringDataService) {}

  onPermitSelected(permitId: number): void {
    this.monitoringDataService.selectPermit(permitId);
  }

  onDetailsSelected(permitId: number): void {
    this.monitoringDataService.selectPermit(permitId);
  }
}
