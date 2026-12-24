// ---------------------------------------------------------------------------
// What the cards of a page share: the day's history of the zones
// ---------------------------------------------------------------------------

// Asked again after five minutes, or the next day; the present state fills in what is missing at the end.
export const HISTORY_TTL = 5 * 60000;

export const store = {
  cards: new Set(),
  rev: 0,
  // entity id → { at, from, rows, pending }
  data: new Map(),
};

// The states of each sensor since `from`, in one request for those not known yet.
export const ensureHistory = async (hass, ids, from, now) => {
  const missing = ids.filter((id) => {
    const d = store.data.get(id);
    return !d || (!d.pending && (d.from !== from || now - d.at >= HISTORY_TTL));
  });
  if (!missing.length) return;
  const keep = (id) => (store.data.get(id)?.from === from ? store.data.get(id).rows : null);
  for (const id of missing) store.data.set(id, { at: now, from, rows: keep(id), pending: true });
  let answer = null;
  try {
    answer = await hass.callWS({
      type: "history/history_during_period",
      start_time: new Date(from).toISOString(),
      entity_ids: missing,
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false,
    });
  } catch (_e) {
    // No recorder: the card goes on without the day.
  }
  const rows = (id) => answer?.[id]?.map((r) => ({ at: (r.lc ?? r.lu) * 1000, state: r.s })) ?? keep(id);
  for (const id of missing) store.data.set(id, { at: now, from, rows: rows(id), pending: false });
  store.rev++;
  for (const card of store.cards) card._dataChanged();
};

export const historyOf = (id, from) => {
  const d = store.data.get(id);
  return d?.from === from ? d.rows : null;
};
