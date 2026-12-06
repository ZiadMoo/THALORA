export const globeVertex = `
  varying vec2 imageUV;
  varying vec3 worldPoint;
  varying vec3 worldNormal;
  void main() {
    imageUV = uv;
    worldPoint = (modelMatrix * vec4(position, 1.0)).xyz;
    worldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.0);
  }
`;

export const surfaceFragment = `
  uniform sampler2D daytime;
  uniform sampler2D cityLights;
  uniform sampler2D terrainDetail;
  uniform sampler2D cloudCover;
  uniform vec3 sun;
  uniform float cloudShift;
  uniform float reveal;
  varying vec2 imageUV;
  varying vec3 worldPoint;
  varying vec3 worldNormal;

  void main() {
    vec3 base = texture2D(daytime, imageUV).rgb;
    vec3 detail = texture2D(terrainDetail, imageUV).rgb;
    vec3 normal = normalize(worldNormal);
    vec3 tangent = normalize(vec3(normal.z, 0.0, -normal.x) + vec3(0.00001, 0.0, 0.0));
    vec3 bitangent = cross(normal, tangent);
    vec2 slope = (detail.rg * 2.0 - 1.0) * 0.72;
    vec3 groundNormal = normalize(normal + tangent * slope.x + bitangent * slope.y);
    vec3 viewDirection = normalize(cameraPosition - worldPoint);
    float solarHeight = dot(normal, sun);
    float diffuse = pow(max(dot(groundNormal, sun), 0.0), 0.77);
    float day = smoothstep(-0.075, 0.16, solarHeight);
    float night = 1.0 - smoothstep(-0.19, 0.075, solarHeight);
    float shadow = texture2D(cloudCover, imageUV + vec2(0.0013 - cloudShift, -0.0007)).r;
    float sunlight = diffuse * day * (1.0 - shadow * 0.32);
    float glint = pow(max(dot(normal, normalize(sun + viewDirection)), 0.0), 85.0);
    float broadSheen = pow(max(dot(normal, normalize(sun + viewDirection)), 0.0), 18.0);
    vec3 reflection = vec3(0.77, 0.89, 1.0) * (0.32 * glint + 0.021 * broadSheen)
      * detail.b * day * (1.0 - 0.72 * shadow);
    vec3 glow = texture2D(cityLights, imageUV).rgb;
    float lit = smoothstep(0.009, 0.075, dot(glow, vec3(0.2126, 0.7152, 0.0722)));
    vec3 light = base * (0.012 + day * 0.060 + sunlight * 1.23)
      + reflection + glow * lit * night * 1.18;
    gl_FragColor = vec4(light * reveal, 1.0);
    #include <colorspace_fragment>
  }
`;

export const cloudFragment = `
  uniform sampler2D cloudCover;
  uniform vec3 sun;
  uniform float reveal;
  varying vec2 imageUV;
  varying vec3 worldPoint;
  varying vec3 worldNormal;

  void main() {
    float coverage = texture2D(cloudCover, imageUV).r;
    float density = smoothstep(0.045, 0.83, coverage);
    vec3 normal = normalize(worldNormal);
    float solarHeight = dot(normal, sun);
    float light = 0.009 + 1.05 * pow(max(solarHeight + 0.045, 0.0), 0.67);
    vec3 cloudColor = mix(vec3(0.62, 0.73, 0.89), vec3(1.0, 0.99, 0.96), smoothstep(0.17, 0.65, coverage));
    float grazing = 1.0 - max(dot(normal, normalize(cameraPosition - worldPoint)), 0.0);
    gl_FragColor = vec4(cloudColor * light * reveal, density * (0.87 + 0.1 * grazing));
    #include <colorspace_fragment>
  }
`;

export const atmosphereFragment = `
  uniform vec3 sun;
  uniform float reveal;
  uniform float radius;
  varying vec3 worldPoint;

  void main() {
    vec3 ray = normalize(worldPoint - cameraPosition);
    float along = dot(cameraPosition, ray);
    // Find both shell intersections and stop the view ray at the solid Earth when it hits.
    float closest = dot(cameraPosition, cameraPosition) - along * along;
    float edge = sqrt(max(radius * radius - closest, 0.0));
    float nearAir = max(-along - edge, 0.0);
    float farAir = -along + edge;
    if (closest < 1.0) farAir = min(farAir, -along - sqrt(1.0 - closest));
    float stepSize = max(farAir - nearAir, 0.0) / 4.0;
    float rayleigh = 0.0;
    float mie = 0.0;

    for (int i = 0; i < 4; ++i) {
      vec3 point = cameraPosition + ray * (nearAir + (float(i) + 0.5) * stepSize);
      float height = max(length(point) - 1.0, 0.0);
      float sunHeight = dot(normalize(point), sun);
      float lit = smoothstep(-sqrt(2.0 * height) - 0.029, 0.12, sunHeight);
      rayleigh += exp(-height * 200.0) * lit;
      mie += exp(-height * 480.0) * lit;
    }
    float angle = dot(ray, sun);
    float rayleighPhase = 0.75 * (1.0 + angle * angle);
    float miePhase = 0.13 / pow(1.34 - 1.12 * angle, 1.5);
    vec3 scatter = vec3(0.10, 0.45, 1.0) * rayleigh * rayleighPhase * 1.15
      + vec3(1.0, 0.86, 0.68) * mie * miePhase * 0.35;
    gl_FragColor = vec4(scatter * stepSize * reveal, 1.0);
    #include <colorspace_fragment>
    float intensity = max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b);
    gl_FragColor = vec4(gl_FragColor.rgb / max(intensity, 0.0001), clamp(intensity, 0.0, 0.7));
  }
`;
