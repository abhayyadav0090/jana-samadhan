// "PS-3F2A" style short reference from a Mongo id
export const shortId = (prefix, id) => `${prefix}-${String(id).slice(-4).toUpperCase()}`;
