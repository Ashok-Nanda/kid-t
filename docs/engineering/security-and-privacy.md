# Security, Child Safety & Privacy

This is a design checklist, not legal advice or a claim of compliance.

## Safeguards to design
- Verify guardian authority before granting child/journey access.
- Apply least-privilege permissions to guardians, drivers, school staff, and admins.
- Restrict live location to authorized active journeys.
- Stop location sharing when the authorized journey ends.
- Protect data in transit and at rest.
- Store credentials and API secrets outside source control.
- Audit access to sensitive child and location records.
- Define retention/deletion for location, identity evidence, and journey events.
- Provide lost-device, compromised-account, and guardian-revocation procedures.
- Avoid exposing child names or precise locations in logs, analytics, or public links.

## Operational safety
Define GPS-unavailable/stale behavior, driver/vehicle verification ownership, missed pickup, incorrect drop, emergency escalation, support ownership, and incident response.

## Required before launch
Obtain qualified privacy/legal review for the jurisdictions where the service will operate, including applicable child-data, consent, school-transport, and location-data obligations.
