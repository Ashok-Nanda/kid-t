# Conceptual Data Model — For Review

No physical schema or table names have been approved. This is a discussion aid only.

| Concept | Purpose | Questions |
|---|---|---|
| User | Login identity | Can one person have multiple roles? |
| Organization / School | Operating entity | Can a child belong to multiple organizations? |
| Guardian relationship | Links guardian to child | How is authority verified and revoked? |
| Child | Passenger profile | What minimum fields are necessary? |
| Driver | Driver profile/status | Which identity checks are required? |
| Vehicle | Transport vehicle | Who owns and verifies it? |
| Route / Schedule | Planned transport pattern | Fixed or flexible routes? |
| Journey | A specific transport run | Start, pause, cancel, complete rules? |
| Assignment | Links driver, vehicle, route, journey | Can assignment change mid-journey? |
| Location update | Time-stamped location sample | Precision, frequency, retention? |
| Pickup / Drop event | Handover status | Who confirms or corrects it? |
| Notification | Message delivery record | Channels and retry rules? |
| Audit event | Security/admin history | Which actions require immutable audit? |

Before schema design, decide minimum child data, guardian authorization, historical location access, location retention/deletion, and incident/data-breach handling. Do not derive production migrations from this conceptual document.
