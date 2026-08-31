import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bus, Zap, Fuel, Map, Gauge, ShieldCheck, Sparkles, X, Radio, 
  Navigation, Activity, TreePine, Sunset, Mountain, Volume2, 
  ArrowUp, ArrowDown, UserPlus, Flame, Wheat, Landmark
} from 'lucide-react';

interface FuturisticBusAnimationProps {
  compact?: boolean;
}

type SceneryType = 'cyber' | 'forest' | 'farm' | 'rural' | 'mountains';

interface BusData {
  id: number;
  line: string;
  destination: string;
  speed: number;
  fuel: number;
  passengers: number;
  status: 'Em Movimento' | 'Abastecendo' | 'Rota Expressa' | 'Embarcando';
  x: number;
  lane: number;
  targetLane: number;
  color: string;
  honkTimer?: number;
  honkText?: string;
  floatingMessage?: string;
  floatingMessageTimer?: number;
}

export const FuturisticBusAnimation: React.FC<FuturisticBusAnimationProps> = ({ compact = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedBusId, setSelectedBusId] = useState<number>(1);
  const [isTurboActive, setIsTurboActive] = useState<boolean>(false);
  const [scenery, setScenery] = useState<SceneryType>('cyber');
  const [showFuelModal, setShowFuelModal] = useState<boolean>(false);
  const [showGpsModal, setShowGpsModal] = useState<boolean>(false);

  const logoUrl = "https://raw.githubusercontent.com/Buenotec/Logo_UNI/refs/heads/main/logo_uni.png";
  const fuelPanelImg = "https://raw.githubusercontent.com/Buenotec/Combust-vel---Painel/main/Combustivel_UNI.png";
  const fuelAppImg = "https://raw.githubusercontent.com/Buenotec/Combust-vel---APP/main/abastecimento_onibus_uni_futurista.png";
  const gpsHologramImg = "https://raw.githubusercontent.com/Buenotec/Monitoramento-GPS---Painel/main/UNI_01_mapa_holografico.jpg";

  // Persistent bus state ref for 60fps canvas performance
  const busesRef = useRef<BusData[]>([
    {
      id: 1,
      line: '010',
      destination: 'Terminal Central UNI Expresso',
      speed: 72,
      fuel: 94,
      passengers: 42,
      status: 'Em Movimento',
      x: 120,
      lane: 1,
      targetLane: 1,
      color: '#f59e0b'
    },
    {
      id: 2,
      line: '042',
      destination: 'Hub Tecnológico Quantum',
      speed: 88,
      fuel: 88,
      passengers: 30,
      status: 'Rota Expressa',
      x: 340,
      lane: 2,
      targetLane: 2,
      color: '#38bdf8'
    },
    {
      id: 3,
      line: '099',
      destination: 'Aeroporto Internacional UNI',
      speed: 65,
      fuel: 99,
      passengers: 18,
      status: 'Em Movimento',
      x: 40,
      lane: 0,
      targetLane: 0,
      color: '#a855f7'
    }
  ]);

  const [selectedBus, setSelectedBus] = useState<BusData>(busesRef.current[0]);

  // Click ripple effects on canvas
  const ripplesRef = useRef<Array<{ x: number; y: number; radius: number; maxRadius: number; opacity: number; color: string }>>([]);

  // Sync state for UI updates
  useEffect(() => {
    const found = busesRef.current.find(b => b.id === selectedBusId);
    if (found) setSelectedBus({ ...found });
  }, [selectedBusId]);

  // Update speed & passengers in UI periodically
  useEffect(() => {
    const interval = setInterval(() => {
      const current = busesRef.current.find(b => b.id === selectedBusId);
      if (current) {
        setSelectedBus({ ...current });
      }
    }, 200);
    return () => clearInterval(interval);
  }, [selectedBusId]);

  // Interactive Game Functions
  const playHonkAudio = (typeText?: string) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      
      const ctx = new AudioContextClass();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const playBlast = (startTime: number, duration: number, isSecond = false) => {
        // Realistic heavy bus air horn chord (F3, A3, C4 approx: 174 Hz, 218 Hz, 261 Hz)
        let baseFrequencies = [174, 218, 261];
        
        if (typeText?.includes('FON')) {
          baseFrequencies = [150, 190, 230]; // deep bus horn
        } else if (typeText?.includes('UNI')) {
          baseFrequencies = [210, 264, 315]; // city bus horn
        } else if (typeText?.includes('PAA')) {
          baseFrequencies = [185, 233, 277]; // express bus air horn
        }

        if (isSecond) {
          baseFrequencies = baseFrequencies.map(f => f * 1.025); // slight air pressure shift on second blast
        }

        // Master gain for this blast
        const masterGain = ctx.createGain();
        
        // Lowpass filter for heavy vehicle body acoustics
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1900, startTime);
        filter.frequency.exponentialRampToValueAtTime(1400, startTime + duration);

        // Peaking filter for horn tube body resonance
        const bodyResonance = ctx.createBiquadFilter();
        bodyResonance.type = 'peaking';
        bodyResonance.frequency.setValueAtTime(450, startTime);
        bodyResonance.Q.setValueAtTime(2.5, startTime);
        bodyResonance.gain.setValueAtTime(5, startTime);

        // Waveshaper distortion for metallic diaphragm saturation
        const distortion = ctx.createWaveShaper();
        const makeDistortionCurve = (amount: number) => {
          const k = amount;
          const n_samples = 44100;
          const curve = new Float32Array(n_samples);
          for (let i = 0; i < n_samples; ++i) {
            const x = (i * 2) / n_samples - 1;
            curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
          }
          return curve;
        };
        distortion.curve = makeDistortionCurve(6);

        // Connect signal chain
        filter.connect(bodyResonance);
        bodyResonance.connect(distortion);
        distortion.connect(masterGain);
        masterGain.connect(ctx.destination);

        // Air pressure envelope (Attack, Sustain, Decay)
        masterGain.gain.setValueAtTime(0, startTime);
        masterGain.gain.linearRampToValueAtTime(0.5, startTime + 0.025); // rapid air valve open
        masterGain.gain.setValueAtTime(0.45, startTime + duration - 0.06);
        masterGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        // Oscillators for heavy air horn chord
        baseFrequencies.forEach((freq, idx) => {
          // Sawtooth oscillator for rich harmonics
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          
          // Pitch attack envelope (air valve initial burst causes pitch spike)
          osc.frequency.setValueAtTime(freq * 1.05, startTime);
          osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.04);

          // Acoustic detuning for beating metal resonance
          osc.detune.setValueAtTime((idx - 1) * 8, startTime);

          const oscGain = ctx.createGain();
          oscGain.gain.value = idx === 0 ? 0.5 : 0.35; // root note carries power

          osc.connect(oscGain);
          oscGain.connect(filter);

          osc.start(startTime);
          osc.stop(startTime + duration);

          // Square sub-oscillator for diaphragm grit
          const subOsc = ctx.createOscillator();
          subOsc.type = 'square';
          subOsc.frequency.setValueAtTime(freq * 0.995, startTime);
          const subGain = ctx.createGain();
          subGain.gain.value = 0.12;
          subOsc.connect(subGain);
          subGain.connect(filter);
          subOsc.start(startTime);
          subOsc.stop(startTime + duration);
        });

        // Pneumatic Air Release Burst ("Pshhh" air valve noise at start)
        const bufferSize = Math.floor(ctx.sampleRate * 0.07); // 70ms noise
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.value = 2400;
        noiseFilter.Q.value = 1.2;

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.2, startTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.07);

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(ctx.destination);

        noise.start(startTime);
      };

      const now = ctx.currentTime;
      // First blast (0.28s)
      playBlast(now, 0.28, false);

      // Second blast (double honk: PAA-PAA!)
      setTimeout(() => {
        try {
          if (ctx.state !== 'closed') {
            playBlast(ctx.currentTime, 0.30, true);
          }
        } catch {}
      }, 210);

    } catch (e) {
      console.warn('Bus horn audio error:', e);
    }
  };

  const handleHonk = () => {
    const bus = busesRef.current.find(b => b.id === selectedBusId);
    if (bus) {
      const honks = ['BI-BI! 🚌🎶', 'FON-FON! 🎺', 'UNI EXPRESS! ⚡', 'PAA-PAA! 📢'];
      const chosenText = honks[Math.floor(Math.random() * honks.length)];
      bus.honkText = chosenText;
      bus.honkTimer = 80; // frames
      playHonkAudio(chosenText);
    }
  };

  const handleChangeLane = (direction: 'up' | 'down') => {
    const bus = busesRef.current.find(b => b.id === selectedBusId);
    if (bus) {
      if (direction === 'up' && bus.targetLane > 0) {
        bus.targetLane -= 1;
      } else if (direction === 'down' && bus.targetLane < 2) {
        bus.targetLane += 1;
      }
    }
  };

  const handlePickPassengers = () => {
    const bus = busesRef.current.find(b => b.id === selectedBusId);
    if (bus) {
      if (bus.passengers < 50) {
        bus.passengers = Math.min(50, bus.passengers + 3);
        bus.status = 'Embarcando';
        bus.floatingMessage = '+3 Passageiros! 🚏';
        bus.floatingMessageTimer = 90;
        setTimeout(() => {
          if (bus.status === 'Embarcando') bus.status = 'Em Movimento';
        }, 2000);
      } else {
        bus.floatingMessage = 'Lotação Máxima! 👥';
        bus.floatingMessageTimer = 90;
      }
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    ripplesRef.current.push({
      x: clickX,
      y: clickY,
      radius: 5,
      maxRadius: 35,
      opacity: 1,
      color: '#f59e0b'
    });

    // Check if clicked near a bus
    const width = canvas.parentElement?.clientWidth || 600;
    const height = canvas.parentElement?.clientHeight || 280;
    const horizonY = height * 0.5;
    const roadBottom = height;
    const laneHeight = (roadBottom - horizonY) / 3;

    busesRef.current.forEach(bus => {
      const busY = horizonY + bus.lane * laneHeight + laneHeight * 0.2;
      if (
        clickX >= bus.x - 20 &&
        clickX <= bus.x + 140 &&
        clickY >= busY - 15 &&
        clickY <= busY + 50
      ) {
        setSelectedBusId(bus.id);
        bus.honkText = 'SISTEMA SELECIONADO 🎯';
        bus.honkTimer = 60;
      }
    });
  };

  // High performance Canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let parentW = canvas.parentElement?.clientWidth || 600;
    let parentH = canvas.parentElement?.clientHeight || 280;

    canvas.width = parentW * dpr;
    canvas.height = parentH * dpr;
    ctx.scale(dpr, dpr);

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      parentW = canvas.parentElement.clientWidth;
      parentH = canvas.parentElement.clientHeight;
      canvas.width = parentW * dpr;
      canvas.height = parentH * dpr;
      ctx.scale(dpr, dpr);
    };
    window.addEventListener('resize', handleResize);

    // Preload logo
    const logoImg = new Image();
    logoImg.crossOrigin = 'anonymous';
    logoImg.src = logoUrl;

    let roadOffset = 0;
    let starOffset = 0;
    let windmillAngle = 0;

    const particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size?: number }> = [];

    const render = () => {
      const width = parentW;
      const height = parentH;

      ctx.clearRect(0, 0, width, height);

      const horizonY = height * 0.48;
      const roadBottom = height;

      // ==========================================
      // SCENERY DRAWING (Backgrounds)
      // ==========================================
      if (scenery === 'cyber') {
        // 1. Sky Gradient (Cyber Midnight Navy)
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, '#030712');
        skyGrad.addColorStop(0.6, '#091124');
        skyGrad.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY);

        // Cyber Stars
        starOffset = (starOffset + 0.15) % width;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.3)';
        for (let i = 0; i < 28; i++) {
          const sx = (i * 48 + starOffset) % width;
          const sy = (i * 19) % (horizonY * 0.8);
          ctx.beginPath();
          ctx.arc(sx, sy, (i % 3) * 0.7 + 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cyber Skyline
        ctx.fillStyle = '#0a0e1a';
        const buildingWidth = 32;
        for (let bx = 0; bx < width + buildingWidth; bx += buildingWidth) {
          const bHeight = 28 + ((bx * 13) % 55);
          ctx.fillRect(bx, horizonY - bHeight, buildingWidth - 4, bHeight);

          // Windows
          ctx.fillStyle = (bx % 2 === 0) ? 'rgba(245, 158, 11, 0.4)' : 'rgba(56, 189, 248, 0.3)';
          for (let wy = horizonY - bHeight + 5; wy < horizonY - 4; wy += 7) {
            ctx.fillRect(bx + 4, wy, 3, 2.5);
            ctx.fillRect(bx + 13, wy, 3, 2.5);
          }
          ctx.fillStyle = '#0a0e1a';
        }
      } else if (scenery === 'forest') {
        // 2. Floresta Neotropical (Deep Emerald Jungle & Moon)
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, '#021a10');
        skyGrad.addColorStop(0.7, '#062e1e');
        skyGrad.addColorStop(1, '#0f5132');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY);

        // Full Glowing Moon
        ctx.save();
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#ecfdf5';
        ctx.beginPath();
        ctx.arc(width * 0.82, horizonY * 0.35, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Pine & Jungle Tree Silhouettes
        ctx.fillStyle = '#022c22';
        for (let tx = 0; tx < width + 40; tx += 28) {
          const tH = 35 + ((tx * 7) % 35);
          // Tree trunk
          ctx.fillRect(tx + 10, horizonY - 10, 8, 10);
          // Tree crown
          ctx.beginPath();
          ctx.moveTo(tx + 14, horizonY - tH);
          ctx.lineTo(tx - 2, horizonY - 10);
          ctx.lineTo(tx + 30, horizonY - 10);
          ctx.closePath();
          ctx.fill();
        }

        // Floating Vagalumes / Fireflies
        starOffset = (starOffset + 0.3) % width;
        ctx.fillStyle = '#34d399';
        for (let i = 0; i < 15; i++) {
          const vx = (i * 55 + starOffset * 1.5) % width;
          const vy = (horizonY - 15) - (Math.sin(starOffset * 0.05 + i) * 15);
          ctx.beginPath();
          ctx.arc(vx, vy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (scenery === 'farm') {
        // 3. Fazenda & Plantio (Warm Golden Sunset & Windmills)
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, '#3b0764');
        skyGrad.addColorStop(0.35, '#831843');
        skyGrad.addColorStop(0.7, '#c2410c');
        skyGrad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY);

        // Giant Golden Setting Sun
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(width * 0.25, horizonY - 12, 28, 0, Math.PI * 2);
        ctx.fill();

        // Farm Silos & Barn Silhouettes
        ctx.fillStyle = '#1c0902';
        // Barn
        ctx.beginPath();
        ctx.moveTo(width * 0.65, horizonY);
        ctx.lineTo(width * 0.65, horizonY - 20);
        ctx.lineTo(width * 0.69, horizonY - 32);
        ctx.lineTo(width * 0.73, horizonY - 20);
        ctx.lineTo(width * 0.73, horizonY);
        ctx.closePath();
        ctx.fill();

        // Windmill
        windmillAngle += 0.03;
        const wx = width * 0.85;
        const wy = horizonY - 30;
        ctx.fillRect(wx - 2, wy, 4, 30); // Tower
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(windmillAngle);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        for (let a = 0; a < 4; a++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos((a * Math.PI) / 2) * 18, Math.sin((a * Math.PI) / 2) * 18);
          ctx.stroke();
        }
        ctx.restore();

        // Crop fields silhouettes
        ctx.fillStyle = '#290f05';
        ctx.fillRect(0, horizonY - 6, width, 6);
      } else if (scenery === 'rural') {
        // 4. Roça & Sertão Serrotão (Rustic Caatinga & Cactus)
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, '#180e04');
        skyGrad.addColorStop(0.5, '#7c2d12');
        skyGrad.addColorStop(1, '#ea580c');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY);

        // Serrote / Hill Silhouettes
        ctx.fillStyle = '#3a1505';
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.quadraticCurveTo(width * 0.2, horizonY - 35, width * 0.45, horizonY);
        ctx.quadraticCurveTo(width * 0.7, horizonY - 45, width, horizonY);
        ctx.lineTo(width, horizonY);
        ctx.closePath();
        ctx.fill();

        // Cactus Mandacaru Silhouettes
        ctx.fillStyle = '#1e0a02';
        for (let cx = 30; cx < width; cx += 95) {
          ctx.fillRect(cx, horizonY - 28, 5, 28); // Main stem
          ctx.fillRect(cx - 7, horizonY - 20, 7, 3); // Left arm base
          ctx.fillRect(cx - 7, horizonY - 24, 3, 7);
          ctx.fillRect(cx + 5, horizonY - 16, 7, 3); // Right arm base
          ctx.fillRect(cx + 9, horizonY - 22, 3, 9);
        }

        // Wooden fence post line
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, horizonY - 4);
        ctx.lineTo(width, horizonY - 4);
        ctx.stroke();
        for (let fx = 10; fx < width; fx += 35) {
          ctx.fillRect(fx, horizonY - 10, 3, 10);
        }
      } else if (scenery === 'mountains') {
        // 5. Montanhas & Aurora Borealis
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, '#090514');
        skyGrad.addColorStop(0.5, '#1e1b4b');
        skyGrad.addColorStop(1, '#4c1d95');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY);

        // Aurora Borealis Wave Ribbon
        starOffset = (starOffset + 0.2) % width;
        ctx.save();
        ctx.globalAlpha = 0.4;
        const auroraGrad = ctx.createLinearGradient(0, 0, width, horizonY);
        auroraGrad.addColorStop(0, '#34d399');
        auroraGrad.addColorStop(0.5, '#38bdf8');
        auroraGrad.addColorStop(1, '#c084fc');
        ctx.fillStyle = auroraGrad;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        for (let ax = 0; ax <= width; ax += 20) {
          const ay = 15 + Math.sin((ax + starOffset * 2) * 0.02) * 20;
          ctx.lineTo(ax, ay);
        }
        ctx.lineTo(width, horizonY * 0.6);
        ctx.lineTo(0, horizonY * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Jagged Mountain Peaks
        ctx.fillStyle = '#0f0a1e';
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(width * 0.15, horizonY - 45);
        ctx.lineTo(width * 0.3, horizonY - 15);
        ctx.lineTo(width * 0.5, horizonY - 60);
        ctx.lineTo(width * 0.72, horizonY - 20);
        ctx.lineTo(width * 0.88, horizonY - 50);
        ctx.lineTo(width, horizonY);
        ctx.closePath();
        ctx.fill();
      }

      // ==========================================
      // HIGHWAY PERSPECTIVE & LANES
      // ==========================================
      const roadTop = horizonY;
      const roadGrad = ctx.createLinearGradient(0, roadTop, 0, roadBottom);

      if (scenery === 'rural') {
        roadGrad.addColorStop(0, '#451a03');
        roadGrad.addColorStop(1, '#1c0a02');
      } else if (scenery === 'forest') {
        roadGrad.addColorStop(0, '#064e3b');
        roadGrad.addColorStop(1, '#022c22');
      } else if (scenery === 'farm') {
        roadGrad.addColorStop(0, '#290f05');
        roadGrad.addColorStop(1, '#0c0401');
      } else {
        roadGrad.addColorStop(0, '#0f172a');
        roadGrad.addColorStop(1, '#020617');
      }

      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, roadTop, width, roadBottom - roadTop);

      // Top Neon Border Line
      ctx.save();
      ctx.strokeStyle = scenery === 'forest' ? '#34d399' : scenery === 'farm' ? '#f59e0b' : scenery === 'rural' ? '#d97706' : '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, roadTop);
      ctx.lineTo(width, roadTop);
      ctx.stroke();

      ctx.strokeStyle = scenery === 'forest' ? '#10b981' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, roadBottom - 2);
      ctx.lineTo(width, roadBottom - 2);
      ctx.stroke();
      ctx.restore();

      // Dashed lane lines
      const speedMultiplier = isTurboActive ? 2.5 : 1;
      roadOffset = (roadOffset + 4 * speedMultiplier) % 55;

      const numLanes = 3;
      const laneHeight = (roadBottom - roadTop) / numLanes;

      for (let l = 1; l < numLanes; l++) {
        const ly = roadTop + l * laneHeight;
        ctx.strokeStyle = scenery === 'rural' ? 'rgba(217, 119, 6, 0.4)' : 'rgba(245, 158, 11, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([24, 18]);
        ctx.lineDashOffset = -roadOffset;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(width, ly);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // ==========================================
      // BUSES UPDATES & RENDERING
      // ==========================================
      busesRef.current.forEach(b => {
        // Smooth lane change interpolation
        if (b.lane !== b.targetLane) {
          b.lane += (b.targetLane - b.lane) * 0.15;
          if (Math.abs(b.lane - b.targetLane) < 0.02) {
            b.lane = b.targetLane;
          }
        }

        const isSelected = b.id === selectedBusId;
        const turboFactor = (isSelected && isTurboActive) ? 2.2 : 1;
        let speedFactor = b.speed * 0.026 * turboFactor;
        
        b.x += speedFactor;
        if (b.x > width + 140) {
          b.x = -150;
        }

        const laneY = roadTop + b.lane * laneHeight + laneHeight * 0.18;
        const busW = 115;
        const busH = 34;

        // Exhaust Particles
        if (Math.random() < (isTurboActive && isSelected ? 0.95 : 0.6)) {
          particles.push({
            x: b.x - 4,
            y: laneY + busH / 2 + (Math.random() * 10 - 5),
            vx: -Math.random() * (isSelected && isTurboActive ? 5 : 2.5) - 1.5,
            vy: (Math.random() - 0.5) * 0.5,
            life: 0,
            maxLife: Math.random() * 18 + 10,
            color: isSelected && isTurboActive ? '#f97316' : b.color,
            size: isSelected && isTurboActive ? Math.random() * 4 + 2 : Math.random() * 2 + 1
          });
        }

        // Underbody Glow
        ctx.save();
        ctx.fillStyle = b.color;
        ctx.globalAlpha = isSelected ? 0.45 : 0.25;
        ctx.beginPath();
        ctx.ellipse(b.x + busW / 2, laneY + busH + 2, busW * 0.55, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Bus Body
        ctx.save();
        ctx.translate(b.x, laneY);

        const bodyGrad = ctx.createLinearGradient(0, 0, busW, busH);
        bodyGrad.addColorStop(0, '#0f172a');
        bodyGrad.addColorStop(0.5, '#1e293b');
        bodyGrad.addColorStop(1, '#334155');
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = isSelected ? '#ffffff' : b.color;
        ctx.lineWidth = isSelected ? 2.2 : 1.5;

        ctx.beginPath();
        ctx.roundRect(0, 0, busW, busH, [10, 16, 10, 5]);
        ctx.fill();
        ctx.stroke();

        // Front Windshield
        ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.beginPath();
        ctx.roundRect(busW - 28, 4, 22, 14, [3, 8, 3, 2]);
        ctx.fill();

        // Windows Strip
        ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
        for (let wx = 12; wx < busW - 32; wx += 14) {
          ctx.fillRect(wx, 6, 10, 10);
        }

        // Headlight Beams
        ctx.save();
        const beamGrad = ctx.createLinearGradient(busW, busH / 2, busW + 70, busH / 2);
        beamGrad.addColorStop(0, isSelected && isTurboActive ? 'rgba(249, 115, 22, 0.95)' : 'rgba(251, 191, 36, 0.85)');
        beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(busW, 9);
        ctx.lineTo(busW + 75, -4);
        ctx.lineTo(busW + 75, busH + 14);
        ctx.lineTo(busW, busH - 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Wheels
        ctx.fillStyle = '#020617';
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.arc(22, busH, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(busW - 26, busH, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Digital Destination Display
        ctx.fillStyle = '#020617';
        ctx.fillRect(16, 1, 56, 5);
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 4px monospace';
        ctx.fillText(`VIAÇÃO UNI - L${b.line}`, 18, 5);

        // Logo image
        if (logoImg.complete && logoImg.naturalWidth !== 0) {
          ctx.drawImage(logoImg, 28, 18, 38, 11);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 7px sans-serif';
          ctx.fillText('VIAÇÃO UNI', 26, 26);
        }

        // Selection Reticle
        if (isSelected) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 3]);
          ctx.strokeRect(-6, -6, busW + 12, busH + 16);
          ctx.setLineDash([]);
        }

        // Floating Honk / Soundwave Bubble
        if (b.honkTimer && b.honkTimer > 0) {
          b.honkTimer -= 1;
          ctx.save();
          ctx.fillStyle = '#f59e0b';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
          ctx.font = 'bold 10px monospace';
          ctx.fillText(b.honkText || 'HONK!', 10, -12);
          ctx.restore();
        }

        // Floating Message (e.g. +3 Passageiros)
        if (b.floatingMessageTimer && b.floatingMessageTimer > 0) {
          b.floatingMessageTimer -= 1;
          ctx.save();
          ctx.fillStyle = '#34d399';
          ctx.shadowColor = '#34d399';
          ctx.shadowBlur = 10;
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText(b.floatingMessage || '', 5, -24);
          ctx.restore();
        }

        ctx.restore();
      });

      // ==========================================
      // EXHAUST PARTICLES & CLICK RIPPLES
      // ==========================================
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;

        const alpha = 1 - p.life / p.maxLife;
        if (alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.75;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size || 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Click Ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.radius += 1.5;
        r.opacity -= 0.04;
        if (r.opacity <= 0 || r.radius >= r.maxRadius) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.opacity;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.globalAlpha = 1.0;
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [selectedBusId, isTurboActive, scenery]);

  return (
    <div className="relative w-full flex flex-col gap-3">
      
      {/* 1. SCENERY SELECTOR BAR (Above Animated Canvas) */}
      <div className="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 p-2 rounded-2xl backdrop-blur-md overflow-x-auto custom-scrollbar">
        <span className="text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 shrink-0 px-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
          <span>CENÁRIO:</span>
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setScenery('cyber')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scenery === 'cyber'
                ? 'bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.6)] font-black'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-white/5'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>Cyber Cidade 🏙️</span>
          </button>

          <button
            onClick={() => setScenery('forest')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scenery === 'forest'
                ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.6)] font-black'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-white/5'
            }`}
          >
            <TreePine className="w-3.5 h-3.5" />
            <span>Floresta 🌲</span>
          </button>

          <button
            onClick={() => setScenery('farm')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scenery === 'farm'
                ? 'bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.6)] font-black'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-white/5'
            }`}
          >
            <Wheat className="w-3.5 h-3.5" />
            <span>Fazenda 🚜</span>
          </button>

          <button
            onClick={() => setScenery('rural')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scenery === 'rural'
                ? 'bg-orange-500 text-slate-950 shadow-[0_0_12px_rgba(249,115,22,0.6)] font-black'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-white/5'
            }`}
          >
            <Sunset className="w-3.5 h-3.5" />
            <span>Roça / Sertão 🌽</span>
          </button>

          <button
            onClick={() => setScenery('mountains')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scenery === 'mountains'
                ? 'bg-purple-500 text-white shadow-[0_0_12px_rgba(168,85,247,0.6)] font-black'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-white/5'
            }`}
          >
            <Mountain className="w-3.5 h-3.5" />
            <span>Montanhas 🏔️</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN ANIMATED CANVAS STAGE (Clean full widescreen without floating control overlays) */}
      <div className={`relative w-full ${compact ? 'h-52 sm:h-60' : 'h-60 sm:h-72 md:h-80 lg:h-[300px]'} rounded-2xl overflow-hidden border border-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.15)] bg-slate-950 group transition-all duration-300`}>
        <canvas ref={canvasRef} onClick={handleCanvasClick} className="w-full h-full block cursor-pointer" />

        {/* Minimal HUD Header Overlay inside Canvas */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-20 pointer-events-none">
          <div className="bg-slate-950/80 backdrop-blur-md border border-emerald-500/40 px-3 py-1 rounded-xl flex items-center gap-2 shadow-lg">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
            </span>
            <span className="text-[10px] font-mono text-emerald-300 font-bold uppercase tracking-wider">
              TELEMETRIA AO VIVO VIAÇÃO UNI • {scenery.toUpperCase()}
            </span>
          </div>

          <div className="opacity-80">
            <img src={logoUrl} alt="Viação UNI" className="h-6 object-contain drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]" />
          </div>
        </div>

        {/* Interactive Click Tip Banner */}
        <div className="absolute bottom-2 right-3 z-10 pointer-events-none text-[9px] font-mono text-amber-300/80 bg-slate-950/60 backdrop-blur-sm px-2 py-0.5 rounded border border-amber-500/20">
          💡 Clique no ônibus ou na pista para interagir!
        </div>
      </div>

      {/* 3. CONTROL BAR COMPLETELY OUTSIDE THE ANIMATED CANVAS IMAGE */}
      <div className="bg-slate-900/95 border border-amber-500/30 p-3.5 rounded-2xl backdrop-blur-xl shadow-xl flex flex-col gap-3">
        {/* Row 1: Bus Selection & Turbo */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar">
            <span className="text-xs font-mono font-bold text-slate-300 tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <Bus className="w-4 h-4 text-amber-400" />
              FROTA UNI:
            </span>
            {busesRef.current.map(b => (
              <button
                key={b.id}
                onClick={() => setSelectedBusId(b.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  selectedBusId === b.id
                    ? 'bg-amber-500 text-slate-950 shadow-[0_0_12px_#f59e0b]'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-white/10'
                }`}
              >
                <span>Linha {b.line}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsTurboActive(!isTurboActive)}
              className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md ${
                isTurboActive
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.6)] scale-105'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30'
              }`}
            >
              <Zap className={`w-4 h-4 ${isTurboActive ? 'animate-bounce' : ''}`} />
              <span>{isTurboActive ? 'NITRO TURBO ATIVO!' : 'NITRO TURBO H2'}</span>
            </button>

            <div className="text-xs font-mono text-amber-300 bg-slate-950 px-3 py-1.5 rounded-xl border border-amber-500/20">
              <span><strong className="text-white font-bold">{selectedBus.speed * (isTurboActive ? 1.8 : 1)} KM/H</strong></span>
            </div>
          </div>
        </div>

        {/* Row 2: Game Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            CONTROLES DE PILOTAGEM DA LINHA {selectedBus.line}:
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleHonk}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-xs font-bold rounded-xl flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Buzinar (Honk)</span>
            </button>

            <button
              onClick={() => handleChangeLane('up')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1 active:scale-95 transition-all cursor-pointer border border-white/10"
            >
              <ArrowUp className="w-3.5 h-3.5 text-cyan-400" />
              <span>Subir Faixa</span>
            </button>

            <button
              onClick={() => handleChangeLane('down')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1 active:scale-95 transition-all cursor-pointer border border-white/10"
            >
              <ArrowDown className="w-3.5 h-3.5 text-cyan-400" />
              <span>Descer Faixa</span>
            </button>

            <button
              onClick={handlePickPassengers}
              className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-bold rounded-xl flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pegar Passageiros</span>
            </button>

            <button
              onClick={() => setShowFuelModal(true)}
              className="px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-xs font-bold rounded-xl flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <Fuel className="w-3.5 h-3.5 text-sky-400" />
              <span>Abastecer H2</span>
            </button>

            <button
              onClick={() => setShowGpsModal(true)}
              className="px-3 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-300 text-xs font-bold rounded-xl flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <Map className="w-3.5 h-3.5 text-purple-400" />
              <span>GPS Holográfico</span>
            </button>
          </div>
        </div>
      </div>

      {/* Selected Bus Telemetry Dashboard Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-slate-900/80 border border-white/10 p-2.5 rounded-xl backdrop-blur-md">
          <div className="text-[9px] text-slate-400 font-mono uppercase flex items-center gap-1">
            <Radio className="w-3 h-3 text-amber-400" /> Linha & Destino
          </div>
          <div className="text-[11px] font-bold text-white mt-0.5 truncate">
            {selectedBus.line} • {selectedBus.destination}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-white/10 p-2.5 rounded-xl backdrop-blur-md">
          <div className="text-[9px] text-slate-400 font-mono uppercase flex items-center gap-1">
            <Fuel className="w-3 h-3 text-emerald-400" /> Carga H2
          </div>
          <div className="text-[11px] font-bold text-emerald-400 mt-0.5 flex items-center gap-1.5">
            <span>{selectedBus.fuel}%</span>
            <div className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${selectedBus.fuel}%` }} />
            </div>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-white/10 p-2.5 rounded-xl backdrop-blur-md">
          <div className="text-[9px] text-slate-400 font-mono uppercase flex items-center gap-1">
            <Gauge className="w-3 h-3 text-cyan-400" /> Passageiros
          </div>
          <div className="text-[11px] font-bold text-cyan-300 mt-0.5">
            {selectedBus.passengers} / 50 Pessoas
          </div>
        </div>

        <div className="bg-slate-900/80 border border-white/10 p-2.5 rounded-xl backdrop-blur-md">
          <div className="text-[9px] text-slate-400 font-mono uppercase flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-purple-400" /> Modo Autônomo
          </div>
          <div className="text-[11px] font-bold text-purple-300 mt-0.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3 animate-spin" /> {selectedBus.status}
          </div>
        </div>
      </div>

      {/* Fuel Abastecimento Modal */}
      <AnimatePresence>
        {showFuelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-4xl bg-slate-950 border border-amber-500/40 rounded-3xl p-6 text-white shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-500/20 border border-amber-400/40 rounded-xl text-amber-400">
                    <Fuel className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-wide">
                      Painel & App Abastecimento Future H2 - Viação UNI
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">
                      Monitoramento da estação e reabastecimento de hidrogênio da frota
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowFuelModal(false)}
                  className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="flex flex-col gap-3">
                  <span className="text-xs font-mono text-amber-400 font-bold uppercase tracking-wider">
                    • PAINEL DE CONTROLE DE COMBUSTÍVEL
                  </span>
                  <div className="rounded-2xl overflow-hidden border border-amber-500/30 bg-slate-900 shadow-xl group">
                    <img
                      src={fuelPanelImg}
                      alt="Painel de Combustível UNI"
                      className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <span className="text-xs font-mono text-cyan-400 font-bold uppercase tracking-wider">
                    • APLICATIVO MOBILE DE ABASTECIMENTO FUTURISTA
                  </span>
                  <div className="rounded-2xl overflow-hidden border border-cyan-500/30 bg-slate-900 shadow-xl group">
                    <img
                      src={fuelAppImg}
                      alt="App Abastecimento Ônibus UNI"
                      className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
                <button
                  onClick={() => setShowFuelModal(false)}
                  className="px-6 py-2.5 bg-amber-500 text-slate-950 font-black rounded-xl hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  Fechar Painel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* GPS Holografico Modal */}
      <AnimatePresence>
        {showGpsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-4xl bg-slate-950 border border-sky-500/40 rounded-3xl p-6 text-white shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-sky-500/20 border border-sky-400/40 rounded-xl text-sky-400">
                    <Map className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-wide">
                      Monitoramento GPS & Mapa Holográfico UNI_01
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">
                      Rastreamento geoespacial em tempo real e rotas inteligentes
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowGpsModal(false)}
                  className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="rounded-2xl overflow-hidden border border-sky-500/30 bg-slate-900 shadow-2xl relative group">
                <img
                  src={gpsHologramImg}
                  alt="Mapa Holográfico GPS UNI"
                  className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80 pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between bg-slate-950/90 p-3 rounded-xl border border-sky-400/30 backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-sky-400 animate-spin" />
                    <div>
                      <div className="text-xs font-bold text-white">SISTEMA GPS HOLOGRÁFICO ATIVO</div>
                      <div className="text-[10px] text-slate-400 font-mono">Precisão Sub-Métrica Viação UNI</div>
                    </div>
                  </div>
                  <div className="text-xs font-mono font-bold text-emerald-400">SINAL 100% EXCELENTE</div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
                <button
                  onClick={() => setShowGpsModal(false)}
                  className="px-6 py-2.5 bg-sky-500 text-slate-950 font-black rounded-xl hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  Fechar Mapa
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

