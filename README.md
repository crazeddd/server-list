# Server List

Game-server discovery with account-owned listings and live status monitoring.

## Current support

- Minecraft Java listings can include a name, address, port, description, optional image/GIF banner URL, region, and up to 10 tags.
- New listings are visible only to their owner and admins until the first successful status check.
- Signed-in owners can create, edit, and remove their listings. Accounts with the `admin` role can remove any listing; role assignment is currently managed directly in the database.
- The API checks listings every 30 seconds for online status, player counts, and response time. It only connects to publicly routable IP addresses and limits each probe to five seconds.
- Discovery supports search, tag, region, and online/offline filters. Listings are ordered by status, player count, and recency.

To grant an account moderator access, set its role in Postgres:

```sql
UPDATE users SET role = 'admin' WHERE email = 'moderator@example.com';
```