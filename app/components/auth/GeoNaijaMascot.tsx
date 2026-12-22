"use client";

import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { MascotFocus } from "@/lib/auth-focus";

/**
 * GeoNaija's explorer. Built from a few dozen low-poly primitives (no models or textures to download), so it is light enough for a phone.
 * It only REACTS: `focus` says which kind of field is active, `passwordVisible` whether "show password" is on, `gaze` (0..1) how far the visitor has typed.
 * `active` pauses rendering when the page is hidden or scrolled away; `reducedMotion` renders still poses instead of animating.
 */
export interface MascotProps {
  focus?: MascotFocus;
  passwordVisible?: boolean;
  gaze?: number;
  active?: boolean;
  reducedMotion?: boolean;
  onFail?: () => void;
}

const SKIN = "#9B6546", SKIN_DARK = "#7C4D33", GREEN = "#176B43", GREEN_DARK = "#0F4A2F", GOLD = "#D4AF37", CREAM = "#F3EAD3", KHAKI = "#C8A468", BROWN = "#754525";

// Arm bones: shoulder → elbow (L1) → hand (L2), solved each frame so the hands can reach a target (two-bone IK).
const L1 = 0.42, L2 = 0.38;
const SHOULDER_L = new THREE.Vector3(-0.34, 1.58, 0), SHOULDER_R = new THREE.Vector3(0.34, 1.58, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const POLE_L = new THREE.Vector3(-1, -0.6, -0.3), POLE_R = new THREE.Vector3(1, -0.6, -0.3);

const _tl = new THREE.Vector3(), _tr = new THREE.Vector3();
const _toHand = new THREE.Vector3(), _dir = new THREE.Vector3(), _perp = new THREE.Vector3(), _elbow = new THREE.Vector3(), _v = new THREE.Vector3();

function solveArm(shoulder: THREE.Vector3, hand: THREE.Vector3, pole: THREE.Vector3, upper: THREE.Group, fore: THREE.Group) {
  _toHand.copy(hand).sub(shoulder);
  let d = _toHand.length();
  const max = (L1 + L2) * 0.995;
  if (d > max) { _toHand.multiplyScalar(max / d); d = max; }
  if (d < 0.25) { _toHand.setLength(0.25); d = 0.25; }
  _dir.copy(_toHand).normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(L1 * L1 - a * a, 0));
  _perp.copy(pole).addScaledVector(_dir, -pole.dot(_dir)).normalize();
  _elbow.copy(shoulder).addScaledVector(_dir, a).addScaledVector(_perp, h);
  _v.copy(_elbow).sub(shoulder).normalize();
  upper.position.copy(shoulder);
  upper.quaternion.setFromUnitVectors(DOWN, _v);
  _v.copy(shoulder).add(_toHand).sub(_elbow).normalize();
  fore.position.copy(_elbow);
  fore.quaternion.setFromUnitVectors(DOWN, _v);
}

function Explorer({ focus = "idle", passwordVisible = false, gaze = 0, reducedMotion = false }: MascotProps) {
  const root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null);
  const upperL = useRef<THREE.Group>(null), foreL = useRef<THREE.Group>(null), upperR = useRef<THREE.Group>(null), foreR = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Group>(null), eyeR = useRef<THREE.Group>(null), mouth = useRef<THREE.Mesh>(null), browL = useRef<THREE.Mesh>(null), browR = useRef<THREE.Mesh>(null);
  const pupilL = useRef<THREE.Mesh>(null), pupilR = useRef<THREE.Mesh>(null);
  const handL = useRef(new THREE.Vector3(-0.41, 0.86, 0.05)), handR = useRef(new THREE.Vector3(0.41, 0.86, 0.05));
  const pose = useRef({ yaw: 0, pitch: 0, smile: 1, brow: 0 });
  const invalidate = useThree((s) => s.invalidate);

  // With reduced motion the scene renders on demand, so ask for frames whenever the visitor's situation changes.
  useEffect(() => { if (reducedMotion) { invalidate(); const id = setTimeout(invalidate, 60); return () => clearTimeout(id); } }, [reducedMotion, focus, passwordVisible, gaze, invalidate]);

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const dt = reducedMotion ? 1 : Math.min(delta, 0.05); // reduced motion: snap to the pose
    const k = reducedMotion ? 1000 : 7;
    const damp = THREE.MathUtils.damp;

    // Where the head looks and where the hands go, for each situation.
    let yaw = Math.sin(t * 0.5) * 0.12, pitch = 0, smile = 1, brow = 0;
    let tl = _tl.set(-0.41 + Math.sin(t * 1.2) * 0.01, 0.86, 0.05), tr = _tr.set(0.41 - Math.sin(t * 1.2) * 0.01, 0.86, 0.05);
    let lift = 0;

    if (focus === "email") { yaw = 0.42 + gaze * 0.18; pitch = 0.08; smile = 1.1; tr = _tr.set(0.72, 1.3, 0.2); }
    else if (focus === "password" && !passwordVisible) { yaw = -0.12; pitch = 0.12; tl = _tl.set(-0.11, 2.13, 0.4); tr = _tr.set(0.11, 2.13, 0.4); }
    else if (focus === "password") { yaw = -0.8; pitch = 0.02; smile = 1.15; } // "show password" is on: politely looks away
    else if (focus === "success") { yaw = 0; smile = 1.7; brow = 1; lift = Math.abs(Math.sin(t * 5)) * 0.3; tr = _tr.set(0.58 + Math.sin(t * 9) * 0.1, 2.5, 0.12); }

    const p = pose.current;
    p.yaw = damp(p.yaw, yaw, k, dt); p.pitch = damp(p.pitch, pitch, k, dt); p.smile = damp(p.smile, smile, k, dt); p.brow = damp(p.brow, brow, k, dt);
    for (const [ref, target] of [[handL, tl], [handR, tr]] as const) {
      ref.current.x = damp(ref.current.x, target.x, k, dt); ref.current.y = damp(ref.current.y, target.y, k, dt); ref.current.z = damp(ref.current.z, target.z, k, dt);
    }

    if (root.current) root.current.position.y = Math.sin(t * 1.6) * 0.035 + lift;
    if (body.current) { body.current.rotation.y = p.yaw * 0.3; body.current.scale.y = 1 + Math.sin(t * 1.6) * 0.006; }
    if (head.current) { head.current.rotation.y = p.yaw; head.current.rotation.x = p.pitch; }
    if (upperL.current && foreL.current) solveArm(SHOULDER_L, handL.current, POLE_L, upperL.current, foreL.current);
    if (upperR.current && foreR.current) solveArm(SHOULDER_R, handR.current, POLE_R, upperR.current, foreR.current);

    // Blink every few seconds; eyes follow the typing a little.
    const blink = reducedMotion ? 1 : t % 3.8 > 3.7 ? 0.1 : 1;
    if (eyeL.current && eyeR.current) { eyeL.current.scale.y = blink; eyeR.current.scale.y = blink; }
    const px = THREE.MathUtils.clamp(gaze * 0.03 - 0.005, -0.03, 0.03);
    if (pupilL.current && pupilR.current) { pupilL.current.position.x = px; pupilR.current.position.x = px; }
    if (mouth.current) { mouth.current.scale.set(p.smile, p.smile, 1); }
    if (browL.current && browR.current) { browL.current.position.y = 0.17 + p.brow * 0.035; browR.current.position.y = 0.17 + p.brow * 0.035; }
  });

  const skin = useMemo(() => ({ color: SKIN, roughness: 0.75 }), []);
  return (
    <group ref={root}>
      {/* Ground shadow: three soft discs */}
      {[1, 0.78, 0.56].map((s, i) => (
        <mesh key={s} position={[0, 0.005 + i * 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[s, s * 0.55, 1]}>
          <circleGeometry args={[0.85, 24]} />
          <meshBasicMaterial color="#04140c" transparent opacity={0.1 + i * 0.05} depthWrite={false} />
        </mesh>
      ))}

      {/* Legs and shoes */}
      {[-0.14, 0.14].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.65, 0]}><capsuleGeometry args={[0.12, 0.62, 4, 10]} /><meshStandardMaterial color="#22252A" roughness={0.9} /></mesh>
          <mesh position={[x, 0.15, 0.08]}><boxGeometry args={[0.24, 0.13, 0.4]} /><meshStandardMaterial color="#633D26" roughness={0.8} /></mesh>
        </group>
      ))}

      <group ref={body}>
        {/* Torso, collar, gold placket */}
        <mesh position={[0, 1.3, 0]}><capsuleGeometry args={[0.28, 0.55, 4, 14]} /><meshStandardMaterial color={GREEN} roughness={0.8} /></mesh>
        <mesh position={[0, 1.42, 0.268]}><boxGeometry args={[0.028, 0.55, 0.014]} /><meshStandardMaterial color={GOLD} metalness={0.4} roughness={0.4} /></mesh>
        {[0.62, 0.9, 1.18].map((y) => <mesh key={y} position={[0.045, 1.14 + (y - 0.62) * 0.55, 0.27]}><sphereGeometry args={[0.016, 8, 8]} /><meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.35} /></mesh>)}
        <mesh position={[0, 1.855, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.215, 0.075, 10, 24]} /><meshStandardMaterial color="#FFFFFF" roughness={0.9} /></mesh>
        <mesh position={[0.1, 1.68, 0.255]} rotation={[0.1, 0, -0.12]}><boxGeometry args={[0.1, 0.3, 0.05]} /><meshStandardMaterial color="#FFFFFF" roughness={0.9} /></mesh>

        {/* Satchel strap, satchel and map scroll */}
        <mesh position={[0.02, 1.3, 0.005]} rotation={[0, 0, -0.62]}><boxGeometry args={[0.07, 1.0, 0.585]} /><meshStandardMaterial color={BROWN} roughness={0.8} /></mesh>
        <mesh position={[0.45, 0.88, 0.02]}><boxGeometry args={[0.34, 0.34, 0.2]} /><meshStandardMaterial color={BROWN} roughness={0.85} /></mesh>
        <mesh position={[0.45, 0.99, 0.125]}><boxGeometry args={[0.36, 0.14, 0.03]} /><meshStandardMaterial color={SKIN_DARK} roughness={0.85} /></mesh>
        <mesh position={[0.45, 0.97, 0.15]}><boxGeometry args={[0.08, 0.08, 0.02]} /><meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.35} /></mesh>
        <mesh position={[0.5, 1.13, -0.02]} rotation={[0, 0, -0.35]}><cylinderGeometry args={[0.04, 0.04, 0.34, 12]} /><meshStandardMaterial color={CREAM} roughness={0.9} /></mesh>
        <mesh position={[0.54, 1.29, -0.02]} rotation={[0, 0, -0.35]}><cylinderGeometry args={[0.044, 0.044, 0.03, 12]} /><meshStandardMaterial color={GREEN} /></mesh>
      </group>

      {/* Arms: green sleeve to the elbow, skin and a hand below it. Orientation is set every frame from the hand targets. */}
      {([[upperL, foreL, "l"], [upperR, foreR, "r"]] as const).map(([up, fo, side]) => (
        <group key={side}>
          <group ref={up}>
            <mesh position={[0, -L1 / 2, 0]}><capsuleGeometry args={[0.092, L1 - 0.18, 4, 10]} /><meshStandardMaterial color={GREEN} roughness={0.8} /></mesh>
            <mesh><sphereGeometry args={[0.1, 14, 14]} /><meshStandardMaterial color={GREEN} roughness={0.8} /></mesh>
          </group>
          <group ref={fo}>
            <mesh position={[0, -L2 / 2, 0]}><capsuleGeometry args={[0.075, L2 - 0.15, 4, 10]} /><meshStandardMaterial {...skin} /></mesh>
            <mesh position={[0, -L2, 0]}><sphereGeometry args={[0.095, 14, 14]} /><meshStandardMaterial {...skin} /></mesh>
            <mesh position={[side === "l" ? 0.07 : -0.07, -L2 + 0.03, 0.04]}><sphereGeometry args={[0.04, 10, 10]} /><meshStandardMaterial {...skin} /></mesh>
          </group>
        </group>
      ))}

      {/* Head: face, hair, explorer hat */}
      <group ref={head} position={[0, 2.12, 0]}>
        <mesh scale={[1, 1.05, 1]}><sphereGeometry args={[0.36, 32, 24]} /><meshStandardMaterial {...skin} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.355, -0.01, 0]}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial {...skin} /></mesh>)}
        <mesh position={[0, -0.02, 0.35]}><sphereGeometry args={[0.04, 12, 12]} /><meshStandardMaterial color={SKIN_DARK} roughness={0.8} /></mesh>
        <group ref={eyeL} position={[-0.125, 0.07, 0.3]}>
          <mesh><sphereGeometry args={[0.062, 16, 16]} /><meshStandardMaterial color="#FFFFFF" roughness={0.4} /></mesh>
          <mesh ref={pupilL} position={[0, 0, 0.045]}><sphereGeometry args={[0.034, 12, 12]} /><meshStandardMaterial color="#171717" roughness={0.3} /></mesh>
        </group>
        <group ref={eyeR} position={[0.125, 0.07, 0.3]}>
          <mesh><sphereGeometry args={[0.062, 16, 16]} /><meshStandardMaterial color="#FFFFFF" roughness={0.4} /></mesh>
          <mesh ref={pupilR} position={[0, 0, 0.045]}><sphereGeometry args={[0.034, 12, 12]} /><meshStandardMaterial color="#171717" roughness={0.3} /></mesh>
        </group>
        <mesh ref={browL} position={[-0.125, 0.17, 0.325]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.1, 0.018, 0.018]} /><meshStandardMaterial color="#171717" /></mesh>
        <mesh ref={browR} position={[0.125, 0.17, 0.325]} rotation={[0, 0, -0.1]}><boxGeometry args={[0.1, 0.018, 0.018]} /><meshStandardMaterial color="#171717" /></mesh>
        <mesh ref={mouth} position={[0, -0.12, 0.335]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.07, 0.012, 8, 20, Math.PI]} /><meshStandardMaterial color="#4A2418" /></mesh>
        <mesh position={[0, 0.1, 0]} rotation={[0.12, 0, 0]}><sphereGeometry args={[0.365, 28, 14, 0, Math.PI * 2, 0, 1.25]} /><meshStandardMaterial color="#171717" roughness={0.9} /></mesh>
        <group position={[0, 0.2, 0]} rotation={[0, 0, 0.05]}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.27, 0.33, 0.22, 24]} /><meshStandardMaterial color={KHAKI} roughness={0.9} /></mesh>
          <mesh position={[0, 0.09, 0]}><cylinderGeometry args={[0.52, 0.52, 0.03, 32]} /><meshStandardMaterial color={KHAKI} roughness={0.9} /></mesh>
          <mesh position={[0, 0.125, 0]}><cylinderGeometry args={[0.335, 0.335, 0.06, 24]} /><meshStandardMaterial color={GREEN_DARK} roughness={0.8} /></mesh>
          <mesh position={[0, 0.125, 0.335]}><boxGeometry args={[0.07, 0.065, 0.012]} /><meshStandardMaterial color={GOLD} metalness={0.5} roughness={0.35} /></mesh>
        </group>
      </group>
    </group>
  );
}

/** If anything in the 3D scene throws (a lost GPU context, a driver bug), tell the page so it can show the 2D mascot instead of a blank hole. */
class Boundary extends Component<{ onFail?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function GeoNaijaMascot({ focus = "idle", passwordVisible = false, gaze = 0, active = true, reducedMotion = false, onFail }: MascotProps) {
  return (
    <div className="mascot-canvas" aria-hidden="true">
      <Boundary onFail={onFail}>
        <Canvas
          camera={{ position: [0, 1.4, 5.7], fov: 31 }}
          dpr={[1, 1.5]}
          frameloop={!active ? "never" : reducedMotion ? "demand" : "always"}
          gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
          onCreated={({ camera, gl }) => {
            camera.lookAt(0, 1.38, 0);
            gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onFail?.(); });
          }}
        >
          <ambientLight intensity={1.5} />
          <directionalLight position={[3, 6, 5]} intensity={2.1} />
          <directionalLight position={[-4, 2, 3]} intensity={0.6} color="#E1BD65" />
          <Explorer focus={focus} passwordVisible={passwordVisible} gaze={gaze} reducedMotion={reducedMotion} />
        </Canvas>
      </Boundary>
    </div>
  );
}
