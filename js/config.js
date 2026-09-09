/** @format */

window.APP_CONFIG = {
  vercelGatewayUrl: "https://mts-phi.vercel.app",
  officeLocation: {
    latitude: -7.2423393,
    longitude: 112.6379209,
    // NOTE: bumped from 10m — typical consumer GPS error is 10-50m,
    // especially indoors/low-end devices. 10m was causing false "denied"
    // results for people physically at the office. Adjust based on your
    // real-world testing.
    radiusMeters: 20,
  },
  bypassDurationMs: 60000,
  targetWifiSSID: "Office_Corp_Network",
  defaultTheme: "light",
  enableHighContrast: false,
  persistenceStrategy: "duration",
  persistenceDurationMs: 28800000,
  enableLogout: true,
};
