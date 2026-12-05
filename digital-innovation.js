const board = document.querySelector('.innovation-board');
const boardImage = board.querySelector('img');
const boardPlane = board.querySelector('.innovation-board-plane');
const boardTiles = new Map();
const boardSelect = document.querySelector('#innovation-board-choice');
let boardZoom = 1;
let boardX = 0;
let boardY = 0;

function drawBoard() {
  const aspect = Number(boardSelect.value) === 1 ? 21662 / 21310 : 12441 / 10551;
  board.style.setProperty('--board-aspect', aspect);
  const rect = board.getBoundingClientRect();
  const width = Math.min(rect.width, rect.height * aspect);
  const height = width / aspect;
  const limitX = Math.max(0, (width * boardZoom - rect.width) / 2);
  const limitY = Math.max(0, (height * boardZoom - rect.height) / 2);
  boardX = Math.max(-limitX, Math.min(limitX, boardX));
  boardY = Math.max(-limitY, Math.min(limitY, boardY));
  boardPlane.style.width = width + 'px';
  boardPlane.style.height = height + 'px';
  boardPlane.style.transform = `translate(-50%, -50%) translate(${boardX}px,${boardY}px) scale(${boardZoom})`;
  if (boardZoom > 1 && width > 0) {
    loadVisibleTiles(rect, width * boardZoom, height * boardZoom);
  }
}

function loadVisibleTiles(rect, width, height) {
  const left = (rect.width - width) / 2 + boardX;
  const top = (rect.height - height) / 2 + boardY;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const key = `${row}-${col}`;
      const x = left + col * width / 4;
      const y = top + row * height / 4;
      if (boardTiles.has(key) || x >= rect.width || x + width / 4 <= 0 || y >= rect.height || y + height / 4 <= 0) continue;
      const tile = new Image();
      tile.alt = '';
      tile.className = 'board-tile';
      tile.style.left = `${col * 25}%`;
      tile.style.top = `${row * 25}%`;
      tile.src = `assets/digital-innovation/board-${boardSelect.value}-${key}.webp`;
      boardTiles.set(key, tile);
      tile.decode().then(() => {
        if (boardTiles.get(key) === tile) boardPlane.append(tile);
      }).catch(() => {
        if (boardTiles.get(key) === tile) boardTiles.delete(key);
      });
    }
  }
}

const boardStatus = document.querySelector('#innovation-board-status');

function setBoardZoom(zoom, anchorX = 0, anchorY = 0) {
  const nextZoom = Math.min(13, Math.max(1, zoom));
  const ratio = nextZoom / boardZoom;
  boardX = anchorX + (boardX - anchorX) * ratio;
  boardY = anchorY + (boardY - anchorY) * ratio;
  boardZoom = nextZoom;
  board.toggleAttribute('data-zoomed', boardZoom > 1);
  const status = `${Math.round(boardZoom * 100)}% of overview`;
  if (boardStatus.textContent !== status) boardStatus.textContent = status;
  drawBoard();
}

function boardAction(action) {
  const zoom = { reset: 1, in: boardZoom * 1.5, out: boardZoom / 1.5 };
  setBoardZoom(zoom[action]);
}

function zoomAtPointer(zoom, event) {
  const rect = board.getBoundingClientRect();
  const x = Number.isFinite(event.clientX) ? event.clientX - rect.left - rect.width / 2 : 0;
  const y = Number.isFinite(event.clientY) ? event.clientY - rect.top - rect.height / 2 : 0;
  setBoardZoom(zoom, x, y);
}

// Chromium reports trackpad pinches as Ctrl+wheel. Safari also exposes gesture events.
let gestureScale = null;
board.addEventListener('wheel', event => {
  if (!event.cancelable) return;
  if (!event.ctrlKey && boardZoom <= 1) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? board.clientHeight : 1;
  if (event.ctrlKey) {
    if (gestureScale !== null) return;
    zoomAtPointer(boardZoom * Math.exp(-event.deltaY * unit * .008), event);
  } else {
    boardX -= event.deltaX * unit;
    boardY -= event.deltaY * unit;
    drawBoard();
  }
}, { passive: false });

board.addEventListener('gesturestart', event => {
  event.preventDefault();
  gestureScale = 1;
}, { passive: false });
board.addEventListener('gesturechange', event => {
  if (gestureScale === null || !(event.scale > 0)) return;
  event.preventDefault();
  zoomAtPointer(boardZoom * event.scale / gestureScale, event);
  gestureScale = event.scale;
}, { passive: false });
board.addEventListener('gestureend', () => { gestureScale = null; });

boardSelect.addEventListener('change', () => {
  boardTiles.forEach(tile => tile.remove());
  boardTiles.clear();
  boardImage.src = `assets/digital-innovation/board-${boardSelect.value}-overview.webp`;
  boardImage.alt = `Iteration ${boardSelect.value} FigJam board`;
  boardAction('reset');
});
document.querySelectorAll('[data-board-action]').forEach(button => {
  button.addEventListener('click', () => boardAction(button.dataset.boardAction));
});
new ResizeObserver(drawBoard).observe(board);

function dragSurface(surface, move) {
  let position;
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    position = [event.clientX, event.clientY];
    surface.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointermove', event => {
    if (!position || !event.isPrimary) return;
    move(event.clientX - position[0], event.clientY - position[1]);
    position = [event.clientX, event.clientY];
  });
  surface.addEventListener('lostpointercapture', () => { position = undefined; });
}
dragSurface(board, (dx, dy) => {
  boardX += dx;
  boardY += dy;
  drawBoard();
});
board.addEventListener('keydown', event => {
  const offsets = { ArrowLeft: [50, 0], ArrowRight: [-50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] };
  if (!offsets[event.key]) return;
  event.preventDefault();
  boardX += offsets[event.key][0];
  boardY += offsets[event.key][1];
  drawBoard();
});

const model = document.querySelector('#innovation-model');
const canvas = model.querySelector('canvas');
const modelStatus = model.querySelector('[role="status"]');
let rotateX = .38;
let rotateY = -.55;
let modelZoom = 1;
let drawModel = () => {};

function adjustModel(action) {
  if (action === 'left') rotateY -= .3;
  if (action === 'right') rotateY += .3;
  if (action === 'up') rotateX = Math.max(-1.5, rotateX - .25);
  if (action === 'down') rotateX = Math.min(1.5, rotateX + .25);
  if (action === 'in') modelZoom = Math.min(2.4, modelZoom * 1.2);
  if (action === 'out') modelZoom = Math.max(.5, modelZoom / 1.2);
  if (action === 'reset') [rotateX, rotateY, modelZoom] = [.38, -.55, 1];
  drawModel();
}

async function loadModel() {
  const gl = canvas.getContext('webgl');
  if (!gl) throw new Error('WebGL unavailable');
  const response = await fetch('assets/digital-innovation/computer3d-green-face.glb');
  if (!response.ok) throw new Error('Model request failed');
  const file = await response.arrayBuffer();
  const header = new DataView(file);
  if (header.getUint32(0, true) !== 0x46546c67) throw new Error('Invalid model');
  const jsonLength = header.getUint32(12, true);
  const asset = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, jsonLength)));
  const binOffset = 28 + jsonLength;
  function accessor(index, TypedArray, components) {
    const item = asset.accessors[index];
    const view = asset.bufferViews[item.bufferView];
    return new TypedArray(file, binOffset + (view.byteOffset || 0) + (item.byteOffset || 0), item.count * components);
  }

  const primitives = asset.meshes[0].primitives;
  const positions = primitives.map(part => asset.accessors[part.attributes.POSITION]);
  const min = [0, 1, 2].map(axis => Math.min(...positions.map(item => item.min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...positions.map(item => item.max[axis])));
  const center = min.map((v, axis) => (v + max[axis]) / 2);
  const scale = Math.hypot(...max.map((v, axis) => v - min[axis])) / 2;
  const count = primitives.reduce((total, part) => total + asset.accessors[part.indices].count, 0);
  const vertices = new Float32Array(count * 12);
  let offset = 0;
  for (const part of primitives) {
    const material = asset.materials[part.material];
    const colors = material.pbrMetallicRoughness.baseColorFactor;
    const points = accessor(part.attributes.POSITION, Float32Array, 3);
    const normals = accessor(part.attributes.NORMAL, Float32Array, 3);
    const uv = part.attributes.TEXCOORD_0 === undefined ? undefined : accessor(part.attributes.TEXCOORD_0, Float32Array, 2);
    for (const index of accessor(part.indices, Uint16Array, 1)) {
      for (let axis = 0; axis < 3; axis++) {
        vertices[offset + axis] = (points[index * 3 + axis] - center[axis]) / scale;
        vertices[offset + axis + 3] = normals[index * 3 + axis];
        vertices[offset + axis + 6] = colors[axis];
      }
      vertices[offset + 9] = uv?.[index * 2] ?? 0;
      vertices[offset + 10] = uv?.[index * 2 + 1] ?? 0;
      vertices[offset + 11] = material.emissiveTexture ? 1 : 0;
      offset += 12;
    }
  }
  const textureView = asset.bufferViews[asset.images[0].bufferView];
  const face = await createImageBitmap(new Blob(
    [new Uint8Array(file, binOffset + textureView.byteOffset, textureView.byteLength)],
    { type: asset.images[0].mimeType }
  ));

  const program = gl.createProgram();
  function addShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  addShader(gl.VERTEX_SHADER, `
    attribute vec3 position;
    attribute vec3 normal;
    attribute vec3 baseColor;
    attribute vec2 uv;
    attribute float emissive;
    varying vec3 paint;
    varying vec2 screenUV;
    varying float glow;
    uniform vec2 rotation;
    uniform vec2 scale;
    varying float light;
    vec3 orbit(vec3 v) {
      float x = cos(rotation.x), sx = sin(rotation.x);
      float y = cos(rotation.y), sy = sin(rotation.y);
      v = vec3(y*v.x + sy*v.z, v.y, -sy*v.x + y*v.z);
      return vec3(v.x, x*v.y - sx*v.z, sx*v.y + x*v.z);
    }
    void main() {
      vec3 p = orbit(position);
      vec3 n = orbit(normal);
      paint = baseColor;
      screenUV = uv;
      glow = emissive;
      light = .38 + .62 * max(0., dot(normalize(n), normalize(vec3(-.5,.8,1.))));
      gl_Position = vec4(p.xy * scale, -p.z * .6, 1. - p.z * .18);
    }
  `);
  addShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying float light;
    varying vec3 paint;
    varying vec2 screenUV;
    varying float glow;
    uniform sampler2D faceTexture;
    void main() {
      vec3 lit = pow(paint * light, vec3(1.0 / 2.2));
      vec3 screen = texture2D(faceTexture, screenUV).rgb;
      gl_FragColor = vec4(lit + screen * glow, 1.);
    }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Could not initialise the preview');
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const faceTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, faceTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, face);
  face.close();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (const [name, size, offset] of [['position', 3, 0], ['normal', 3, 12], ['baseColor', 3, 24], ['uv', 2, 36], ['emissive', 1, 44]]) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 48, offset);
  }
  const rotation = gl.getUniformLocation(program, 'rotation');
  const scaling = gl.getUniformLocation(program, 'scale');
  drawModel = () => {
    const dpr = Math.min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * dpr);
    const height = Math.round(canvas.clientHeight * dpr);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(rotation, rotateX, rotateY);
    gl.uniform2f(scaling, .94 * modelZoom * Math.min(1, height / width), .94 * modelZoom * Math.min(1, width / height));
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };
  model.dataset.ready = 'true';
  modelStatus.textContent = '';
  drawModel();
  new ResizeObserver(drawModel).observe(canvas);
}
new IntersectionObserver((entries, observer) => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  observer.disconnect();
  loadModel().catch(() => { modelStatus.textContent = 'The interactive model is unavailable on this device.'; });
}).observe(model);

dragSurface(canvas, (dx, dy) => {
  rotateY += dx * .012;
  rotateX = Math.max(-1.5, Math.min(1.5, rotateX + dy * .012));
  drawModel();
});
let modelGestureScale = null;
canvas.addEventListener('wheel', event => {
  if (!event.cancelable) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
  if (event.ctrlKey) {
    if (modelGestureScale !== null) return;
    modelZoom = Math.max(.5, Math.min(2.4, modelZoom * Math.exp(-event.deltaY * unit * .008)));
  } else {
    rotateY -= event.deltaX * unit * .008;
    rotateX = Math.max(-1.5, Math.min(1.5, rotateX - event.deltaY * unit * .008));
  }
  drawModel();
}, { passive: false });
canvas.addEventListener('gesturestart', event => { event.preventDefault(); modelGestureScale = 1; }, { passive: false });
canvas.addEventListener('gesturechange', event => {
  if (modelGestureScale === null || !(event.scale > 0)) return;
  event.preventDefault();
  modelZoom = Math.max(.5, Math.min(2.4, modelZoom * event.scale / modelGestureScale));
  modelGestureScale = event.scale;
  drawModel();
}, { passive: false });
canvas.addEventListener('gestureend', () => { modelGestureScale = null; });
canvas.addEventListener('keydown', event => {
  const action = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'in', '-': 'out' }[event.key];
  if (!action) return;
  event.preventDefault();
  adjustModel(action);
});
model.querySelectorAll('[data-model-action]').forEach(button => {
  button.addEventListener('click', () => adjustModel(button.dataset.modelAction));
});

const evidenceDialog = document.getElementById('innovation-evidence-dialog');
const evidenceImage = evidenceDialog.querySelector('img');
const evidenceTitle = document.getElementById('innovation-evidence-title');
document.querySelectorAll('[data-innovation-evidence]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    evidenceTitle.textContent = link.dataset.title;
    evidenceImage.alt = link.dataset.title;
    evidenceImage.src = link.href;
    evidenceDialog.showModal();
  });
});

document.querySelectorAll('.innovation-evidence-list').forEach((gallery, index) => {
  const slides = [...gallery.children];
  const count = slides.length;
  if (count < 2) return;

  gallery.classList.add('innovation-carousel');
  gallery.id = `innovation-gallery-${index + 1}`;
  gallery.tabIndex = 0;
  gallery.setAttribute('role', 'region');
  gallery.setAttribute('aria-label', gallery.previousElementSibling.textContent);

  const controls = document.createElement('div');
  controls.className = 'innovation-gallery-controls';
  controls.innerHTML = `
    <button type="button" class="ios-chevron" aria-label="Previous image" aria-controls="${gallery.id}"></button>
    <output aria-live="polite">1 / ${count}</output>
    <button type="button" class="ios-chevron" aria-label="Next image" aria-controls="${gallery.id}"></button>
  `;
  gallery.after(controls);
  const [previous, next] = controls.querySelectorAll('button');
  const status = controls.querySelector('output');

  function slideOffset(index) {
    return slides[index].offsetLeft - slides[0].offsetLeft;
  }

  function currentIndex() {
    const step = slideOffset(1);
    return step ? Math.round(gallery.scrollLeft / step) : 0;
  }

  function updateControls() {
    const current = Math.max(0, Math.min(count - 1, currentIndex()));
    slides.forEach((slide, index) => {
      slide.classList.toggle('is-featured', index === current);
      slide.classList.toggle('is-before', index < current);
      slide.classList.toggle('is-after', index > current);
    });
    const label = `${current + 1} / ${count}`;
    if (status.value !== label) status.value = label;
    previous.setAttribute('aria-disabled', String(current === 0));
    next.setAttribute('aria-disabled', String(current === count - 1));
  }

  function move(direction) {
    const target = Math.max(0, Math.min(count - 1, currentIndex() + direction));
    gallery.scrollTo({ left: slideOffset(target) });
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  gallery.addEventListener('scroll', updateControls, { passive: true });
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  updateControls();
});
