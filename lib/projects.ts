export const categories = ["All", "3D / WebGL", "Branding", "Motion"] as const;
export type Category = (typeof categories)[number];

export type Project = {
  slug: string;
  name: string;
  subtitle: string;
  category: Exclude<Category, "All">;
  year: string;
  color: string;
  number: string;
  services: string[];
  overview: string;
  challenge: string;
  approach: string;
  outcome: string;
  metrics: { value: string; label: string }[];
};

export const projects: Project[] = [
  {
    slug: "aether", name: "AETHER", subtitle: "Sound, given a physical form.", category: "3D / WebGL", year: "2026", color: "#d16b35", number: "01",
    services: ["Creative direction", "Procedural 3D", "Interactive design"],
    overview: "An independent study in how sound might behave if you could hold it. A spatial identity built from one continuous, impossible loop.",
    challenge: "Give an intangible experience a recognizable shape. Not a waveform, not a speaker: a material language that feels like listening with your whole body.",
    approach: "We began with a parametric knot, then treated its surface as an instrument. Frequency becomes curvature. Amplitude becomes light. Every angle reveals a different rhythm, while a restrained typographic system leaves space for the object to speak.",
    outcome: "A complete concept system spanning a procedural hero sculpture, a construction study, a material treatment and a close-up composition. All artwork is generated locally from mathematics, without stock models.",
    metrics: [{ value: "01", label: "Continuous surface" }, { value: "04", label: "Generated compositions" }, { value: "0", label: "External 3D assets" }],
  },
  {
    slug: "mono", name: "MONO", subtitle: "Less object. More presence.", category: "Branding", year: "2026", color: "#c6c7c3", number: "02",
    services: ["Brand strategy", "Art direction", "Material studies"],
    overview: "A material-first identity for a fictional object atelier. Quiet in language, precise in construction, impossible to ignore in a room.",
    challenge: "Build a brand without adding visual noise. The identity needed to communicate precision through shape, proportion and the way light travels across a surface.",
    approach: "A series of stacked, machined forms became the core of the identity. Brushed silver catches broad studio lights, while the editorial system borrows its spacing from the object's own repeating sections.",
    outcome: "A concept identity with a parametric product sculpture, a wireframe construction view and material-led campaign compositions. One geometry connects the brand from small marks to large surfaces.",
    metrics: [{ value: "01", label: "Parametric identity" }, { value: "04", label: "Art-directed outputs" }, { value: "100%", label: "Procedural geometry" }],
  },
  {
    slug: "form", name: "FORM / 001", subtitle: "Structure is the statement.", category: "Motion", year: "2026", color: "#ccff00", number: "03",
    services: ["Motion direction", "Generative design", "Visual identity"],
    overview: "An experimental motion identity at the intersection of architecture and graphic design. Folded planes, hard shadows and a deliberately loud signal.",
    challenge: "Create a recognizable motion language from the simplest possible rule: a flat surface can become a space. Make the system expressive without making it arbitrary.",
    approach: "We folded a repeated mesh around a mathematical spine. A sharp lime field gives the black structure its silhouette. Camera variations turn the same construction into radically different graphic compositions.",
    outcome: "A family of geometric studies with a shared generative origin. The construction and finished material can be compared directly, exposing the process instead of hiding it.",
    metrics: [{ value: "01", label: "Generative rule" }, { value: "04", label: "Material studies" }, { value: "3D", label: "Identity system" }],
  },
  {
    slug: "flux", name: "FLUX", subtitle: "A system that never stands still.", category: "Motion", year: "2026", color: "#2858ee", number: "04",
    services: ["Motion systems", "Procedural 3D", "Art direction"],
    overview: "A kinetic identity study shaped by magnetic fields. Repeating rings appear to move even when the image is still.",
    challenge: "Capture continuous change in a fixed frame. The visual system had to feel charged and directional without relying on conventional speed lines.",
    approach: "Nested metallic rings follow a warped field. Small changes in angle and thickness build tension between a mechanical construction and an almost liquid silhouette. Electric blue provides the constant.",
    outcome: "A procedural ring system, construction visualization and a family of close-up material compositions. The same geometry supplies both the identity and its motion vocabulary.",
    metrics: [{ value: "01", label: "Field-based system" }, { value: "04", label: "Compositions" }, { value: "0", label: "Stock assets" }],
  },
  {
    slug: "orbit", name: "ORBIT", subtitle: "A new point of view.", category: "3D / WebGL", year: "2025", color: "#8b9aa9", number: "05",
    services: ["Spatial design", "Material exploration", "Creative development"],
    overview: "An exploration of balance, gravity and negative space. A sculptural loop designed to be understood by moving around it.",
    challenge: "Let negative space carry as much weight as the object. The sculpture had to keep a clear silhouette while revealing new details at every viewpoint.",
    approach: "An orbital surface is stretched off-axis and lit like an industrial artifact. A cool, muted setting keeps attention on the broad aluminum highlights and the space enclosed by the form.",
    outcome: "A mathematical sculpture with multiple camera studies, a technical wireframe and an aluminum material finish. A compact investigation of how a digital object can feel physically present.",
    metrics: [{ value: "01", label: "Orbital surface" }, { value: "04", label: "Camera studies" }, { value: "100%", label: "Generated locally" }],
  },
  {
    slug: "soma", name: "SOMA", subtitle: "Digital, with a softer edge.", category: "Branding", year: "2025", color: "#c7a5a2", number: "06",
    services: ["Visual identity", "Creative direction", "Look development"],
    overview: "A sensory identity concept built around a soft, pearlescent form. An antidote to the sharp edges of the digital world.",
    challenge: "Make a synthetic surface feel approachable. The identity needed warmth and tactility without falling into familiar wellness-brand conventions.",
    approach: "A smooth, organic surface is shaped through overlapping frequencies. Pearl-like reflections make the sculpture respond to its environment, while a muted rose field gives the entire system a human temperature.",
    outcome: "A compact material-led identity with an organic hero sculpture, a construction study and a detailed surface composition. The visual language starts with touch, even on a screen.",
    metrics: [{ value: "01", label: "Organic sculpture" }, { value: "04", label: "Surface studies" }, { value: "0", label: "External models" }],
  },
];

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export function getNextProject(slug: string) {
  return projects[(projects.findIndex((project) => project.slug === slug) + 1) % projects.length];
}
