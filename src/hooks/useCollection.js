import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

export default function useCollection(entityName, query = {}, options = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const queryKey = JSON.stringify(query || {});
  const sort = options.sort || "-created_date";
  const limit = options.limit || 200;
  const live = options.live !== false;

  const load = useCallback(async () => {
    const entity = base44.entities[entityName];
    const result = await entity.filter(JSON.parse(queryKey), { sort, limit });
    setItems(result?.items ?? (Array.isArray(result) ? result : []));
    setLoading(false);
  }, [entityName, queryKey, sort, limit]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    load().catch(() => {
      if (active) setLoading(false);
    });

    let unsubscribe;
    if (live && base44.entities[entityName]?.subscribe) {
      unsubscribe = base44.entities[entityName].subscribe(() => {
        if (active) load().catch(() => {});
      });
    }

    return () => {
      active = false;
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [entityName, load, live]);

  return { items, loading, refresh: load };
}