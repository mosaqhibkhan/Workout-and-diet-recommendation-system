const crypto = require("node:crypto");

class LRUCache {
  constructor({ maxEntries = 500, ttlMs = 3600000 } = {}) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
    this.map = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  _pruneExpired(now = Date.now()) {
    for (const [key, entry] of this.map.entries()) {
      if (now >= entry.expiresAt) {
        this.map.delete(key);
      }
    }
  }

  get(key) {
    const now = Date.now();
    const entry = this.map.get(key);
    if (!entry) {
      this.misses += 1;
      return undefined;
    }
    if (now >= entry.expiresAt) {
      this.map.delete(key);
      this.misses += 1;
      return undefined;
    }
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, entry);
    this.hits += 1;
    return entry.value;
  }

  set(key, value) {
    const now = Date.now();
    this._pruneExpired(now);

    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }

    this.map.set(key, {
      value,
      expiresAt: now + this.ttlMs,
    });
  }

  clear() {
    this.map.clear();
    this.hits = 0;
    this.misses = 0;
  }

  stats() {
    this._pruneExpired();
    return {
      hits: this.hits,
      misses: this.misses,
      size: this.map.size,
    };
  }
}

function buildCacheKey(normalizedInputs) {
  const ordered = {};
  for (const key of Object.keys(normalizedInputs).sort()) {
    ordered[key] = normalizedInputs[key];
  }
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(ordered))
    .digest("hex");
}

module.exports = { LRUCache, buildCacheKey };
