# Bootstrap the First Administrator (Local Only)

There is intentionally no public admin-registration endpoint. Never expose self-service role assignment.

1. Start the API and database locally.
2. Register a test participant using the development OTP delivery adapter.
3. Find the test user's UUID in the local database using a privileged database session.
4. Grant the role manually:

```sql
INSERT INTO user_roles (id, user_id, role, created_at)
VALUES (gen_random_uuid(), '<verified-user-uuid>', 'ADMIN', CURRENT_TIMESTAMP)
ON CONFLICT (user_id, role) DO NOTHING;
```

5. Sign in again and use the admin API documented in Swagger.

For production, provision roles through a reviewed, audited operator process. Do not use this local procedure with production databases. Admin accounts must use MFA/stronger authentication before launch; participant OTP-only authentication is not sufficient for privileged production access.

The development OTP adapter logs verification codes and is blocked in production. Production startup fails closed until a real SMS/OTP delivery provider is configured.
