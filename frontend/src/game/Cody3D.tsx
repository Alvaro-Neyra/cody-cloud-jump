import { Component, Suspense, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, CatmullRomCurve3, MathUtils, Mesh, TubeGeometry, Vector3 } from 'three';
import type { Group } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Run } from './run';
import { GAME } from './config';

declare const __CODY_GLB_AVAILABLE__: boolean;

type Point = [number, number, number];
const COLOR = { body: '#00a896', light: '#18bda0', pale: '#50d8b2', dark: '#087c63', deep: '#075849', belly: '#f4c430', stripe: '#bb8c19', tooth: '#fff2d6', iris: '#111c29', white: '#fcfcf4' };
const MODEL_HEIGHT = 2.55;
const ASSET_URL = '/models/cody.glb';

function Ball({ at, size, color, tilt = 0 }: { at: Point; size: Point; color: string; tilt?: number }) {
  return <mesh position={at} scale={size} rotation-z={tilt} castShadow receiveShadow>
    <sphereGeometry args={[1, 20, 14]} />
    <meshStandardMaterial color={color} roughness={0.69} />
  </mesh>;
}

function Spike({ at, radius, height, rotation, color }: { at: Point; radius: number; height: number; rotation: Point; color: string }) {
  return <mesh position={at} rotation={rotation} castShadow>
    <coneGeometry args={[radius, height, 3]} />
    <meshStandardMaterial color={color} roughness={0.72} />
  </mesh>;
}

function BellyLines() {
  const lines = useMemo(() => [0.49, 0.66, 0.83, 1].map((y) => {
    const points = [-0.37, -0.25, -0.12, 0, 0.12, 0.25, 0.37].map((dx) => {
      const bendY = y + 0.07 * Math.abs(dx) / 0.37;
      const depth = Math.sqrt(Math.max(0, 1 - (dx / 0.49) ** 2 - ((bendY - 0.74) / 0.63) ** 2));
      return new Vector3(0.1 + dx, bendY, 0.35 + 0.24 * depth + 0.008);
    });
    return new TubeGeometry(new CatmullRomCurve3(points), 12, 0.018, 6, false);
  }), []);
  return <group>{lines.map((geometry) => <mesh key={geometry.uuid} geometry={geometry}><meshStandardMaterial color={COLOR.stripe} /></mesh>)}</group>;
}

function ProceduralCody() {
  return <group>
    <Ball at={[-0.09, 0.91, 0]} size={[0.66, 0.94, 0.53]} color={COLOR.body} tilt={-0.14} />
    <Ball at={[0.1, 0.74, 0.35]} size={[0.49, 0.63, 0.24]} color={COLOR.belly} />
    <BellyLines />
    <Ball at={[-0.18, 1.72, 0.025]} size={[0.6, 0.68, 0.53]} color={COLOR.light} tilt={-0.16} />
    <Ball at={[0.51, 1.60, 0.07]} size={[0.78, 0.32, 0.41]} color={COLOR.belly} tilt={0.08} />
    <Ball at={[0.62, 1.86, 0.09]} size={[0.89, 0.29, 0.44]} color={COLOR.light} tilt={0.09} />
    <Ball at={[1.3, 1.93, 0.085]} size={[0.28, 0.28, 0.39]} color={COLOR.light} tilt={0.09} />
    {([0.34, -0.09] as const).map((z) => <group key={z}>
      <Ball at={[1.36, 2.08, z]} size={[0.13, 0.18, 0.13]} color={COLOR.light} tilt={0.25} />
      <Ball at={[1.43, 2.12, z + 0.048]} size={[0.067, 0.10, 0.07]} color={COLOR.deep} tilt={0.22} />
    </group>)}
    {[0.24, 0.49, 0.75, 1.02, 1.25].map((x, index) => <Spike key={x} at={[x, 1.64 + index * 0.017, 0.45 - 0.008 * index]} rotation={[0, 0.45, Math.PI + 0.13]} radius={index === 4 ? 0.065 : 0.10} height={0.18} color={COLOR.tooth} />)}
    <Ball at={[0.33, 2.32, 0.24]} size={[0.26, 0.36, 0.23]} color={COLOR.dark} />
    <Ball at={[0.36, 2.33, 0.34]} size={[0.225, 0.305, 0.173]} color={COLOR.white} />
    <Ball at={[0.41, 2.33, 0.498]} size={[0.10, 0.135, 0.033]} color={COLOR.iris} />
    <Ball at={[0.44, 2.38, 0.527]} size={[0.030, 0.036, 0.014]} color={COLOR.white} />
    <Ball at={[-0.16, 2.24, 0.40]} size={[0.29, 0.32, 0.22]} color={COLOR.dark} />
    <Ball at={[-0.15, 2.22, 0.49]} size={[0.255, 0.26, 0.156]} color={COLOR.white} />
    <Ball at={[-0.08, 2.22, 0.632]} size={[0.104, 0.108, 0.025]} color={COLOR.iris} />
    <Ball at={[-0.17, 2.373, 0.542]} size={[0.299, 0.156, 0.142]} color={COLOR.light} tilt={0.12} />
    <Ball at={[-0.17, 2.288, 0.639]} size={[0.24, 0.034, 0.044]} color={COLOR.dark} tilt={0.12} />
    <Ball at={[0.83, 1.99, 0.473]} size={[0.105, 0.041, 0.035]} color={COLOR.dark} />
    <Ball at={[0.66, 1.95, 0.491]} size={[0.061, 0.027, 0.027]} color={COLOR.dark} />
    <Ball at={[-0.34, 1.14, 0.452]} size={[0.063, 0.143, 0.028]} color={COLOR.dark} tilt={-0.38} />
    <Ball at={[-0.43, 1.37, 0.403]} size={[0.041, 0.092, 0.028]} color={COLOR.dark} tilt={-0.38} />
    <Ball at={[-0.21, 1.31, 0.489]} size={[0.044, 0.091, 0.028]} color={COLOR.dark} tilt={-0.28} />
    {([-1, 1] as const).map((side) => <group key={side}>
      <Ball at={[side * 0.38, 0.30, side * 0.28]} size={[0.19, 0.31, 0.2]} color={COLOR.body} tilt={side * 0.16} />
      <Ball at={[side * 0.38 + 0.12, 0.115, side * 0.28]} size={[0.28, 0.115, 0.21]} color={COLOR.light} />
      {[-0.11, 0, 0.11].map((z) => <Ball key={z} at={[side * 0.38 + 0.29, 0.085, side * 0.28 + z]} size={[0.13, 0.075, 0.056]} color={COLOR.body} />)}
      <Ball at={[-0.13, 1.07, side * 0.54]} size={[0.18, 0.44, 0.18]} color={side > 0 ? COLOR.light : COLOR.dark} tilt={0.87 * side} />
      <Ball at={[-0.13 + 0.29 * side, 0.87, side * 0.73]} size={[0.16, 0.13, 0.16]} color={COLOR.body} />
      {[-0.078, 0, 0.078].map((z, i) => <Ball key={z} at={[-0.13 + 0.39 * side, 0.86 - i * 0.047, side * 0.73 + z]} size={[0.13, 0.048, 0.043]} color={COLOR.light} />)}
    </group>)}
    <Ball at={[-0.69, 0.61, -0.10]} size={[0.62, 0.31, 0.31]} color={COLOR.light} tilt={0.41} />
    <Ball at={[-1.12, 0.48, -0.095]} size={[0.54, 0.23, 0.24]} color={COLOR.light} tilt={0.10} />
    <Ball at={[-1.49, 0.49, -0.1]} size={[0.40, 0.155, 0.16]} color={COLOR.light} tilt={-0.23} />
    <Ball at={[-1.68, 0.58, -0.105]} size={[0.29, 0.10, 0.115]} color={COLOR.body} tilt={-0.51} />
    <Ball at={[-1.83, 0.70, -0.107]} size={[0.22, 0.067, 0.074]} color={COLOR.light} tilt={-0.81} />
    <Ball at={[-1.24, 0.365, 0.025]} size={[0.56, 0.09, 0.145]} color={COLOR.belly} tilt={-0.08} />
    {[[-0.67, 1.74, 0], [-0.73, 1.45, 0], [-0.94, 0.80, -0.13], [-1.23, 0.735, -0.12], [-1.51, 0.72, -0.11], [-1.74, 0.76, -0.1]].map(([x, y, z], i) => <Spike key={x} at={[x, y, z]} radius={i < 3 ? 0.12 : 0.08} height={0.26 - i * 0.021} rotation={[0.05, 0.3, 0.81 - i * 0.1]} color={COLOR.deep} />)}
  </group>;
}

function ImportedCody() {
  const { scene } = useGLTF(ASSET_URL);
  const { model, scale, position } = useMemo(() => {
    const model = clone(scene);
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) throw new Error('El modelo 3D de Cody no tiene geometría visible.');
    const center = box.getCenter(new Vector3());
    const scale = MODEL_HEIGHT / size.y;
    model.traverse((child) => {
      if (child instanceof Mesh) { child.castShadow = true; child.receiveShadow = true; }
    });
    return { model, scale, position: new Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale) };
  }, [scene]);
  return <primitive object={model} scale={scale} position={position} />;
}

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function Cody3D({ run, home }: { run: Run; home: boolean }) {
  const anchor = useRef<Group>(null);
  const body = useRef<Group>(null);
  const direction = useRef(1);
  useFrame(({ clock }, dt) => {
    if (!anchor.current || !body.current) return;
    const t = clock.elapsedTime;
    const moving = !home && Math.abs(run.vx) > 0.25 && run.phase === 'playing';
    const airborne = !home && !run.grounded;
    const posing = !home && performance.now() < run.animationUntil;
    const celebrating = posing && run.animation === 'celebrate';
    if (home) direction.current = 1;
    else if (moving) direction.current = Math.sign(run.vx);
    anchor.current.position.set(home ? 0 : run.x, home ? 0 : run.y, 0);
    anchor.current.rotation.y = MathUtils.damp(anchor.current.rotation.y, direction.current > 0 ? 0.12 : Math.PI - 0.12, 14, dt);
    const poseTime = 1 - Math.max(0, run.animationUntil - performance.now()) / (GAME.feedbackSeconds * 1000);
    const bounce = celebrating ? Math.sin(Math.PI * poseTime) * 0.65 : moving && !airborne ? Math.abs(Math.sin(t * 17)) * 0.15 : Math.sin(t * 2.8) * 0.045;
    body.current.position.set(posing && !celebrating ? Math.sin(t * 59) * 0.14 : 0, Math.max(0, bounce), 0);
    body.current.rotation.set(0, celebrating ? poseTime * Math.PI * 2 : 0, airborne ? MathUtils.clamp(run.vy * 0.015, -0.19, 0.19) : moving ? -0.12 : Math.sin(t * 2) * 0.035);
    body.current.scale.set(1, airborne ? 1.085 : 1 + Math.sin(t * 3.4) * 0.025, 1);
  });
  const fallback = <ProceduralCody />;
  return <group ref={anchor} scale={home ? 1.52 : 0.76}>
    <group ref={body}>
      {__CODY_GLB_AVAILABLE__ ? <ModelBoundary fallback={fallback}><Suspense fallback={fallback}><ImportedCody /></Suspense></ModelBoundary> : fallback}
    </group>
  </group>;
}
