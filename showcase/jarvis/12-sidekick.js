// The chosen sidekick: volumetric Liquid Glass particle orb (or character look), with the agent layer on top.
Jarvis.register(Jarvis.ditherKit({
  id: 'sidekick', label: 'Sidekick', matrix: true, pixel: 1.3, glow: 0.55, speed: 80,
  pal: [[10, 6, 20], [72, 38, 128], [154, 82, 248], [224, 126, 255], [255, 224, 248]],
  plugin: (kit) => Jarvis.agentPlugin?.(kit) ?? null,
}));
