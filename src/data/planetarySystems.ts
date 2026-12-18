import raw from './exoplanets.json?raw';

export interface Planet {
  name: string;
  facility?: string;
  telescope?: string;
  instrument?: string;
  spectral?: string;
  stellarRadius?: number;
  logLuminosity?: number;
  age?: number;
  rotation?: number;
  density?: number;
  insolation?: number;
  inclination?: number;
  duration?: number;
  depth?: number;
  velocity?: number;
  period: number | null;
  axis: number | null;
  ecc: number | null;
  epoch: number | null;
  mass: number | null;
  minimum: boolean;
  radius: number | null;
  temp: number | null;
  stellarMass: number | null;
  stellarTemp: number | null;
  method: string;
  year: string;
  disputed: boolean;
  binary: boolean;
  stars: number;
  solution: number;
  stellar: number | null;
  discovery: number;
}
export interface System {
  hip: number;
  index: number;
  name: string;
  parallax: number;
  planets: Planet[];
}
// Generated locally from the frozen snapshot. Shared by the nearby star map and the planetary viewer.
export const { systems } = JSON.parse(raw) as { systems: System[] };
