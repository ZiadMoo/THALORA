import * as T from '../../assets/vendor/three.module.min.js';

function weave() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const paint = canvas.getContext('2d');
  paint.fillStyle = '#d8d2ca';
  paint.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 2) {
    paint.fillStyle = i % 4 ? '#f5f0e7' : '#adaba4';
    paint.fillRect(i, 0, 1, 128);
    paint.globalAlpha = .44;
    paint.fillRect(0, i, 128, 1);
    paint.globalAlpha = 1;
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

function stoneShader(material, scale, tiles = false) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vBuildingPosition;\n' + shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      vec4 surface = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      surface = instanceMatrix * surface;
      #endif
      vBuildingPosition = (modelMatrix * surface).xyz;`
    );
    shader.fragmentShader = 'varying vec3 vBuildingPosition;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec3 axis = abs(normalize(cross(dFdx(vBuildingPosition), dFdy(vBuildingPosition))));
        vec2 coord = axis.y > max(axis.x, axis.z) ? vBuildingPosition.xz :
          axis.x > axis.z ? vBuildingPosition.zy : vBuildingPosition.xy;
        vec3 stone = texture2D(map, coord * ${scale.toFixed(3)}).rgb;
        ${tiles ? `
        vec2 tile = fract(coord / .94);
        vec2 seam = min(tile, 1. - tile);
        float grout = 1. - smoothstep(.001, .005 + length(fwidth(tile)) * .22, min(seam.x, seam.y));
        stone *= 1. - grout * .18;` : ''}
        diffuseColor.rgb *= stone;
      #endif`
    );
  };
  material.customProgramCacheKey = () => 'thalora-surface-' + scale + '-' + tiles;
  return material;
}

export function createPalette(renderer, onReady, lowCost = false) {
  const textures = [];
  const cloth = weave();
  textures.push(cloth);
  let disposed = false;
  const loader = new T.TextureLoader();
  function marbleTexture(name) {
    const texture = loader.load('assets/resort/materials/' + name + '.webp', () => {
      if (!disposed) onReady();
    });
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    textures.push(texture);
    return texture;
  }
  const ivory = marbleTexture('ivory-marble');
  const burgundy = marbleTexture('burgundy-marble');
  const materials = {};
  const standard = (key, color, extra = {}) => {
    materials[key] = new T.MeshStandardMaterial({ color, roughness: .73, ...extra });
    return materials[key];
  };
  stoneShader(standard('marble', '#fff5e5', { map: ivory, roughness: .30, envMapIntensity: 1.07 }), .72);
  stoneShader(standard('floor', '#f4e9da', { map: ivory, roughness: .25, envMapIntensity: 1.24 }), .62, true);
  stoneShader(standard('wine', '#e0b6b4', { map: burgundy, roughness: .35 }), .86);
  stoneShader(standard('limestone', '#e1cab0', { map: ivory, roughness: .83 }), .57);
  standard('plaster', '#eee2d1');
  standard('white', '#f7efdf');
  standard('velvet', '#632633', { map: cloth, roughness: .96, side: T.DoubleSide });
  standard('linen', '#f6ead5', { map: cloth, roughness: .94 });
  standard('linenDark', '#c6ab90', { map: cloth, roughness: .95 });
  standard('carpet', '#d4bea0', { map: cloth, roughness: 1 });
  standard('gold', '#c39752', { metalness: .76, roughness: .31 });
  standard('brass', '#b78c59', { metalness: .68, roughness: .32 });
  standard('wood', '#795744', { roughness: .52 });
  standard('darkWood', '#49342c', { roughness: .48 });
  standard('glass', '#415b64', { metalness: .44, roughness: .19 });
  standard('clearGlass', '#c7e4ea', { metalness: .16, roughness: .13, transparent: true, opacity: .17, depthWrite: false, side: T.DoubleSide });
  standard('black', '#211d20', { roughness: .56 });
  standard('foliage', '#526346', { roughness: .88, side: T.DoubleSide });
  standard('leaf', '#73805a', { roughness: .86, side: T.DoubleSide });
  standard('ceramic', '#dcccaf', { roughness: .48 });
  standard('steel', '#a0a4a1', { metalness: .72, roughness: .33 });
  standard('screen', '#172229', { roughness: .23, metalness: .28 });
  standard('lamp', '#fff0c9', { emissive: '#ffb869', emissiveIntensity: 1.07 });
  standard('sand', '#c6aa86');
  standard('water', '#359491', { roughness: .19, metalness: .18, envMapIntensity: 1.04 });
  standard('terracotta', '#995e45');
  standard('sky', '#accbd7', { emissive: '#82aebe', emissiveIntensity: .42 });
  standard('concrete', '#aea599');
  standard('grout', '#968272');
  const contact = document.createElement('canvas');
  contact.width = contact.height = 96;
  const paint = contact.getContext('2d');
  const falloff = paint.createRadialGradient(48, 48, 4, 48, 48, 47);
  falloff.addColorStop(0, '#281711b0');
  falloff.addColorStop(.54, '#28171150');
  falloff.addColorStop(1, '#28171100');
  paint.fillStyle = falloff;
  paint.fillRect(0, 0, 96, 96);
  const occlusion = new T.CanvasTexture(contact);
  occlusion.colorSpace = T.SRGBColorSpace;
  textures.push(occlusion);
  materials.contact = new T.MeshBasicMaterial({
    map: occlusion,
    transparent: true,
    depthWrite: false,
    opacity: .57,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  const environmentScene = new T.Scene();
  environmentScene.background = new T.Color('#bfb9b0');
  const panelGeometry = new T.PlaneGeometry();
  const panelMaterials = [];
  function panel(color, power, x, y, z, sx, sy, pitch, yaw = 0) {
    const material = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide, toneMapped: false });
    panelMaterials.push(material);
    const panel = new T.Mesh(panelGeometry, material);
    panel.position.set(x, y, z);
    panel.scale.set(sx, sy, 1);
    panel.rotation.set(pitch, yaw, 0);
    environmentScene.add(panel);
  }
  panel('#e6f3ff', 5, 4, 2, 0, 6, 4, 0, Math.PI / 2);
  panel('#fff3d8', 2.5, -1, 5, -2, 6, 3, Math.PI / 2);
  panel('#f8d9ac', 1.7, -5, 2, 1, 3, 2, 0, Math.PI / 2);
  panel('#56413c', .56, 0, -3, 0, 12, 12, Math.PI / 2);
  const pmrem = new T.PMREMGenerator(renderer);
  let environment;
  if (lowCost) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const paint = canvas.getContext('2d');
    const color = paint.createLinearGradient(0, 0, 0, 128);
    color.addColorStop(0, '#ccc0ac');
    color.addColorStop(.48, '#eee6d8');
    color.addColorStop(1, '#63554a');
    paint.fillStyle = color;
    paint.fillRect(0, 0, 256, 128);
    paint.fillStyle = '#ffffff';
    paint.fillRect(29, 22, 47, 53);
    paint.fillRect(164, 17, 65, 46);
    const skyMap = new T.CanvasTexture(canvas);
    skyMap.colorSpace = T.SRGBColorSpace;
    skyMap.mapping = T.EquirectangularReflectionMapping;
    environment = pmrem.fromEquirectangular(skyMap);
    skyMap.dispose();
  } else {
    environment = pmrem.fromScene(environmentScene, .09, .1, 20);
  }
  panelGeometry.dispose();
  panelMaterials.forEach(material => material.dispose());
  pmrem.dispose();

  return {
    materials,
    environment: environment.texture,
    dispose() {
      disposed = true;
      Object.values(materials).forEach(material => material.dispose());
      textures.forEach(texture => texture.dispose());
      environment.dispose();
    }
  };
}
