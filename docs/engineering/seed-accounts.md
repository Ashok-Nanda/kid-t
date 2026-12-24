# Kid T — Seeded Development Accounts

Local non-production test accounts seeded by [seed.ts](../../services/api/prisma/seed.ts).

## Accounts

| Role | Display Name | Mobile Number | Google / Email | Debug OTP |
| :--- | :--- | :--- | :--- | :--- |
| **Admin (`ORG_ADMIN`)** | Kid T Admin | `+919000000001` (`9000000001`) | `admin@kidt-auto.example` | `130120` |
| **Support (`SUPPORT_AGENT`)** | Kid T Support | `+919000000002` (`9000000002`) | `support@kidt-auto.example` | `130120` |
| **Parent (`GUARDIAN`)** | Priya Sharma | `+919876500001` (`9876500001`) | `parent1@kidt-auto.example` | `130120` |
| **Auto Driver (`DRIVER`)** | Ramesh Kumar | `+919876543210` (`9876543210`) | `driver1@kidt-auto.example` | `130120` |

## Additional Notes

- **Debug OTP:** `130120` works for **all mobile numbers** in non-production (`DEBUG_OTP_CODE`).
- **Auto Sign-Up:** Entering any new mobile number or new Google email automatically registers a new account.
- **Seeded Child:** `Aarav Sharma` (`KID-001`), linked (`VERIFIED`) to Parent `Priya Sharma` (`+919876500001`).
- **Seeded Driver Status:** `Ramesh Kumar` (`+919876543210`) is pre-verified (`APPROVED`).
- **Local Services:**
  - Landing Page: `http://localhost:3000`
  - Operations Panel: `http://localhost:3000/panel`
  - API Base URL: `http://localhost:4000/api/v1` (LAN: `http://192.168.1.60:4000/api/v1`)
  - Prisma Studio: `http://localhost:5555`
