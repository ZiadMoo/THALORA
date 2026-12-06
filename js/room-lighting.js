export const fixtures = {
  ceiling: { model: 'pendant', control: 'toggle' },
  bedside: { model: 'table', control: 'chain' },
  readingLamp: { model: 'desk', control: 'push' },
  lounge: { model: 'floor', control: 'foot' },
  bathroom: { model: 'vanity', control: 'touch' },
  balcony: { model: 'lantern', control: 'rotary' }
};

export const lightingScenes = {
  allLights: { icon: 'sun', levels: [100, 100, 100, 100, 100, 100] },
  relaxLights: { icon: 'sparkles', levels: [30, 40, 0, 55, 0, 20] },
  readingLights: { icon: 'book-open', levels: [35, 45, 95, 20, 0, 0] },
  nightLights: { icon: 'moon', levels: [0, 15, 0, 0, 10, 0] }
};

export function roomLights(devices) {
  return devices.lights ?? Object.fromEntries(Object.keys(fixtures).map(key => [key, {
    on: key === 'ceiling' && devices.light,
    level: key === 'ceiling' ? devices.brightness : 65
  }]));
}

export function applyLightingScene(lights, scene) {
  Object.keys(fixtures).forEach((key, index) => {
    const level = lightingScenes[scene].levels[index];
    lights[key].on = level > 0;
    if (level) lights[key].level = level;
  });
}
