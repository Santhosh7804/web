export interface GasSensor {
  sensorId: number;
  location: string;
  type: 'CO' | 'O2' | 'H2S';
}
