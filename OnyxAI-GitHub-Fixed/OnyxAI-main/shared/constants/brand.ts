export const ONYX_BRAND = {
  name: 'ONYX',
  tagline: 'Beyond Commands. Beyond Ordinary.',
  creator: 'Aditya Singh',
  creatorBio:
    'Aditya Singh is an aspiring technology creator with a passion for artificial intelligence, software development and innovative digital experiences. He enjoys turning ambitious ideas into reality through technology, creativity and experimentation. ONYX is one of his visions: an intelligent personal assistant designed to bring the future of human-computer interaction closer.',
  creatorWebsitePlaceholder: 'Personal website launching soon (placeholder — official domain pending)',
  palette: {
    obsidian: '#060709',
    carbonSlate: '#0F1014',
    graphite: '#171A20',
    gunmetal: '#262A33',
    liquidSilver: '#E2E8F0',
    silverHighlight: '#E4E7EC',
    electricCyan: '#38BDF8',
    stealthViolet: '#A78BFA',
    privateModeBg: '#0B0714',
  },
  versions: {
    website: '1.0.0',
    desktop: '1.0.0-alpha.1',
    backend: '1.0.0',
    cloudConfig: '2026.12.1',
    currentPhase: 'Phase 1 — Foundation',
    nextPhase: 'Phase 2 — Intelligence',
    releaseDate: '2026-12-10',
  },
} as const;

export const OPENROUTER_GUIDE_STEPS = [
  {
    step: 1,
    title: 'Create an OpenRouter account',
    detail: 'Visit https://openrouter.ai/ and sign up using your email or GitHub account.',
  },
  {
    step: 2,
    title: 'Open the API keys page',
    detail: 'Navigate directly to https://openrouter.ai/settings/keys in your authenticated dashboard.',
  },
  {
    step: 3,
    title: 'Create a new key',
    detail: 'Select "Create Key" and label it clearly (for example: "ONYX Desktop Windows").',
  },
  {
    step: 4,
    title: 'Set an appropriate spending limit',
    detail: 'Configure a strict credit cap so usage never exceeds your planned budget.',
  },
  {
    step: 5,
    title: 'Copy the key securely',
    detail: 'Copy the generated token once. Never paste it into public repositories, chats, or browser localStorage.',
  },
  {
    step: 6,
    title: 'Open ONYX Desktop Settings',
    detail: 'Launch the native ONYX Windows Desktop app and open Control Centre -> AI Providers.',
  },
  {
    step: 7,
    title: 'Store key in OS Credential Vault',
    detail: 'Save the credential through Electron safeStorage (Windows DPAPI) or server environment secrets.',
  },
  {
    step: 8,
    title: 'Test the connection',
    detail: 'Run the live diagnostic probe to verify authentication, latency, and remaining quota.',
  },
  {
    step: 9,
    title: 'Select a model in Model Manager',
    detail: 'Browse https://openrouter.ai/models inside Model Manager and explicitly pick your preferred model.',
  },
] as const;

export const OPENROUTER_OFFICIAL_LINKS = [
  { label: 'OpenRouter Official Site', url: 'https://openrouter.ai/' },
  { label: 'API Keys Settings', url: 'https://openrouter.ai/settings/keys' },
  { label: 'Model Catalogue', url: 'https://openrouter.ai/models' },
  { label: 'Quickstart Documentation', url: 'https://openrouter.ai/docs/quickstart' },
] as const;
