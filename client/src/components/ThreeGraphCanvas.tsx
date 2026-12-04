import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CircleDot, Minus, Network, Orbit, Plus, Search, X } from "lucide-react";
import PlugConnectedIcon from "@/components/ui/plug-connected-icon";
import type { FunctionNode, GraphLink, ProjectGraph } from "../../../server/analysis";

type ViewMode = "blast" | "full";

interface NodeKindMeta {
  tag: string;
  category: string;
  accentColor: string;
  bgLight: string;
}

export interface ThreeGraphCanvasProps {
  graph: ProjectGraph;
  selectedId: string | null;
  affectedIds: Set<string>;
  viewMode: ViewMode;
  onSelect: (id: string) => void;
  onToggleViewMode: (mode: ViewMode) => void;
  selectedNodeName?: string;
}

function shortFile(file: string) {
  return file.split("/").slice(-2).join("/");
}

function isFunction(node: FunctionNode) {
  return (
    node.label === "Function" ||
    ["function", "method", "route", "handler", "job", "utility"].includes(node.kind)
  );
}

function getNodeKindMeta(node: FunctionNode): NodeKindMeta {
  const file = node.file.toLowerCase();
  const name = node.name.toLowerCase();
  const kind = (node.kind || "").toLowerCase();

  if (node.label === "API") {
    return { tag: "API", category: "HTTP Endpoint", accentColor: "#0284C7", bgLight: "rgba(2, 132, 199, 0.12)" };
  }
  if (node.label === "Database") {
    return { tag: "DB OP", category: "Database Operation", accentColor: "#059669", bgLight: "rgba(5, 150, 105, 0.12)" };
  }
  if (node.label === "Test") {
    return { tag: "TEST", category: "Test Suite", accentColor: "#7C3AED", bgLight: "rgba(124, 58, 237, 0.12)" };
  }
  if (node.label === "Class") {
    return { tag: "CLASS", category: "Class Definition", accentColor: "#D97706", bgLight: "rgba(217, 119, 6, 0.14)" };
  }
  if (node.label === "File") {
    return { tag: "FILE", category: "Source File", accentColor: "#64748B", bgLight: "rgba(100, 116, 139, 0.12)" };
  }
  if (kind === "route" || file.includes("routes/") || file.includes("api/") || file.includes("controller")) {
    return { tag: "ROUTE", category: "API Route", accentColor: "#0284C7", bgLight: "rgba(2, 132, 199, 0.12)" };
  }
  if (file.includes("db/") || file.includes("model") || file.includes("repository") || file.includes("queries")) {
    return { tag: "DB OP", category: "Database Operation", accentColor: "#059669", bgLight: "rgba(5, 150, 105, 0.12)" };
  }
  if (name.includes("risk") || name.includes("auth") || name.includes("token") || name.includes("perm") || file.includes("risk") || file.includes("auth")) {
    return { tag: "SECURITY", category: "Auth & Risk Control", accentColor: "#D97706", bgLight: "rgba(217, 119, 6, 0.14)" };
  }
  if (kind === "job" || file.includes("jobs/") || file.includes("worker") || file.includes("cron")) {
    return { tag: "WORKER", category: "Background Task", accentColor: "#E11D48", bgLight: "rgba(225, 29, 72, 0.12)" };
  }
  if (kind === "handler" || file.includes("ui/") || file.includes("components/")) {
    return { tag: "HANDLER", category: "UI Event Handler", accentColor: "#4F46E5", bgLight: "rgba(79, 70, 229, 0.12)" };
  }
  if (file.includes("services/") || file.includes("service")) {
    return { tag: "SERVICE", category: "Domain Service", accentColor: "#7C3AED", bgLight: "rgba(124, 58, 237, 0.12)" };
  }
  return { tag: "UTIL", category: "Utility Function", accentColor: "#475569", bgLight: "rgba(71, 85, 105, 0.12)" };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createNodeLabelTexture(
  node: FunctionNode,
  meta: NodeKindMeta,
  borderColor: string,
  roleLabel: string | null,
  dimmed: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = dimmed ? 0.35 : 1;

  // Card backdrop (clean white surface matching landing theme)
  drawRoundedRect(ctx, 12, 12, 488, 152, 22);
  ctx.fillStyle = roleLabel === "TARGET" ? "rgba(254, 243, 199, 0.96)" : "rgba(255, 255, 255, 0.96)";
  ctx.fill();
  ctx.lineWidth = roleLabel === "TARGET" ? 4 : 2.5;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  // Category tag on top-left
  ctx.font = "700 20px Outfit, system-ui, sans-serif";
  const tagText = meta.tag;
  const tagW = Math.max(76, ctx.measureText(tagText).width + 26);
  drawRoundedRect(ctx, 30, 26, tagW, 32, 8);
  ctx.fillStyle = meta.bgLight;
  ctx.fill();
  ctx.fillStyle = meta.accentColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tagText, 30 + tagW / 2, 43);

  // Role badge on top-right
  if (roleLabel) {
    const roleW = Math.max(88, ctx.measureText(roleLabel).width + 26);
    drawRoundedRect(ctx, 482 - roleW, 26, roleW, 32, 8);
    ctx.fillStyle = `${borderColor}22`;
    ctx.fill();
    ctx.fillStyle = borderColor;
    ctx.fillText(roleLabel, 482 - roleW / 2, 43);
  }

  // Function symbol name
  const displayName = node.name.length > 22 ? `${node.name.slice(0, 20)}…` : node.name;
  ctx.font = "600 32px Outfit, system-ui, sans-serif";
  ctx.fillStyle = roleLabel === "TARGET" ? "#92400E" : "#0F172A";
  ctx.textAlign = "left";
  ctx.fillText(displayName, 30, 96);

  // File & line subtitle
  const fileText = `${shortFile(node.file)}:${node.line}`;
  const displayFile = fileText.length > 36 ? `…${fileText.slice(-34)}` : fileText;
  ctx.font = "500 20px Outfit, system-ui, sans-serif";
  ctx.fillStyle = "#64748B";
  ctx.fillText(displayFile, 30, 136);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export default function ThreeGraphCanvas({
  graph,
  selectedId,
  affectedIds,
  viewMode,
  onSelect,
  onToggleViewMode,
  selectedNodeName,
}: ThreeGraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [spotlight, setSpotlight] = useState("");
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<{
    node: FunctionNode;
    x: number;
    y: number;
  } | null>(null);

  const cameraControlsRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    zoomBy: (factor: number) => void;
    resetView: () => void;
    fitView: () => void;
  } | null>(null);

  const autoOrbitRef = useRef(autoOrbit);
  autoOrbitRef.current = autoOrbit;

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes]
  );

  const callLinks = useMemo(
    () => graph.links.filter((l) => !l.kind || l.kind === "CALLS"),
    [graph.links]
  );

  const directCallers = useMemo(() => {
    if (!selectedId) return new Set<string>();
    return new Set(callLinks.filter((l) => l.to === selectedId).map((l) => l.from));
  }, [callLinks, selectedId]);

  const directCallees = useMemo(() => {
    if (!selectedId) return new Set<string>();
    return new Set(callLinks.filter((l) => l.from === selectedId).map((l) => l.to));
  }, [callLinks, selectedId]);

  const transitiveAffected = useMemo(() => {
    if (!selectedId) return new Set<string>();
    const res = new Set<string>();
    affectedIds.forEach((id) => {
      if (id !== selectedId && !directCallers.has(id) && !directCallees.has(id)) {
        res.add(id);
      }
    });
    return res;
  }, [affectedIds, directCallees, directCallers, selectedId]);

  const visibleGraph = useMemo(() => {
    const queryLower = spotlight.trim().toLowerCase();
    const contextNodes = new Map<string, string>();

    if (viewMode === "blast" && selectedId && nodeById.has(selectedId)) {
      const visibleIds = new Set<string>([selectedId]);
      directCallers.forEach((id) => visibleIds.add(id));
      directCallees.forEach((id) => visibleIds.add(id));
      Array.from(transitiveAffected).slice(0, 16).forEach((id) => visibleIds.add(id));

      const extraLinks: GraphLink[] = [];
      for (const link of graph.links) {
        if (link.kind === "EXPOSES" && link.to === selectedId && contextNodes.size < 6) {
          visibleIds.add(link.from);
          contextNodes.set(link.from, "API");
          extraLinks.push(link);
        } else if (link.kind === "USES" && link.from === selectedId && contextNodes.size < 6) {
          visibleIds.add(link.to);
          contextNodes.set(link.to, "DB");
          extraLinks.push(link);
        } else if (link.kind === "TESTED_BY" && link.from === selectedId && contextNodes.size < 6) {
          visibleIds.add(link.to);
          contextNodes.set(link.to, "TEST");
          extraLinks.push(link);
        }
      }

      if (queryLower) {
        graph.nodes
          .filter(isFunction)
          .filter((n) => n.name.toLowerCase().includes(queryLower) || n.file.toLowerCase().includes(queryLower))
          .slice(0, 8)
          .forEach((n) => visibleIds.add(n.id));
      }

      const nodes = Array.from(visibleIds)
        .map((id) => nodeById.get(id))
        .filter((n): n is FunctionNode => Boolean(n));
      const links = [
        ...callLinks.filter((l) => visibleIds.has(l.from) && visibleIds.has(l.to)),
        ...extraLinks,
      ];
      return { nodes, links, contextNodes };
    }

    const fnNodes = graph.nodes.filter(isFunction);
    const degree = new Map<string, number>();
    fnNodes.forEach((n) => degree.set(n.id, 0));
    callLinks.forEach((l) => {
      if (degree.has(l.from)) degree.set(l.from, (degree.get(l.from) || 0) + 1);
      if (degree.has(l.to)) degree.set(l.to, (degree.get(l.to) || 0) + 1);
    });

    const maxCount = viewMode === "full" ? 32 : 24;
    const ranked = [...fnNodes].sort((a, b) => (degree.get(b.id) || 0) - (degree.get(a.id) || 0));
    const chosen = new Map<string, FunctionNode>();
    if (selectedId && nodeById.has(selectedId)) {
      chosen.set(selectedId, nodeById.get(selectedId)!);
    }
    if (queryLower) {
      ranked
        .filter((n) => n.name.toLowerCase().includes(queryLower) || n.file.toLowerCase().includes(queryLower))
        .slice(0, maxCount)
        .forEach((n) => chosen.set(n.id, n));
    }
    for (const node of ranked) {
      if (chosen.size >= maxCount) break;
      chosen.set(node.id, node);
    }

    const nodes = Array.from(chosen.values());
    const visibleIds = new Set(nodes.map((n) => n.id));
    const links = callLinks.filter((l) => visibleIds.has(l.from) && visibleIds.has(l.to));
    return { nodes, links, contextNodes };
  }, [
    callLinks,
    directCallees,
    directCallers,
    graph.links,
    graph.nodes,
    nodeById,
    selectedId,
    spotlight,
    transitiveAffected,
    viewMode,
  ]);

  const positions3D = useMemo(() => {
    const pos = new Map<string, THREE.Vector3>();
    const nodes = visibleGraph.nodes;
    if (!nodes.length) return pos;

    const placeArc3D = (
      ids: string[],
      radius: number,
      startDeg: number,
      endDeg: number,
      ySpread = 1.6
    ) => {
      if (!ids.length) return;
      ids.forEach((id, idx) => {
        const ratio = ids.length === 1 ? 0.5 : idx / (ids.length - 1);
        const angle = (startDeg + ratio * (endDeg - startDeg)) * (Math.PI / 180);
        const y = ids.length === 1 ? 0.5 : Math.sin(ratio * Math.PI * 2) * ySpread;
        pos.set(id, new THREE.Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle)));
      });
    };

    const placeRing3D = (ids: string[], radius: number, yAmp: number, offsetDeg = -90) => {
      ids.forEach((id, idx) => {
        const angle = ((offsetDeg + (360 * idx) / ids.length) * Math.PI) / 180;
        const y = Math.sin(angle * 2 + idx * 0.7) * yAmp;
        pos.set(id, new THREE.Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle)));
      });
    };

    if (viewMode === "blast" && selectedId && nodeById.has(selectedId)) {
      pos.set(selectedId, new THREE.Vector3(0, 0, 0));

      const callersArr = nodes.filter((n) => directCallers.has(n.id)).map((n) => n.id);
      const calleesArr = nodes.filter((n) => directCallees.has(n.id)).map((n) => n.id);
      const transArr = nodes.filter((n) => transitiveAffected.has(n.id)).map((n) => n.id);
      const ctxArr = nodes.filter((n) => visibleGraph.contextNodes.has(n.id)).map((n) => n.id);
      const extraArr = nodes
        .filter(
          (n) =>
            n.id !== selectedId &&
            !directCallers.has(n.id) &&
            !directCallees.has(n.id) &&
            !transitiveAffected.has(n.id) &&
            !visibleGraph.contextNodes.has(n.id)
        )
        .map((n) => n.id);

      placeArc3D(callersArr, 7.6, 125, 235, 1.8);
      placeArc3D(calleesArr, 7.6, -55, 55, 1.8);
      ctxArr.forEach((id, idx) => {
        const angle = ((-90 + (idx - (ctxArr.length - 1) / 2) * 32) * Math.PI) / 180;
        pos.set(id, new THREE.Vector3(5.6 * Math.cos(angle), 4.2, 5.6 * Math.sin(angle)));
      });

      if (transArr.length <= 6) {
        placeArc3D(transArr, 13.2, 115, 245, 2.5);
      } else {
        placeRing3D(transArr, 13.2, 2.4, 180);
      }
      if (extraArr.length > 0) {
        placeArc3D(extraArr, 13.2, -60, 60, 2.2);
      }
      return pos;
    }

    const inner = nodes.slice(0, Math.min(6, nodes.length)).map((n) => n.id);
    const middle = nodes.slice(6, Math.min(18, nodes.length)).map((n) => n.id);
    const outer = nodes.slice(18).map((n) => n.id);

    if (inner.length === 1) {
      pos.set(inner[0], new THREE.Vector3(0, 0, 0));
    } else {
      placeRing3D(inner, 4.8, 1.1, -90);
    }
    placeRing3D(middle, 9.6, 2.1, -60);
    placeRing3D(outer, 14.4, 2.9, -75);

    return pos;
  }, [
    directCallees,
    directCallers,
    nodeById,
    selectedId,
    transitiveAffected,
    viewMode,
    visibleGraph.contextNodes,
    visibleGraph.nodes,
  ]);

  // Initialize Three.js WebGL scene, OrbitControls, and resize lifecycle once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);
    scene.fog = new THREE.FogExp2(0xf8fafc, 0.008);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 200);
    camera.position.set(0, 12.5, 23.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.95;
    controls.panSpeed = 0.8;
    controls.minDistance = 6;
    controls.maxDistance = 48;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.target.set(0, 0, 0);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 1.15));
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
    keyLight.position.set(14, 22, 18);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x0284c7, 0.45, 48);
    rimLight.position.set(-14, 8, -12);
    scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xd97706, 0.45, 42);
    warmLight.position.set(0, 6, 0);
    scene.add(warmLight);

    // Subtle background reference points
    const starGeo = new THREE.BufferGeometry();
    const starCount = 160;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 70;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.11, transparent: true, opacity: 0.45 });
    scene.add(new THREE.Points(starGeo, starMat));

    // Dynamic graph container group
    const graphGroup = new THREE.Group();
    scene.add(graphGroup);

    // Store references for animation loop & raycasting
    const interactiveMeshes: THREE.Mesh[] = [];
    const flowParticles: Array<{
      mesh: THREE.Mesh;
      curve: THREE.QuadraticBezierCurve3;
      speed: number;
      offset: number;
    }> = [];
    let targetHaloMesh: THREE.Mesh | null = null;
    const disposables: Array<{ dispose: () => void }> = [];

    (container as any).__threeState = {
      scene,
      camera,
      controls,
      graphGroup,
      interactiveMeshes,
      flowParticles,
      disposables,
      setTargetHalo: (mesh: THREE.Mesh | null) => {
        targetHaloMesh = mesh;
      },
    };

    cameraControlsRef.current = {
      camera,
      controls,
      zoomBy: (factor: number) => {
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        const nextLen = THREE.MathUtils.clamp(dir.length() * factor, controls.minDistance, controls.maxDistance);
        dir.setLength(nextLen);
        camera.position.copy(controls.target).add(dir);
        controls.update();
      },
      resetView: () => {
        controls.target.set(0, 0, 0);
        camera.position.set(0, 12.5, 23.5);
        controls.update();
      },
      fitView: () => {
        controls.target.set(0, 0, 0);
        camera.position.set(0, 14, 26);
        controls.update();
      },
    };

    // Raycaster for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let hoveredMesh: THREE.Mesh | null = null;

    const getHitMesh = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      return hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = getHitMesh(e.clientX, e.clientY);
      if (hoveredMesh && hoveredMesh !== hit) {
        hoveredMesh.parent?.scale.set(1, 1, 1);
      }
      hoveredMesh = hit;
      if (hit) {
        renderer.domElement.style.cursor = "pointer";
        hit.parent?.scale.set(1.12, 1.12, 1.12);
        const nodeData = hit.userData.node as FunctionNode | undefined;
        if (nodeData && hit.parent) {
          const worldPos = new THREE.Vector3();
          hit.parent.getWorldPosition(worldPos);
          worldPos.project(camera);
          const rect = renderer.domElement.getBoundingClientRect();
          const sx = ((worldPos.x + 1) / 2) * rect.width;
          const sy = ((-worldPos.y + 1) / 2) * rect.height;
          setHoveredInfo({ node: nodeData, x: sx, y: sy });
        }
      } else {
        renderer.domElement.style.cursor = "grab";
        setHoveredInfo(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      if (!hoveredMesh) {
        renderer.domElement.style.cursor = "grabbing";
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      renderer.domElement.style.cursor = hoveredMesh ? "pointer" : "grab";
      if (moved < 5) {
        const hit = getHitMesh(e.clientX, e.clientY);
        const nodeId = hit?.userData.nodeId as string | undefined;
        if (nodeId) {
          onSelectRef.current(nodeId);
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      controls.autoRotate = autoOrbitRef.current;
      controls.autoRotateSpeed = 0.7;
      controls.update();

      if (targetHaloMesh) {
        const mat = targetHaloMesh.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.38 + Math.sin(elapsed * 2.6) * 0.25;
      }

      for (const item of flowParticles) {
        const t = (elapsed * item.speed + item.offset) % 1;
        item.mesh.position.copy(item.curve.getPoint(t));
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      controls.dispose();
      for (const d of disposables) d.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      cameraControlsRef.current = null;
    };
  }, []);

  // Rebuild 3D graph meshes, hexagonal rings, and curves when graph/selection/spotlight changes
  useEffect(() => {
    const container = containerRef.current;
    const state = container ? ((container as any).__threeState as any) : null;
    if (!state) return;

    const { graphGroup, interactiveMeshes, flowParticles, disposables, setTargetHalo } = state;

    // Clear previous 3D objects & dispose resources
    while (graphGroup.children.length > 0) {
      graphGroup.remove(graphGroup.children[0]);
    }
    interactiveMeshes.length = 0;
    flowParticles.length = 0;
    setTargetHalo(null);
    while (disposables.length > 0) {
      disposables.pop().dispose();
    }

    if (!visibleGraph.nodes.length) return;

    // 1. Add 3D Hexagonal & Circular Orbital Guide Rings in XZ plane
    const addHexOrbit = (radius: number, color: number, opacity: number, y = -0.35) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        pts.push(new THREE.Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle)));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      disposables.push(geo, mat);
      graphGroup.add(new THREE.LineLoop(geo, mat));
    };

    if (viewMode === "blast" && selectedId) {
      addHexOrbit(3.2, 0xd97706, 0.3);
      addHexOrbit(7.8, 0x0284c7, 0.24);
      addHexOrbit(13.5, 0xe11d48, 0.18);
    } else {
      addHexOrbit(5.0, 0x0284c7, 0.22);
      addHexOrbit(9.8, 0x64748b, 0.18);
      addHexOrbit(14.6, 0x059669, 0.16);
    }

    const queryLower = spotlight.trim().toLowerCase();

    // 2. Create 3D Hexagonal Prism Nodes + Sprite Labels
    const sharedParticleGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const sharedArrowGeo = new THREE.ConeGeometry(0.15, 0.46, 6);
    disposables.push(sharedParticleGeo, sharedArrowGeo);

    for (const node of visibleGraph.nodes) {
      const pos = positions3D.get(node.id);
      if (!pos) continue;

      const isSelected = node.id === selectedId;
      const isCaller = directCallers.has(node.id);
      const isCallee = directCallees.has(node.id);
      const isTransitive = transitiveAffected.has(node.id);
      const contextRole = visibleGraph.contextNodes.get(node.id);
      const isAffected = affectedIds.has(node.id);
      const isDimmed =
        viewMode === "blast" &&
        selectedId !== null &&
        !isSelected &&
        !isAffected &&
        !isCaller &&
        !isCallee &&
        !contextRole;
      const matchesSpotlight = queryLower
        ? node.name.toLowerCase().includes(queryLower) || node.file.toLowerCase().includes(queryLower)
        : true;
      const dimmed = isDimmed || !matchesSpotlight;

      const meta = getNodeKindMeta(node);
      let borderHex = "#64748B";
      let roleLabel: string | null = null;

      if (isSelected) {
        borderHex = "#D97706";
        roleLabel = "TARGET";
      } else if (isCaller) {
        borderHex = "#0284C7";
        roleLabel = "CALLER";
      } else if (isCallee) {
        borderHex = "#059669";
        roleLabel = "CALLEE";
      } else if (isTransitive) {
        borderHex = "#E11D48";
        roleLabel = "AFFECTED";
      } else if (contextRole) {
        borderHex = meta.accentColor;
        roleLabel = contextRole;
      } else {
        borderHex = meta.accentColor;
      }

      const nodeGroup = new THREE.Group();
      nodeGroup.position.copy(pos);

      const radius = isSelected ? 1.18 : 0.92;
      const prismGeo = new THREE.CylinderGeometry(radius, radius, isSelected ? 0.42 : 0.3, 6);
      const colorVal = new THREE.Color(borderHex);
      const prismMat = new THREE.MeshStandardMaterial({
        color: isSelected ? 0xfef3c7 : 0xffffff,
        emissive: colorVal,
        emissiveIntensity: isSelected ? 0.12 : dimmed ? 0.02 : 0.06,
        roughness: 0.45,
        metalness: 0.15,
        transparent: dimmed,
        opacity: dimmed ? 0.4 : 1,
      });
      const prismMesh = new THREE.Mesh(prismGeo, prismMat);
      prismMesh.userData = { nodeId: node.id, node };
      nodeGroup.add(prismMesh);
      interactiveMeshes.push(prismMesh);

      const edgesGeo = new THREE.EdgesGeometry(prismGeo);
      const edgesMat = new THREE.LineBasicMaterial({
        color: colorVal,
        transparent: true,
        opacity: dimmed ? 0.28 : isSelected ? 1 : 0.85,
      });
      nodeGroup.add(new THREE.LineSegments(edgesGeo, edgesMat));
      disposables.push(prismGeo, prismMat, edgesGeo, edgesMat);

      if (isSelected) {
        const haloGeo = new THREE.RingGeometry(1.42, 1.56, 6);
        haloGeo.rotateX(-Math.PI / 2);
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xd97706,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55,
        });
        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        nodeGroup.add(haloMesh);
        setTargetHalo(haloMesh);
        disposables.push(haloGeo, haloMat);
      }

      // Billboarded crisp text card sprite
      const texture = createNodeLabelTexture(node, meta, borderHex, roleLabel, dimmed);
      const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(0, isSelected ? 1.55 : 1.32, 0);
      sprite.scale.set(isSelected ? 4.4 : 3.7, isSelected ? 1.52 : 1.28, 1);
      nodeGroup.add(sprite);
      disposables.push(texture, spriteMat);

      graphGroup.add(nodeGroup);
    }

    // 3. Create 3D Curved Connectors + Arrowheads + Animated Flow Particles
    visibleGraph.links.forEach((link, idx) => {
      const p1 = positions3D.get(link.from);
      const p2 = positions3D.get(link.to);
      if (!p1 || !p2) return;

      const isDirectCall = link.from === selectedId || link.to === selectedId;
      const isAffectedLink = affectedIds.has(link.from) && affectedIds.has(link.to);
      const isDimmed =
        viewMode === "blast" &&
        selectedId !== null &&
        !isDirectCall &&
        !affectedIds.has(link.from) &&
        !affectedIds.has(link.to);

      let edgeColor = 0x94a3b8;
      let edgeOpacity = 0.72;
      let hasStream = false;

      if (link.to === selectedId && isDirectCall) {
        edgeColor = 0xd97706;
        edgeOpacity = 0.95;
        hasStream = true;
      } else if (link.from === selectedId) {
        edgeColor = 0x059669;
        edgeOpacity = 0.88;
        hasStream = true;
      } else if (isAffectedLink) {
        edgeColor = 0x0284c7;
        edgeOpacity = 0.9;
        hasStream = true;
      } else if (transitiveAffected.has(link.from) || transitiveAffected.has(link.to)) {
        edgeColor = 0xe11d48;
        edgeOpacity = 0.85;
        hasStream = true;
      } else if (isDimmed) {
        edgeColor = 0xcbd5e1;
        edgeOpacity = 0.28;
      }

      const dir = new THREE.Vector3().subVectors(p2, p1);
      const dist = dir.length();
      if (dist < 0.2) return;
      const dirNorm = dir.clone().normalize();
      const start = p1.clone().addScaledVector(dirNorm, 1.05);
      const end = p2.clone().addScaledVector(dirNorm, -1.05);

      const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      mid.y += Math.min(2.6, dist * 0.16);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const curvePts = curve.getPoints(28);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const lineMat = new THREE.LineBasicMaterial({
        color: edgeColor,
        transparent: true,
        opacity: edgeOpacity,
      });
      graphGroup.add(new THREE.Line(lineGeo, lineMat));
      disposables.push(lineGeo, lineMat);

      // Directional 3D arrowhead cone near target
      const arrowMat = new THREE.MeshBasicMaterial({
        color: edgeColor,
        transparent: true,
        opacity: edgeOpacity,
      });
      const arrow = new THREE.Mesh(sharedArrowGeo, arrowMat);
      const arrowPos = curve.getPoint(0.88);
      const tangent = curve.getTangent(0.88).normalize();
      arrow.position.copy(arrowPos);
      arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      graphGroup.add(arrow);
      disposables.push(arrowMat);

      if (hasStream) {
        const particleMat = new THREE.MeshBasicMaterial({ color: edgeColor });
        const particle = new THREE.Mesh(sharedParticleGeo, particleMat);
        graphGroup.add(particle);
        disposables.push(particleMat);
        flowParticles.push({
          mesh: particle,
          curve,
          speed: 0.36 + (idx % 3) * 0.06,
          offset: (idx * 0.27) % 1,
        });
      }
    });
  }, [
    affectedIds,
    directCallees,
    directCallers,
    positions3D,
    selectedId,
    spotlight,
    transitiveAffected,
    viewMode,
    visibleGraph,
  ]);

  return (
    <>
      <div className="graph-toolbar">
        <div>
          <h2>
            {viewMode === "blast" && selectedNodeName
              ? `Blast radius: ${selectedNodeName}`
              : "3D Hexagonal Dependency Constellation"}
          </h2>
        </div>
        <div className="graph-toolbar-actions">
          <div className="graph-spotlight-wrap" title="Highlight nodes matching name or file">
            <Search size={12} />
            <input
              value={spotlight}
              onChange={(e) => setSpotlight(e.target.value)}
              placeholder="Highlight nodes…"
              aria-label="Highlight nodes"
            />
            {spotlight && (
              <button
                onClick={() => setSpotlight("")}
                style={{ border: 0, background: "transparent", color: "inherit", cursor: "pointer", padding: 0 }}
                title="Clear filter"
              >
                <X size={11} />
              </button>
            )}
          </div>

          <div className="view-toggle">
            <button
              className={viewMode === "blast" ? "active" : ""}
              onClick={() => onToggleViewMode("blast")}
            >
              <CircleDot size={13} /> blast radius
            </button>
            <button
              className={viewMode === "full" ? "active" : ""}
              onClick={() => onToggleViewMode("full")}
            >
              <Network size={13} /> full graph
            </button>
          </div>

          <div className="graph-controls-group">
            <button
              className="graph-control-btn"
              title="Toggle automatic 3D orbit"
              onClick={() => setAutoOrbit((v) => !v)}
              aria-label="Toggle auto orbit"
              style={autoOrbit ? { color: "var(--amber)", background: "rgba(217, 119, 6, 0.12)" } : undefined}
            >
              <Orbit size={13} /> Orbit
            </button>
            <div className="graph-control-sep" />
            <button
              className="graph-control-btn"
              title="Zoom out"
              onClick={() => cameraControlsRef.current?.zoomBy(1.2)}
              aria-label="Zoom out"
            >
              <Minus size={13} />
            </button>
            <button
              className="graph-control-btn"
              title="Zoom in"
              onClick={() => cameraControlsRef.current?.zoomBy(0.82)}
              aria-label="Zoom in"
            >
              <Plus size={13} />
            </button>
            <div className="graph-control-sep" />
            <button
              className="graph-control-btn"
              title="Fit to view"
              onClick={() => cameraControlsRef.current?.fitView()}
              aria-label="Fit to viewport"
            >
              Fit
            </button>
            <button
              className="graph-control-btn"
              title="Reset camera & filter"
              onClick={() => {
                setSpotlight("");
                cameraControlsRef.current?.resetView();
              }}
              aria-label="Reset camera"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="graph-canvas" ref={containerRef} aria-label="Interactive 3D function call graph">
        {viewMode === "blast" && selectedId && visibleGraph.nodes.length === 1 && (
          <div
            style={{
              position: "absolute",
              left: "50%",
              bottom: "52px",
              transform: "translateX(-50%)",
              padding: "6px 12px",
              borderRadius: "999px",
              border: "1px solid var(--line)",
              background: "rgba(255, 255, 255, 0.92)",
              color: "#475569",
              fontSize: "10.5px",
              pointerEvents: "none",
              whiteSpace: "nowrap",
              zIndex: 5,
            }}
          >
            No direct call edges detected for this symbol — select a connected function in the index to trace call paths.
          </div>
        )}

        {hoveredInfo && (
          <div
            className="graph-hover-hud"
            style={{
              left: Math.max(16, hoveredInfo.x - 105),
              top: Math.max(16, hoveredInfo.y - 135),
            }}
          >
            <div className="hud-header">
              <span className="hud-tag" style={{ color: getNodeKindMeta(hoveredInfo.node).accentColor }}>
                {getNodeKindMeta(hoveredInfo.node).category}
              </span>
              <span className="hud-status">
                {hoveredInfo.node.id === selectedId
                  ? "Target Origin"
                  : directCallers.has(hoveredInfo.node.id)
                  ? "Direct Caller"
                  : directCallees.has(hoveredInfo.node.id)
                  ? "Direct Callee"
                  : affectedIds.has(hoveredInfo.node.id)
                  ? "In Blast Radius"
                  : "Connected"}
              </span>
            </div>
            <div className="hud-title">{hoveredInfo.node.name}()</div>
            <div className="hud-file">
              {hoveredInfo.node.file}:{hoveredInfo.node.line}
            </div>
            <div className="hud-stats">
              <span>
                <strong>{callLinks.filter((l) => l.to === hoveredInfo.node.id).length}</strong> callers
              </span>
              <span>/</span>
              <span>
                <strong>{callLinks.filter((l) => l.from === hoveredInfo.node.id).length}</strong> callees
              </span>
              {affectedIds.has(hoveredInfo.node.id) && (
                <span className="hud-danger-badge">Impacted</span>
              )}
            </div>
          </div>
        )}

        {graph.nodes.length === 0 && (
          <div className="graph-empty">
            <PlugConnectedIcon size={30} />
            <strong>No graph nodes found</strong>
            <span>Analyze a repository or upload a folder to populate the 3D graph.</span>
          </div>
        )}

        <div className="graph-legend">
          <span><i className="legend-dot selected-dot" /> Target</span>
          <span><i className="legend-dot affected-dot" /> Caller</span>
          <span><i className="legend-dot callee-dot" /> Callee</span>
          <span><i className="legend-dot idle-dot" /> Connected</span>
          <span style={{ opacity: 0.75, marginLeft: "4px" }}>Drag to revolve, scroll to zoom</span>
        </div>

        <div className="graph-hud">
          <span>
            <CircleDot size={13} /> {visibleGraph.nodes.length} of {graph.stats.functions} functions
          </span>
          <span>
            <PlugConnectedIcon size={13} /> {visibleGraph.links.length} links
          </span>
        </div>
      </div>
    </>
  );
}

