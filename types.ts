
export enum InteractionMode {
  TEXT = 'TEXT',
  NEBULA = 'NEBULA',
  CATCH = 'CATCH',
  BASKETBALL = 'BASKETBALL'
}

export interface HandData {
  present: boolean;
  score: number;
  fingersUp: number;
  isOpen: boolean;
  indexTip: { x: number; y: number; z: number };
  palmCenter: { x: number; y: number; z: number };
}

export interface SystemStats {
  fps: number;
  particles: number;
  leftHand: HandData;
  rightHand: HandData;
}
