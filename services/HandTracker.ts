
import { HandData } from '../types';

// We load MediaPipe via script in App.tsx or index.html for simplicity, 
// but define the service here to manage detection logic.

export class HandTracker {
  private static calculateFingersUp(landmarks: any[]): number {
    if (!landmarks) return 0;
    
    // Simple logic: Is finger tip significantly higher than the first joint?
    // Indices: Thumb: 4, Index: 8, Middle: 12, Ring: 16, Pinky: 20
    const tipIndices = [8, 12, 16, 20];
    let count = 0;

    // Index to Pinky
    tipIndices.forEach(tip => {
      // Landmarks are 0-1, y is down
      if (landmarks[tip].y < landmarks[tip - 2].y) count++;
    });

    // Thumb logic (different x-based check depending on handedness usually, 
    // but we simplify for y-distance or general separation)
    if (Math.abs(landmarks[4].x - landmarks[3].x) > 0.05) count++;

    return count;
  }

  public static processResults(results: any): { left: HandData, right: HandData } {
    const defaultHand: HandData = {
      present: false,
      score: 0,
      fingersUp: 0,
      isOpen: false,
      indexTip: { x: 0, y: 0, z: 0 },
      palmCenter: { x: 0, y: 0, z: 0 }
    };

    let left = { ...defaultHand };
    let right = { ...defaultHand };

    if (results.multiHandLandmarks && results.multiHandedness) {
      results.multiHandLandmarks.forEach((landmarks: any, index: number) => {
        const label = results.multiHandedness[index].label; // 'Left' or 'Right'
        const fingers = this.calculateFingersUp(landmarks);
        const isOpen = fingers >= 4;
        
        const data: HandData = {
          present: true,
          score: results.multiHandedness[index].score,
          fingersUp: fingers,
          isOpen: isOpen,
          indexTip: landmarks[8],
          palmCenter: landmarks[9] // Middle finger base as a proxy for palm
        };

        // Note: MediaPipe flipped detection sometimes means 'Left' is visually right
        // We handle logic based on the label
        if (label === 'Left') left = data;
        else right = data;
      });
    }

    return { left, right };
  }
}
