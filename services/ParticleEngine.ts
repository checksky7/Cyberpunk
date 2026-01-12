
import * as THREE from 'three';
import { PARTICLE_COUNT, SPRING_STRENGTH, SCATTER_RADIUS, SCATTER_STRENGTH, COLORS } from '../constants';
import { InteractionMode, HandData } from '../types';

export class ParticleEngine {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private particles: THREE.Points;
  private geometry: THREE.BufferGeometry;
  
  private positions: Float32Array;
  private velocities: Float32Array;
  private targets: Float32Array;
  private colors: Float32Array;
  
  private targetColor = new THREE.Color(COLORS.NEON_BLUE);
  private currentColor = new THREE.Color(COLORS.NEON_BLUE);

  private tempVec = new THREE.Vector3();

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.z = 20;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.positions = new Float32Array(PARTICLE_COUNT * 3);
    this.velocities = new Float32Array(PARTICLE_COUNT * 3);
    this.targets = new Float32Array(PARTICLE_COUNT * 3);
    this.colors = new Float32Array(PARTICLE_COUNT * 3);

    this.initParticles();
    
    window.addEventListener('resize', this.onResize.bind(this));
  }

  private initParticles() {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      this.positions[idx] = (Math.random() - 0.5) * 40;
      this.positions[idx + 1] = (Math.random() - 0.5) * 40;
      this.positions[idx + 2] = (Math.random() - 0.5) * 10;
      
      this.targets[idx] = this.positions[idx];
      this.targets[idx + 1] = this.positions[idx + 1];
      this.targets[idx + 2] = this.positions[idx + 2];

      this.colors[idx] = 0;
      this.colors[idx + 1] = 1;
      this.colors[idx + 2] = 1;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.25,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: this.createCircleTexture()
    });

    this.particles = new THREE.Points(this.geometry, material);
    this.scene.add(this.particles);
  }

  private createCircleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
      gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    }
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  private onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  public setTargets(points: {x: number, y: number, z: number}[], color?: number) {
    if (color !== undefined) {
      this.targetColor.setHex(color);
    }
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      const pt = points[i % points.length];
      this.targets[idx] = pt.x;
      this.targets[idx + 1] = pt.y;
      this.targets[idx + 2] = pt.z;
    }
  }

  public update(leftHand: HandData, rightHand: HandData, mode: InteractionMode) {
    // Smooth color transition
    this.currentColor.lerp(this.targetColor, 0.05);
    const posAttr = this.geometry.attributes.position;
    const colAttr = this.geometry.attributes.color;

    const rightTipX = (rightHand.indexTip.x - 0.5) * -40; // Flip X because camera is mirrored
    const rightTipY = (rightHand.indexTip.y - 0.5) * -25;
    
    const leftPalmX = (leftHand.palmCenter.x - 0.5) * -40;
    const leftPalmY = (leftHand.palmCenter.y - 0.5) * -25;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      
      // Physics: Spring to target
      this.velocities[idx] += (this.targets[idx] - this.positions[idx]) * SPRING_STRENGTH;
      this.velocities[idx + 1] += (this.targets[idx + 1] - this.positions[idx + 1]) * SPRING_STRENGTH;
      this.velocities[idx + 2] += (this.targets[idx + 2] - this.positions[idx + 2]) * SPRING_STRENGTH;

      // Friction
      this.velocities[idx] *= 0.85;
      this.velocities[idx + 1] *= 0.85;
      this.velocities[idx + 2] *= 0.85;

      // Interaction: Right Hand Scatter (Mode A) or Ripple (Mode B)
      if (rightHand.present) {
        const dx = this.positions[idx] - rightTipX;
        const dy = this.positions[idx + 1] - rightTipY;
        const distSq = dx * dx + dy * dy;
        const radiusSq = SCATTER_RADIUS * SCATTER_RADIUS;
        
        if (distSq < radiusSq) {
          const force = (1 - Math.sqrt(distSq) / SCATTER_RADIUS) * SCATTER_STRENGTH;
          this.velocities[idx] += dx * force;
          this.velocities[idx + 1] += dy * force;
        }
      }

      // Combo Effect: Jumping to Left Hand (Basketball)
      if (mode === InteractionMode.BASKETBALL && leftHand.present) {
          // Add some "jumping" noise
          const distToLeft = Math.sqrt(Math.pow(this.positions[idx] - leftPalmX, 2) + Math.pow(this.positions[idx+1] - leftPalmY, 2));
          if (distToLeft > 1) {
             this.velocities[idx + 1] += Math.sin(Date.now() * 0.01 + i) * 0.1;
          }
      }

      this.positions[idx] += this.velocities[idx];
      this.positions[idx + 1] += this.velocities[idx + 1];
      this.positions[idx + 2] += this.velocities[idx + 2];

      // Update color attribute
      this.colors[idx] = this.currentColor.r;
      this.colors[idx + 1] = this.currentColor.g;
      this.colors[idx + 2] = this.currentColor.b;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }
}
