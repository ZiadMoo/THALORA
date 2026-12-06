import * as T from '../../assets/vendor/three.module.min.js';

const planter = new URL('../../assets/resort/models/thalora-planter.glb', import.meta.url);

function unpack(buffer) {
  const header = new DataView(buffer);
  if (buffer.byteLength < 28 || header.getUint32(0, true) !== 0x46546c67 ||
      header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== buffer.byteLength) {
    throw new Error('THALORA planter is not a valid GLB 2 file');
  }
  const jsonLength = header.getUint32(12, true);
  const binHeader = 20 + jsonLength;
  const binaryStart = binHeader + 8;
  if (binaryStart > buffer.byteLength || header.getUint32(16, true) !== 0x4e4f534a ||
      header.getUint32(binHeader + 4, true) !== 0x004e4942 ||
      header.getUint32(binHeader, true) !== buffer.byteLength - binaryStart) {
    throw new Error('THALORA planter has invalid GLB chunks');
  }
  const json = new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength));
  return { model: JSON.parse(json), binaryStart };
}

// This asset uses one glTF mesh, tightly packed float vectors and Uint16
// indices. The caller owns its resources. Clones share them with the source.
export async function loadPlanter() {
  const response = await fetch(planter);
  if (!response.ok) throw new Error('Unable to load the THALORA planter');
  const buffer = await response.arrayBuffer();
  const { model, binaryStart } = unpack(buffer);

  function attribute(index, ArrayType, componentType, width) {
    const accessor = model.accessors[index];
    const view = model.bufferViews[accessor.bufferView];
    const count = accessor.count * width;
    const viewOffset = view.byteOffset ?? 0;
    const accessorOffset = accessor.byteOffset ?? 0;
    const elementSize = ArrayType.BYTES_PER_ELEMENT;
    const offset = binaryStart + viewOffset + accessorOffset;
    if (accessor.componentType !== componentType || accessor.type !== (width === 1 ? 'SCALAR' : 'VEC3') ||
        accessor.sparse || view.buffer !== 0 || view.byteStride || offset % elementSize !== 0 ||
        accessorOffset + count * elementSize > view.byteLength || offset + count * elementSize > buffer.byteLength) {
      throw new Error('THALORA planter has an unsupported access pattern');
    }
    return new T.BufferAttribute(new ArrayType(buffer, offset, count), width);
  }

  const group = new T.Group();
  group.name = 'THALORA fluted marble planter';
  for (const primitive of model.meshes[0].primitives) {
    if (primitive.mode !== 4) throw new Error('THALORA planter has a non-triangle primitive');
    const surface = model.materials[primitive.material];
    const pbr = surface.pbrMetallicRoughness;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', attribute(primitive.attributes.POSITION, Float32Array, 5126, 3));
    geometry.setAttribute('normal', attribute(primitive.attributes.NORMAL, Float32Array, 5126, 3));
    geometry.setIndex(attribute(primitive.indices, Uint16Array, 5123, 1));
    const vertexColors = primitive.attributes.COLOR_0 !== undefined;
    if (vertexColors) geometry.setAttribute('color', attribute(primitive.attributes.COLOR_0, Float32Array, 5126, 3));
    const [r, g, b] = pbr.baseColorFactor;
    const material = new T.MeshStandardMaterial({
      name: surface.name,
      color: new T.Color(r, g, b),
      metalness: pbr.metallicFactor,
      roughness: pbr.roughnessFactor,
      vertexColors,
      side: surface.doubleSided ? T.DoubleSide : T.FrontSide
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
