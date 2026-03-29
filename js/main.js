'use strict';

const BLOCK_SIZE = 100;
const GAP = 10;
const CELL = BLOCK_SIZE + GAP;

const sourceZone = document.querySelector('[data-zone=\"source\"]');
const gridArea = document.getElementById('grid-drop');
const freeArea = document.getElementById('free-drop');

const state = {
  dragging: false,
  block: null,
  pointerId: null,
  offsetX: 0,
  offsetY: 0,
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const randomColor = () => {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue} 80% 60%)`;
};

const pointInside = (element, x, y) => {
  const rect = element.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
};

const getDropZone = (x, y) => {
  if (pointInside(gridArea, x, y)) return gridArea;
  if (pointInside(freeArea, x, y)) return freeArea;
  return null;
};

const clearHighlights = () => {
  document.querySelectorAll('.drop-target').forEach((node) => {
    node.classList.remove('drop-target');
  });
};

const createBlock = () => {
  const block = document.createElement('div');
  block.className = 'block';
  block.style.background = randomColor();
  return block;
};

const startDrag = (block, event) => {
  state.dragging = true;
  state.block = block;
  state.pointerId = event.pointerId;

  // ensure element is in DOM before measuring (important for freshly created blocks)
  if (!block.isConnected) {
    document.body.append(block);
  }

  const { left, top } = block.getBoundingClientRect();
  state.offsetX = event.clientX - left;
  state.offsetY = event.clientY - top;

  block.classList.add('dragging');
  block.style.position = 'fixed';
  block.style.left = `${left}px`;
  block.style.top = `${top}px`;
  block.style.pointerEvents = 'none';
  document.body.append(block);

  block.setPointerCapture?.(event.pointerId);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('pointercancel', handlePointerUp);

  handlePointerMove(event);
};

const placeInGrid = (block, event) => {
  const rect = gridArea.getBoundingClientRect();
  const relX = event.clientX - rect.left - BLOCK_SIZE / 2;
  const relY = event.clientY - rect.top - BLOCK_SIZE / 2;

  const maxCol = Math.max(0, Math.floor((rect.width - BLOCK_SIZE) / CELL));
  const maxRow = Math.max(0, Math.floor((rect.height - BLOCK_SIZE) / CELL));

  const col = clamp(Math.round(relX / CELL), 0, maxCol);
  const row = clamp(Math.round(relY / CELL), 0, maxRow);

  const x = col * CELL;
  const y = row * CELL;

  block.style.position = 'absolute';
  block.style.left = `${x}px`;
  block.style.top = `${y}px`;
  block.style.pointerEvents = 'auto';
  block.classList.remove('dragging');
  gridArea.append(block);
};

const placeInFree = (block, event) => {
  const rect = freeArea.getBoundingClientRect();
  const x = clamp(event.clientX - rect.left - state.offsetX, 0, rect.width - BLOCK_SIZE);
  const y = clamp(event.clientY - rect.top - state.offsetY, 0, rect.height - BLOCK_SIZE);

  block.style.position = 'absolute';
  block.style.left = `${x}px`;
  block.style.top = `${y}px`;
  block.style.pointerEvents = 'auto';
  block.classList.remove('dragging');
  freeArea.append(block);
};

const stopDrag = () => {
  clearHighlights();
  state.dragging = false;
  state.pointerId = null;
  state.offsetX = 0;
  state.offsetY = 0;
  state.block = null;
  window.removeEventListener('pointermove', handlePointerMove);
  window.removeEventListener('pointerup', handlePointerUp);
  window.removeEventListener('pointercancel', handlePointerUp);
};

const handlePointerMove = (event) => {
  if (!state.dragging || event.pointerId !== state.pointerId) return;
  const { block } = state;
  const x = event.clientX - state.offsetX;
  const y = event.clientY - state.offsetY;
  block.style.left = `${x}px`;
  block.style.top = `${y}px`;

  clearHighlights();
  const zone = getDropZone(event.clientX, event.clientY);
  if (zone) {
    zone.classList.add('drop-target');
    zone.closest('.zone')?.classList.add('drop-target');
  }
};

const handlePointerUp = (event) => {
  if (!state.dragging || event.pointerId !== state.pointerId) return;
  const { block } = state;
  const zone = getDropZone(event.clientX, event.clientY);

  if (!zone) {
    block.remove();
    stopDrag();
    return;
  }

  if (zone === gridArea) {
    placeInGrid(block, event);
  } else {
    placeInFree(block, event);
  }

  stopDrag();
};

const handleSourcePointerDown = (event) => {
  event.preventDefault();
  const block = createBlock();

  // центрируем новый блок под курсором/пальцем
  block.style.left = `${event.clientX - BLOCK_SIZE / 2}px`;
  block.style.top = `${event.clientY - BLOCK_SIZE / 2}px`;
  block.style.position = 'fixed';

  startDrag(block, event);
};

const handleBlockPointerDown = (event) => {
  const block = event.target.closest('.block');
  if (!block) return;
  event.preventDefault();
  startDrag(block, event);
};

const init = () => {
  sourceZone.addEventListener('pointerdown', handleSourcePointerDown);
  document.addEventListener('pointerdown', handleBlockPointerDown);
};

document.addEventListener('DOMContentLoaded', init);
