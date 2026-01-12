
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ParticleEngine } from './services/ParticleEngine';
import { HandTracker } from './services/HandTracker';
import { SystemStats, InteractionMode } from './types';
import { PARTICLE_COUNT, TEXT_OPTIONS, COLORS } from './constants';
import HUD from './components/HUD';

// External script loader for MediaPipe
const loadScript = (src: string) => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const engineRef = useRef<ParticleEngine | null>(null);
  const canvasHelperRef = useRef<HTMLCanvasElement | null>(null);
  
  const [stats, setStats] = useState<SystemStats>({
    fps: 0,
    particles: PARTICLE_COUNT,
    leftHand: { present: false, score: 0, fingersUp: 0, isOpen: false, indexTip: { x: 0, y: 0, z: 0 }, palmCenter: { x: 0, y: 0, z: 0 } },
    rightHand: { present: false, score: 0, fingersUp: 0, isOpen: false, indexTip: { x: 0, y: 0, z: 0 }, palmCenter: { x: 0, y: 0, z: 0 } }
  });

  const generateTextPoints = (text: string): {x: number, y: number, z: number}[] => {
    const canvas = canvasHelperRef.current!;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 120px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const points = [];
    
    // Sampling
    for (let y = 0; y < canvas.height; y += 4) {
      for (let x = 0; x < canvas.width; x += 4) {
        const idx = (y * canvas.width + x) * 4;
        if (data[idx] > 128) {
          points.push({
            x: (x - canvas.width / 2) * 0.08,
            y: (canvas.height / 2 - y) * 0.08,
            z: 0
          });
        }
      }
    }
    return points;
  };

  const generateNebulaPoints = () => {
    const points = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      points.push({
        x: (Math.random() - 0.5) * 60,
        y: (Math.random() - 0.5) * 40,
        z: (Math.random() - 0.5) * 20
      });
    }
    return points;
  };

  const generateCatchPoints = (handX: number, handY: number) => {
    const points = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      points.push({
        x: handX + (Math.random() - 0.5) * 4,
        y: handY + (Math.random() - 0.5) * 4,
        z: (Math.random() - 0.5) * 2
      });
    }
    return points;
  };

  const generateBasketballPoints = (handX: number, handY: number) => {
    const points = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    const radius = 2.5;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const y = 1 - (i / (PARTICLE_COUNT - 1)) * 2;
      const r = Math.sqrt(1 - y * y) * radius;
      const theta = phi * i;

      points.push({
        x: handX + Math.cos(theta) * r,
        y: handY + y * radius,
        z: Math.sin(theta) * r
      });
    }
    return points;
  };

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize Canvas Helper
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 400;
    canvasHelperRef.current = canvas;

    // Initialize Engine
    const engine = new ParticleEngine(containerRef.current);
    engineRef.current = engine;

    let hands: any = null;
    let camera: any = null;
    let lastTime = 0;
    let frameCount = 0;
    let currentMode = InteractionMode.NEBULA;
    let currentTextIndex = -1;

    const initMediaPipe = async () => {
      try {
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js');
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');

        // @ts-ignore
        hands = new Hands({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });

        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 1,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        hands.onResults((results: any) => {
          const { left, right } = HandTracker.processResults(results);
          
          // Logic Decision Tree
          let newMode = InteractionMode.TEXT;
          
          if (left.present && right.present && left.isOpen && right.isOpen) {
             newMode = InteractionMode.BASKETBALL;
          } else if (right.isOpen) {
             newMode = InteractionMode.NEBULA;
          } else if (left.isOpen) {
             newMode = InteractionMode.CATCH;
          }

          // Update Targets based on left hand fingers
          const leftPalmX = (left.palmCenter.x - 0.5) * -40;
          const leftPalmY = (left.palmCenter.y - 0.5) * -25;

          if (newMode === InteractionMode.BASKETBALL) {
            engine.setTargets(generateBasketballPoints(leftPalmX, leftPalmY), COLORS.ORANGE);
          } else if (newMode === InteractionMode.NEBULA) {
            engine.setTargets(generateNebulaPoints(), COLORS.NEON_BLUE);
          } else if (newMode === InteractionMode.CATCH) {
            engine.setTargets(generateCatchPoints(leftPalmX, leftPalmY), COLORS.PINK);
          } else if (left.present) {
             const idx = Math.min(left.fingersUp - 1, TEXT_OPTIONS.length - 1);
             if (idx >= 0 && idx !== currentTextIndex) {
                currentTextIndex = idx;
                engine.setTargets(generateTextPoints(TEXT_OPTIONS[idx].text), TEXT_OPTIONS[idx].color);
             }
          }

          currentMode = newMode;

          setStats(prev => ({
            ...prev,
            leftHand: left,
            rightHand: right
          }));
        });

        // @ts-ignore
        camera = new Camera(videoRef.current, {
          onFrame: async () => {
            await hands.send({ image: videoRef.current! });
          },
          width: 640,
          height: 480
        });
        camera.start();
      } catch (e) {
        console.error("MediaPipe Load Error:", e);
      }
    };

    initMediaPipe();

    const animate = (time: number) => {
      frameCount++;
      if (time - lastTime > 1000) {
        setStats(prev => ({ ...prev, fps: frameCount }));
        frameCount = 0;
        lastTime = time;
      }

      setStats(prev => {
        engine.update(prev.leftHand, prev.rightHand, currentMode);
        return prev;
      });

      requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);

    return () => {
      engine.renderer.dispose();
      if (camera) camera.stop();
    };
  }, []);

  return (
    <div className="relative w-full h-screen bg-black select-none">
      {/* Three.js Container */}
      <div ref={containerRef} className="absolute inset-0 z-20" />
      
      {/* Hidden Video Feed for MediaPipe */}
      <video
        ref={videoRef}
        className="absolute bottom-4 right-4 w-48 h-36 border-2 border-[#00FFFF] rounded opacity-20 pointer-events-none mirror z-30 scale-x-[-1]"
        autoPlay
        muted
        playsInline
      />

      {/* HUD Component */}
      <HUD stats={stats} />
    </div>
  );
};

export default App;
