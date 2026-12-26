// WebGL 2 GLSL ES 3.00 include; original approximation, not calibrated radiometry.
// Bind color textures using SRGB8_ALPHA8 (automatic decode) OR call srgbToLinear.
// Never apply sRGB decoding to the phase/lighting LUT data.
const float ASTRA_PI = 3.141592653589793;
vec2 astraSkyUV(vec3 direction) {
    vec3 d = normalize(direction);
    return vec2(atan(d.x, d.z) / (2.0 * ASTRA_PI) + 0.5,
                0.5 - asin(clamp(d.y, -1.0, 1.0)) / ASTRA_PI);
}
vec3 astraSrgbToLinear(vec3 c) {
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
float astraRayleighPhase(float mu) { return 3.0 / (16.0 * ASTRA_PI) * (1.0 + mu * mu); }
float astraHGPhase(float mu, float g) {
    return (1.0 - g*g) / (4.0 * ASTRA_PI * pow(max(0.00001, 1.0 + g*g - 2.0*g*mu), 1.5));
}
// Ignore the illustrated sprite's sub-visible one-byte alpha edge residue.
// Pure mathematical particle kernels already have exactly zero boundary alpha.
float astraSpriteAlpha(float a) { return a * smoothstep(1.0 / 255.0, 4.0 / 255.0, a); }
vec3 astraCompositeSky(sampler2D dayMap, sampler2D twilightMap, sampler2D starMap,
                      vec3 direction, float dayWeight, float twilightWeight,
                      float starGain, float cloudOpacity, bool surfaceOpaque) {
    vec2 uv = astraSkyUV(direction);
    if (direction.y < 0.0) return vec3(0.0); // terrain/planet owns lower hemisphere
    vec3 sky = texture(dayMap, uv).rgb * dayWeight
             + texture(twilightMap, uv).rgb * twilightWeight;
    float stars = surfaceOpaque ? 0.0 : starGain * (1.0 - clamp(cloudOpacity, 0.0, 1.0));
    return sky + texture(starMap, uv).rgb * stars;
}
// Rotate direction about +Y by solar azimuth before sky sampling. The baked
// solar glow is at u=0.5; a runtime sun sprite must follow the same azimuth.
// High-context maps are conceptual views above haze, NOT geometric orbit renders.
