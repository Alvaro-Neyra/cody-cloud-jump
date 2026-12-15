import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MathUtils, OrthographicCamera as ThreeOrthographicCamera, Vector3 } from 'three';
import type { DirectionalLight, Group } from 'three';
import { Cody3D } from './Cody3D';
import { LEVELS, platformOffset } from './config';
import type { Platform } from './config';
import type { Input, Run } from './run';

const SKY = '#24244e';
const cloudShapes: readonly [number, number, number, number][] = [[-1.2, 0, 0, 0.77], [-0.45, 0.4, 0.08, 1.04], [0.55, 0.3, 0, 1.22], [1.48, -0.06, -0.1, 0.73]];

function Cloud({ x, y, z, scale, bright }: { x: number; y: number; z: number; scale: number; bright?: boolean }) {
  return <group position={[x, y, z]} scale={scale}>
    {cloudShapes.map(([dx, dy, dz, radius]) => <mesh key={dx} position={[dx, dy, dz]} scale={[1.1, 0.67, 0.77]}>
      <sphereGeometry args={[radius, 12, 8]} />
      <meshStandardMaterial color={bright ? '#b9a9f4' : '#6b69a9'} roughness={1} />
    </mesh>)}
  </group>;
}

function Sky({ run, home }: { run: Run; home: boolean }) {
  const space = useRef<Group>(null);
  useFrame(() => { if (space.current) space.current.position.x = home ? 0 : run.x * 0.85; });
  const stars = useMemo(() => {
    const coordinates = Array.from({ length: 144 }, (_, i) => [
      Math.sin(i * 96.71) * 48,
      Math.sin(i * 37.14 + 4) * 9 + 3,
      -11 - Math.abs(Math.sin(i * 4.17) * 7),
    ]).flat();
    return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(coordinates, 3));
  }, []);
  return <group ref={space}>
    <points geometry={stars}><pointsMaterial color="#cfccff" size={0.054} sizeAttenuation={false} transparent opacity={0.68} fog={false} /></points>
    <mesh position={[3.9, 4.95, -10]}>
      <ringGeometry args={[2.1, 2.125, 80]} /><meshBasicMaterial color="#a28be8" transparent opacity={0.39} fog={false} />
    </mesh>
    <mesh position={[3.9, 4.95, -10.1]}>
      <circleGeometry args={[2.03, 80]} /><meshBasicMaterial color="#b391ef" transparent opacity={0.11} fog={false} />
    </mesh>
    <Cloud x={-10} y={1.7} z={-8} scale={1.55} />
    <Cloud x={-6.6} y={-2.7} z={-2.5} scale={1.35} bright />
    <Cloud x={-2.9} y={2} z={-6} scale={0.76} />
    <Cloud x={3.65} y={-1.56} z={-4.5} scale={1.32} bright />
    <Cloud x={8.4} y={2.9} z={-8} scale={1.49} />
    <Cloud x={10.3} y={-2.45} z={-2} scale={1.62} />
    <Cloud x={-17} y={-1} z={-8} scale={2} />
    <Cloud x={16} y={0} z={-6} scale={1.25} />
    <Cloud x={22} y={-2.3} z={-7} scale={1.75} />
  </group>;
}

function Island({ platform, run, color, accent, hero = false }: { platform: Platform; run: Run; color: string; accent: string; hero?: boolean }) {
  const support = useRef<Group>(null);
  const { from, to, y, moving, bridge } = platform;
  const width = to - from;
  const z = hero ? 3.8 : 2.7;
  useFrame(() => {
    if (support.current) support.current.position.y = y + platformOffset(platform, run.levelTime);
  });
  if (bridge !== undefined && bridge >= run.nextGate) return <group position={[(from + to) / 2, y, 0]}>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[(i - 2) * (width / 5), -0.17, 0.85]}>
      <boxGeometry args={[0.37, 0.047, 0.045]} /><meshBasicMaterial color={accent} transparent opacity={0.34} />
    </mesh>)}
  </group>;
  return <group ref={support} position={[(from + to) / 2, y, 0]}>
    <mesh position={[0, -0.20, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, 0.4, z]} />
      <meshStandardMaterial color={bridge !== undefined ? '#2d927f' : color} roughness={0.8} />
    </mesh>
    <mesh position={[0, -0.015, 0]} receiveShadow>
      <boxGeometry args={[width - 0.032, 0.035, z - 0.035]} />
      <meshStandardMaterial color={bridge !== undefined ? '#81e6b8' : accent} roughness={0.82} />
    </mesh>
    <mesh position={[0, -0.22, z / 2 + 0.015]}>
      <boxGeometry args={[width - 0.16, 0.038, 0.025]} /><meshBasicMaterial color={accent} transparent opacity={0.72} />
    </mesh>
    {bridge === undefined && <group position={[0, hero ? -1.43 : -0.89, 0]} scale={[width * 0.68, 1, z * 0.68]}>
      <mesh rotation-y={Math.PI / 4} castShadow>
        <cylinderGeometry args={[1, hero ? 0.14 : 0.41, hero ? 2.11 : 1.04, 4, 1]} />
        <meshStandardMaterial color={moving ? '#3b5d97' : '#474577'} flatShading />
      </mesh>
    </group>}
    {hero && [-1.7, 1.8].map((x, i) => <mesh key={x} position={[x, 0.14, i ? 0.6 : -0.75]} rotation={[0.23, 0.8, i ? -0.22 : 0.25]}>
      <octahedronGeometry args={[i ? 0.25 : 0.42]} /><meshStandardMaterial color="#c6b4ff" emissive="#593da1" emissiveIntensity={0.35} roughness={0.42} />
    </mesh>)}
  </group>;
}

function Beacon({ at, active, cleared, finish = false }: { at: [number, number, number]; active: boolean; cleared?: boolean; finish?: boolean }) {
  const light = finish || cleared ? '#bef78a' : active ? '#bfa0ff' : '#8074a7';
  return <group position={at}>
    <mesh position={[0, 0.06, 0]} receiveShadow><cylinderGeometry args={[0.77, 0.91, 0.12, 6]} /><meshStandardMaterial color="#34304d" /></mesh>
    {[-0.7, 0.7].map((z) => <mesh key={z} position={[0, 1.11, z]} castShadow>
      <boxGeometry args={[0.2, 2.12, 0.13]} /><meshStandardMaterial color={light} emissive={light} emissiveIntensity={active ? 0.3 : 0.04} />
    </mesh>)}
    <mesh position={[0, 2.18, 0]}><boxGeometry args={[0.2, 0.16, 1.5]} /><meshStandardMaterial color={light} emissive={light} emissiveIntensity={0.28} /></mesh>
    <mesh position={[0, 2.58, 0]} rotation-z={Math.PI / 4}>
      <octahedronGeometry args={[finish ? 0.32 : 0.23]} /><meshStandardMaterial color={light} emissive={light} emissiveIntensity={0.48} />
    </mesh>
    {active && <mesh position={[0, 1.13, 0]} rotation-y={Math.PI / 2}>
      <planeGeometry args={[1.36, 2.05]} /><meshBasicMaterial color={light} transparent opacity={0.19} side={DoubleSide} depthWrite={false} />
    </mesh>}
  </group>;
}

function Coin({ x, y, index, run, home }: { x: number; y: number; index: number; run: Run; home?: boolean }) {
  const coin = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!coin.current) return;
    const t = clock.elapsedTime + index * 0.73;
    coin.current.rotation.y = t * 3;
    coin.current.position.y = y + Math.sin(t * 2.6) * 0.14;
    coin.current.visible = Boolean(home || !run.coins.has(index));
  });
  return <group ref={coin} position={[x, y, home ? 0.47 : 0]}>
    <mesh><torusGeometry args={[home ? 0.25 : 0.23, 0.053, 8, 16]} /><meshStandardMaterial color="#ffca63" emissive="#ad5107" emissiveIntensity={0.45} metalness={0.27} roughness={0.37} /></mesh>
    <mesh><octahedronGeometry args={[0.124]} /><meshStandardMaterial color="#fff0a1" emissive="#ffad32" emissiveIntensity={0.35} /></mesh>
  </group>;
}

const heroIsland: Platform = { from: -2.52, to: 2.52, y: 0 };

interface WorldProps { run: Run; input: Input; home: boolean; paused: boolean; update: () => void }

function Stage({ run, input, home, paused, update }: WorldProps) {
  const aim = useRef(new Vector3());
  const lastView = useRef('');
  const keyLight = useRef<DirectionalLight>(null);
  useFrame(({ camera, size }, dt) => {
    const phase = run.phase;
    if (!home && !paused) run.frame(dt, input, performance.now());
    if (phase !== run.phase) update();
    const compact = size.width < 700;
    const x = home ? (compact ? -0.1 : -3.75) : run.x + (compact ? 1.35 : 2.5);
    const y = home ? (compact ? 2.12 : 1.35) : 1.5 + MathUtils.clamp(run.y * 0.38, -0.5, 1.6);
    const view = `${home}:${run.levelIndex}`;
    const ease = lastView.current === view ? 5 : 90;
    lastView.current = view;
    aim.current.x = MathUtils.damp(aim.current.x, x, ease, dt);
    aim.current.y = MathUtils.damp(aim.current.y, y, ease, dt);
    camera.position.set(aim.current.x + (home ? 1.85 : 1.3), aim.current.y + 3.28, 16);
    camera.lookAt(aim.current);
    if (camera instanceof ThreeOrthographicCamera) {
      const zoom = home && compact ? Math.min(size.width / 7.7, size.height / 9) : Math.min(size.width / (home ? 18.5 : compact ? 11.5 : 18), size.height / (compact ? 8.5 : 8.7));
      if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
    }
    if (keyLight.current) {
      const playerX = home ? 0 : run.x;
      keyLight.current.position.x = playerX + 2;
      keyLight.current.target.position.x = playerX;
      keyLight.current.target.updateMatrixWorld();
    }
  });
  const level = LEVELS[run.levelIndex];
  const yAt = (x: number) => level.platforms.find((platform) => x >= platform.from && x <= platform.to)?.y ?? 0;
  return <>
    <OrthographicCamera makeDefault position={[0, 4, 16]} near={0.1} far={85} />
    <fog attach="fog" args={[SKY, 19, 62]} />
    <hemisphereLight color="#e9e0ff" groundColor="#5d538d" intensity={1.78} />
    <directionalLight ref={keyLight} position={[2, 9, 6]} intensity={2.5} color="#fff2da" castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.035} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
    <Sky run={run} home={home} />
    {home ? <>
      <Island platform={heroIsland} color="#6f58b3" accent="#a694f4" run={run} hero />
      <Coin run={run} x={2.22} y={1.95} index={1} home />
      <Coin run={run} x={-2.3} y={2.82} index={2} home />
      <Coin run={run} x={3.35} y={0.95} index={3} home />
    </> : <group key={run.levelIndex}>
      {level.platforms.map((platform) => <Island key={platform.from} platform={platform} color={level.color} accent={level.accent} run={run} />)}
      {level.coins.map(([x, y], index) => <Coin key={x} x={x} y={y} index={index} run={run} />)}
      {level.gates.map((x, index) => <Beacon key={x} at={[x + 0.72, yAt(x), 0]} active={index === run.nextGate} cleared={index < run.nextGate} />)}
      <Beacon at={[level.exit, yAt(level.exit), 0]} active finish />
    </group>}
    <Cody3D run={run} home={home} />
  </>;
}

export default function World(props: WorldProps) {
  return <Canvas aria-hidden="true" dpr={[1, 1.5]} shadows gl={{ alpha: true, antialias: true }}>
    <Stage {...props} />
  </Canvas>;
}
