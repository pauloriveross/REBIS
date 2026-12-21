import {
  AmbientLight,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function disposeModel(model) {
  const textures = new Set();
  const materials = new Set();
  model.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    materials.add(object.material);
    if (object.material.map) textures.add(object.material.map);
  });
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
}

export async function mountMedallion(canvas, surface, signal) {
  signal.throwIfAborted();
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) throw new Error('WebGL 2 no está disponible.');

  const response = await fetch('/art/medallon-rebis-web.glb', { signal });
  if (!response.ok) throw new Error('No se pudo cargar el modelo del medallón.');

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.parseAsync(await response.arrayBuffer(), '');
  let renderer;
  try {
    signal.throwIfAborted();
    renderer = new WebGLRenderer({ canvas, context, alpha: true });
  } catch (error) {
    disposeModel(model);
    throw error;
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(33, 1, 0.1, 12);
  camera.position.z = 3.55;
  const light = new DirectionalLight(0xffffff, 1.45);
  light.position.set(-2, 3, 4);
  scene.add(model, new AmbientLight(0xffffff, 1.25), light);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const draw = () => renderer.render(scene, camera);
  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
    draw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let frame;
  function spin(event) {
    if (event.target !== surface || event.propertyName !== 'translate') return;
    const movement = surface
      .getAnimations()
      .find((animation) => animation.transitionProperty === 'translate');
    if (!movement) return;
    const { duration } = movement.effect.getTiming();

    function renderTurn() {
      const fraction = Math.min(1, Math.max(0, (movement.currentTime ?? duration) / duration));
      const progress = MathUtils.smoothstep(fraction, 0, 1);
      model.rotation.y = (progress - 1) * 2 * Math.PI;
      draw();
      if (fraction < 1 && movement.playState !== 'idle') frame = requestAnimationFrame(renderTurn);
    }

    cancelAnimationFrame(frame);
    renderTurn();
  }

  surface.addEventListener('transitionstart', spin);
  return () => {
    surface.removeEventListener('transitionstart', spin);
    cancelAnimationFrame(frame);
    observer.disconnect();
    disposeModel(model);
    renderer.dispose();
  };
}
