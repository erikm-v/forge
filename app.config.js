// Adds the sub-path when hosted on GitHub Pages (https://<user>.github.io/forge/).
// Locally EXPO_BASE_URL is unset, so dev works at the root as usual.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
