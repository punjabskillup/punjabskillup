# LMS Roadmap

## Design-reference rule

Use the provided images in `docs/lms/design/` as the visual specification for designed screens; use Frappe Learning only as a structural reference. Screenshots may contain sample data and a fallback font: retain the project's design tokens and the existing Inter and Space Grotesk fonts. Before implementing any screen not represented by a design, propose a layout and obtain user approval first.

```mermaid
flowchart TD
  P0[Phase 0: Safety Net] --> P1[Phase 1: Identity and Roles]
  P1 --> P2[Phase 2: Course Domain]
  P2 --> P3[Phase 3: Payments]
  P2 --> P4[Phase 4: Timeline]
  P3 --> P4
  P2 --> P5[Phase 5: Learning]
  P3 --> P5
  P4 --> P5
  P2 --> P6[Phase 6: Quizzes]
  P3 --> P6
  P2 --> P7[Phase 7: Assignments]
  P3 --> P7
  P1 --> P8[Phase 8: Dashboards]
  P5 --> P8
  P6 --> P8
  P7 --> P8
  P4 --> P9[Phase 9: Live Automation Optional]
  P8 --> P10[Phase 10: Hardening]
  P9 --> P10
```

## Phase list

| Phase | Name | Dependencies |
|---|---|---|
| 0 | Safety net | None |
| 1 | Identity and roles | 0 |
| 2 | Course domain and permissions | 1 |
| 3 | Enrollments and payments | 2 |
| 4 | Unified lecture timeline | 2, 3 |
| 5 | Learning experience | 2, 3, 4 |
| 6 | Quizzes | 2, 3 |
| 7 | Assignments | 2, 3 |
| 8 | Dashboards completion | 1–7 |
| 9 | Live automation (optional) | 4 |
| 10 | Hardening and release | all required phases |

