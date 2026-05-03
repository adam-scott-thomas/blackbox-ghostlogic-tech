/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Server actions and route handlers proxy to the FastAPI Blackbox server
  // at process.env.BLACKBOX_API_URL. No runtime CORS hop from the browser.
  experimental: {
    serverActions: {
      allowedOrigins: ["blackbox.ghostlogic.tech", "localhost:3001"],
    },
  },
};

export default nextConfig;
