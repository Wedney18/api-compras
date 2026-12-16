export function log(layer, event, details = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    layer,
    event,
    ...details
  };

  console.log(JSON.stringify(entry));
}
