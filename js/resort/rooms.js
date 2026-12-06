import * as T from '../../assets/vendor/three.module.min.js';

export function createRoomBuilders(materials) {
  const unitBox = new T.BoxGeometry(1, 1, 1);
  const contactPlane = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  const rounded = new T.BoxGeometry(1, 1, 1, 6, 6, 6);
  const position = rounded.attributes.position;
  const normal = rounded.attributes.normal;
  const corner = new T.Vector3();
  const direction = new T.Vector3();
  const vertex = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    corner.copy(vertex).clampScalar(-.383, .383);
    direction.copy(vertex).sub(corner).normalize();
    vertex.copy(corner).addScaledVector(direction, .117);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
    normal.setXYZ(i, direction.x, direction.y, direction.z);
  }
  const cylinders = new Map();

  function begin() {
    const group = new T.Group();
    const custom = new Set();
    const draws = new Map();
    const lights = [];
    const transform = new T.Object3D();
    const matrix = new T.Matrix4();

    function surface(material) {
      return typeof material === 'string' ? materials[material] : material;
    }

    function setup(mesh, material, solid = true) {
      mesh.castShadow = solid && !material.transparent && material !== materials.lamp &&
        material !== materials.water && material !== materials.sky;
      mesh.receiveShadow = !material.transparent && material !== materials.lamp &&
        material !== materials.sky;
      group.add(mesh);
      return mesh;
    }

    function add(geometry, name, x, y, z, sx, sy, sz, yaw = 0, pitch = 0) {
      const material = surface(name);
      const solid = y > .16 || sy > .08;
      const key = geometry.id + '|' + material.id + '|' + solid;
      if (!draws.has(key)) draws.set(key, { geometry, material, solid, placements: [] });
      transform.position.set(x, y, z);
      transform.scale.set(sx, sy, sz);
      transform.rotation.set(pitch, yaw, 0);
      transform.updateMatrix();
      draws.get(key).placements.push(transform.matrix.clone());
    }

    return {
      group,
      materials,
      lights,
      box(material, x, y, z, w, h, d, yaw = 0, radius = 0) {
        add(radius > 0 ? rounded : unitBox, material, x, y, z, w, h, d, yaw);
      },
      cylinder(material, x, y, z, top, bottom, height, yaw = 0, pitch = 0) {
        const largest = Math.max(top, bottom);
        const ratioTop = Math.round(top / largest * 24) / 24;
        const ratioBottom = Math.round(bottom / largest * 24) / 24;
        const key = ratioTop + '|' + ratioBottom;
        if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(ratioTop, ratioBottom, 1, 18));
        add(cylinders.get(key), material, x, y, z, largest, height, largest, yaw, pitch);
      },
      contact(x, z, width, depth, height = .014) {
        add(contactPlane, 'contact', x, height, z, width, 1, depth);
      },
      mesh(geometry, name, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0) {
        const material = surface(name);
        const mesh = new T.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.rotation.set(pitch, yaw, roll);
        custom.add(geometry);
        return setup(mesh, material);
      },
      point(color, intensity, distance, x, y, z) {
        const light = new T.PointLight(color, intensity, distance, 2);
        light.position.set(x, y, z);
        lights.push(light);
        return light;
      },
      finalize() {
        for (const { geometry, material, solid, placements } of draws.values()) {
          const mesh = new T.InstancedMesh(geometry, material, placements.length);
          placements.forEach((placement, index) => mesh.setMatrixAt(index, matrix.copy(placement)));
          mesh.computeBoundingSphere();
          setup(mesh, material, solid);
        }
        draws.clear();
      },
      dispose() {
        group.traverse(object => {
          if (object.isInstancedMesh) object.dispose();
        });
        for (const geometry of custom) geometry.dispose();
        group.clear();
      }
    };
  }

  return {
    begin,
    dispose() {
      unitBox.dispose();
      contactPlane.dispose();
      rounded.dispose();
      for (const cylinder of cylinders.values()) cylinder.dispose();
    }
  };
}
