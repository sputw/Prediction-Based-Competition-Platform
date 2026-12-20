# Distributed rate limiting

The API's global Nest throttler uses PostgreSQL-backed storage rather than the
default process-local memory store. All API replicas therefore share counters
and block windows.

- Each (throttler name, tracker key) pair is SHA-256 hashed before storage;
  raw tracker values are not persisted.
- Counter increments and block transitions happen in one PostgreSQL upsert,
  avoiding read-modify-write races across replicas.
- Expired windows reset on the next request. A bucket remains blocked until
  its block deadline, even if the request window expires first.
- The API fails closed if PostgreSQL rate-limit storage fails; it does not
  silently downgrade to per-process memory throttling.
- Expired rows require periodic pruning by a maintenance worker before
  high-volume production traffic. Retention/cleanup is a follow-up task.

This implementation uses PostgreSQL, which the API already requires. Redis
remains available in local Compose for future caching and queue workloads.
