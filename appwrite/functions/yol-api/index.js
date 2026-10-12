module.exports = async function (context) {
  const loaded = await import('./src/main.mjs');
  return loaded.default(context);
};
