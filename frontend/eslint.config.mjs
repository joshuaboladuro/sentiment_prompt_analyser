import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  ...nextVitals,
  {
    // Storage, the worker and the page's own theme can only be read once the page is in a browser.
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
  { ignores: [".next/", "public/", "next-env.d.ts"] },
];

export default config;
