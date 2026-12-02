import { useApi } from "./useApi";

/** Keyed under "today" too: connecting, syncing or a new preference changes what Home shows. */
export const useConnections = () => useApi("connections", (api) => api.connections());
