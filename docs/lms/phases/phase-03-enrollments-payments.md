# Phase 3: Enrollments and Payments

## Goal
Complete paid/free enrollment with Razorpay test-mode reliability and access gating.

## In scope
Free enrollment, paid orders, webhook signature/idempotency, statuses, payment history, manual refunds, and access helpers.

## Out of scope
GST implementation details, invoice generation, and automated refunds until policy/accounting approval.

## Dependencies
Phase 2 accepted.

## Frappe reference
Payments app integration concept; adapt to existing Razorpay implementation.

## Data model changes
Extend payment/enrollment statuses, indexes, idempotency constraints, refund metadata, and access helper functions.

## Server/API changes
Verified webhook-first enrollment, reconciliation route, no client-only enrollment grant, paise validation, rate limiting, audit/manual refund.

## UI changes
Enrollment states, Razorpay checkout, success/failure, history, refund status.

## Permissions
Only student owns payment/history; course staff view course enrollment only; admin sees all.

## Tests to write first
Webhook replay, amount/currency mismatch, pending/captured states, free enrollment, RLS, and client callback denial.

## Acceptance criteria
1. Enrollment is granted only by verified server evidence.
2. Replay does not duplicate enrollment/payment.
3. Paise and INR are enforced.
4. Lecture/material access is gated.
5. Existing Razorpay and landing flows remain working.

## Manual QA checklist
Test successful, failed, abandoned, replayed, and mismatch payments.

## Rollback plan
Disable paid routes and restore free enrollment path; preserve payment records and webhook logs.

## Cost impact
No fixed software cost; official domestic Razorpay standard is 2% + GST on platform fee. Exact account terms UNVERIFIED.

## Estimated effort
3 review sessions.

## Ready-to-paste implementation prompt
Implement Phase 3 only after Phase 2 approval. Characterize existing Razorpay behavior first. Test mode only unless explicitly approved. Stop after report.

